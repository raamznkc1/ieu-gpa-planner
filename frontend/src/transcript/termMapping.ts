import { t } from '../i18n';
import type { LetterGrade } from '../types';
import type { Season, TranscriptTerm } from './parseTranscript';

/** Planın en son dönemi (sunucudaki PlanRequests.MAX_SEMESTER). */
export const MAX_SEMESTER = 12;

/** Sunucuya gidecek tek ders: yalnızca kod, ad, AKTS, dönem ve not. */
export interface ImportCourse {
  semester: number;
  courseCode: string;
  courseName: string;
  ects: number;
  grade: LetterGrade | null;
  replacesCode: string | null;
}

export interface TermMapping {
  courses: ImportCourse[];
  /** Plan dönemi → transkript dönem(ler)inin etiketi (önizleme için). */
  labels: Record<number, string[]>;
  /** 1. dönem bir Güz dönemiyse o akademik yılın başı (planın başlangıç yılı); Bahar'da başladıysa null. */
  startYear: number | null;
}

const SEASON_ORDER: Record<Season, number> = { Güz: 0, Bahar: 1, Yaz: 2 };

/**
 * Akademik dönemleri sırayla plan dönemlerine eşler: hazırlık atlanır; Güz/Bahar 1, 2, 3… alır;
 * yaz okulu bir önceki döneme eklenir (o dönemde aynı ders varsa bir sonrakine).
 */
export function mapTerms(terms: TranscriptTerm[]): TermMapping {
  const ordered = terms
    .filter((t) => !t.prep)
    .sort((a, b) => a.year - b.year || SEASON_ORDER[a.season] - SEASON_ORDER[b.season]);

  const courses: ImportCourse[] = [];
  const labels: Record<number, string[]> = {};
  let semester = 0;

  for (const term of ordered) {
    const isSummer = term.season === 'Yaz' && semester > 0;
    if (!isSummer) semester++;
    for (const c of term.courses) {
      let target = semester;
      if (isSummer && courses.some((x) => x.semester === target && x.courseCode === c.code)) target++;
      if (target > MAX_SEMESTER) {
        throw new Error(t('Transkript {n} dönemden uzun; plan en fazla {n} dönem tutabilir.', { n: MAX_SEMESTER }));
      }
      courses.push({
        semester: target,
        courseCode: c.code,
        courseName: c.name.slice(0, 150),
        ects: c.ects,
        grade: c.grade,
        replacesCode: c.replacesCode ?? null,
      });
      (labels[target] ??= []).includes(term.label) || labels[target].push(term.label);
    }
    if (term.courses.length === 0 && !isSummer) (labels[semester] ??= []).push(term.label);
  }
  if (semester > MAX_SEMESTER) {
    throw new Error(t('Transkript {n} dönemden uzun; plan en fazla {n} dönem tutabilir.', { n: MAX_SEMESTER }));
  }
  const first = ordered[0];
  return { courses, labels, startYear: first?.season === 'Güz' ? first.year : null };
}
