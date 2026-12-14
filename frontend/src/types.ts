// Backend'in döndürdüğü veri tipleri
import { formatDecimal, t, termName } from './i18n';

export const GPA_GRADES = ['AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD', 'FF', 'NA'] as const;
export const NON_GPA_GRADES = ['W', 'S', 'U', 'EX', 'I'] as const;
export type LetterGrade = (typeof GPA_GRADES)[number] | (typeof NON_GPA_GRADES)[number];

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
  /** Geçilen derslerin AKTS'si (her dersin en son alınışı; AA–DD, S, EX). */
  completedEcts: number;
  /** Mezuniyet için gereken AKTS: müfredatın resmi toplamı (plan yoksa 0). */
  requiredEcts: number;
  /** Müfredatın dönem sayısı (plan yoksa 0). */
  termCount: number;
  terms: SemesterGpa[];
}

export interface GraduationProgress {
  /** Tamamlanan kısmın yüzdesi (0–100). */
  completedPercent: number;
  /** Şu an alınan derslerin ekleyeceği yüzde (tamamlananın üstüne, 100'ü aşmaz). */
  inProgressPercent: number;
  /** Mezuniyete kalan AKTS. */
  remainingEcts: number;
}

/** Mezuniyet ilerleme çubuğu için yüzdeler. */
export function graduationProgress(completed: number, inProgress: number, required: number): GraduationProgress {
  if (required <= 0) return { completedPercent: 100, inProgressPercent: 0, remainingEcts: 0 };
  const pct = (ects: number) => Math.min(100, Math.max(0, (ects / required) * 100));
  const completedPercent = pct(completed);
  return {
    completedPercent,
    inProgressPercent: Math.min(100 - completedPercent, pct(inProgress)),
    remainingEcts: Math.max(0, required - completed),
  };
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
  /** Giriş yılı aralığı. */
  label: string;
  /** Alanlı programlarda alanın Türkçe ve İngilizce adı. */
  area?: string | null;
  areaEn?: string | null;
  firstYear: number;
  lastYear: number | null;
  totalEcts: number;
  /** false: doğrulanamadı, "yakında". */
  available?: boolean;
  /** Resmi sayfada yazan toplam, ders tablosunun toplamıyla (totalEcts) tutmuyorsa. */
  statedTotalEcts?: number | null;
}

export interface DepartmentSummary {
  code: string;
  name: string;
  nameEn: string;
  level: 'LISANS' | 'ON_LISANS';
  faculty: string;
  facultyEn: string;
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
  /** false: staj; yalnızca S/U, ortalamaya girmez. */
  graded?: boolean;
  /** Satırdaki veri elle mi girildi, transkriptten mi geldi? */
  source?: 'MANUAL' | 'TRANSCRIPT';
}

/** Müfredat ya da alan değişirse plana ne olacağı. */
export interface SwitchPreview {
  /** Bölüm değişiyor: her şey silinir. */
  reset: boolean;
  /** Durumu ve notu yeni yerine taşınacak ders sayısı. */
  carried: number;
  /** Ek ders olarak kalacak derslerin kodları. */
  extra: string[];
}

export interface Plan {
  departmentCode: string;
  departmentName: string;
  curriculumCode: string;
  curriculumLabel: string;
  curriculumArea?: string | null;
  curriculumAreaEn?: string | null;
  /** 1. dönemin başladığı akademik yıl (ör. 2023 → 2023-24 Güz); bilinmiyorsa null. */
  startYear: number | null;
  courses: PlanCourse[];
}

/**
 * Plan dönemi → akademik dönem: tek dönemler Güz, çiftler Bahar.
 * startYear 2023 ise 1 → "2023-24 Güz", 2 → "2023-24 Bahar", 3 → "2024-25 Güz". Yıl bilinmiyorsa null.
 */
