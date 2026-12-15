import { useEffect, useState } from 'react';
import { api } from '../api';
import { termEnd } from '../exams';
import { getLang, t } from '../i18n';
import { confirmDialog } from './ConfirmDialog';

/** Takvime aktarma: .ics indirme ve (hesabı olanlara) webcal aboneliği. */
export function ExamExport({ guest }: { guest: boolean }) {
  const [classes, setClasses] = useState(false);
  const [until, setUntil] = useState(() => termEnd());
  const [hasSchedule, setHasSchedule] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .attendance()
      .then((a) => setHasSchedule(a.courses.some((c) => c.settings?.schedule.length)))
      .catch(() => undefined);
    if (!guest) {
      api
        .calendarSubscription()
        .then((s) => setToken(s.token))
        .catch(() => undefined);
    }
  }, [guest]);

  const withClasses = classes && hasSchedule;
  const query = (extra: Record<string, string> = {}) =>
    new URLSearchParams({ classes: String(withClasses), lang: getLang(), ...extra });
  const feed = token ? `${window.location.host}/api/calendar/${token}.ics?${query()}` : null;

  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch {
      setError(t('Sunucuya ulaşılamadı'));
    }
  }

  const download = () =>
    run(async () => {
      const blob = await api.examCalendar(query(withClasses && until ? { until } : {}));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'sinav-takvimi.ics';
      link.click();
      URL.revokeObjectURL(url);
    });

  const renew = () =>
    run(async () => {
      setToken((await api.renewCalendarSubscription()).token);
      setCopied(false);
    });

  return (
    <section className="card flex flex-col gap-3" aria-labelledby="export-title">
      <h2 id="export-title" className="text-lg font-bold tracking-tight">
        {t('Takvime aktar')}
      </h2>
      {hasSchedule && (
        <div className="flex flex-col gap-2">
          <label className="flex min-h-9 items-center gap-2 text-sm">
            <input type="checkbox" checked={classes} onChange={(e) => setClasses(e.target.checked)} />
            {t('Haftalık derslerimi de ekle (ders programından)')}
          </label>
          {classes && (
            <label className="field sm:w-56">
              {t('Dosyada derslerin son günü')}
              <input type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
            </label>
          )}
        </div>
      )}
      <button type="button" className="btn-primary min-h-11 self-start" onClick={download}>
        {t('İndir (.ics)')}
      </button>

      <h3 className="mt-1 text-sm font-bold">{t('Takvim aboneliği')}</h3>
      {guest ? (
        <p className="muted text-sm">{t('Abonelik için ücretsiz kayıt ol; misafirken dosyayı indirebilirsin.')}</p>
      ) : (
        <>
          <p className="muted text-sm">
            {t('Telefon takvimine bir kez ekle, buradaki değişiklikler kendiliğinden yansısın. Bağlantıyı kimseyle paylaşma.')}
          </p>
          {feed ? (
            <>
              <input
                readOnly
                aria-label={t('Abonelik bağlantısı')}
                className="w-full text-xs"
                value={`webcal://${feed}`}
                onFocus={(e) => e.target.select()}
              />
              <div className="flex flex-wrap gap-2">
                <a className="btn min-h-11" href={`webcal://${feed}`}>
                  {t('Takvime ekle')}
                </a>
                <button
                  type="button"
                  className="btn min-h-11"
                  onClick={() =>
                    run(async () => {
                      await navigator.clipboard.writeText(`https://${feed}`);
                      setCopied(true);
                    })
                  }
                >
                  {copied ? t('Kopyalandı') : t('Kopyala')}
                </button>
                <button
                  type="button"
                  className="btn-link min-h-11"
                  onClick={() => {
                    void confirmDialog(t('Bağlantı yenilensin mi? Eski bağlantıyla eklediğin takvim güncellenmez olur.')).then(
                      (ok) => {
                        if (ok) void renew();
                      },
                    );
                  }}
                >
                  {t('Bağlantıyı yenile')}
                </button>
              </div>
              <ul className="muted flex list-disc flex-col gap-1 pl-5 text-xs">
                <li>{t('iPhone: “Takvime ekle”ye dokun, aboneliği onayla.')}</li>
                <li>{t('Google Takvim (bilgisayarda): “Diğer takvimler” + → “URL ile” → kopyaladığın bağlantı. Güncellemeler bir günü bulabilir.')}</li>
                <li>{t('Outlook: Takvim → “Takvim ekle” → “Web’den abone ol” → kopyaladığın bağlantı.')}</li>
              </ul>
            </>
          ) : (
            <button type="button" className="btn min-h-11 self-start" onClick={renew}>
              {t('Abonelik bağlantısı oluştur')}
            </button>
          )}
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
