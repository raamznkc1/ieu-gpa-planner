// Çok dönemli not simülasyonunun durumu ve saf yardımcıları. GNO/DNO hesabı sunucudadır (POST /api/gpa/simulate);
// burada yalnızca dönem kartlarının içeriği kurulur ve sunucuya gidecek istek hazırlanır.
import { t, termName } from './i18n';
import { latestGraded } from './target';
import { MAX_SEMESTER, isGraded, type LetterGrade, type Plan, type SimulatedTermInput } from './types';

export interface SimCourse {
  /** Kart içinde tekil anahtar. */
  key: string;
  courseCode: string;
  courseName: string;
  ects: number;
  /** Boş (null) not hesaba girmez. */
  grade: LetterGrade | null;
  /** false: staj (S/U); ortalamaya girmez. */
  graded: boolean;
  /** Daha önce alınmış ders yeniden alınıyor (son not geçerli). */
  retake?: boolean;
}

export interface SimTerm {
  semester: number;
  courses: SimCourse[];
}

/** Tekrar alınıp yükseltilebilecek notlar. */
export const RETAKABLE_GRADES: ReadonlySet<LetterGrade> = new Set<LetterGrade>(['DD', 'DC', 'FD', 'FF', 'NA']);

/** Hızlı doldurma seçenekleri. */
export const FILL_GRADES = ['BB', 'BA', 'AA'] as const satisfies readonly LetterGrade[];

/** "2027 Güz" (1. dönem startYear Güz'üdür); başlangıç yılı yoksa "5. dönem". */
export function simTermName(semester: number, startYear: number | null | undefined): string {
  if (startYear == null) return t('{n}. dönem', { n: semester });
  const odd = semester % 2 === 1;
  return termName(startYear + Math.floor((semester - 1) / 2) + (odd ? 0 : 1), odd ? 'Güz' : 'Bahar');
}

/**
 * Plandan başlangıç senaryosu: "bu dönem" kartı (Alıyorum dersleri ve geride kalmış alınmamış dersler), sonra
 * müfredattaki alınmamış dersler kendi dönemlerinde, notları boş. Alınacak ders kalmadıysa tek boş kart.
 */
export function buildTerms(plan: Plan): SimTerm[] {
  const open = plan.courses.filter((c) => c.status !== 'TAKEN' || c.grade == null);
  const ongoing = open.filter((c) => c.status === 'IN_PROGRESS');
  const lastTaken = Math.max(0, ...plan.courses.filter((c) => c.status === 'TAKEN' && c.grade != null).map((c) => c.semester));
  const first = ongoing.length ? Math.min(...ongoing.map((c) => c.semester)) : lastTaken + 1;
  const last = Math.min(MAX_SEMESTER, Math.max(first, ...open.map((c) => c.semester)));
  const terms: SimTerm[] = [];
  for (let semester = first; semester <= last; semester++) {
    const courses = open
      .filter((c) => {
        const home = c.status === 'IN_PROGRESS' || c.semester < first ? first : c.semester;
        return home === semester;
      })
      .map((c) => ({
        key: `p${c.id}`,
        courseCode: c.courseCode,
        courseName: c.courseName,
        ects: c.ects,
        grade: c.status === 'IN_PROGRESS' ? c.grade : null,
        graded: isGraded(c),
      }));
    terms.push({ semester, courses });
  }
  return terms;
}

/** Kayıtlı senaryodaki S/U bilgisi eskimiş olabilir: plandaki dersler için plandaki geçerlidir. */
export function syncGraded(terms: SimTerm[], plan: Plan): SimTerm[] {
  const graded = new Map(plan.courses.map((c) => [c.courseCode, isGraded(c)]));
  return terms.map((term) => ({
    ...term,
    courses: term.courses.map((c) => ({ ...c, graded: graded.get(c.courseCode) ?? c.graded })),
  }));
}

/** Tekrar alınabilecek (DD, DC, FD, FF, NA) en son notlu dersler. */
export function retakeOptions(plan: Plan): { courseCode: string; courseName: string; ects: number; grade: LetterGrade }[] {
  return latestGraded(plan.courses)
    .filter((c) => RETAKABLE_GRADES.has(c.grade!) && isGraded(c))
    .map((c) => ({ courseCode: c.courseCode, courseName: c.courseName, ects: c.ects, grade: c.grade! }));
}

