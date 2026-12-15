import { t } from '../i18n';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, type FeedbackItem, type FeedbackType } from '../api';
import { confirmDialog } from './ConfirmDialog';
import { FeedbackTypeLabel } from './FeedbackDialog';
import { Icon } from './icons';


const TYPE_CLASSES: Record<FeedbackType, string> = {
  SUGGESTION: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  BUG: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300',
  OTHER: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
};

const dateFormat = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });

/** Bildirim e-postasındaki eski biçim bağlantı: `/?yonetim=1` (yönetici sayfası artık `/yonetim`). */
export function readAdminLink(search: string): boolean {
  return new URLSearchParams(search).get('yonetim') === '1';
}

type Load = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; items: FeedbackItem[] };

/** Yönetici sayfası: gelen geri bildirimler. Erişimi sunucu denetler (ADMIN_EMAILS). */
export function AdminFeedback() {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [filter, setFilter] = useState<FeedbackType | 'ALL'>('ALL');
  const [actionError, setActionError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setLoad({ state: 'ready', items: await api.adminFeedback() });
    } catch (err) {
      setLoad({
        state: 'error',
        message: err instanceof ApiError ? err.message : t('Mesajlar yüklenemedi'),
      });
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function remove(item: FeedbackItem) {
    if (!(await confirmDialog(t('Bu mesaj silinsin mi?'), { confirmLabel: t('Sil'), danger: true }))) return;
    setActionError(null);
    try {
      await api.deleteFeedback(item.id);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t('Silinemedi'));
    }
    await reload();
  }

  const items = load.state === 'ready' ? load.items : [];
  const shown = filter === 'ALL' ? items : items.filter((i) => i.type === filter);
  const count = (t: FeedbackType) => items.filter((i) => i.type === t).length;

  return (
    <div className="flex flex-col gap-4">
      <section className="card">
        <h2 className="flex items-center gap-2 text-xl font-black tracking-tight">
          <Icon name="mail" className="size-6" />
          {t('Geri bildirimler')}
        </h2>
        <p className="muted text-sm">{t('"Öneri / Hata bildir" formundan gelen mesajlar, en yeniler önce.')}</p>

        {load.state === 'ready' && items.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t('Türe göre süz')}>
            {(['ALL', 'SUGGESTION', 'BUG', 'OTHER'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                aria-pressed={filter === kind}
                onClick={() => setFilter(kind)}
                className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                  filter === kind
                    ? 'border-orange-400 bg-orange-50 text-orange-700 dark:border-orange-500/70 dark:bg-orange-500/15 dark:text-orange-300'
                    : 'border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {kind === 'ALL' ? (
                  `${t('Tümü')} (${items.length})`
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <FeedbackTypeLabel type={kind} /> ({count(kind)})
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      {load.state === 'loading' && (
        <p className="muted text-sm" aria-busy="true">
          {t('Yükleniyor…')}
        </p>
      )}
      {load.state === 'error' && (
        <p className="error" role="alert">
          {load.message}
        </p>
      )}
      {actionError && (
        <p className="error" role="alert">
          {actionError}
        </p>
      )}
      {load.state === 'ready' && items.length === 0 && <p className="card muted text-sm">{t('Henüz mesaj yok.')}</p>}

      <ul className="flex flex-col gap-3" aria-label={t('Mesajlar')}>
        {shown.map((item) => (
          <li key={item.id} className="card flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TYPE_CLASSES[item.type]}`}>
                <FeedbackTypeLabel type={item.type} />
              </span>
              <time className="muted text-xs" dateTime={item.createdAt}>
                {dateFormat.format(new Date(item.createdAt))}
              </time>
              <span className="muted text-xs">#{item.id}</span>
              <button type="button" className="btn-danger ml-auto" onClick={() => void remove(item)}>
                {t('Sil')}
              </button>
            </div>
            <p className="text-sm break-words whitespace-pre-wrap">{item.message}</p>
            <p className="muted text-xs">
              {t('İletişim:')}{' '}
              {item.contactEmail ? (
                <a className="btn-link text-xs" href={`mailto:${item.contactEmail}`}>
                  {item.contactEmail}
                </a>
              ) : (
                t('belirtilmedi')
              )}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
