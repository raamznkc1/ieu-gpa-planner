import { estimateGraduation, inProgress, requiredEcts } from '../academic';
import { formatPercent, t } from '../i18n';
import { usePlanData } from '../planData';
import { graduationProgress, type Plan } from '../types';
import { DonutRing } from './DonutRing';

/** Genel Bakış'ın sağ sütunundaki mezuniyet halkası: tamamlanan, bu dönem alınan ve kalan AKTS. */
export function GraduationRingCard({ plan }: { plan: Plan }) {
  const { summary } = usePlanData();
  const required = requiredEcts(plan, summary);
  const completed = Math.min(required, summary?.completedEcts ?? 0);
  const taking = inProgress(plan).ects;
  const progress = graduationProgress(completed, taking, required);
  const takingShown = Math.round((progress.inProgressPercent / 100) * required);
  const left = Math.max(0, required - completed - takingShown);
  const estimate = estimateGraduation(plan, summary);
  const percent = formatPercent(progress.completedPercent);

  const legend = [
    { dot: 'bg-orange-600', text: t('{n} AKTS tamam', { n: completed }) },
    { dot: 'bg-orange-300 dark:bg-orange-400/60', text: t('{n} AKTS alınıyor', { n: takingShown }) },
    { dot: 'bg-slate-200 dark:bg-slate-700', text: t('{n} AKTS kaldı', { n: left }) },
  ];

  return (
    <section className="card flex items-center gap-5" aria-labelledby="graduation-ring-title">
      <DonutRing
        label={t('Mezuniyet: {percent} tamamlandı, {taking} AKTS alınıyor, {left} AKTS kaldı', {
          percent,
          taking: takingShown,
          left,
        })}
        segments={[
          { percent: progress.completedPercent, className: 'stroke-orange-600' },
          { percent: progress.inProgressPercent, className: 'stroke-orange-300 dark:stroke-orange-400/60' },
        ]}
      >
        <span className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white">
          {percent}
        </span>
      </DonutRing>
      <div className="min-w-0">
        <h2 id="graduation-ring-title" className="text-lg font-bold tracking-tight">
          {t('Mezuniyet')}
        </h2>
        <ul className="mt-1.5 flex flex-col gap-1 text-sm text-slate-700 tabular-nums dark:text-slate-300">
          {legend.map((item) => (
            <li key={item.dot} className="flex items-center gap-2">
              <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${item.dot}`} />
              {item.text}
            </li>
          ))}
        </ul>
        <p className="muted mt-1.5 text-sm">
          {estimate.done ? t('Mezuniyet için gereken AKTS tamam') : t('Tahmini: {term}', { term: estimate.label })}
        </p>
      </div>
    </section>
  );
}
