// Hedef GNO sayfasının hesapları; not katsayıları ve GNO kuralı target.ts ile termPicks.ts'ten gelir.
import { ECTS_PER_TERM, gradedTerms, inProgress } from './academic';
import { t } from './i18n';
import { GRADE_POINTS, gpaOf, gpaTotals, graduationBase, latestGraded, requirement, termRequirement } from './target';
import { currentCourses, projectTerm, type PickGrade, type TermPicks } from './termPicks';
import type { GpaSummary, LetterGrade, Plan, PlanCourse, SemesterGpa } from './types';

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

/**
 * Mezuniyete kadar dönem dönem: her dönem tutulması gereken ortalama (termGpa) ve onunla dönem sonu GNO
 * (cumulativeGpa). İlk dönem şu an alınan derslerdir, sonrası dönem başına {@link ECTS_PER_TERM} AKTS.
 * Hedef yetmiyorsa her dönem 4,00 ile gösterilir; hedef güvendeyse ya da mezuniyet tamamsa boş.
 */
export function targetTrajectory(plan: Plan, summary: GpaSummary | null, target: number): SemesterGpa[] {
  const rest = graduationBase(plan, summary);
  if (!rest) return [];
  const need = requirement(rest.base, rest.remaining, target);
  if (need.kind === 'secured') return [];
  const average = need.kind === 'needed' ? need.average : 4;
  const ongoing = currentCourses(plan).reduce((sum, c) => sum + c.ects, 0);
  let semester = inProgress(plan).semester ?? (gradedTerms(summary).at(-1)?.semester ?? 0) + 1;
  let remaining = rest.remaining;
  let { points, ects } = rest.base;
  const terms: SemesterGpa[] = [];
  while (remaining > 0) {
    const size = Math.min(remaining, terms.length === 0 && ongoing > 0 ? ongoing : ECTS_PER_TERM);
    points += average * size;
    ects += size;
    remaining -= size;
    terms.push({ semester: semester++, label: '', termGpa: average, termEcts: size, cumulativeGpa: gpaOf({ points, ects }) });
  }
  return terms;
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
