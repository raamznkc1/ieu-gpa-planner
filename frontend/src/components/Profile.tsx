import { t } from '../i18n';
import { useState, type FormEvent } from 'react';
import { ApiError } from '../api';
import { passwordStrength } from '../password';
import { initials } from './AppShell';
import { DangerZone } from './DangerZone';
import { DataExport } from './DataExport';
import { Passkeys } from './Passkeys';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

/** Sunucudaki sınır (AppUser.MAX_DISPLAY_NAME). */
export const MAX_DISPLAY_NAME = 50;

interface Props {
  email: string;
  /** null: ad yok; undefined: henüz bilinmiyor (ad formu gösterilmez). */
  displayName?: string | null;
  /** Boş ad, adı siler. */
  onSaveName?: (displayName: string | null) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onLogout: () => void;
  onLogoutAll: () => Promise<void>;
  /** Yönetici hesabını silerken uyarı gösterilir. */
  isAdmin?: boolean;
  onDeleted?: () => void;
}

/** İsteğe bağlı ad: selamlamada ve menüde görünür. */
function DisplayNameForm({ initial, onSave }: { initial: string; onSave: (name: string | null) => Promise<void> }) {
  const [name, setName] = useState(initial);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      await onSave(name.trim() || null);
      setStatus({ ok: true, text: name.trim() ? t('Adın kaydedildi.') : t('Adın silindi.') });
    } catch (err) {
      setStatus({ ok: false, text: err instanceof ApiError ? err.message : t('Sunucuya ulaşılamadı') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card flex flex-col gap-3" aria-labelledby="name-title">
      <div>
        <h2 id="name-title" className="text-lg font-bold">
          {t('Adın')}
        </h2>
        <p className="muted text-sm">{t('İsteğe bağlı. Yalnızca sana görünür: selamlamada ve menüde kullanılır.')}</p>
      </div>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <label className="field min-w-0 flex-1">
          {t('Ad soyad')}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_DISPLAY_NAME}
            autoComplete="name"
            placeholder={t('ör. Ayşe Kaya')}
          />
        </label>
        <button type="submit" className="btn-primary" disabled={busy || name.trim() === initial.trim()}>
          {t('Kaydet')}
        </button>
      </form>
      {status && (
        <p className={status.ok ? 'text-sm font-medium text-emerald-700 dark:text-emerald-400' : 'error'} role="status">
          {status.text}
        </p>
      )}
    </section>
  );
}

/** Profil: e-posta, şifre değiştirme, çıkış, veri indirme ve hesap silme. */
export function Profile({ email, displayName, onSaveName, onChangePassword, onLogout, onLogoutAll, isAdmin, onDeleted = onLogout }: Props) {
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
        setError(t('Sunucuya ulaşılamadı'));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-5 motion-safe:animate-fade-up">
      <section className="card flex items-center gap-4">
        <div
          aria-hidden="true"
          className="grid size-14 shrink-0 place-items-center rounded-2xl bg-orange-100 text-xl font-black text-orange-800 dark:bg-orange-500/20 dark:text-orange-300"
        >
          {initials(displayName, email)}
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-black tracking-tight">{t('Profil')}</h1>
          {displayName && <p className="truncate font-semibold">{displayName}</p>}
          <p className="muted truncate text-sm">{email}</p>
        </div>
      </section>

      {/* displayName undefined: profil henüz yüklenmedi */}
      {onSaveName && displayName !== undefined && <DisplayNameForm initial={displayName ?? ''} onSave={onSaveName} />}

      <section className="card flex flex-col gap-4" aria-labelledby="change-password-title">
        <div>
          <h3 id="change-password-title" className="text-lg font-bold">
            {t('Şifre değiştir')}
          </h3>
          <p className="muted text-sm">{t('Şifren değişince diğer cihazlardaki oturumların kapanır; bu cihazda açık kalır.')}</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="field">
            {t('Mevcut şifre')}
            <input
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          <label className="field">
            {t('Yeni şifre')}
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
              {t('Şifren değişti. Diğer cihazlardaki oturumlar kapatıldı.')}
            </p>
          )}
          <button
            type="submit"
            className="btn-primary self-start px-5 py-2"
            disabled={busy || current.length === 0 || !passwordStrength(next).valid}
          >
            {t('Şifreyi değiştir')}
          </button>
        </form>
      </section>

      <Passkeys />

      <section className="card flex flex-col gap-3" aria-labelledby="sessions-title">
        <h3 id="sessions-title" className="text-lg font-bold">
          {t('Oturum')}
        </h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={onLogout}>
            {t('Çıkış yap')}
          </button>
          {confirmAll ? (
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-sm">{t('Bu cihaz dahil her yerden çıkılsın mı?')}</span>
              <button type="button" className="btn-danger" onClick={() => void onLogoutAll()}>
                {t('Evet, hepsinden çık')}
              </button>
              <button type="button" className="btn" onClick={() => setConfirmAll(false)}>
                {t('Vazgeç')}
              </button>
            </span>
          ) : (
            <button type="button" className="btn-danger" onClick={() => setConfirmAll(true)}>
              {t('Tüm cihazlardan çık')}
            </button>
          )}
        </div>
        <p className="muted text-xs">
          {t('Telefonunda ya da ortak bir bilgisayarda açık kalan oturumların varsa "Tüm cihazlardan çık" hepsini kapatır.')}
        </p>
      </section>

      <DataExport />

      <DangerZone isAdmin={isAdmin} onDeleted={onDeleted} />
    </div>
  );
}
