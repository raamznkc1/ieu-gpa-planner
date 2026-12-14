import { useState } from 'react';
import { t } from '../i18n';

/** Misafir: verilerini sekmeyi kapatmayı beklemeden sildirir. */
export function GuestDataDelete({ onDelete }: { onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <section className="card flex flex-col items-start gap-3" aria-labelledby="guest-delete-title">
      <div>
        <h2 id="guest-delete-title" className="text-lg font-bold">
          {t('Misafir verilerim')}
        </h2>
        <p className="muted text-sm">
          {t('Girdiğin notlar ve diğer misafir verileri en geç birkaç dakika içinde sunucudan silinir.')}
        </p>
      </div>
      {confirm ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm">{t('Misafir verilerin silinsin mi? Geri alınamaz.')}</span>
          <button type="button" className="btn-danger" onClick={onDelete}>
            {t('Evet, sil')}
          </button>
          <button type="button" className="btn" onClick={() => setConfirm(false)}>
            {t('Vazgeç')}
          </button>
        </div>
      ) : (
        <button type="button" className="btn-danger" onClick={() => setConfirm(true)}>
          {t('Misafir verilerimi şimdi sil')}
        </button>
      )}
    </section>
  );
}
