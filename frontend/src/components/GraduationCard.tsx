import { formatPercent, t } from '../i18n';
import type { ReactNode } from 'react';
import { estimateGraduation, inProgress, requiredEcts } from '../academic';
import { usePlanData } from '../planData';
import { graduationProgress, type Plan } from '../types';
import { RouteLink } from './RouteLink';


/** Mezuniyet ilerlemesi: AKTS çubuğu, kalan ve tahmini mezuniyet. */
export function GraduationCard({ plan, showLink = true }: { plan: Plan; showLink?: boolean }) {
  const { summary } = usePlanData();
  const required = requiredEcts(plan, summary);
  const completed = summary?.completedEcts ?? 0;
  const current = inProgress(plan);
  const progress = graduationProgress(completed, current.ects, required);
  const estimate = estimateGraduation(plan, summary);
  const row = (dot: string, label: string, value: ReactNode) => (
    <div className="flex items-center gap-2 text-sm">
      <span aria-hidden="true" className={`size-2.5 rounded-full ${dot}`} />
      <span className="muted">{label}</span>
      <span className="ml-auto font-semibold tabular-nums">{value}</span>
    </div>
  );
  return (
    <section className="card flex flex-col gap-3" aria-labelledby="grad-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="grad-title" className="text-lg font-bold tracking-tight">
          {t('Mezuniyet ilerlemesi')}
        </h2>
        <span className="text-2xl font-extrabold tabular-nums">{formatPercent(progress.completedPercent)}</span>
      </div>
      <div
        className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
        role="img"
        aria-label={t('{done} / {total} AKTS tamamlandı, {current} AKTS bu dönem alınıyor', {
          done: completed,
          total: required,
          current: current.ects,
        })}
      >
        <div className="rounded-full bg-orange-600" style={{ width: `${progress.completedPercent}%` }} />
        {progress.inProgressPercent > 0 && (
          <div className="rounded-full bg-orange-300 dark:bg-orange-300/60" style={{ width: `${progress.inProgressPercent}%` }} />
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        {row('bg-orange-600', t('Tamamlanan'), t('{n} AKTS', { n: completed }))}
        {row('bg-orange-300 dark:bg-orange-300/60', t('Bu dönem alınan'), t('{n} AKTS', { n: current.ects }))}
        {row('bg-slate-200 dark:bg-slate-700', t('Kalan'), t('{n} AKTS', { n: Math.max(0, required - completed - current.ects) }))}
      </div>
      <div className="mt-1 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
        <span className="muted text-sm">{t('Tahmini mezuniyet')}</span>
        <strong className="text-slate-900 dark:text-white">{estimate.label}</strong>
      </div>
      {showLink && (
        <RouteLink route="graduation" className="btn-link mt-auto self-start text-sm">
          {t('Eksik derslerini gör')} →
        </RouteLink>
      )}
    </section>
  );
}
