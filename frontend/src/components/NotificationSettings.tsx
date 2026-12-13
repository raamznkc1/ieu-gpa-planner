import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import { getLang, t } from '../i18n';
import { usePlanData } from '../planData';
import { currentSubscription, enablePush, pushSupport, type PushOverview, type PushPreferences } from '../push';
import { navigatePublic } from '../routes';
import { InstallApp } from './InstallApp';

const TYPES = [
  ['classReminder', 'Ders hatırlatması', 'Devamsızlık\'taki ders programına göre, dersten önce.'],
  ['attendanceWarning', 'Devamsızlık uyarısı', 'Bir ders "Son hak" ya da "NA riski" olunca bir kez.'],
  ['examReminder', 'Sınav hatırlatması', 'Bir gün önce 19:00\'da ve sınav günü 08:00\'de.'],
  ['gradeReminder', 'Not girme hatırlatması', 'Sınavdan 7 gün sonra notu girmediysen bir kez.'],
] as const;

const LEADS = [5, 10, 15, 30, 45, 60];

/** Ayarlar → Bildirimler. */
export function NotificationSettings() {
  const { me } = usePlanData();
  return (
    <section className="card flex flex-col gap-3" aria-labelledby="push-title">
      <div>
        <h2 id="push-title" className="text-lg font-bold">
          {t('Bildirimler')}
        </h2>
        <p className="muted text-sm">{t('Ders, devamsızlık, sınav ve not hatırlatmaları telefonuna ya da bilgisayarına gelsin.')}</p>
      </div>
      {!me ? null : me.guest ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm">{t('Bildirimler için ücretsiz kayıt ol.')}</p>
          <button type="button" className="btn-primary min-h-11" onClick={() => navigatePublic('register')}>
            {t('Kayıt ol')}
          </button>
        </div>
      ) : (
        <Controls />
      )}
    </section>
  );
}

function Controls() {
  const support = pushSupport();
  const [overview, setOverview] = useState<PushOverview | null>(null);
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [permission, setPermission] = useState(() => ('Notification' in window ? Notification.permission : 'default'));
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    const [next, subscription] = await Promise.all([api.push(), currentSubscription().catch(() => null)]);
    setOverview(next);
    setEndpoint(subscription?.endpoint ?? null);
    if ('Notification' in window) setPermission(Notification.permission);
  }, []);

  useEffect(() => {
    reload().catch(() => setError(t('Veriler yüklenemedi')));
  }, [reload]);

  async function act(action: () => Promise<string | void>) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      setMessage((await action()) || null);
    } catch (err) {
      setError(err instanceof ApiError ? Object.values(err.fieldErrors).join(' · ') || err.message : t('Bildirimler açılamadı'));
    }
    await reload().catch(() => undefined);
    setBusy(false);
  }

  if (!overview) return error ? <p className="error" role="alert">{error}</p> : <p className="muted text-sm">{t('Yükleniyor…')}</p>;

  const here = overview.devices.some((d) => d.endpoint === endpoint);
  const preferences = overview.preferences;
  const save = (change: Partial<PushPreferences>) => {
    const next = { ...preferences, ...change };
    setOverview({ ...overview, preferences: next });
    void act(async () => void (await api.savePushPreferences(next)));
  };

  return (
    <>
      {support === 'ios-install' ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm">
            {t('iPhone ve iPad\'de bildirimler yalnızca ana ekrana eklenmiş uygulamada çalışır. Önce uygulamayı ana ekrana ekle, sonra oradan açıp bildirimleri aç.')}
          </p>
          <InstallApp />
        </div>
      ) : support === 'unsupported' ? (
        <p className="text-sm">{t('Bu tarayıcı bildirimleri desteklemiyor.')}</p>
      ) : !overview.publicKey ? (
        <p className="text-sm">{t('Bildirimler şu anda kullanılamıyor.')}</p>
      ) : permission === 'denied' ? (
        <p className="text-sm">{t('Bildirim izni kapalı. Tarayıcı ya da telefon ayarlarından bu siteye izin ver.')}</p>
      ) : here && permission === 'granted' ? (
        <p className="text-sm font-semibold">{t('Bu cihazda bildirimler açık.')}</p>
      ) : (
        <button
          type="button"
          className="btn-primary min-h-11 self-start"
          disabled={busy}
          onClick={() =>
            act(async () => {
              if (!(await enablePush(overview.publicKey!))) return t('Bildirim izni verilmedi.');
            })
          }
        >
          {t('Bildirimleri aç')}
        </button>
      )}

      <fieldset className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
        <legend className="sr-only">{t('Bildirim türleri')}</legend>
        {TYPES.map(([key, label, hint]) => (
          <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 py-2">
            <input type="checkbox" className="size-5" checked={preferences[key]} onChange={(e) => save({ [key]: e.target.checked })} />
            <span>
              <span className="block text-sm font-semibold">{t(label)}</span>
              <span className="muted block text-xs">{t(hint)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="field">
          {t('Dersten kaç dakika önce')}
          <select value={preferences.leadMinutes} onChange={(e) => save({ leadMinutes: Number(e.target.value) })}>
            {[...new Set([...LEADS, preferences.leadMinutes])].sort((a, b) => a - b).map((m) => (
              <option key={m} value={m}>
                {t('{n} dk', { n: m })}
              </option>
            ))}
          </select>
        </label>
        {(['quietStart', 'quietEnd'] as const).map((key) => (
          <label key={key} className="field">
            {t(key === 'quietStart' ? 'Sessiz saat başlangıcı' : 'Sessiz saat bitişi')}
            <input
              type="time"
              value={preferences[key].slice(0, 5)}
              onChange={(e) => e.target.value && save({ [key]: e.target.value })}
            />
          </label>
        ))}
      </div>

      {overview.devices.length > 0 && (
        <div>
          <h3 className="text-sm font-bold">{t('Kayıtlı cihazlar')}</h3>
          <ul className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
            {overview.devices.map((device) => (
              <li key={device.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {device.name}
                    {device.endpoint === endpoint && ` (${t('bu cihaz')})`}
                  </span>
                  <span className="muted block text-xs">
                    {t('Eklendi: {date}', { date: new Date(device.createdAt).toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'tr-TR') })}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn min-h-11"
                  disabled={busy}
                  aria-label={t('{name} cihazını kaldır', { name: device.name })}
                  onClick={() => act(() => api.removePushDevice(device.id))}
                >
                  {t('Kaldır')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {overview.publicKey && overview.devices.length > 0 && (
        <button
          type="button"
          className="btn min-h-11 self-start"
          disabled={busy}
          onClick={() =>
            act(async () => {
              const { sent } = await api.testPush();
              return sent > 0 ? t('Deneme bildirimi gönderildi.') : t('Bildirim gönderilemedi; cihazı kaldırıp yeniden aç.');
            })
          }
        >
          {t('Deneme bildirimi gönder')}
        </button>
      )}
      {message && (
        <p className="muted text-sm" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
