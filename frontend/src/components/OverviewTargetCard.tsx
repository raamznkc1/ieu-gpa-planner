import type { ReactNode } from 'react';
import { t, tn } from '../i18n';
import { projectTerm, useTermPicks } from '../termPicks';
import { termRequirement, useSavedTarget } from '../target';
import { formatGpa, type Plan } from '../types';
import { Icon } from './icons';
import { RouteLink } from './RouteLink';

const strong = (text: string) => <strong className="text-orange-700 tabular-nums dark:text-orange-400">{text}</strong>;

/**
 * Genel Bakış'ın hedef kartı: bu dönem gereken ortalama ve "Bu dönem aldıkların" seçimleriyle çıkan DNO.
 * Hedef yoksa "Hedef belirle" butonu.
 */
export function OverviewTargetCard({ plan }: { plan: Plan }) {
  const target = useSavedTarget();
  const { picks } = useTermPicks(plan);
  const shell =
    'flex flex-col gap-2.5 rounded-2xl border border-orange-200 bg-orange-50/70 p-5 dark:border-orange-500/30 dark:bg-orange-500/[0.07]';
  const heading = (text: string) => (
    <h2 id="overview-target-title" className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <Icon name="target" className="size-5 text-orange-600 dark:text-orange-400" />
      {text}
    </h2>
  );

  if (target == null) {
    return (
      <section className={shell} aria-labelledby="overview-target-title">
        {heading(t('Hedef GNO'))}
        <p className="muted text-sm">{t("Ulaşmak istediğin GNO'yu yaz; bu dönem hangi ortalamayı yapman gerektiğini gör.")}</p>
        <RouteLink route="target" className="btn btn-primary self-start">
          {t('Hedef belirle')} <Icon name="arrowRight" className="size-4" />
        </RouteLink>
      </section>
    );
  }

  const need = termRequirement(plan, target);
  const dno = projectTerm(plan, picks)?.termGpa ?? null;
  let text: ReactNode;
  let percent: number | null = null;
  let met = false;
  if (need == null || dno == null) {
    text = t('Bu dönem aldığın ders yok; mezuniyete kadar gereken ortalamayı Hedef GNO sayfasında gör.');
  } else if (need.kind === 'needed') {
    met = dno >= need.average;
    percent = Math.min(100, (dno / need.average) * 100);
    text = tn('Bu dönem en az {average} ortalama yapman gerekiyor. Şu anki seçimlerinle {dno} çıkıyor.', {
      average: strong(formatGpa(need.average)),
      dno: strong(formatGpa(dno)),
    });
  } else if (need.kind === 'secured') {
    met = true;
    percent = 100;
    text = tn("Hedefin güvende: hangi notu alırsan al GNO'n {target} altına düşmez.", { target: strong(formatGpa(target)) });
  } else {
    percent = (dno / 4) * 100;
    text = tn("Hepsi AA olsa bile bu dönem sonunda GNO'n en fazla {best} olur; hedefine sonraki dönemlerde yaklaşırsın.", {
      best: strong(formatGpa(need.best)),
    });
  }

  return (
    <section className={shell} aria-labelledby="overview-target-title">
      {heading(t('Hedef GNO: {gpa}', { gpa: formatGpa(target) }))}
      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{text}</p>
      {percent != null && (
        <div
          className="h-2 overflow-hidden rounded-full bg-orange-100 dark:bg-slate-800"
          role="progressbar"
          aria-label={t('Seçimlerin hedefe ne kadar yakın')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
        >
          <div
            className={`h-full rounded-full ${met ? 'bg-emerald-500' : 'bg-orange-500'}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </section>
  );
}
