import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../api';
import { passwordStrength } from '../password';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

interface Props {
  email: string;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onLogout: () => void;
  onLogoutAll: () => Promise<void>;
  onBack: () => void;
  /** Yöneticiyse (sunucu söyler) geri bildirim sayfasının bağlantısı gösterilir. */
  onOpenAdmin?: () => void;
}

/** Profil: e-posta, şifre değiştirme, çıkış ve bütün cihazlardan çıkış. */
export function Profile({ email, onChangePassword, onLogout, onLogoutAll, onBack, onOpenAdmin }: Props) {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .me()
      .then((me) => active && setIsAdmin(me.admin))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);
    setBusy(true);
    try {
      await onChangePassword(current, next);
      setCurrent('');
      setNext('');
      setDone(true);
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

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5 motion-safe:animate-fade-up">
      <button type="button" className="btn-link self-start text-sm" onClick={onBack}>
        ← Plana dön
      </button>

      <section className="card flex items-center gap-4">
        <div
          aria-hidden="true"
          className="grid size-14 shrink-0 place-items-center rounded-2xl bg-orange-100 text-2xl font-black text-orange-800 uppercase dark:bg-orange-500/20 dark:text-orange-300 shadow-lg shadow-orange-500/30"
        >
          {email.charAt(0)}
        </div>
        <div className="min-w-0">
          <h2 className="text-2xl font-black tracking-tight">Profil</h2>
          <p className="muted truncate text-sm">{email}</p>
        </div>
        {isAdmin && onOpenAdmin && (
          <button type="button" className="btn ml-auto shrink-0" onClick={onOpenAdmin}>
            📬 Geri bildirimler
          </button>
        )}
      </section>

      <section className="card flex flex-col gap-4" aria-labelledby="change-password-title">
        <div>
          <h3 id="change-password-title" className="text-lg font-bold">
            Şifre değiştir
          </h3>
          <p className="muted text-sm">Şifren değişince diğer cihazlardaki oturumların kapanır; bu cihazda açık kalır.</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="field">
            Mevcut şifre
            <input
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          <label className="field">
            Yeni şifre
            <input
              type="password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              required
              autoComplete="new-password"
            />
          </label>
          <PasswordStrengthMeter password={next} />
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {done && (
            <p
              className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 motion-safe:animate-pop dark:bg-emerald-500/10 dark:text-emerald-300"
              role="status"
            >
              Şifren değişti. Diğer cihazlardaki oturumlar kapatıldı.
            </p>
          )}
          <button
            type="submit"
            className="btn-primary self-start px-5 py-2"
            disabled={busy || current.length === 0 || !passwordStrength(next).valid}
          >
            Şifreyi değiştir
          </button>
        </form>
      </section>

      <section className="card flex flex-col gap-3" aria-labelledby="sessions-title">
        <h3 id="sessions-title" className="text-lg font-bold">
          Oturum
        </h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={onLogout}>
            Çıkış yap
          </button>
          {confirmAll ? (
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-sm">Bu cihaz dahil her yerden çıkılsın mı?</span>
              <button type="button" className="btn-danger" onClick={() => void onLogoutAll()}>
                Evet, hepsinden çık
              </button>
              <button type="button" className="btn" onClick={() => setConfirmAll(false)}>
                Vazgeç
              </button>
            </span>
          ) : (
            <button type="button" className="btn-danger" onClick={() => setConfirmAll(true)}>
              Tüm cihazlardan çık
            </button>
          )}
        </div>
        <p className="muted text-xs">
          Telefonunda ya da ortak bir bilgisayarda açık kalan oturumların varsa "Tüm cihazlardan çık" hepsini kapatır.
        </p>
      </section>
    </div>
  );
}
