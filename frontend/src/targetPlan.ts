// Hedef GNO sayfasının hesapları; not katsayıları ve GNO kuralı target.ts ile termPicks.ts'ten gelir.
import { ECTS_PER_TERM } from './academic';
import { t } from './i18n';
import { GRADE_POINTS, gpaOf, gpaTotals, graduationBase, latestGraded, requirement, termRequirement } from './target';
import { currentCourses, projectTerm, type PickGrade, type TermPicks } from './termPicks';
import { buildTerms, type SimCourse } from './simulation';
import { MAX_SEMESTER, type GpaSummary, type LetterGrade, type Plan, type PlanCourse } from './types';

/** Geçer notlar, düşükten yükseğe. */
const LADDER = ['DD', 'DC', 'CC', 'CB', 'BB', 'BA', 'AA'] as const satisfies readonly LetterGrade[];

/**
 * Bu dönemin dersleri için hedefe ulaştıran en az zahmetli dağılım: notlar dengelidir (en fazla iki komşu
 * harf), yüksek not önce büyük AKTS'li derslere verilir. Ulaşılamıyorsa hepsi AA. Ders yoksa boş.
 */
export function suggestGrades(plan: Plan, target: number): TermPicks {
  const need = termRequirement(plan, target);
  if (!need) return {};
  const courses = [...currentCourses(plan)].sort((a, b) => b.ects - a.ects);
  const all = (grade: PickGrade) => uniformGrades(plan, grade);
  if (need.kind === 'unreachable') return all('AA');
  if (need.kind === 'secured') return all('DD');
  const upper = LADDER.findIndex((g) => g === need.letter);
  const picks = all(LADDER[Math.max(0, upper - 1)]);
  for (const c of courses) {
    if (projectTerm(plan, picks)!.gpa! >= target - 1e-9) break;
    picks[c.courseCode] = LADDER[upper];
  }
  return picks;
}

/** Bu dönemin bütün derslerine aynı not. */
export function uniformGrades(plan: Plan, grade: PickGrade): TermPicks {
  return Object.fromEntries(currentCourses(plan).map((c) => [c.courseCode, grade]));
}

/** Gereken ortalamanın gerçekçi karşılığı: "derslerin çoğu AA, bir kısmı BA". */
export function gradeMix(average: number): string {
  const upper = Math.max(0, LADDER.findIndex((g) => GRADE_POINTS[g]! >= average - 1e-9));
  const high = LADDER[upper];
  const low = LADDER[Math.max(0, upper - 1)];
  const span = GRADE_POINTS[high]! - GRADE_POINTS[low]!;
  const share = span ? (average - GRADE_POINTS[low]!) / span : 1;
  if (share >= 0.99) return t('derslerin hepsi {grade}', { grade: high });
  if (share > 0.5) return t('derslerin çoğu {high}, bir kısmı {low}', { high, low });
  if (share === 0.5) return t('derslerin yarısı {high}, yarısı {low}', { high, low });
  return t('derslerin çoğu {low}, bir kısmı {high}', { high, low });
}

/** Her dersten AA ile ulaşılabilecek en yüksek GNO: dönem sonunda ve mezuniyette (hesaplanamıyorsa null). */
export function bestGpas(plan: Plan, summary: GpaSummary | null): { term: number | null; graduation: number | null } {
  const rest = graduationBase(plan, summary);
  return {
    term: projectTerm(plan, uniformGrades(plan, 'AA'))?.gpa ?? null,
    graduation:
      rest && gpaOf({ points: rest.base.points + GRADE_POINTS.AA! * rest.remaining, ects: rest.base.ects + rest.remaining }),
  };
}

export interface RoadmapTerm {
  semester: number;
  /** Dönemin AKTS'si (müfredattaki gerçek dersler; staj hariç). */
  ects: number;
  /** O dönem tutulması gereken ortalama. */
  average: number;
  /** Onu tutturursan dönem sonunda GNO. */
  cumulativeGpa: number | null;
  /** Dönemin dersleri ve ortalamayı tutturan örnek notlar (müfredatta ders yoksa boş: ek dönem). */
  courses: { courseCode: string; ects: number; grade: LetterGrade }[];
}

/**
 * Ortalamayı tutturan örnek not dağılımı: notlar dengeli (iki komşu harf), yüksek not önce büyük AKTS'li derslere.
 * Sıra girdiyle aynı. Ortalama 4'ü aşıyorsa hepsi AA.
 */
export function gradePlan(ects: number[], average: number): LetterGrade[] {
  if (ects.length === 0) return [];
  const upper = Math.max(0, LADDER.findIndex((g) => GRADE_POINTS[g]! >= average - 1e-9));
  const high = LADDER[upper === -1 ? LADDER.length - 1 : upper];
  const low = LADDER[Math.max(0, upper - 1)];
  const grades = ects.map(() => low as LetterGrade);
  const total = ects.reduce((sum, e) => sum + e, 0);
  let points = GRADE_POINTS[low]! * total;
  const order = ects.map((_, i) => i).sort((i, j) => ects[j] - ects[i] || i - j);
  for (const i of order) {
    if (points / total >= average - 1e-9) break;
    grades[i] = high;
    points += (GRADE_POINTS[high]! - GRADE_POINTS[low]!) * ects[i];
  }
  return grades;
}