/** Sunucuya gidecek istek: stajlar çıkarılır, notu boş dersler boş notla gider (sunucu yok sayar). */
export function toRequest(terms: SimTerm[]): SimulatedTermInput[] {
  return terms.map((term) => ({
    semester: term.semester,
    courses: term.courses
      .filter((c) => c.graded)
      .map((c) => ({ courseCode: c.courseCode, ects: c.ects, grade: c.grade })),
  }));
}

/** Notu boş (ve ortalamaya girecek) dersleri doldurur; `semester` verilirse yalnızca o dönemi. */
export function fillEmpty(terms: SimTerm[], grade: LetterGrade, semester?: number): SimTerm[] {
  return terms.map((term) =>
    semester != null && term.semester !== semester
      ? term
      : { ...term, courses: term.courses.map((c) => (c.graded && c.grade == null ? { ...c, grade } : c)) },
  );
}

export function updateCourse(terms: SimTerm[], key: string, patch: Partial<SimCourse>): SimTerm[] {
  return terms.map((term) => ({ ...term, courses: term.courses.map((c) => (c.key === key ? { ...c, ...patch } : c)) }));
}

export function removeCourse(terms: SimTerm[], key: string): SimTerm[] {
  return terms.map((term) => ({ ...term, courses: term.courses.filter((c) => c.key !== key) }));
}

export function addCourse(terms: SimTerm[], semester: number, course: SimCourse): SimTerm[] {
  return terms.map((term) => (term.semester === semester ? { ...term, courses: [...term.courses, course] } : term));
}

export function moveCourse(terms: SimTerm[], key: string, semester: number): SimTerm[] {
  const course = terms.flatMap((t) => t.courses).find((c) => c.key === key);
  return course ? addCourse(removeCourse(terms, key), semester, course) : terms;
}

let counter = 0;
/** Elle eklenen satırlar için tekil anahtar. */
export const newKey = () => `n${Date.now().toString(36)}${counter++}`;

/** Ders kodundan (en az bir kartta varsa) kartlardaki satırı bulur. */
const findByCode = (terms: SimTerm[], code: string) =>
  terms.flatMap((t) => t.courses).find((c) => c.courseCode === code);

/**
 * "Simülasyonda dene" ile gelen satırları senaryoya işler: kartlarda olan dersin notu doldurulur, olmayan
 * ders ilk karta (ya da verilen döneme) tekrar olarak eklenir.
 */
export function applyRows(
  terms: SimTerm[],
  rows: { courseCode: string; ects: number; grade: LetterGrade }[],
  plan: Plan,
  semester?: number,
): SimTerm[] {
  let next = terms;
  const target = semester ?? terms[0]?.semester;
  for (const row of rows) {
    const existing = findByCode(next, row.courseCode);
    if (existing) {
      next = updateCourse(next, existing.key, { grade: row.grade });
    } else if (target != null) {
      const known = plan.courses.find((c) => c.courseCode === row.courseCode);
      next = addCourse(next, target, {
        key: newKey(),
        courseCode: row.courseCode,
        courseName: known?.courseName ?? '',
        ects: row.ects,
        grade: row.grade,
        graded: known ? isGraded(known) : true,
        retake: known?.status === 'TAKEN',
      });
    }
  }
  return next;
}

/** Kayıtlı senaryo metni → dönemler; bozuksa null. */
export function parseTerms(text: string): SimTerm[] | null {
  try {
    const raw = JSON.parse(text) as { terms?: unknown };
    if (!Array.isArray(raw.terms)) return null;
    const ok = raw.terms.every(
      (t) => t && typeof t.semester === 'number' && Array.isArray(t.courses) && t.courses.every((c: SimCourse) => typeof c.key === 'string' && typeof c.courseCode === 'string'),
    );
    return ok ? (raw.terms as SimTerm[]) : null;
  } catch {
    return null;
  }
}

export const serializeTerms = (terms: SimTerm[]): string => JSON.stringify({ terms });

export type Honor = 'high' | 'honor' | 'none';
/** Onur (3,00) ve yüksek onur (3,50) sınırı. */
export function honorOf(gpa: number | null | undefined): Honor | null {
  if (gpa == null) return null;
  return gpa >= 3.5 ? 'high' : gpa >= 3 ? 'honor' : 'none';
}
