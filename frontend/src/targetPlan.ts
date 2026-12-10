// Hedef GNO sayfasının hesapları; not katsayıları ve GNO kuralı target.ts ile termPicks.ts'ten gelir.
import { t } from './i18n';
import { GRADE_POINTS } from './target';
import type { LetterGrade } from './types';

/** Geçer notlar, düşükten yükseğe. */
const LADDER = ['DD', 'DC', 'CC', 'CB', 'BB', 'BA', 'AA'] as const satisfies readonly LetterGrade[];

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
