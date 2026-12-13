import { useState } from 'react';
import { t } from '../i18n';
import { addPasskey, addPasskeyError } from '../passkey';

/** E-posta doğrulamasından sonraki ilk girişte bir kez: passkey ekleme önerisi. */
export function PasskeySuggestion({ onClose }: { onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function add() {
    setBusy(true);
    setError(null);
    try {
      await addPasskey();
      setDone(true);
    } catch (err) {
      setError(addPasskeyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label={t('Passkey önerisi')}
      className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-950 ring-1 ring-orange-200 motion-safe:animate-fade-up dark:bg-orange-500/10 dark:text-orange-100 dark:ring-orange-500/30"
    >
      <p className="min-w-0 flex-1 basis-56 font-medium" role="status">
        {done ? t('Passkey eklendi. Bir dahaki sefere tek dokunuşla girebilirsin.') : t('Bir dahaki sefere tek dokunuşla gir: passkey ekle')}
      </p>
      {!done && (
        <button type="button" className="btn-primary px-3 py-1.5 text-sm" disabled={busy} onClick={() => void add()}>
          {t('Passkey ekle')}
        </button>
      )}
      <button
        type="button"
        aria-label={t('Kapat')}
        className="rounded-md px-2 py-1 text-lg leading-none opacity-70 hover:opacity-100"
        onClick={onClose}
      >
        ×
      </button>
      {error && (
        <p className="error w-full" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
