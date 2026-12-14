// Genel Bakış ve Mezuniyet Takibi hesapları (saf fonksiyonlar; sunucudaki GNO özetini ve planı kullanır)
import { t, termName } from './i18n';
import {
  semesterTermLabel,
  type GpaSummary,
  type LetterGrade,
  type Plan,
  type PlanCourse,
  type SemesterGpa,
} from './types';

/** Mezuniyet için gereken AKTS: sunucudaki özet; henüz gelmediyse plandaki müfredat satırlarının toplamı. */
export function requiredEcts(plan: Plan, summary: GpaSummary | null): number {
  return summary?.requiredEcts || plan.courses.filter((c) => c.curriculumRow).reduce((sum, c) => sum + c.ects, 0);
}

/** Müfredatın dönem sayısı. */
export function termCount(plan: Plan, summary: GpaSummary | null): number {
  return summary?.termCount || Math.max(0, ...plan.courses.filter((c) => c.curriculumRow).map((c) => c.semester));
}

/** Müfredatın dönem başına ortalama AKTS'si (tahminlerde bir dönemde alınan yük). */
export function termLoad(plan: Plan, summary: GpaSummary | null): number {
  const terms = termCount(plan, summary);
  return (terms && Math.round(requiredEcts(plan, summary) / terms)) || 30;
}

const round2 = (v: number) => Math.round(v * 100) / 100;

/** Notu olan dönemler (DNO'su hesaplanmış). */
export function gradedTerms(summary: GpaSummary | null): SemesterGpa[] {
  return summary?.terms.filter((t) => t.termGpa != null) ?? [];
}

export interface GpaTrend {
  /** Bir önceki notlu dönemin sonundaki GNO. */
  previousGpa: number | null;
  /** Şu anki GNO − önceki dönem sonu GNO (iki ondalıkta); önceki dönem yoksa null. */
  delta: number | null;
  /** En son notlu dönem (DNO'su ve AKTS'si için). */
  latest: SemesterGpa | null;
}

export function gpaTrend(summary: GpaSummary | null): GpaTrend {
  const graded = gradedTerms(summary);
  const latest = graded.at(-1) ?? null;
  const previous = graded.at(-2) ?? null;
  const current = summary?.cumulativeGpa ?? null;
  const previousGpa = previous?.cumulativeGpa ?? null;
  return {
    latest,
    previousGpa,
    delta: current != null && previousGpa != null ? round2(round2(current) - round2(previousGpa)) : null,
  };
}

/** Şu an alınan ("Alıyorum") dersler: AKTS toplamı ve en geç dönemleri. */
export function inProgress(plan: Plan): { ects: number; semester: number | null } {
  const courses = plan.courses.filter((c) => c.status === 'IN_PROGRESS');
  return {
    ects: courses.reduce((sum, c) => sum + c.ects, 0),
    semester: courses.length ? Math.max(...courses.map((c) => c.semester)) : null,
  };
}

export interface TermCard {
  semester: number;
  /** "2023-24 Güz"; başlangıç yılı bilinmiyorsa null. */
  termLabel: string | null;
  /** DNO; notlu ders yoksa null. */
  gpa: number | null;
  /** Notlu dönemde ortalamaya giren AKTS, devam eden dönemde alınan AKTS. */
  ects: number;
  /** Notu yok ama "Alıyorum" dersi var. */
  ongoing: boolean;
  /** En yüksek DNO'lu dönem (en az iki notlu dönem varsa). */
  best: boolean;
}

/** Genel Bakış'taki dönem kartları: notlu ya da devam eden dönemler. */
export function termCards(plan: Plan, summary: GpaSummary | null): TermCard[] {
  const graded = gradedTerms(summary);
  const bestGpa = graded.length >= 2 ? Math.max(...graded.map((t) => t.termGpa!)) : null;
  const semesters = new Set<number>([
    ...graded.map((t) => t.semester),
    ...plan.courses.filter((c) => c.status === 'IN_PROGRESS').map((c) => c.semester),
  ]);
  return [...semesters]
    .sort((a, b) => a - b)
    .map((semester) => {
      const term = graded.find((t) => t.semester === semester);
      const ongoingEcts = plan.courses
        .filter((c) => c.semester === semester && c.status === 'IN_PROGRESS')
        .reduce((sum, c) => sum + c.ects, 0);
      const gpa = term?.termGpa ?? null;
      return {
        semester,
        termLabel: semesterTermLabel(semester, plan.startYear),
        gpa,
        ects: gpa != null ? term!.termEcts : ongoingEcts,
        ongoing: gpa == null,
        best: gpa != null && gpa === bestGpa && graded.filter((t) => t.termGpa === bestGpa).length === 1,
      };
    });
}

