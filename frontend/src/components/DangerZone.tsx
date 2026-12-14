import { useState, type FormEvent } from 'react';
import { api, ApiError, type DeleteProof } from '../api';
import { getLang, t } from '../i18n';
import { isPasskeyCancel, passkeyAssertion, passkeysSupported } from '../passkey';
import { DataExportButtons } from './DataExport';

/** Silinecekler (sunucudaki AccountDeletionService ile aynı). */
const DELETED_ITEMS = [
  'Hesabın: e-posta, adın, şifren ve passkey’lerin',
  'Planın, derslerin, notların ve hedefin',
  'Simülasyon senaryoların ve not hesaplayıcı kurulumların',
  'Sınavların, takvim bağlantın ve devamsızlık kayıtların',
  'Bildirim tercihlerin ve kayıtlı cihazların',
];

/** Onay kutusuna yazılan kelime büyük/küçük harfe bakılmadan karşılaştırılır. */
export function confirmsDeletion(text: string): boolean {
  return text.trim().toLocaleUpperCase(getLang() === 'tr' ? 'tr-TR' : 'en-US') === t('SİL');
}

/** Profilin en altı: hesabı kalıcı olarak silme (indirme önerisi, liste, onay kelimesi, kimlik doğrulama). */
export function DangerZone({ isAdmin, onDeleted }: { isAdmin?: boolean; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmed = confirmsDeletion(word);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      if (isPasskeyCancel(err)) return;
      setError(err instanceof ApiError ? err.message : t('Sunucuya ulaşılamadı'));
    } finally {
      setBusy(false);
    }
  }

  const erase = async (proof: () => Promise<DeleteProof>) => {
    await api.deleteAccount(await proof());
    onDeleted();
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!confirmed) return;
    void run(() => erase(async () => (codeSent ? { code: code.trim() } : { password })));
  }

  function close() {
    setOpen(false);
    setWord('');
    setPassword('');
    setCode('');
    setCodeSent(false);
    setError(null);
  }

  return (
    <section
      className="card flex flex-col gap-3 border border-red-200 dark:border-red-900/60"
      aria-labelledby="danger-title"
    >
      <div>
        <h3 id="danger-title" className="text-lg font-bold text-red-700 dark:text-red-400">
          {t('Tehlikeli bölge')}
        </h3>
        <p className="muted text-sm">{t('Hesabını ve verilerini kalıcı olarak silebilirsin. Bu işlem geri alınamaz.')}</p>
      </div>

      {!open ? (
        <button type="button" className="btn-danger self-start" onClick={() => setOpen(true)}>
          {t('Hesabımı sil')}
        </button>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 rounded-xl bg-slate-100 p-3 dark:bg-slate-800/60">
            <p className="text-sm font-semibold">{t('Silmeden önce verilerini indirmek ister misin?')}</p>
            <DataExportButtons />
          </div>

          <div className="text-sm">
            <p className="font-semibold">{t('Şunlar silinecek:')}</p>
            <ul className="mt-1 list-disc pl-5">
              {DELETED_ITEMS.map((item) => (
                <li key={item}>{t(item)}</li>
              ))}
            </ul>
            <p className="muted mt-1">{t('Gönderdiğin geri bildirimler e-postan kaldırılarak isimsiz saklanır.')}</p>
          </div>

          {isAdmin && (
            <p className="error" role="alert">
              {t('Bu bir yönetici hesabı: silersen yönetici sayfasına erişimi kaybedersin.')}
            </p>
          )}

          <label className="field">
            {t('Onaylamak için {word} yaz', { word: t('SİL') })}
            <input value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" autoCapitalize="characters" />
          </label>

          {codeSent ? (
            <label className="field">
              {t('E-postana gelen 6 haneli kod')}
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
              />
            </label>
          ) : (
            <label className="field">
              {t('Şifren')}
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </label>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {passkeysSupported() && (
              <button
                type="button"
                className="btn-link"
                disabled={busy || !confirmed}
                onClick={() => void run(() => erase(async () => ({ credential: await passkeyAssertion() })))}
              >
                {t('Passkey ile onayla ve sil')}
              </button>
            )}
            <button
              type="button"
              className="btn-link"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await api.sendDeleteCode();
                  setCodeSent(true);
                })
              }
            >
              {codeSent ? t('Kodu tekrar gönder') : t('Şifre yerine e-postama kod gönder')}
            </button>
          </div>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="rounded-lg bg-red-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              disabled={busy || !confirmed || (codeSent ? code.trim().length !== 6 : password.length === 0)}
            >
              {t('Hesabımı kalıcı olarak sil')}
            </button>
            <button type="button" className="btn" onClick={close}>
              {t('Vazgeç')}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
