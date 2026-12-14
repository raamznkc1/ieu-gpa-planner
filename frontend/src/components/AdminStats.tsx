import { getLang, t } from '../i18n';
import { useEffect, useState } from 'react';
import { api, ApiError, type StatsCounts, type StatsSummary } from '../api';
import { ROUTE_TITLES, type Route } from '../routes';

type Metric = keyof StatsCounts;

/** Toplam kutuları; ilki (günlük tekil ziyaretçi) grafikte öntanımlı gösterilir. */
export const METRICS: { key: Metric; label: string; hint: string }[] = [
  { key: 'visitors', label: 'Günlük tekil ziyaretçi', hint: 'Her gün ayrı sayılır; 30 günün toplamı.' },
  { key: 'pageViews', label: 'Sayfa görüntüleme', hint: 'Aynı kişi aynı sayfada günde bir kez.' },
  { key: 'signups', label: 'Yeni kayıt', hint: 'E-postası doğrulanan hesaplar.' },
  { key: 'guestStarts', label: 'Kayıt olmadan deneme', hint: 'Açılan misafir oturumları.' },
  { key: 'passkeyLogins', label: 'Passkey ile giriş', hint: 'Başarılı passkey girişleri.' },
  { key: 'attendanceLogs', label: 'Devamsızlık kaydı', hint: 'Devamsızlık takibine eklenen kayıtlar.' },
  { key: 'transcriptImports', label: 'Transkript yükleme', hint: 'Kullanıcı başına günde bir kez.' },
  { key: 'examAdds', label: 'Sınav ekleme', hint: 'Sınav takvimine eklenen sınavlar.' },
  { key: 'pushSubscribes', label: 'Bildirim aboneliği', hint: 'Bildirim açılan yeni cihazlar.' },
  { key: 'pushSends', label: 'Gönderilen bildirim', hint: 'Cihaza iletilen her bildirim.' },
  { key: 'quickCommands', label: 'Hızlı komut', hint: 'Komut çubuğuyla yapılan kayıtlar.' },
  { key: 'dataExports', label: 'Veri indirme', hint: '"Verilerimi indir" ile alınan dosyalar.' },
  { key: 'accountDeletes', label: 'Silinen hesap', hint: 'Kullanıcının kendisinin sildiği hesaplar.' },
  { key: 'gradeCalcs', label: 'Not hesaplayıcı', hint: 'Kullanıcı başına günde bir kez.' },
  { key: 'targetsSet', label: 'Hedef belirleme', hint: 'Kullanıcı başına günde bir kez.' },
];

const PUBLIC_PAGE_TITLES: Record<string, string> = {
  landing: 'Tanıtım sayfası',
  login: 'Giriş yap',
  register: 'Kayıt ol',
};

/** Sayaçtaki sayfa adının ekrandaki adı. */
export function statsPageTitle(page: string): string {
  const title = PUBLIC_PAGE_TITLES[page] ?? ROUTE_TITLES[page as Route];
  return title ? t(title) : page;
}

function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function dayLabel(day: string, style: 'short' | 'long' = 'short'): string {
  const locale = getLang() === 'en' ? 'en-GB' : 'tr-TR';
  return new Intl.DateTimeFormat(locale, style === 'short' ? { day: 'numeric', month: 'short' } : { dateStyle: 'medium' })
    .format(parseDay(day));
}

const numberFormat = () => new Intl.NumberFormat(getLang() === 'en' ? 'en-GB' : 'tr-TR');

/** Eksen için yuvarlak üst sınır (1, 2, 5 × 10ⁿ). */
export function niceMax(value: number): number {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find((s) => s * power >= value)!;
  return step * power;
}

