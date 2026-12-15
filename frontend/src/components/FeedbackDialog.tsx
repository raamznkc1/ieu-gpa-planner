import { t, translateServerMessage } from '../i18n';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, type FeedbackInput, type FeedbackType } from '../api';
import { Icon, type IconName } from './icons';

export const MAX_MESSAGE = 2000;

export const FEEDBACK_LABELS: Record<FeedbackType, string> = {
  SUGGESTION: 'Öneri',
  BUG: 'Hata',
  OTHER: 'Diğer',
};

export const FEEDBACK_ICONS: Record<FeedbackType, IconName> = {
  SUGGESTION: 'bulb',
  BUG: 'bug',
  OTHER: 'chat',
};

/** Geri bildirim türünün simgesi ve adı. */
export function FeedbackTypeLabel({ type }: { type: FeedbackType }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon name={FEEDBACK_ICONS[type]} className="size-4" />
      {t(FEEDBACK_LABELS[type])}
    </span>
  );
}

const TYPES: FeedbackType[] = ['SUGGESTION', 'BUG', 'OTHER'];

interface Props {
  /** Giriş yapılmışsa iletişim alanına önerilir (değiştirilebilir). */
  defaultEmail?: string;
  onClose: () => void;
  /** Testlerde değiştirilebilir. */
  onSend?: (input: FeedbackInput) => Promise<{ message: string }>;
}

/** "Öneri / Hata bildir" formu. Giriş yapmadan da gönderilebilir. */
export function FeedbackDialog({ defaultEmail = '', onClose, onSend = api.sendFeedback }: Props) {
  const [type, setType] = useState<FeedbackType>('SUGGESTION');
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState(defaultEmail);
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [thanks, setThanks] = useState<string | null>(null);
  const titleId = useId();
  const messageId = useId();
  const counterId = useId();
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const previousFocus = useRef<Element | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Açılınca mesaja odaklan, Esc ile kapat, kapanınca odağı açan düğmeye geri ver
  useEffect(() => {
    previousFocus.current = document.activeElement;
    messageRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (previousFocus.current instanceof HTMLElement) previousFocus.current.focus();
    };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!message.trim()) {
      setFieldErrors({ message: t('Mesaj boş olamaz') });
      return;
    }
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await onSend({
        type,
        message: message.trim(),
        contactEmail: contactEmail.trim() || null,
        website,
      });
      setThanks(translateServerMessage(res.message));
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fieldErrors);
        setError(Object.keys(err.fieldErrors).length > 0 ? null : err.message);
      } else {
        setError(t('Sunucuya ulaşılamadı. Biraz sonra tekrar dene.'));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="card max-h-[90vh] w-full max-w-lg overflow-y-auto text-left motion-safe:animate-pop"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2
            id={titleId}
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            <Icon name="chat" className="size-5" />
            {t('Öneri / Hata bildir')}
          </h2>
          <button type="button" className="btn px-2.5" onClick={onClose} aria-label={t('Kapat')}>
            <Icon name="close" className="size-4" />
          </button>
        </div>

        {thanks ? (
          <div className="flex flex-col gap-4">
            <p
              role="status"
              className="rounded-lg bg-emerald-50 px-3 py-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"
            >
              <span className="inline-flex items-center gap-2">
                <Icon name="check" className="size-4" />
                {thanks}
              </span>
            </p>
            <button type="button" className="btn-primary self-end px-5 py-2" onClick={onClose}>
              {t('Kapat')}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">{t('Tür')}</legend>
              <div className="flex flex-wrap gap-2">
                {TYPES.map((option) => (
                  <label
                    key={option}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition has-focus-visible:outline-2 has-focus-visible:outline-orange-500 ${
                      type === option
                        ? 'border-orange-400 bg-orange-50 text-orange-700 dark:border-orange-500/70 dark:bg-orange-500/15 dark:text-orange-300'
                        : 'border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="feedback-type"
                      value={option}
                      checked={type === option}
                      onChange={() => setType(option)}
                      className="sr-only"
                    />
                    <FeedbackTypeLabel type={option} />
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="field">
              <label htmlFor={messageId}>{t('Mesaj')}</label>
              <textarea
                id={messageId}
                aria-describedby={counterId}
                ref={messageRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={MAX_MESSAGE}
                rows={6}
                required
                aria-invalid={fieldErrors.message ? true : undefined}
                placeholder={t('Ne önerirsin ya da ne ters gitti?')}
                className="min-h-32 resize-y rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-normal shadow-xs focus:border-orange-500 focus:ring-2 focus:ring-orange-500/25 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
              />
              <span className="flex justify-between gap-2 text-xs font-normal">
                <span className="text-red-600 dark:text-red-400">{fieldErrors.message}</span>
                <span id={counterId} className="muted tabular-nums">
                  {message.length} / {MAX_MESSAGE}
                </span>
              </span>
            </div>

            <label className="field">
              <span>
                {t('İletişim e-postası')} <span className="muted font-normal">({t('isteğe bağlı')})</span>
              </span>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                maxLength={254}
                autoComplete="email"
                aria-invalid={fieldErrors.contactEmail ? true : undefined}
                placeholder={t('Cevap almak istersen')}
              />
              {fieldErrors.contactEmail && (
                <span className="text-xs font-normal text-red-600 dark:text-red-400">{fieldErrors.contactEmail}</span>
              )}
            </label>

            {/* Bal küpü: ekranda ve ekran okuyucularda görünmez; botlar doldurur */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label>
                {t('Web siteniz')}
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </label>
            </div>

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" className="btn" onClick={onClose}>
                {t('Vazgeç')}
              </button>
              <button type="submit" className="btn-primary px-5 py-2" disabled={busy}>
                {busy ? t('Gönderiliyor…') : t('Gönder')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