/** [AA, AA, BA] → "2 AA + 1 BA" için sayımlar, yüksekten düşüğe. */
export function countGrades(grades: LetterGrade[]): { grade: LetterGrade; count: number }[] {
  return [...LADDER].reverse().flatMap((g) => {
    const count = grades.filter((x) => x === g).length;
    return count ? [{ grade: g, count }] : [];
  });
}

/**
 * Mezuniyete kadar dönem dönem yol haritası: müfredattaki gerçek dönem AKTS'leriyle (staj hariç) her dönem
 * tutulması gereken ortalama ve onunla dönem sonu GNO. Müfredatta kalan dersler bittiği hâlde AKTS eksikse
 * {@link ECTS_PER_TERM} AKTS'lik ek dönemler eklenir. Hedef güvendeyse ya da mezuniyet tamamsa boş.
 */
export function targetRoadmap(plan: Plan, summary: GpaSummary | null, target: number): RoadmapTerm[] {
  const rest = graduationBase(plan, summary);
  if (!rest) return [];
  const need = requirement(rest.base, rest.remaining, target);
  if (need.kind === 'secured') return [];
  const average = need.kind === 'needed' ? need.average : 4;
  const planned = buildTerms(plan).map((term) => ({
    semester: term.semester,
    courses: term.courses.filter((c) => c.graded),
  }));
  let remaining = rest.remaining;
  let { points, ects } = rest.base;
  const out: RoadmapTerm[] = [];
  const push = (semester: number, size: number, courses: SimCourse[]) => {
    points += average * size;
    ects += size;
    remaining -= size;
    const grades = gradePlan(courses.map((c) => c.ects), average);
    out.push({
      semester,
      ects: size,
      average,
      cumulativeGpa: gpaOf({ points, ects }),
      courses: courses.map((c, i) => ({ courseCode: c.courseCode, ects: c.ects, grade: grades[i] })),
    });
  };
  for (const term of planned) {
    const size = term.courses.reduce((sum, c) => sum + c.ects, 0);
    if (remaining <= 0) break;
    if (size > 0) push(term.semester, Math.min(remaining, size), term.courses);
  }
  let semester = (out.at(-1)?.semester ?? planned.at(-1)?.semester ?? 0) + 1;
  while (remaining > 0 && semester <= MAX_SEMESTER) push(semester++, Math.min(remaining, ECTS_PER_TERM), []);
  return out;
}

export type MilestoneStatus =
  | { kind: 'done' }
  | { kind: 'at'; semester: number }
  | { kind: 'never' };

/** Onur (3,00) ve yüksek onur (3,50) sınırının yol haritasında hangi dönem sonunda geçileceği. */
export function roadmapMilestones(
  current: number | null | undefined,
  roadmap: RoadmapTerm[],
): { threshold: number; status: MilestoneStatus }[] {
  return [3, 3.5].map((threshold) => {
    if (current != null && current >= threshold) return { threshold, status: { kind: 'done' } as MilestoneStatus };
    const hit = roadmap.find((r) => r.cumulativeGpa != null && r.cumulativeGpa >= threshold - 1e-9);
    return { threshold, status: hit ? { kind: 'at', semester: hit.semester } : { kind: 'never' } } as {
      threshold: number;
      status: MilestoneStatus;
    };
  });
}

/** Tekrar alınıp yükseltilebilecek notlar. */
const RETAKABLE: ReadonlySet<LetterGrade> = new Set<LetterGrade>(['DD', 'DC', 'FD', 'FF', 'NA']);

export interface RetakeGain {
  course: PlanCourse;
  /** BB'ye çekilirse GNO'daki artış. */
  gain: number;
}

/** Düşük notlu dersler BB ile tekrar alınırsa GNO ne kadar artar (büyükten küçüğe). Şu an alınanlar hariç. */
export function retakeGains(plan: Plan): RetakeGain[] {
  const total = gpaTotals(plan.courses);
  const ongoing = new Set(currentCourses(plan).map((c) => c.courseCode));
  const added = (c: PlanCourse) => (GRADE_POINTS.BB! - GRADE_POINTS[c.grade!]!) * c.ects;
  return latestGraded(plan.courses)
    .filter((c) => RETAKABLE.has(c.grade!) && !ongoing.has(c.courseCode))
    .sort((a, b) => added(b) - added(a))
    .map((course) => ({
      course,
      gain: Math.round((gpaOf({ points: total.points + added(course), ects: total.ects })! - gpaOf(total)!) * 100) / 100,
    }));
}
