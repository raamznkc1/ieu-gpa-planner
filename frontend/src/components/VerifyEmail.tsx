import { t, tn, translateServerMessage } from '../i18n';
import { useState, type FormEvent } from 'react';
import { ApiError } from '../api';
import { useCountdown } from '../useCountdown';
import { AuthCard, MailpitHint } from './AuthCard';
import { CodeInput } from './CodeInput';

/** Sunucudaki kural: yeni kod en az 60 saniye arayla. */
export const RESEND_SECONDS = 60;

interface Props {
  email: string;
  /** Kod az önce gönderildiyse (kayıttan hemen sonra) geri sayım baştan başlar. */
  justSent: boolean;
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<string>;
  onBack: () => void;
}

/** Kayıttan sonra e-postaya gelen 6 haneli kodla hesabı açma ekranı. */
export function VerifyEmail({ email, justSent, onVerify, onResend, onBack }: Props) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { remaining, restart } = useCountdown(justSent ? RESEND_SECONDS : 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onVerify(code);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('Sunucuya ulaşılamadı'));
      setBusy(false);
    }
  }

  async function resend() {
    setError(null);
    restart(RESEND_SECONDS);
    try {
      setInfo(translateServerMessage(await onResend()));
      setCode('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('Sunucuya ulaşılamadı'));
    }
  }

  return (
    <AuthCard
      icon="mail"
      title={t('E-postanı doğrula')}
      subtitle={
        <>
          {tn('{email} adresine 6 haneli bir kod gönderdik. Kod 10 dakika geçerli.', {
            email: <strong className="text-slate-700 dark:text-slate-200">{email}</strong>,
          })}
        </>
      }
      footer={
        <button type="button" className="btn-link" onClick={onBack}>
          ← {t('Girişe dön')}
        </button>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <CodeInput value={code} onChange={setCode} autoFocus />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {info && !error && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300" role="status">
            {info}
          </p>
        )}
        <button type="submit" className="btn-primary py-2" disabled={busy || code.length !== 6}>
          {t('Doğrula ve giriş yap')}
        </button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
        <span className="muted">{t('Kod gelmedi mi? Gereksiz klasörüne de bak.')}</span>
        <button type="button" className="btn" disabled={remaining > 0} onClick={() => void resend()}>
          {remaining > 0 ? t('Tekrar gönder ({n} sn)', { n: remaining }) : t('Kodu tekrar gönder')}
        </button>
      </div>
      <MailpitHint />
    </AuthCard>
  );
}
