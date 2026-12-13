import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError, type Passkey } from '../api';
import { getLang, t } from '../i18n';
import { addPasskey, addPasskeyError, passkeysSupported } from '../passkey';

/** Sunucudaki sınır (Passkey.MAX_NAME). */
const MAX_NAME = 50;

function date(iso: string): string {
  return new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'tr-TR', { dateStyle: 'medium' }).format(new Date(iso));
}

/** Profildeki "Passkey'lerim": ekle, adını değiştir, sil. */
export function Passkeys() {
  const [list, setList] = useState<Passkey[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    api.listPasskeys().then(
      (items) => active && setList(items),
      () => active && setLoadFailed(true),
    );
    return () => {
      active = false;
    };
  }, []);

  async function run(action: () => Promise<void>, message: (err: unknown) => string | null) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  const failure = (err: unknown) => (err instanceof ApiError ? err.message : t('Sunucuya ulaşılamadı'));

  const add = () =>
    run(async () => {
      const created = await addPasskey();
      setList((items) => [...(items ?? []), created]);
    }, addPasskeyError);

  function rename(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    void run(async () => {
      const updated = await api.renamePasskey(editing.id, editing.name);
      setList((items) => items?.map((p) => (p.id === updated.id ? updated : p)) ?? null);
      setEditing(null);
    }, failure);
  }

  const remove = (id: number) =>
    run(async () => {
      await api.deletePasskey(id);
      setList((items) => items?.filter((p) => p.id !== id) ?? null);
      setDeleting(null);
    }, failure);

  return (
    <section className="card flex flex-col gap-3" aria-labelledby="passkeys-title">
      <div>
        <h3 id="passkeys-title" className="text-lg font-bold">
          {t("Passkey'lerim")}
        </h3>
        <p className="muted text-sm">{t("Parmak izi, yüz tanıma ya da cihaz PIN'inle şifresiz giriş.")}</p>
      </div>

      {loadFailed && <p className="muted text-sm">{t('Passkey listesi alınamadı.')}</p>}
      {list?.length === 0 && <p className="muted text-sm">{t('Henüz passkey eklemedin.')}</p>}
      {list && list.length > 0 && (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {list.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              {editing?.id === p.id ? (
                <form onSubmit={rename} className="flex w-full flex-wrap items-end gap-2">
                  <label className="field min-w-0 flex-1">
                    {t('Passkey adı')}
                    <input
                      value={editing.name}
                      onChange={(e) => setEditing({ id: p.id, name: e.target.value })}
                      maxLength={MAX_NAME}
                      required
                      autoFocus
                    />
                  </label>
                  <button type="submit" className="btn-primary" disabled={busy || !editing.name.trim()}>
                    {t('Kaydet')}
                  </button>
                  <button type="button" className="btn" onClick={() => setEditing(null)}>
                    {t('Vazgeç')}
                  </button>
                </form>
              ) : (
                <>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{p.name}</p>
                    <p className="muted text-xs">
                      {t('Eklendi: {date}', { date: date(p.createdAt) })}
                      {' · '}
                      {p.lastUsedAt
                        ? t('Son kullanım: {date}', { date: date(p.lastUsedAt) })
                        : t('Henüz kullanılmadı')}
                    </p>
                  </div>
                  {deleting === p.id ? (
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm">{t('Bu passkey silinsin mi?')}</span>
                      <button type="button" className="btn-danger" disabled={busy} onClick={() => void remove(p.id)}>
                        {t('Evet, sil')}
                      </button>
                      <button type="button" className="btn" onClick={() => setDeleting(null)}>
                        {t('Vazgeç')}
                      </button>
                    </span>
                  ) : (
                    <span className="flex gap-2">
                      <button type="button" className="btn" onClick={() => setEditing({ id: p.id, name: p.name })}>
                        {t('Adını değiştir')}
                      </button>
                      <button type="button" className="btn-danger" onClick={() => setDeleting(p.id)}>
                        {t('Sil')}
                      </button>
                    </span>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {passkeysSupported() ? (
        <button type="button" className="btn-primary self-start" disabled={busy} onClick={() => void add()}>
          {t('Passkey ekle')}
        </button>
      ) : (
        <p className="muted text-xs">{t('Bu tarayıcı passkey desteklemiyor.')}</p>
      )}
    </section>
  );
}
