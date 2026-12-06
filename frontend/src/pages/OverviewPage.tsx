import { useState, type ReactNode } from 'react';
import { estimateGraduation, gpaTrend, gradedTerms, inProgress, termCards, type TermCard } from '../academic';
import { PageHeader } from '../components/AppShell';
import { GpaChart, type SeriesKey } from '../components/GpaChart';
import { Icon, type IconName } from '../components/icons';
import { RouteLink } from '../components/RouteLink';
import { usePlanData } from '../planData';
import type { Route } from '../routes';
import { formatDiff, formatGpa, graduationProgress, type Plan } from '../types';
import { ErrorBox } from './shared';

const percent = (v: number) => `%${Math.round(v)}`;

function StatCard({ label, children, foot }: { label: string; children: ReactNode; foot: ReactNode }) {
  return (
    <section className="card flex flex-col gap-1.5 last:col-span-2 xl:last:col-span-1" aria-label={label}>
      <h2 className="muted text-sm font-medium">{label}</h2>
      <div className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-3xl dark:text-white">
        {children}
      </div>
      <p className="muted text-sm">{foot}</p>
    </section>
  );
}

/** Koyu, öne çıkan GNO kartı. */
function GpaCard({ gpa, delta, previousGpa }: { gpa: number | null; delta: number | null; previousGpa: number | null }) {
  return (
    <section
      className="col-span-2 flex flex-col gap-1.5 rounded-2xl bg-slate-900 p-5 text-white shadow-sm ring-1 ring-slate-900 xl:col-span-1 dark:bg-orange-500/10 dark:ring-orange-500/40"
      aria-label="Genel not ortalaması"
    >
      <h2 className="text-sm font-medium text-slate-300">Genel not ortalaması (GNO)</h2>
      <div className="flex items-baseline gap-2.5">
        <span className="text-4xl font-extrabold tracking-tight tabular-nums" data-testid="gno">
          {formatGpa(gpa)}
        </span>
        {delta != null && delta !== 0 && (
          <span
            className={`rounded-full px-2 py-0.5 text-sm font-semibold tabular-nums ${
              delta > 0 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-red-400/15 text-red-300'
            }`}
          >
            <span aria-hidden="true">{delta > 0 ? '▲' : '▼'}</span> {formatDiff(delta)}
          </span>
        )}
      </div>
      <p className="text-sm text-slate-300">
        {previousGpa != null ? `Önceki dönem sonu: ${formatGpa(previousGpa)}` : 'Notlarını girdikçe hesaplanır'}
      </p>
    </section>
  );
}

function ChartCard({ plan }: { plan: Plan }) {
  const { summary } = usePlanData();
  const [series, setSeries] = useState<SeriesKey>('cumulativeGpa');
  const latest = gradedTerms(summary).at(-1);
  if (!summary || !latest) return null;
  const option = (key: SeriesKey, label: string) => (
    <button
      type="button"
      aria-pressed={series === key}
      onClick={() => setSeries(key)}
      className={`rounded-lg px-3 py-1 text-sm font-semibold transition ${
        series === key
          ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
      }`}
    >
      {label}
    </button>
  );
  return (
    <section className="card flex flex-col gap-3 lg:col-span-2" aria-labelledby="chart-title">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="chart-title" className="text-lg font-bold tracking-tight">
          Ortalama gelişimi
        </h2>
        <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-800 dark:bg-orange-500/15 dark:text-orange-300">
          {latest.semester}. dönem · GNO {formatGpa(summary.cumulativeGpa)}
        </span>
        <div
          role="group"
          aria-label="Gösterilen ortalama"
          className="ml-auto flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
        >
          {option('cumulativeGpa', 'GNO')}
          {option('termGpa', 'DNO')}
        </div>
      </div>
      <GpaChart key={`${series}-${plan.courses.length}`} terms={summary.terms} series={[series]} />
    </section>
  );
}