export function semesterTermLabel(semester: number, startYear: number | null | undefined): string | null {
  if (startYear == null) return null;
  const year = startYear + Math.floor((semester - 1) / 2);
  return termName(`${year}-${String((year + 1) % 100).padStart(2, '0')}`, semester % 2 === 1 ? 'Güz' : 'Bahar');
}

export interface PlanCourseUpdate {
  status: PlanStatus;
  grade?: LetterGrade | null;
  /** "Bu ders S/U ile notlanıyor" seçimi; gönderilmezse aynen kalır. */
  passFail?: boolean;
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

/** Aranabilir bir ders (müfredattaki zorunlu dersler ve havuz dersleri). */
export interface CatalogCourse {
  code: string;
  name: string;
  ects: number;
}

const PLACEHOLDER = /^(ELEC|TMD|POOL) \d+$/;

/** Müfredattaki gerçek dersler + tüm havuz dersleri, koda göre tekil. Yer tutucular (ELEC 001 ...) hariç. */
export function curriculumCatalog(detail: CurriculumDetail): CatalogCourse[] {
  const byCode = new Map<string, CatalogCourse>();
  for (const c of detail.courses) {
    if (!PLACEHOLDER.test(c.code)) byCode.set(c.code, { code: c.code, name: c.name, ects: c.ects });
  }
  for (const pool of detail.pools) {
    for (const c of pool.courses) if (!byCode.has(c.code)) byCode.set(c.code, c);
  }
  return [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code, 'tr', { numeric: true }));
}

/** "Tekrar al" düğmesinin çıktığı notlar: kalınan dersler ve not yükseltmek için DD, DC. */
/** Notsuz (S/U) olmayan, yani ortalamayı etkileyebilen ders. */
export const isGraded = (c: { graded?: boolean }): boolean => c.graded !== false;

export const RETAKE_GRADES: readonly LetterGrade[] = ['FF', 'FD', 'NA', 'W', 'DD', 'DC'];

/** Planın son dönemi (ek dönemlerle birlikte). */
export const MAX_SEMESTER = 12;

/** Seçmeli/GEC yerleri için: havuz anahtarı → havuz adı ve dersleri; yer kodu → müfredattaki hâli. */
export interface SlotData {
  pools: Map<string, { name: string; courses: CatalogCourse[] }>;
  slots: Map<string, CatalogCourse>;
}

export function slotData(detail: CurriculumDetail): SlotData {
  const pools = new Map(detail.pools.map((p) => [p.key, { name: p.name, courses: p.courses }] as const));
  const slots = new Map(
    detail.courses
      .filter((c) => c.type !== 'COMPULSORY')
      .map((c) => [c.code, { code: c.code, name: c.name, ects: c.ects }] as const),
  );
  return { pools, slots };
}

/**
 * Satırlara kısa notlar (anahtar: satır id'si):
 * - "Almadım" duran ders başka dönemde alındıysa/alınıyorsa: "3. dönemde alındı"
 * - "Aldım" ders sonraki bir dönemde tekrar alındıysa: "3. dönemde tekrar alındı"
 */
export function courseNotes(courses: PlanCourse[]): Map<number, string> {
  const notes = new Map<number, string>();
  for (const c of courses) {
    if (c.status === 'IN_PROGRESS') continue;
    const latest = courses
      .filter(
        (o) =>
          o.id !== c.id &&
          o.courseCode === c.courseCode &&
          o.status !== 'NOT_TAKEN' &&
          (c.status === 'NOT_TAKEN' || o.semester > c.semester),
      )
      .sort((a, b) => b.semester - a.semester)[0];
    if (!latest) continue;
    const n = latest.semester;
    const retake = c.status === 'TAKEN';
    notes.set(
      c.id,
      latest.status === 'TAKEN'
        ? retake
          ? t('{n}. dönemde tekrar alındı', { n })
          : t('{n}. dönemde alındı', { n })
        : retake
          ? t('{n}. dönemde tekrar alınıyor', { n })
          : t('{n}. dönemde alınıyor', { n }),
    );
  }
  return notes;
}

