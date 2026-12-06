import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, type FeedbackItem, type FeedbackType } from '../api';

export const FEEDBACK_LABELS: Record<FeedbackType, string> = {
  SUGGESTION: '💡 Öneri',
  BUG: '🐞 Hata',
  OTHER: '💬 Diğer',
};

const TYPE_CLASSES: Record<FeedbackType, string> = {
  SUGGESTION: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  BUG: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300',
  OTHER: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
};

const dateFormat = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });

/** Yönetici adresi: `/?yonetim=1` (bildirim e-postasındaki bağlantı). */
export function readAdminLink(search: string): boolean {
  return new URLSearchParams(search).get('yonetim') === '1';
}

export function clearAdminLink() {
  const url = new URL(window.location.href);
  url.searchParams.delete('yonetim');
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
}

type Load = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; items: FeedbackItem[] };

/** Yönetici sayfası: gelen geri bildirimler. Erişimi sunucu denetler (ADMIN_EMAILS). */
export function AdminFeedback({ onBack }: { onBack: () => void }) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [filter, setFilter] = useState<FeedbackType | 'ALL'>('ALL');
  const [actionError, setActionError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setLoad({ state: 'ready', items: await api.adminFeedback() });
    } catch (err) {
      setLoad({
        state: 'error',
        message: err instanceof ApiError ? err.message : 'Mesajlar yüklenemedi',
      });
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function remove(item: FeedbackItem) {
    if (!window.confirm('Bu mesaj silinsin mi?')) return;
    setActionError(null);
    try {
      await api.deleteFeedback(item.id);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Silinemedi');
    }
    await reload();
  }

  const items = load.state === 'ready' ? load.items : [];
  const shown = filter === 'ALL' ? items : items.filter((i) => i.type === filter);
  const count = (t: FeedbackType) => items.filter((i) => i.type === t).length;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 motion-safe:animate-fade-up">
      <button type="button" className="btn-link self-start text-sm" onClick={onBack}>
        ← Plana dön
      </button>
      <section className="card">
        <h2 className="text-2xl font-black tracking-tight">📬 Geri bildirimler</h2>
        <p className="muted text-sm">"Öneri / Hata bildir" formundan gelen mesajlar, en yeniler önce.</p>

        {load.state === 'ready' && items.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Türe göre süz">
            {(['ALL', 'SUGGESTION', 'BUG', 'OTHER'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={filter === t}
                onClick={() => setFilter(t)}
                className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                  filter === t
                    ? 'border-orange-400 bg-orange-50 text-orange-700 dark:border-orange-500/70 dark:bg-orange-500/15 dark:text-orange-300'
                    : 'border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {t === 'ALL' ? `Tümü (${items.length})` : `${FEEDBACK_LABELS[t]} (${count(t)})`}
              </button>
            ))}
          </div>
        )}
      </section>

      {load.state === 'loading' && (
        <p className="muted text-sm" aria-busy="true">
          Yükleniyor…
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
      {load.state === 'ready' && items.length === 0 && <p className="card muted text-sm">Henüz mesaj yok.</p>}

      <ul className="flex flex-col gap-3" aria-label="Mesajlar">
        {shown.map((item) => (
          <li key={item.id} className="card flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TYPE_CLASSES[item.type]}`}>
                {FEEDBACK_LABELS[item.type]}
              </span>
              <time className="muted text-xs" dateTime={item.createdAt}>
                {dateFormat.format(new Date(item.createdAt))}
              </time>
              <span className="muted text-xs">#{item.id}</span>
              <button type="button" className="btn-danger ml-auto" onClick={() => void remove(item)}>
                Sil
              </button>
            </div>
            <p className="text-sm break-words whitespace-pre-wrap">{item.message}</p>
            <p className="muted text-xs">
              İletişim:{' '}
              {item.contactEmail ? (
                <a className="btn-link text-xs" href={`mailto:${item.contactEmail}`}>
                  {item.contactEmail}
                </a>
              ) : (
                'belirtilmedi'
              )}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