/** Plan dönemi → takvim dönemi: başlangıç 2023 ise 1 → "2023 Güz", 2 → "2024 Bahar". */
export function calendarTermLabel(semester: number, startYear: number | null | undefined): string | null {
  if (startYear == null) return null;
  const academicYear = startYear + Math.floor((semester - 1) / 2);
  return semester % 2 === 1 ? termName(academicYear, 'Güz') : termName(academicYear + 1, 'Bahar');
}

export interface GraduationEstimate {
  /** Gereken AKTS tamam. */
  done: boolean;
  /** Mezuniyetin beklendiği plan dönemi. */
  semester: number | null;
  /** "2028 Bahar" ya da (yıl bilinmiyorsa) "{n}. dönem sonu". */
  label: string;
  /** Şu an alınanlardan sonra kalan AKTS. */
  remainingAfterCurrent: number;
}

/**
 * Tahmini mezuniyet dönemi: bu dönem alınan dersler geçilirse kalan AKTS, her dönem {@link termLoad} AKTS
 * alınarak tamamlanır. Kaba bir tahmindir: ön koşullar ve dersin hangi dönemde açıldığı hesaba katılmaz.
 */
export function estimateGraduation(plan: Plan, summary: GpaSummary | null): GraduationEstimate {
  const required = requiredEcts(plan, summary);
  const completed = summary?.completedEcts ?? 0;
  const current = inProgress(plan);
  if (completed >= required) {
    return { done: true, semester: null, label: t('Tamamlandı'), remainingAfterCurrent: 0 };
  }
  const remainingAfterCurrent = Math.max(0, required - completed - current.ects);
  const lastGraded = gradedTerms(summary).at(-1)?.semester ?? 0;
  const base = current.semester ?? lastGraded;
  const semester = Math.max(1, base + Math.ceil(remainingAfterCurrent / termLoad(plan, summary)));
  return {
    done: false,
    semester,
    label: calendarTermLabel(semester, plan.startYear) ?? t('{n}. dönem sonu', { n: semester }),
    remainingAfterCurrent,
  };
}

// --- Mezuniyet takibi ---

const PASSING_GRADES: ReadonlySet<LetterGrade> = new Set<LetterGrade>(['AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'S', 'EX']);

export type RowState = 'done' | 'ongoing' | 'failed' | 'missing';

export interface CurriculumRowState {
  row: PlanCourse;
  state: RowState;
  /** En son notu (kaldıysa ya da çekildiyse göstermek için). */
  lastGrade: LetterGrade | null;
  /** Tekrar/devam başka bir dönemdeyse o dönem. */
  semester: number;
}

/**
 * Müfredat satırlarının durumu. Satır ve aynı kodlu tekrarları birlikte değerlendirilir:
 * en son notu geçer ise tamam; değilse alınıyorsa devam; notu geçmezse kaldı; hiç alınmadıysa eksik.
 */
export function curriculumRowStates(plan: Plan): CurriculumRowState[] {
  const byCode = new Map<string, PlanCourse[]>();
  for (const c of plan.courses) byCode.set(c.courseCode, [...(byCode.get(c.courseCode) ?? []), c]);
  return plan.courses
    .filter((c) => c.curriculumRow)
    .map((row) => {
      const attempts = [...(byCode.get(row.courseCode) ?? [row])].sort((a, b) => a.semester - b.semester);
      const graded = attempts.filter((c) => c.status === 'TAKEN' && c.grade != null);
      const last = graded.at(-1) ?? null;
      const ongoing = attempts.find((c) => c.status === 'IN_PROGRESS' && (!last || c.semester >= last.semester));
      const lastGrade = last?.grade ?? null;
      if (lastGrade && PASSING_GRADES.has(lastGrade)) return { row, state: 'done', lastGrade, semester: last!.semester };
      if (ongoing) return { row, state: 'ongoing', lastGrade, semester: ongoing.semester };
      return { row, state: lastGrade ? 'failed' : 'missing', lastGrade, semester: row.semester };
    });
}
