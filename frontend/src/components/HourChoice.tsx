import { t } from '../i18n';

/** "Gitmedim" sonrası: dersin kaç saati kaçırıldı? Varsayılan tamamı. */
export function HourChoice({
  total,
  busy,
  onPick,
  onCancel,
}: {
  total: number;
  busy: boolean;
  onPick: (hours: number) => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('Kaç saat gitmedin?')}>
      {Array.from({ length: total - 1 }, (_, i) => i + 1).map((hours) => (
        <button key={hours} type="button" className="btn min-h-11" disabled={busy} onClick={() => onPick(hours)}>
          {t('{n} saat', { n: hours })}
        </button>
      ))}
      <button type="button" autoFocus className="btn-primary min-h-11" disabled={busy} onClick={() => onPick(total)}>
        {t('Tamamı ({n} saat)', { n: total })}
      </button>
      <button type="button" className="btn-link" onClick={onCancel}>
        {t('Vazgeç')}
      </button>
    </div>
  );
}
