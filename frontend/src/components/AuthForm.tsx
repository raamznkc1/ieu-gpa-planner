import { useState, type FormEvent } from 'react';
import { ApiError } from '../api';

export type AuthMode = 'login' | 'register';

interface Props {
  onSubmit: (mode: AuthMode, email: string, password: string) => Promise<void>;
}

/** Giriş / kayıt formu. */
export function AuthForm({ onSubmit }: Props) {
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
    <div className="auth">
      <h1>İEÜ GNO Planlayıcı</h1>
      <p className="muted">Notlarını gir, ortalamanı gör, “ya şu notları alırsam?” diye dene.</p>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={isLogin} className={isLogin ? 'active' : ''} onClick={() => setMode('login')}>
          Giriş yap
        </button>
        <button role="tab" aria-selected={!isLogin} className={!isLogin ? 'active' : ''} onClick={() => setMode('register')}>
          Kayıt ol
        </button>
      </div>

      <form onSubmit={handleSubmit} className="card stack">
        <label>
          E-posta
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>
          Şifre
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={isLogin ? undefined : 8}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
          />
        </label>
        {!isLogin && <small className="muted">En az 8 karakter.</small>}
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>
          {isLogin ? 'Giriş yap' : 'Hesap oluştur'}
        </button>
      </form>
    </div>
  );
}
