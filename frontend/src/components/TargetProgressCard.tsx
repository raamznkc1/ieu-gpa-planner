import { t } from '../i18n';
import { usePlanData } from '../planData';
import { useRoute } from '../routes';
import { useSavedTarget } from '../target';
import { formatGpa } from '../types';
import { Icon } from './icons';
import { RouteLink } from './RouteLink';

/**
 * Menünün altındaki hedef kartı: kayıtlı hedef GNO'ya kalan fark ve ilerleme çubuğu.
 * Hedef belirlenmemişse "Hedef belirle" kartı gösterilir. Lacivert menü zemini için renklendirilmiştir.
 */
export function TargetProgressCard({ onNavigate }: { onNavigate?: () => void }) {
  const target = useSavedTarget();
  const { summary } = usePlanData();
  // Hedef sayfasındayken buton aynı sayfaya götüreceği için gizlenir
  const onTargetPage = useRoute() === 'target';
  const current = summary?.cumulativeGpa ?? null;
  const button =
    'inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 transition hover:bg-orange-50';

  if (target == null) {
    return (
      <section className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10" aria-label={t('Hedef belirle')}>
        <p className="flex items-center gap-2 font-semibold text-white">
          <Icon name="target" className="size-4.5 text-orange-400" />
          {t('Hedef belirle')}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          {t("Ulaşmak istediğin GNO'yu yaz; ne kadar kaldığını burada gör.")}
        </p>
        {!onTargetPage && (
          <RouteLink route="target" className={`${button} mt-3`} onClick={onNavigate}>
            {t('Hedef belirle')} <Icon name="arrowRight" className="size-4" />
          </RouteLink>
        )}
      </section>
    );
  }

  const gap = current == null ? null : Math.max(0, Math.round((target - current) * 100) / 100);
  const reached = gap === 0;
  const percent = current == null || target === 0 ? 0 : Math.min(100, (current / target) * 100);
  const title = reached
    ? t('Hedefine ulaştın')
    : gap == null
      ? t('Hedef GNO: {gpa}', { gpa: formatGpa(target) })
      : t('Hedefine {gap} kaldı', { gap: formatGpa(gap) });

  return (
    <section className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10" aria-label={title}>
      <p className="flex items-center gap-2 font-semibold text-white">
        <Icon name={reached ? 'trophy' : 'target'} className="size-4.5 text-orange-400" />
        {title}
      </p>
      <p className="mt-1 text-xs text-slate-400 tabular-nums">
        {t('Hedef GNO: {gpa}', { gpa: formatGpa(target) })} · {t('Şu an: {gpa}', { gpa: formatGpa(current) })}
      </p>
      <div
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-label={t('Hedefe ilerleme')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
      >
        <div
          className={`h-full rounded-full ${reached ? 'bg-emerald-400' : 'bg-orange-500'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {!onTargetPage && (
        <RouteLink route="target" className={`${button} mt-3`} onClick={onNavigate}>
          {t('Planı gör')} <Icon name="arrowRight" className="size-4" />
        </RouteLink>
      )}
    </section>
  );
}
