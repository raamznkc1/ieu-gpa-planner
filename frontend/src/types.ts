// Backend'in döndürdüğü veri tipleri

export type Season = 'FALL' | 'SPRING' | 'SUMMER';

export const GPA_GRADES = ['AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD', 'FF', 'NA'] as const;
export const NON_GPA_GRADES = ['W', 'S', 'U', 'EX', 'I'] as const;
export type LetterGrade = (typeof GPA_GRADES)[number] | (typeof NON_GPA_GRADES)[number];

export const SEASON_LABELS: Record<Season, string> = {
  FALL: 'Güz',
  SPRING: 'Bahar',
  SUMMER: 'Yaz',
};

export interface Grade {
  id: number;
  courseCode: string;
  courseName: string;
  ects: number;
  grade: LetterGrade | null;
}

export interface Term {
  id: number;
  academicYear: number;
  season: Season;
  label: string;
  gpa: number | null;
  countedEcts: number;
  grades: Grade[];
}

export interface GpaSummary {
  cumulativeGpa: number | null;
  countedEcts: number;
  terms: {
    termId: number;
    label: string;
    termGpa: number | null;
    termEcts: number;
    cumulativeGpa: number | null;
  }[];
}

export interface SimulatedCourse {
  courseCode: string;
  ects: number;
  grade: LetterGrade;
}

export interface SimulationResult {
  currentGpa: number | null;
  currentEcts: number;
  simulatedGpa: number | null;
  simulatedEcts: number;
  difference: number | null;
}

export interface GradeInput {
  courseCode: string;
  courseName: string;
  ects: number;
  grade: LetterGrade | null;
}

/** 3.5 → "3.50", null → "—" */
export function formatGpa(value: number | null | undefined): string {
  return value == null ? '—' : value.toFixed(2);
}

/** 0.12 → "+0.12", -0.3 → "−0.30" */
export function formatDiff(value: number | null | undefined): string {
  if (value == null) return '';
  if (value > 0) return `+${value.toFixed(2)}`;
  if (value < 0) return `−${Math.abs(value).toFixed(2)}`;
  return '±0.00';
}
