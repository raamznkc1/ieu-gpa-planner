// Genel Bakış'taki "Öneri" kartının hesapları ve simülasyona aktarılan satırlar
import { GRADE_POINTS, gpaOf, gpaTotals } from './target';
import { isGraded, type LetterGrade, type Plan, type PlanCourse, type SimulatedCourse } from './types';

/** Tekrar alınırsa varsayılan yeni not: kalınan derste CC, DD'de BB. */
const RETAKE_TARGET: Partial<Record<LetterGrade, LetterGrade>> = { FF: 'CC', FD: 'CC', DD: 'BB' };

export interface RetakeSuggestion {
  courseCode: string;
  courseName: string;
  ects: number;
  from: LetterGrade;
  to: LetterGrade;
  /** Yalnızca bu ders yeni notla geçilirse GNO. */
  newGpa: number;
  /** newGpa − şu anki GNO (iki ondalık). */
  gain: number;
}

/** Her dersin en son notlu alınışı (dönem sırasıyla). */
function latestAttempts(courses: PlanCourse[]): PlanCourse[] {
  const latest = new Map<string, PlanCourse>();
  [...courses]
    .filter((c) => c.status === 'TAKEN' && c.grade != null)
    .sort((a, b) => a.semester - b.semester)
    .forEach((c) => latest.set(c.courseCode, c));
  return [...latest.values()];
}

/**
 * FF, FD ya da DD notlu dersler tekrar alınırsa GNO'nun ne kadar artacağı; en etkiliden başlayarak.
 * Şu an zaten tekrar alınan ("Alıyorum") dersler önerilmez.
 */
export function retakeSuggestions(plan: Plan): RetakeSuggestion[] {
  const taking = new Set(plan.courses.filter((c) => c.status === 'IN_PROGRESS').map((c) => c.courseCode));
  const totals = gpaTotals(plan.courses);
  const current = gpaOf(totals);
  if (current == null) return [];
  return latestAttempts(plan.courses)
    .flatMap((c): RetakeSuggestion[] => {
      const to = RETAKE_TARGET[c.grade!];
      if (!to || taking.has(c.courseCode)) return [];
      const points = totals.points + (GRADE_POINTS[to]! - GRADE_POINTS[c.grade!]!) * c.ects;
      const newGpa = gpaOf({ points, ects: totals.ects })!;
      const gain = Math.round((newGpa - current) * 100) / 100;
      return gain > 0
        ? [{ courseCode: c.courseCode, courseName: c.courseName, ects: c.ects, from: c.grade!, to, newGpa, gain }]
        : [];
    })
    .sort((a, b) => b.gain - a.gain || b.ects - a.ects || a.courseCode.localeCompare(b.courseCode));
}

export interface HeavyCourse {
  courseCode: string;
  courseName: string;
  ects: number;
  /** Bu dersteki notun bir harf (0,5 katsayı) değişmesinin dönem sonu GNO'ya etkisi (iki ondalık). */
  perLetter: number;
}

/**
 * Bu dönem alınan derslerden AKTS'si en yüksek olanlar (eşitlikte koda göre): notları GNO'yu en çok bunlar etkiler.
 * Alınan ders yoksa boş.
 */
export function heavyCourses(plan: Plan, limit = 3): HeavyCourse[] {
  const current = plan.courses.filter((c) => c.status === 'IN_PROGRESS' && isGraded(c));
  if (current.length === 0) return [];
  const base = gpaTotals(plan.courses, new Set(current.map((c) => c.courseCode)));
  const total = base.ects + current.reduce((sum, c) => sum + c.ects, 0);
  return [...current]
    .sort((a, b) => b.ects - a.ects || a.courseCode.localeCompare(b.courseCode))
    .slice(0, limit)
    .map((c) => ({
      courseCode: c.courseCode,
      courseName: c.courseName,
      ects: c.ects,
      perLetter: Math.round(((0.5 * c.ects) / total) * 100) / 100,
    }));
}

// --- "Simülasyonda dene": satırlar Not Simülasyonu sayfasına sekme oturumu içinde taşınır ---

const SIMULATION_KEY = 'ieu-gpa-simulation';

const SIMULATION_TERM_KEY = 'ieu-gpa-simulation-term';

/** @param semester satırlar bu dönemin dersleridir (Hedef sayfasındaki dönem şeridinden); yoksa ilk karta işlenir */
export function setPendingSimulation(rows: SimulatedCourse[], semester?: number) {
  try {
    sessionStorage.setItem(SIMULATION_KEY, JSON.stringify(rows));
    if (semester != null) sessionStorage.setItem(SIMULATION_TERM_KEY, String(semester));
    else sessionStorage.removeItem(SIMULATION_TERM_KEY);
  } catch {
    // depolama kapalıysa simülasyon boş açılır
  }
}

/** Bekleyen satırlar (silmez; StrictMode'da iki kez okunabilsin diye silme ayrı). */
export function pendingSimulation(): SimulatedCourse[] | null {
  try {
    const text = sessionStorage.getItem(SIMULATION_KEY);
    const rows = text ? (JSON.parse(text) as SimulatedCourse[]) : null;
    return Array.isArray(rows) && rows.length ? rows : null;
  } catch {
    return null;
  }
}

/** Bekleyen satırların ait olduğu dönem (varsa). */
export function pendingSimulationSemester(): number | undefined {
  try {
    const n = Number(sessionStorage.getItem(SIMULATION_TERM_KEY));
    return Number.isInteger(n) && n > 0 ? n : undefined;
  } catch {
    return undefined;
  }
}

export function clearPendingSimulation() {
  try {
    sessionStorage.removeItem(SIMULATION_KEY);
    sessionStorage.removeItem(SIMULATION_TERM_KEY);
  } catch {
    // yok sayılır
  }
}
