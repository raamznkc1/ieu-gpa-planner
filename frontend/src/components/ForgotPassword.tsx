import { t, tn, translateServerMessage } from '../i18n';
import { useState, type FormEvent } from 'react';
import { ApiError } from '../api';
import { passwordStrength } from '../password';
import { useCountdown } from '../useCountdown';
import { AuthCard, MailpitHint } from './AuthCard';
import { CodeInput } from './CodeInput';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { RESEND_SECONDS } from './VerifyEmail';

function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    const fields = Object.values(err.fieldErrors);
    return fields.length > 0 ? fields.join(' · ') : err.message;
  }
  return t('Sunucuya ulaşılamadı');
}

interface Props {
  /** Başlangıç e-postası (giriş formundan ya da e-postadaki bağlantıdan). */
  initialEmail?: string;
  /** E-postadaki bağlantıdan gelindiyse kod hazırdır: doğrudan yeni şifre adımı açılır. */
  initialCode?: string;
  onRequest: (email: string) => Promise<string>;
  onReset: (email: string, code: string, newPassword: string) => Promise<void>;
  onBack: () => void;
}

/**
 * Şifremi unuttum: önce e-posta (cevap her durumda aynıdır), sonra e-postaya gelen kod ve yeni şifre.
 */
export function ForgotPassword({ initialEmail = '', initialCode, onRequest, onReset, onBack }: Props) {
  const [step, setStep] = useState<'email' | 'reset'>(initialCode ? 'reset' : 'email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState(initialCode ?? '');
  const [password, setPassword] = useState('');
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { remaining, restart } = useCountdown(0);

  async function requestCode(e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    setBusy(true);
    try {
      setInfo(translateServerMessage(await onRequest(email)));
      restart(RESEND_SECONDS);
      setStep('reset');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function submitReset(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onReset(email, code, password);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const back = (
    <button type="button" className="btn-link" onClick={onBack}>
      ← {t('Girişe dön')}
    </button>
  );

  if (step === 'email') {
    return (
      <AuthCard
        icon="key"
        title={t('Şifreni mi unuttun?')}
        subtitle={t('E-postanı yaz; kayıtlıysa şifreni sıfırlaman için bir kod gönderelim.')}
        footer={back}
      >
        <form onSubmit={requestCode} className="flex flex-col gap-4">
          <label className="field">
            {t('E-posta')}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              autoFocus
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn-primary py-2" disabled={busy}>
            {t('Sıfırlama kodu gönder')}
          </button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon="shield"
      title={t('Yeni şifre belirle')}
      subtitle={
        <>
          {tn('{email} adresine gelen kodu ve yeni şifreni gir. Şifren değişince diğer cihazlardaki oturumların kapanır.', {
            email: <strong className="text-slate-700 dark:text-slate-200">{email}</strong>,
          })}
        </>
      }
      footer={back}
    >
      {info && (
        <p
          className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"
          role="status"
        >
          {info}
        </p>
      )}
      <form onSubmit={submitReset} className="flex flex-col gap-4">
        <CodeInput value={code} onChange={setCode} label={t('Sıfırlama kodu')} autoFocus={!initialCode} />
        <label className="field">
          {t('Yeni şifre')}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            autoFocus={!!initialCode}
          />
        </label>
        <PasswordStrengthMeter password={password} />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="btn-primary py-2"
          disabled={busy || code.length !== 6 || !passwordStrength(password).valid}
        >
          {t('Şifreyi değiştir ve giriş yap')}
        </button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
        <span className="muted">{t('Kod gelmedi mi?')}</span>
        <button type="button" className="btn" disabled={busy || remaining > 0} onClick={() => void requestCode()}>
          {remaining > 0 ? t('Tekrar gönder ({n} sn)', { n: remaining }) : t('Kodu tekrar gönder')}
        </button>
      </div>
      <MailpitHint />
    </AuthCard>
  );
}
