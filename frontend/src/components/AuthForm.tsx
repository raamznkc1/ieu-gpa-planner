import { useState, type FormEvent } from 'react';
import { ApiError } from '../api';
import { passwordStrength } from '../password';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

export type AuthMode = 'login' | 'register';

interface Props {
  onSubmit: (mode: AuthMode, email: string, password: string) => Promise<void>;
  /** "Şifremi unuttum": yazılmış e-postayla sıfırlama ekranını açar. */
  onForgot?: (email: string) => void;
}

/** Giriş / kayıt formu. */
export function AuthForm({ onSubmit, onForgot }: Props) {
  const [mode, setMode] = useState<AuthMode>('login');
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
        setError('Sunucuya ulaşılamadı');
      }
    } finally {
      setBusy(false);
    }
  }

  const isLogin = mode === 'login';
  return (
    <div className="mx-auto mt-4 flex max-w-md flex-col gap-5 sm:mt-10">
      <div className="text-center">
        <h2 className="bg-linear-to-r from-rose-600 via-fuchsia-600 to-indigo-600 bg-clip-text text-3xl font-black tracking-tight text-transparent dark:from-rose-400 dark:via-fuchsia-400 dark:to-indigo-400">
          Ortalamanı planla
        </h2>
        <p className="muted mt-2">Bölümünü seç, notlarını gir, GNO'nu gör; “ya şu notları alırsam?” diye dene.</p>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800" role="tablist">
        <button role="tab" aria-selected={isLogin} className={`rounded-lg py-1.5 text-sm font-semibold transition ${isLogin ? 'bg-white text-rose-600 shadow-sm dark:bg-slate-900 dark:text-rose-400' : 'text-slate-600 dark:text-slate-400'}`} onClick={() => setMode('login')}>
          Giriş yap
        </button>
        <button role="tab" aria-selected={!isLogin} className={`rounded-lg py-1.5 text-sm font-semibold transition ${!isLogin ? 'bg-white text-rose-600 shadow-sm dark:bg-slate-900 dark:text-rose-400' : 'text-slate-600 dark:text-slate-400'}`} onClick={() => setMode('register')}>
          Kayıt ol
        </button>
      </div>

      <form onSubmit={handleSubmit} className="card flex flex-col gap-4">
        <label className="field">
          E-posta
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label className="field">
          Şifre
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
            Şifremi unuttum
          </button>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button
          type="submit"
          className="btn-primary py-2"
          disabled={busy || (!isLogin && !passwordStrength(password).valid)}
        >
          {isLogin ? 'Giriş yap' : 'Hesap oluştur'}
        </button>
      </form>
    </div>
  );
}
