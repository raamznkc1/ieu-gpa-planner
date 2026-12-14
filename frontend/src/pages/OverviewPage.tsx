import { formatPercent, t, tn } from '../i18n';
import type { ReactNode } from 'react';
import { gpaTrend, gradedTerms, termCards, type TermCard, requiredEcts } from '../academic';
import { PageHeader } from '../components/AppShell';
import { GpaChart } from '../components/GpaChart';
import { Icon, type IconName } from '../components/icons';
import { GraduationIllustration } from '../components/GraduationIllustration';
import { ExamsCard } from '../components/ExamsCard';
import { GraduationRingCard } from '../components/GraduationRingCard';
import { RouteLink } from '../components/RouteLink';
import { Sparkline } from '../components/Sparkline';
import { SuggestionCard } from '../components/SuggestionCard';
import { OverviewTargetCard } from '../components/OverviewTargetCard';
import { TodayClassesCard } from '../components/TodayClassesCard';
import { TermPicksCard } from '../components/TermPicksCard';
import { usePlanData } from '../planData';
import type { Route } from '../routes';
import { termRequirement, useSavedTarget } from '../target';
import { projectTerm, useTermPicks } from '../termPicks';
import { formatDiff, formatGpa, gpaTone, graduationProgress, semesterTermLabel, type Plan, type Tone } from '../types';
import { ErrorBox } from './shared';


type StatTone = 'blue' | 'green' | 'amber';

const TILE: Record<StatTone, string> = {
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300',
};

const BAR: Record<StatTone, string> = { blue: 'bg-blue-600', green: 'bg-emerald-500', amber: 'bg-amber-500' };