/** Tek serilik günlük sütun grafiği (HTML; genişliğe göre kendiliğinden uyar). */
function DailyBarChart({ summary, metric }: { summary: StatsSummary; metric: Metric }) {
  const values = summary.days.map((d) => d[metric]);
  const max = niceMax(Math.max(...values, 0));
  const fmt = numberFormat();
  const label = t(METRICS.find((m) => m.key === metric)!.label);
  const ticks = [max, max / 2, 0];
  return (
    <figure className="mt-4" aria-label={t('{metric}, son 30 gün', { metric: label })}>
      <div className="flex gap-2">
        <div className="muted flex h-48 flex-col justify-between text-right text-xs tabular-nums" aria-hidden="true">
          {ticks.map((v) => (
            <span key={v} className="-my-2 leading-4">
              {fmt.format(v)}
            </span>
          ))}
        </div>
        <div className="relative h-48 flex-1">
          {/* Silik yatay çizgiler */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {ticks.map((v) => (
              <div key={v} className="border-t border-slate-200 dark:border-slate-700/70" />
            ))}
          </div>
          <ol className="relative flex h-full items-end gap-[2px]" aria-hidden="true">
            {summary.days.map((d, i) => {
              const value = d[metric];
              // İpucu kenarlarda grafikten taşmasın: ilk sütunlarda sola, son sütunlarda sağa yaslanır
              const align =
                i < 4 ? 'left-0' : i >= summary.days.length - 4 ? 'right-0' : 'left-1/2 -translate-x-1/2';
              return (
                <li key={d.day} className="group relative flex h-full flex-1 items-end justify-center">
                  {/* Hover alanı sütundan geniş: bütün sütun yüksekliği; ipucu sütunun hemen üstünde */}
                  <span
                    className="relative w-full max-w-6 rounded-t-[4px] bg-orange-600 transition-colors group-hover:bg-orange-700 dark:bg-orange-400 dark:group-hover:bg-orange-300"
                    style={{ height: value ? `${Math.max((value / max) * 100, 1.5)}%` : 0 }}
                  >
                    <span
                      className={`pointer-events-none absolute bottom-full z-10 mb-1.5 hidden rounded-lg bg-slate-900 px-2 py-1 text-xs whitespace-nowrap text-white shadow-lg group-hover:block dark:bg-slate-100 dark:text-slate-900 ${align}`}
                    >
                      {dayLabel(d.day)}: <strong className="tabular-nums">{fmt.format(value)}</strong>
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <div className="muted mt-1 ml-8 flex justify-between text-xs" aria-hidden="true">
        <span>{dayLabel(summary.from)}</span>
        <span>{dayLabel(summary.to)}</span>
      </div>
    </figure>
  );
}

type Load = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; summary: StatsSummary };

/** Yönetici: son 30 günün kullanım sayıları (yalnızca günlük toplamlar; kişi bilgisi yok). */
export function AdminStats() {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [metric, setMetric] = useState<Metric>('visitors');

  useEffect(() => {
    let alive = true;
    api
      .adminStats()
      .then((summary) => alive && setLoad({ state: 'ready', summary }))
      .catch(
        (err) =>
          alive &&
          setLoad({ state: 'error', message: err instanceof ApiError ? err.message : t('İstatistikler yüklenemedi') }),
      );
    return () => {
      alive = false;
    };
  }, []);

  const fmt = numberFormat();

  return (
    <section className="card" aria-labelledby="stats-title">
      <h2 id="stats-title" className="text-xl font-black tracking-tight">
        {t('Kullanım, son 30 gün')}
      </h2>
      <p className="muted text-sm">
        {t('Yalnızca günlük toplam sayılar; çerez, IP adresi ya da kişi bilgisi tutulmaz.')}
      </p>

      {load.state === 'loading' && (
        <p className="muted mt-4 text-sm" aria-busy="true">
          {t('Yükleniyor…')}
        </p>
      )}
      {load.state === 'error' && (
        <p className="error mt-4" role="alert">
          {load.message}
        </p>
      )}
      {load.state === 'ready' && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label={t('Grafikte gösterilen')}>
            {METRICS.map((m, i) => (
              <button
                key={m.key}
                type="button"
                aria-pressed={metric === m.key}
                onClick={() => setMetric(m.key)}
                title={t(m.hint)}
                className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition ${
                  i === 0 ? 'col-span-2 sm:col-span-1' : ''
                } ${
                  metric === m.key
                    ? 'border-orange-400 bg-orange-50 dark:border-orange-500/70 dark:bg-orange-500/10'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="muted text-xs font-medium">{t(m.label)}</span>
                <span className="text-2xl font-black tabular-nums" data-testid={`total-${m.key}`}>
                  {fmt.format(load.summary.totals[m.key])}
                </span>
              </button>
            ))}
          </div>

          <DailyBarChart summary={load.summary} metric={metric} />

          <details className="mt-3 text-sm">
            <summary className="btn-link w-fit cursor-pointer">{t('Tablo olarak göster')}</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[36rem]">
                <thead>
                  <tr className="muted border-b border-slate-200 text-left text-xs uppercase dark:border-slate-700">
                    <th className="py-1.5 pr-4">{t('Gün')}</th>
                    {METRICS.map((m) => (
                      <th key={m.key} className="py-1.5 pl-2 text-right">
                        {t(m.label)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...load.summary.days].reverse().map((d) => (
                    <tr key={d.day} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                      <td className="py-1.5 pr-4 whitespace-nowrap">{dayLabel(d.day, 'long')}</td>
                      {METRICS.map((m) => (
                        <td key={m.key} className="py-1.5 pl-2 text-right tabular-nums">
                          {fmt.format(d[m.key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          <h3 className="mt-5 text-sm font-bold">{t('En çok görüntülenen sayfalar')}</h3>
          {load.summary.pages.length === 0 ? (
            <p className="muted mt-1 text-sm">{t('Henüz görüntüleme yok.')}</p>
          ) : (
            <ol className="mt-2 flex flex-col gap-1.5" aria-label={t('En çok görüntülenen sayfalar')}>
              {load.summary.pages.slice(0, 8).map((p) => {
                const top = load.summary.pages[0].views || 1;
                return (
                  <li key={p.page} className="grid grid-cols-[minmax(6.5rem,12rem)_1fr_3.5rem] items-center gap-3 text-sm">
                    <span className="truncate">{statsPageTitle(p.page)}</span>
                    <span className="h-2 rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                      <span
                        className="block h-full rounded-full bg-slate-700 dark:bg-slate-300"
                        style={{ width: `${(p.views / top) * 100}%` }}
                      />
                    </span>
                    <span className="text-right tabular-nums">{fmt.format(p.views)}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