function GraduationCard({ plan }: { plan: Plan }) {
  const { summary } = usePlanData();
  const required = summary?.requiredEcts ?? 240;
  const completed = summary?.completedEcts ?? 0;
  const current = inProgress(plan);
  const progress = graduationProgress(completed, current.ects, required);
  const estimate = estimateGraduation(plan, summary);
  const row = (dot: string, label: string, value: ReactNode) => (
    <div className="flex items-center gap-2 text-sm">
      <span aria-hidden="true" className={`size-2.5 rounded-full ${dot}`} />
      <span className="muted">{label}</span>
      <span className="ml-auto font-semibold tabular-nums">{value}</span>
    </div>
  );
  return (
    <section className="card flex flex-col gap-3" aria-labelledby="grad-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="grad-title" className="text-lg font-bold tracking-tight">
          Mezuniyet ilerlemesi
        </h2>
        <span className="text-2xl font-extrabold tabular-nums">{percent(progress.completedPercent)}</span>
      </div>
      <div
        className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
        role="img"
        aria-label={`${completed} / ${required} AKTS tamamlandı, ${current.ects} AKTS bu dönem alınıyor`}
      >
        <div className="rounded-full bg-orange-600" style={{ width: `${progress.completedPercent}%` }} />
        {progress.inProgressPercent > 0 && (
          <div className="rounded-full bg-orange-300 dark:bg-orange-300/60" style={{ width: `${progress.inProgressPercent}%` }} />
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        {row('bg-orange-600', 'Tamamlanan', `${completed} AKTS`)}
        {row('bg-orange-300 dark:bg-orange-300/60', 'Bu dönem alınan', `${current.ects} AKTS`)}
        {row('bg-slate-200 dark:bg-slate-700', 'Kalan', `${Math.max(0, required - completed - current.ects)} AKTS`)}
      </div>
      <div className="mt-1 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
        <span className="muted text-sm">Tahmini mezuniyet</span>
        <strong className="text-slate-900 dark:text-white">{estimate.label}</strong>
      </div>
      <RouteLink route="graduation" className="btn-link mt-auto self-start text-sm">
        Eksik derslerini gör →
      </RouteLink>
    </section>
  );
}

function TermTile({ card }: { card: TermCard }) {
  const width = card.gpa != null ? (card.gpa / 4) * 100 : 0;
  return (
    <RouteLink
      route="semesters"
      hash={`donem-${card.semester}`}
      className="flex w-44 shrink-0 snap-start flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-orange-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-orange-500/50"
    >
      <span className="flex items-center gap-1.5">
        <span className="text-sm font-semibold text-slate-900 dark:text-white">{card.semester}. dönem</span>
        {card.best && (
          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-amber-900 dark:bg-amber-400/15 dark:text-amber-300">
            ★ En iyi
          </span>
        )}
        {card.ongoing && (
          <span className="rounded-full bg-sky-100 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-sky-900 dark:bg-sky-400/15 dark:text-sky-300">
            Devam
          </span>
        )}
      </span>
      {card.termLabel && <span className="muted -mt-1.5 text-xs">{card.termLabel}</span>}
      <span className="text-2xl font-extrabold tabular-nums">{card.ongoing ? '—' : formatGpa(card.gpa)}</span>
      <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <span className="block h-full rounded-full bg-orange-600" style={{ width: `${width}%` }} />
      </span>
      <span className="muted text-xs">
        {card.ongoing ? `${card.ects} AKTS alınıyor` : `DNO · ${card.ects} AKTS`}
      </span>
    </RouteLink>
  );
}

const ACTIONS: { route: Route; icon: IconName; label: string; hint: string }[] = [
  { route: 'target', icon: 'target', label: 'Hedef GNO belirle', hint: 'Hangi ortalama gerekiyor?' },
  { route: 'simulation', icon: 'chart', label: 'Not simülasyonu', hint: 'Ya şu notları alırsam?' },
  { route: 'transcript', icon: 'upload', label: 'Transkript yükle', hint: 'Notları PDF’ten al' },
  { route: 'semesters', icon: 'plus', label: 'Ders ekle', hint: 'Seçmeli ya da ek ders' },
  { route: 'graduation', icon: 'cap', label: 'Mezuniyet takibi', hint: 'Eksik dersler' },
];

/** Genel Bakış: akademik durumun özeti. */
export function OverviewPage({ plan }: { plan: Plan }) {
  const { summary, me } = usePlanData();
  const firstName = me?.displayName?.trim().split(/\s+/)[0];
  const trend = gpaTrend(summary);
  const current = inProgress(plan);
  const required = summary?.requiredEcts ?? 240;
  const completed = summary?.completedEcts ?? 0;
  const cards = termCards(plan, summary);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader
        title={firstName ? `Merhaba ${firstName}` : 'Merhaba'}
        subtitle="Akademik durumun tek bakışta. Notlarını girdikçe her şey kendiliğinden güncellenir."
      />
      <ErrorBox />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <GpaCard gpa={summary?.cumulativeGpa ?? null} delta={trend.delta} previousGpa={trend.previousGpa} />
        <StatCard
          label="Son dönemin DNO'su"
          foot={trend.latest ? `${trend.latest.semester}. dönem · ${trend.latest.termEcts} AKTS` : 'Henüz notlu dönem yok'}
        >
          {formatGpa(trend.latest?.termGpa)}
        </StatCard>
        <StatCard
          label="Tamamlanan AKTS"
          foot={`Mezuniyetin ${percent(graduationProgress(completed, 0, required).completedPercent)}'si`}
        >
          {completed}
          <span className="muted text-lg font-semibold"> / {required}</span>
        </StatCard>
        <StatCard
          label="Kalan AKTS"
          foot={current.ects > 0 ? `Bu dönem ${current.ects} AKTS alıyorsun` : 'Bu dönem ders seçilmedi'}
        >
          {Math.max(0, required - completed)}
        </StatCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard plan={plan} />
        <GraduationCard plan={plan} />
      </div>

      {cards.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="terms-title">
          <div className="flex items-center justify-between">
            <h2 id="terms-title" className="text-lg font-bold tracking-tight">
              Dönemlerim
            </h2>
            <RouteLink route="semesters" className="btn-link text-sm">
              Tümünü gör →
            </RouteLink>
          </div>
          <div className="-mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-2 sm:mx-0 sm:px-0">
            {cards.map((card) => (
              <TermTile key={card.semester} card={card} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="actions-title" className="flex flex-col gap-3">
        <h2 id="actions-title" className="text-lg font-bold tracking-tight">
          Hızlı işlemler
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {ACTIONS.map((a) => (
            <RouteLink
              key={a.label}
              route={a.route}
              className="group flex flex-col gap-2 rounded-2xl border last:col-span-2 sm:last:col-span-1 border-slate-200 bg-white p-4 transition hover:border-orange-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-orange-500/50"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-orange-50 text-orange-700 transition group-hover:bg-orange-100 dark:bg-orange-500/15 dark:text-orange-300">
                <Icon name={a.icon} className="size-4.5" />
              </span>
              <span className="text-sm font-semibold text-slate-900 dark:text-white">{a.label}</span>
              <span className="muted -mt-1 text-xs">{a.hint}</span>
            </RouteLink>
          ))}
        </div>
      </section>
    </div>
  );
}
