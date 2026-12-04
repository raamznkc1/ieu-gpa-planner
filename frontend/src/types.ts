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

export interface SemesterGpa {
  semester: number;
  label: string;
  termGpa: number | null;
  termEcts: number;
  cumulativeGpa: number | null;
}

export interface GpaSummary {
  cumulativeGpa: number | null;
  countedEcts: number;
  terms: SemesterGpa[];
}

// --- Müfredat ve plan ---

export type CourseType = 'COMPULSORY' | 'ELECTIVE' | 'POOL';
export type PlanStatus = 'TAKEN' | 'IN_PROGRESS' | 'NOT_TAKEN';

export const STATUS_LABELS: Record<PlanStatus, string> = {
  TAKEN: 'Aldım',
  IN_PROGRESS: 'Alıyorum',
  NOT_TAKEN: 'Almadım',
};

export interface ProgramSummary {
  code: string;
  label: string;
  firstYear: number;
  lastYear: number | null;
  totalEcts: number;
}

export interface DepartmentSummary {
  code: string;
  name: string;
  nameEn: string;
  curricula: ProgramSummary[];
}

export interface CurriculumCourse {
  semester: number;
  code: string;
  name: string;
  ects: number;
  type: CourseType;
  poolKey: string | null;
}

export interface CurriculumPool {
  key: string;
  name: string;
  courses: { code: string; name: string; ects: number }[];
}

export interface CurriculumDetail {
  departmentCode: string;
  departmentName: string;
  curriculum: ProgramSummary;
  courses: CurriculumCourse[];
  pools: CurriculumPool[];
}

export interface PlanCourse {
  id: number;
  semester: number;
  /** Müfredattaki satırın kodu (ör. "ELEC 001"); ekstra derste null. */
  slotCode: string | null;
  slotType: CourseType | null;
  poolKey: string | null;
  courseCode: string;
  courseName: string;
  ects: number;
  status: PlanStatus;
  grade: LetterGrade | null;
  /** Müfredattan geldi: silinemez. */
  curriculumRow: boolean;
  /** Kod/ad/AKTS değiştirilebilir (seçmeli/GEC yeri ya da ekstra ders). */
  editable: boolean;
}

export interface Plan {
  departmentCode: string;
  departmentName: string;
  curriculumCode: string;
  curriculumLabel: string;
  courses: PlanCourse[];
}

export interface PlanCourseUpdate {
  status: PlanStatus;
  grade?: LetterGrade | null;
  courseCode?: string;
  courseName?: string;
  ects?: number;
}

export interface PlanCourseInput {
  semester: number;
  courseCode: string;
  courseName: string;
  ects: number;
  status?: PlanStatus;
  grade?: LetterGrade | null;
}

/** Plan dersleri dönemlere göre; 1–8 her zaman vardır, ek dönemler (9+) yalnızca dersi varsa. */
export function groupBySemester(courses: PlanCourse[]): { semester: number; courses: PlanCourse[] }[] {
  const last = Math.max(8, ...courses.map((c) => c.semester));
  return Array.from({ length: last }, (_, i) => i + 1).map((semester) => ({
    semester,
    courses: courses.filter((c) => c.semester === semester),
  }));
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