/**
 * Plan dersleri dönemlere göre; müfredatın dönemleri (satırlardan) her zaman vardır, ek dönemler dersi varsa ya da
 * {@code minLast} ile istendiyse.
 */
export function groupBySemester(courses: PlanCourse[], minLast = 0): { semester: number; courses: PlanCourse[] }[] {
  const last = Math.max(minLast, ...courses.map((c) => c.semester));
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
  /** Çok dönemli istekte her dönemin DNO'su ve dönem sonu GNO'su. */
  terms?: SimulatedTermResult[] | null;
}

/** Çok dönemli simülasyonda bir dönemin dersleri; notu boş (null) ders hesaba girmez. */
export interface SimulatedTermInput {
  semester: number;
  courses: { courseCode: string; ects: number; grade: LetterGrade | null }[];
}

export interface SimulatedTermResult {
  semester: number;
  termGpa: number | null;
  termEcts: number;
  cumulativeGpa: number | null;
}

/** Türkçede ondalık virgülüyle: 3.5 → "3,50" (İngilizcede "3.50"), null → "—" */
export function formatGpa(value: number | null | undefined): string {
  return value == null ? '—' : formatDecimal(value, 2);
}

/** 0.12 → "+0,12", -0.3 → "−0,30" */
export function formatDiff(value: number | null | undefined): string {
  if (value == null) return '';
  if (value > 0) return `+${formatGpa(value)}`;
  if (value < 0) return `−${formatGpa(Math.abs(value))}`;
  return `±${formatGpa(0)}`;
}

/** Not rozeti renkleri. */
export type Tone = 'green' | 'yellow' | 'orange' | 'red' | 'gray';

/** AA–BB yeşil, CB–DC sarı, DD turuncu, FD/FF/NA kırmızı; ortalamaya girmeyen notlar (W, S, U, EX, I) gri. */
export function gradeTone(grade: LetterGrade): Tone {
  switch (grade) {
    case 'AA':
    case 'BA':
    case 'BB':
      return 'green';
    case 'CB':
    case 'CC':
    case 'DC':
      return 'yellow';
    case 'DD':
      return 'orange';
    case 'FD':
    case 'FF':
    case 'NA':
      return 'red';
    default:
      return 'gray';
  }
}

/** Ortalama (DNO/GNO) için aynı ölçek: 3.00+ yeşil, 2.00+ sarı, 1.00+ turuncu, altı kırmızı. */
export function gpaTone(gpa: number | null | undefined): Tone {
  if (gpa == null) return 'gray';
  if (gpa >= 3) return 'green';
  if (gpa >= 2) return 'yellow';
  if (gpa >= 1) return 'orange';
  return 'red';
}

/** Transkript önizlemesinde bir dersin plandaki yeri. */
export type ImportKind = 'COMPULSORY' | 'LANGUAGE' | 'POOL' | 'RETAKE' | 'EXTRA';

export interface ImportPlacement {
  /** Transkriptteki kod ("Y. Ders Kod" yüzünden courseCode'dan farklı olabilir). */
  sourceCode: string;
  semester: number;
  courseCode: string;
  courseName: string;
  ects: number;
  status: PlanStatus;
  grade: LetterGrade | null;
  kind: ImportKind;
  slotCode: string | null;
  poolName: string | null;
  /** Satır başka bir dönemden taşınıyorsa eski dönemi. */
  fromSemester: number | null;
  /** Üzerine yazılacak satırın önceki hâli. */
  overwrite: { status: PlanStatus; grade: LetterGrade | null; courseCode: string } | null;
}

export interface ImportPreview {
  placements: ImportPlacement[];
  projectedGpa: number | null;
  projectedCompletedEcts: number;
  overwriteCount: number;
  warnings: string[];
}

/** Kayıtlı (adlı) simülasyon senaryosu; `data` simülasyon durumunun JSON metnidir. */
export interface SavedScenario {
  id: number | string;
  name: string;
  data: string;
  updatedAt: string;
}
