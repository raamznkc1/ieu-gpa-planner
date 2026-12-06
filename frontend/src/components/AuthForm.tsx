import { t } from '../i18n';
import { useState, type FormEvent } from 'react';
import { ApiError } from '../api';
import { passwordStrength } from '../password';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

export type AuthMode = 'login' | 'register';

interface Props {
  onSubmit: (mode: AuthMode, email: string, password: string) => Promise<void>;
  /** "Şifremi unuttum": yazılmış e-postayla sıfırlama ekranını açar. */
  onForgot?: (email: string) => void;
  /** Verilirse sekme dışarıdan yönetilir (adresle eşleşir: /giris, /kayit). */
  mode?: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
}

/** Giriş / kayıt formu. */
export function AuthForm({ onSubmit, onForgot, mode: controlledMode, onModeChange }: Props) {
  const [ownMode, setOwnMode] = useState<AuthMode>('login');
  const mode = controlledMode ?? ownMode;
  const setMode = (next: AuthMode) => {
    setOwnMode(next);
    setError(null);
    onModeChange?.(next);
  };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onSubmit(mode, email, password);
    } catch (err) {
      if (err instanceof ApiError) {
        const fields = Object.values(err.fieldErrors);
        setError(fields.length > 0 ? fields.join(' · ') : err.message);
      } else {
        setError(t('Sunucuya ulaşılamadı'));
      }
    } finally {
      setBusy(false);
    }
  }

  const isLogin = mode === 'login';
  return (
    <div className="mx-auto mt-4 flex max-w-md flex-col gap-5 sm:mt-10">
      <div className="text-center">
        <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
          {t('Ortalamanı planla')}
        </h1>
        <p className="muted mt-2">{t("Bölümünü seç, notlarını gir, GNO'nu gör; “ya şu notları alırsam?” diye dene.")}</p>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800" role="tablist">
        <button role="tab" aria-selected={isLogin} className={`rounded-lg py-1.5 text-sm font-semibold transition ${isLogin ? 'bg-white text-orange-700 shadow-sm dark:bg-slate-900 dark:text-orange-400' : 'text-slate-600 dark:text-slate-400'}`} onClick={() => setMode('login')}>
          {t('Giriş yap')}
        </button>
        <button role="tab" aria-selected={!isLogin} className={`rounded-lg py-1.5 text-sm font-semibold transition ${!isLogin ? 'bg-white text-orange-700 shadow-sm dark:bg-slate-900 dark:text-orange-400' : 'text-slate-600 dark:text-slate-400'}`} onClick={() => setMode('register')}>
          {t('Kayıt ol')}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="card flex flex-col gap-4">
        <label className="field">
          {t('E-posta')}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label className="field">
          {t('Şifre')}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete={isLogin ? 'current-password' : 'new-password'}
          />
        </label>
        {!isLogin && <PasswordStrengthMeter password={password} />}
        {isLogin && onForgot && (
          <button type="button" className="btn-link -mt-2 self-end text-sm" onClick={() => onForgot(email)}>
            {t('Şifremi unuttum')}
          </button>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button
          type="submit"
          className="btn-primary py-2"
          disabled={busy || (!isLogin && !passwordStrength(password).valid)}
        >
          {isLogin ? t('Giriş yap') : t('Hesap oluştur')}
        </button>
      </form>
    </div>
  );
}