/** Başlığında renkli simge kutucuğu olan istatistik kartı; altında isteğe bağlı küçük grafik ya da çubuk. */
function StatCard({
  label,
  icon,
  tone,
  children,
  foot,
  sparkline,
  percent,
}: {
  label: string;
  icon: IconName;
  tone: StatTone;
  children: ReactNode;
  foot: ReactNode;
  sparkline?: number[];
  /** İlerleme çubuğu (0–100). */
  percent?: number;
}) {
  return (
    <section className="card flex flex-col gap-2 last:col-span-2 xl:last:col-span-1" aria-label={label}>
      <h2 className="flex items-center gap-2.5 text-sm font-medium text-slate-600 dark:text-slate-300">
        <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${TILE[tone]}`}>
          <Icon name={icon} className="size-4.5" />
        </span>
        {label}
      </h2>
      <div className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-3xl dark:text-white">
        {children}
      </div>
      {sparkline && sparkline.length >= 2 && <Sparkline values={sparkline} color="var(--series-dno)" />}
      {percent != null && (
        <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <span className={`block h-full rounded-full ${BAR[tone]}`} style={{ width: `${Math.min(100, percent)}%` }} />
        </span>
      )}
      <p className="muted mt-auto text-sm">{foot}</p>
    </section>
  );
}

/** Dönem sonu tahmini GNO: "Bu dönem aldıkların" kartındaki not seçimlerine göre anında güncellenir. */
function ProjectedGpaCard({ plan }: { plan: Plan }) {
  const { summary } = usePlanData();
  const { picks } = useTermPicks(plan);
  const projection = projectTerm(plan, picks);
  const current = summary?.cumulativeGpa ?? null;
  const diff =
    projection?.gpa != null && current != null ? Math.round((projection.gpa - current) * 100) / 100 : null;
  return (
    <StatCard
      label={t('Dönem sonu tahmini GNO')}
      icon="clock"
      tone="amber"
      percent={projection?.gpa != null ? (projection.gpa / 4) * 100 : undefined}
      foot={
        projection
          ? [
              `${t('DNO')} ${formatGpa(projection.termGpa)}`,
              diff != null ? t('{diff} şimdiye göre', { diff: formatDiff(diff) }) : null,
            ]
              .filter(Boolean)
              .join(' · ')
          : t('Bu dönem aldığın ders yok')
      }
    >
      {formatGpa(projection?.gpa)}
    </StatCard>
  );
}

/** Koyu, öne çıkan GNO kartı. */
function GpaCard({
  gpa,
  delta,
  previousGpa,
  history,
}: {
  gpa: number | null;
  delta: number | null;
  previousGpa: number | null;
  history: number[];
}) {
  return (
    <section
      className="col-span-2 flex flex-col gap-2 rounded-2xl bg-slate-900 p-5 text-white shadow-sm ring-1 ring-slate-900 xl:col-span-1 dark:bg-slate-900 dark:ring-orange-500/40"
      aria-label={t('Genel not ortalaması')}
    >
      <h2 className="flex items-center gap-2.5 text-sm font-medium text-slate-300">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-orange-500 text-white">
          <Icon name="trophy" className="size-4.5" />
        </span>
        {t('Genel not ortalaması (GNO)')}
      </h2>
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
      <Sparkline values={history} color="var(--series-gno)" area />
      <p className="mt-auto text-sm text-slate-300">
        {previousGpa != null
          ? t('Önceki dönem sonu: {gpa}', { gpa: formatGpa(previousGpa) })
          : t('Notlarını girdikçe hesaplanır')}
      </p>
    </section>
  );
}

function ChartCard({ plan }: { plan: Plan }) {
  const { summary } = usePlanData();
  const latest = gradedTerms(summary).at(-1);
  if (!summary || !latest) return null;
  return (
    <section className="card flex min-w-0 flex-col gap-3 lg:col-span-2" aria-labelledby="chart-title">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="chart-title" className="text-lg font-bold tracking-tight">
          {t('Ortalama gelişimi')}
        </h2>
        <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-800 dark:bg-orange-500/15 dark:text-orange-300">
          {t('{n}. dönem', { n: latest.semester })} · {t('GNO')} {formatGpa(summary.cumulativeGpa)}
        </span>
      </div>
      <GpaChart
        key={plan.courses.length}
        terms={summary.terms}
        termLabel={(semester) => semesterTermLabel(semester, plan.startYear)}
      />
    </section>
  );
}

/** Dönem çubuğunun rengi DNO'ya göre: 3+ yeşil, 2+ sarı, 1+ turuncu, altı kırmızı. */
const TERM_BAR: Record<Tone, string> = {
  green: 'bg-emerald-500',
  yellow: 'bg-amber-400',
  orange: 'bg-orange-500',
  red: 'bg-red-500',
  gray: 'bg-slate-300 dark:bg-slate-600',
};

function TermTile({ card }: { card: TermCard }) {
  const width = card.ongoing ? 100 : card.gpa != null ? (card.gpa / 4) * 100 : 0;
  const tone = gpaTone(card.gpa);
  return (
    <RouteLink
      route="semesters"
      hash={`donem-${card.semester}`}
      className={`flex w-44 shrink-0 snap-start flex-col wide:w-auto gap-2 rounded-2xl border bg-white p-4 transition hover:shadow-sm dark:bg-slate-900 ${
        card.ongoing
          ? 'border-orange-400 ring-1 ring-orange-400 dark:border-orange-500 dark:ring-orange-500'
          : 'border-slate-200 hover:border-orange-300 dark:border-slate-800 dark:hover:border-orange-500/50'
      }`}
    >
      <span className="flex items-center justify-between gap-1.5">
        <span className="text-sm font-semibold text-slate-900 dark:text-white">{t('{n}. dönem', { n: card.semester })}</span>
        {card.best && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[0.6875rem] font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
            {t('En iyi')}
          </span>
        )}
        {card.ongoing && (
          <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[0.6875rem] font-semibold text-white">
            {t('Aktif')}
          </span>
        )}
      </span>
      {card.termLabel && <span className="muted -mt-1.5 text-xs">{card.termLabel}</span>}
      <span
        className={`text-2xl font-extrabold tabular-nums ${card.ongoing ? 'text-orange-600 dark:text-orange-400' : ''}`}
      >
        {card.ongoing ? t('Devam') : formatGpa(card.gpa)}
      </span>
      <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <span
          data-testid="term-bar"
          className={`block h-full rounded-full ${card.ongoing ? 'bg-orange-500' : TERM_BAR[tone]}`}
          style={{ width: `${width}%` }}
        />
      </span>
      <span className="muted text-xs">
        {card.ongoing ? t('{n} AKTS alınıyor', { n: card.ects }) : `${t('DNO')} · ${t('{n} AKTS', { n: card.ects })}`}
      </span>
    </RouteLink>
  );
}

/** Selamlamanın altındaki cümle: bu dönem kaç ders alındığı ve hedefe ulaşmak için gereken ortalama. */
function Greeting({ plan }: { plan: Plan }) {
  const target = useSavedTarget();
  const count = plan.courses.filter((c) => c.status === 'IN_PROGRESS').length;
  if (count === 0) return <>{t('Akademik durumun tek bakışta. Notlarını girdikçe her şey kendiliğinden güncellenir.')}</>;
  const taking = t('Bu dönem {n} ders alıyorsun.', { n: count });
  const strong = (text: string) => <strong className="text-orange-700 tabular-nums dark:text-orange-400">{text}</strong>;
  if (target == null) {
    return (
      <>
        {taking}{' '}
        <RouteLink route="target" className="btn-link">
          {t('Hedef GNO belirle')}
        </RouteLink>
        {t(', bu dönem gereken ortalamayı burada gör.')}
      </>
    );
  }
  const need = termRequirement(plan, target);
  return (
    <>
      {taking}{' '}
      {need?.kind === 'needed' &&
        tn('Hedefine ulaşmak için ortalama {average} yapman yeterli.', { average: strong(formatGpa(need.average)) })}
      {need?.kind === 'secured' &&
        tn("Hedefin güvende: hangi notu alırsan al GNO'n {target} altına düşmez.", { target: strong(formatGpa(target)) })}
      {need?.kind === 'unreachable' &&
        tn("Hepsi AA olsa bile bu dönem sonunda GNO'n en fazla {best} olur; hedefine sonraki dönemlerde yaklaşırsın.", {
          best: strong(formatGpa(need.best)),
        })}
    </>
  );
}

/** Hızlı işlemler: her birinin simge kutucuğu ayrı renkte. */
const ACTIONS: { route: Route; icon: IconName; label: string; hint: string; tile: string }[] = [
  {
    route: 'target',
    icon: 'target',
    label: 'Hedef GNO belirle',
    hint: 'Hangi ortalama gerekiyor?',
    tile: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
  },
  {
    route: 'simulation',
    icon: 'chart',
    label: 'Not simülasyonu',
    hint: 'Ya şu notları alırsam?',
    tile: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  },
  {
    route: 'transcript',
    icon: 'upload',
    label: 'Transkript yükle',
    hint: 'Notları PDF’ten al',
    tile: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  {
    route: 'semesters',
    icon: 'plus',
    label: 'Ders ekle',
    hint: 'Seçmeli ya da ek ders',
    tile: 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300',
  },
  {
    route: 'graduation',
    icon: 'cap',
    label: 'Mezuniyet takibi',
    hint: 'Eksik dersler',
    tile: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  },
  {
    route: 'settings',
    icon: 'settings',
    label: 'Ayarlar',
    hint: 'Bölüm, müfredat ve başlangıç yılı',
    tile: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  },
];

/** Genel Bakış: akademik durumun özeti. */
export function OverviewPage({ plan }: { plan: Plan }) {
  const { summary, me } = usePlanData();
  const firstName = me?.displayName?.trim().split(/\s+/)[0];
  const trend = gpaTrend(summary);
  const required = requiredEcts(plan, summary);
  const completed = summary?.completedEcts ?? 0;
  const cards = termCards(plan, summary);
  const graded = gradedTerms(summary);
  const progress = graduationProgress(completed, 0, required);

  return (
    <div className="flex flex-col gap-4 sm:gap-5 wide:grid wide:grid-cols-[minmax(0,1fr)_360px] wide:items-start">
      <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
        <PageHeader
          title={firstName ? t('Merhaba {name}', { name: firstName }) : t('Merhaba')}
          subtitle={<Greeting plan={plan} />}
          actions={<GraduationIllustration className="-my-4 hidden h-28 w-auto shrink-0 sm:block lg:h-32" />}
        />
        <ErrorBox />
        <TodayClassesCard />
        <ExamsCard plan={plan} />

        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <GpaCard
            gpa={summary?.cumulativeGpa ?? null}
            delta={trend.delta}
            previousGpa={trend.previousGpa}
            history={graded.map((term) => term.cumulativeGpa!).filter((v) => v != null)}
          />
          <StatCard
            label={t("Son dönemin DNO'su")}
            icon="chart"
            tone="blue"
            sparkline={graded.map((term) => term.termGpa!)}
            foot={
              trend.latest
                ? `${t('{n}. dönem', { n: trend.latest.semester })} · ${t('{n} AKTS', { n: trend.latest.termEcts })}`
                : t('Henüz notlu dönem yok')
            }
          >
            {formatGpa(trend.latest?.termGpa)}
          </StatCard>
          <StatCard
            label={t('Tamamlanan AKTS')}
            icon="check"
            tone="green"
            percent={progress.completedPercent}
            foot={t("Mezuniyetin {percent}'si", { percent: formatPercent(progress.completedPercent) })}
          >
            {completed}
            <span className="muted text-lg font-semibold"> / {required}</span>
          </StatCard>
          <ProjectedGpaCard plan={plan} />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <ChartCard plan={plan} />
          <SuggestionCard plan={plan} />
        </div>

        {cards.length > 0 && (
          <section className="card flex min-w-0 flex-col gap-3" aria-labelledby="terms-title">
            <div className="flex items-center justify-between">
              <h2 id="terms-title" className="text-lg font-bold tracking-tight">
                {t('Dönemlerim')}
              </h2>
              <RouteLink route="semesters" className="btn-link text-sm">
                {t('Tümünü gör')} →
              </RouteLink>
            </div>
            {/* Geniş ekranda bütün dönemler tek satırda; daha darda yatay kaydırılır */}
            <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pt-0.5 pb-2 sm:-mx-5 sm:px-5 wide:grid wide:auto-cols-[minmax(8.5rem,1fr)] wide:grid-flow-col">
              {cards.map((card) => (
                <TermTile key={card.semester} card={card} />
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="actions-title" className="@container flex flex-col gap-3">
          <h2 id="actions-title" className="text-lg font-bold tracking-tight">
            {t('Hızlı işlemler')}
          </h2>
          {/* Izgaranın kendi genişliğine göre: 6 kutu sığarsa tek satır (ok gizlenir, simge küçülür ki başlık tek
              satıra sığsın), sığmazsa 3'lü iki satır; 5+1 gibi dengesiz dizilim olmaz (bkz. styles.css) */}
          <div className="grid gap-3 @actions-2:grid-cols-2 @actions-3:grid-cols-3 @actions-6:grid-cols-6 @actions-6:gap-2.5">
            {ACTIONS.map((a) => (
              <RouteLink
                key={a.label}
                route={a.route}
                className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition @actions-6:gap-2 @actions-6:p-2.5 hover:border-orange-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-orange-500/50"
              >
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-xl @actions-6:size-8 @actions-6:rounded-lg ${a.tile}`}
                >
                  <Icon name={a.icon} className="size-5 @actions-6:size-4.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold whitespace-nowrap text-slate-900 dark:text-white">
                    {t(a.label)}
                  </span>
                  <span className="muted block truncate text-xs @actions-6:hidden">{t(a.hint)}</span>
                </span>
                <Icon
                  name="chevronRight"
                  className="size-4.5 shrink-0 text-slate-400 transition @actions-6:hidden group-hover:translate-x-0.5 group-hover:text-orange-600 dark:group-hover:text-orange-400"
                />
              </RouteLink>
            ))}
          </div>
        </section>
      </div>

      {/* Geniş ekranda sağ sütun; daha dar ekranlarda ana içeriğin altında, telefonda alt alta */}
      <aside aria-label={t('Bu dönem')} className="grid items-start gap-4 sm:gap-5 lg:grid-cols-2 wide:grid-cols-1">
        <TermPicksCard plan={plan} />
        <div className="flex flex-col gap-4 sm:gap-5">
          <GraduationRingCard plan={plan} />
          <OverviewTargetCard plan={plan} />
        </div>
      </aside>
    </div>
  );
}
