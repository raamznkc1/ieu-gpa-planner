import { t, tn } from '../i18n';
import { useId, useState } from 'react';
import { PageHeader } from '../components/AppShell';
import { GpaChart } from '../components/GpaChart';
import { RetakeGainsCard } from '../components/RetakeGainsCard';
import { RouteLink } from '../components/RouteLink';
import { TargetSuggestionCard } from '../components/TargetSuggestionCard';
import { usePlanData } from '../planData';
import {
  graduationRequirement,
  parseTarget,
  savedTargetText,
  saveTarget,
  termRequirement,
  useSavedTarget,
  type Requirement,
} from '../target';
import { gradedTerms } from '../academic';
import { navigate } from '../routes';
import { simTermName } from '../simulation';
import { setPendingSimulation } from '../suggestions';
import { bestGpas, countGrades, gradeMix, roadmapMilestones, targetRoadmap, type RoadmapTerm } from '../targetPlan';
import { formatGpa, type Plan, type SemesterGpa } from '../types';

const PRESETS: { value: number; label: string }[] = [
  { value: 2, label: 'Mezuniyet sınırı' },
  { value: 3, label: 'Onur' },
  { value: 3.5, label: 'Yüksek onur' },
];

/** Kayıtlı hedef; yoksa şu anki GNO'nun üstündeki ilk yarım puan (en fazla 4). */
function initialTarget(current: number | null | undefined): string {
  const saved = savedTargetText();
  if (saved) return saved;
  const next = current == null ? 3 : Math.min(4, Math.floor(current * 2) / 2 + 0.5);
  return formatGpa(next);
}

function ResultCard({
  title,
  requirement,
  scope,
  best,
  later,
}: {
  title: string;
  requirement: Requirement;
  scope: string;
  /** Her dersten AA ile en yüksek GNO. */
  best: number | null;
  /** Yalnızca "Bu dönem" kartında: mezuniyete kadarki durum (bu dönem yetmiyorsa gösterilir). */
  later?: Requirement | null;
}) {
  const tone =
    requirement.kind === 'unreachable'
      ? 'border-red-200 dark:border-red-900/60'
      : requirement.kind === 'secured'
        ? 'border-emerald-200 dark:border-emerald-900/60'
        : 'border-slate-200/80 dark:border-slate-800';
  return (
    <section className={`card flex flex-col gap-2 ${tone}`} aria-label={title}>
      <h2 className="muted text-sm font-medium">
        {title} · {t('{n} AKTS', { n: requirement.ects })}
      </h2>
      {requirement.kind === 'needed' && (
        <>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-4xl font-extrabold tracking-tight tabular-nums">{formatGpa(requirement.average)}</span>
            <span className="text-sm font-semibold text-orange-800 dark:text-orange-300">
              → {gradeMix(requirement.average)}
            </span>
          </p>
          <p className="muted text-sm">
            {tn('{scope} ortalaması en az {average} olmalı.', {
              scope,
              average: <strong className="text-slate-900 dark:text-white">{formatGpa(requirement.average)}</strong>,
            })}
          </p>
        </>
      )}
      {requirement.kind === 'secured' && (
        <>
          <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
            <span aria-hidden="true">✓ </span>{t('Hedef güvende')}
          </p>
          <p className="muted text-sm">{t("Hangi notu alırsan al GNO'n hedefin altına düşmez.")}</p>
        </>
      )}
      {requirement.kind === 'unreachable' && (
        <>
          <p className="text-2xl font-extrabold text-red-700 dark:text-red-400">
            <span aria-hidden="true">✕ </span>
            {later === undefined ? t('Yetmiyor') : t('Bu dönem ulaşılamaz')}
          </p>
          {later !== undefined && (
            <p className="text-sm font-semibold">
              {later == null || later.kind === 'unreachable'
                ? t('Mezuniyete kadar da ulaşılamıyor.')
                : later.kind === 'secured'
                  ? t('Mezuniyete kadar ulaşılabilir.')
                  : t('Mezuniyete kadar ulaşılabilir: ortalama {average} gerekiyor.', { average: formatGpa(later.average) })}
            </p>
          )}
        </>
      )}
      {best != null && (
        <p className="muted text-sm">
          {tn('Her dersten AA alırsan GNO en fazla {best} olur.', {
            best: <strong className="text-slate-900 dark:text-white">{formatGpa(best)}</strong>,
          })}
        </p>
      )}
    </section>
  );
}

/** Hedef GNO: hedefe ulaşmak için bu dönem ve mezuniyete kadar gereken ortalama. */
export function TargetPage({ plan }: { plan: Plan }) {
  const { summary } = usePlanData();
  const inputId = useId();
  useSavedTarget(); // hesaptaki hedef sonradan yüklenince yeniden çizilsin
  // Kullanıcı yazana kadar varsayılan, GNO yüklendikçe yeniden hesaplanır
  const [typed, setText] = useState<string | null>(null);
  const text = typed ?? initialTarget(summary?.cumulativeGpa);
  const target = parseTarget(text);

  function change(next: string) {
    setText(next);
    if (parseTarget(next) != null) saveTarget(next);
  }

  const term = target == null ? null : termRequirement(plan, target);
  const graduation = target == null ? null : graduationRequirement(plan, summary, target);
  const best = bestGpas(plan, summary);
  const roadmap = target == null ? [] : targetRoadmap(plan, summary, target);
  const milestones = roadmapMilestones(summary?.cumulativeGpa, roadmap);
  // Geçmiş dönemler gerçek GNO (notlu dönemler), sonrası hedefe giden tahmin
  const chartTerms: SemesterGpa[] = [
    ...gradedTerms(summary).filter((s) => roadmap.length === 0 || s.semester < roadmap[0].semester),
    ...roadmap.map((r) => ({ semester: r.semester, label: '', termGpa: r.average, termEcts: r.ects, cumulativeGpa: r.cumulativeGpa })),
  ];

  function tryInSimulation(term: RoadmapTerm) {
    setPendingSimulation(
      term.courses.map((c) => ({ courseCode: c.courseCode, ects: c.ects, grade: c.grade })),
      term.semester,
    );
    navigate('simulation');
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <PageHeader
        title={t('Hedef GNO')}
        tour="target"
        subtitle={t("Ulaşmak istediğin GNO'yu yaz; bu dönem ve mezuniyete kadar hangi ortalamayı tutturman gerektiğini gör.")}
      />
      <section data-tour="target-input" className="card flex flex-col gap-4" aria-label={t('Hedef')}>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor={inputId} className="text-sm font-semibold">
              {t('Hedef GNO')}
            </label>
            <input
              id={inputId}
              inputMode="decimal"
              className="w-32 text-2xl font-bold tabular-nums"
              value={text}
              onChange={(e) => change(e.target.value)}
              aria-invalid={target == null}
              aria-describedby={`${inputId}-hint`}
            />
          </div>
          <p className="muted pb-2 text-sm">
            {t('Şu anki GNO:')}{' '}
            <strong className="text-slate-900 tabular-nums dark:text-white">{formatGpa(summary?.cumulativeGpa)}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('Hazır hedefler')}>
          {PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              className="btn rounded-full px-3.5 py-1.5 text-sm"
              aria-pressed={target === p.value}
              onClick={() => change(formatGpa(p.value))}
            >
              {t(p.label)} · {formatGpa(p.value)}
            </button>
          ))}
        </div>
        <p id={`${inputId}-hint`} className={target == null ? 'error' : 'muted text-xs'}>
          {target == null
            ? t('0 ile 4 arasında bir sayı yaz (ör. {example}).', { example: formatGpa(3.25) })
            : t('Hesap yaklaşıktır: tekrar alınan derslerde yeni not eskisinin yerine geçer, S/W gibi notlar ortalamaya girmez.')}
        </p>
      </section>

      {target != null && (
        <div data-tour="target-need" className="grid gap-4 sm:grid-cols-2">
          {term ? (
            <ResultCard
              title={t('Bu dönem')}
              requirement={term}
              scope={t('Bu dönem aldığın derslerin')}
              best={best.term}
              later={graduation}
            />
          ) : (
            <section className="card muted text-sm" aria-label={t('Bu dönem')}>
              {t('Bu dönem "Alıyorum" olarak işaretlenmiş ders yok.')}{' '}
              <RouteLink route="semesters" className="btn-link">
                {t("Dönemlerim'den seç")} →
              </RouteLink>
            </section>
          )}
          {graduation ? (
            <ResultCard
              title={t('Mezuniyete kadar')}
              requirement={graduation}
              scope={t('Kalan bütün derslerin')}
              best={best.graduation}
            />
          ) : (
            <section className="card muted text-sm" aria-label={t('Mezuniyete kadar')}>
              {t('Mezuniyet için gereken AKTS tamam')} 🎓
            </section>
          )}
        </div>
      )}

      {roadmap.length > 0 && target != null && (
        <section data-tour="target-road" className="card flex flex-col gap-3" aria-labelledby="target-trajectory-title">
          <div>
            <h2 id="target-trajectory-title" className="text-lg font-bold tracking-tight">
              {t('Dönem dönem yol haritası')}
            </h2>
            <p className="muted text-xs">
              {t('Geçmiş dönemler gerçek GNO; gelecek dönemler, her dönem gereken ortalamayı tutturursan hedefe giden GNO (müfredattaki dönem AKTS değerleriyle).')}
            </p>
          </div>
          <ul className="flex flex-wrap gap-2" aria-label={t('Kilometre taşları')}>
            {milestones.map((m) => (
              <li
                key={m.threshold}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${m.status.kind === 'never' ? 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'}`}
              >
                {m.threshold === 3 ? t('Onur') : t('Yüksek onur')} {formatGpa(m.threshold)} ·{' '}
                {m.status.kind === 'done'
                  ? t('şimdiden geçtin ✓')
                  : m.status.kind === 'at'
                    ? t('{term} sonunda', { term: simTermName(m.status.semester, plan.startYear) })
                    : t('bu yolla yetişmiyor')}
              </li>
            ))}
          </ul>
          <GpaChart
            terms={chartTerms}
            series={['cumulativeGpa']}
            futureFrom={roadmap[0].semester}
            target={target}
            table={false}
            termLabel={(s) => simTermName(s, plan.startYear)}
          />
          <ol className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
            {roadmap.map((r) => (
              <li key={r.semester} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
                <span className="min-w-0 flex-1 basis-56">
                  <span className="font-semibold">{simTermName(r.semester, plan.startYear)}</span>
                  <span className="muted">
                    {' '}
                    · {t('{n} AKTS', { n: r.ects })} · {t('gereken DNO')}{' '}
                  </span>
                  <strong className="tabular-nums">{formatGpa(r.average)}</strong>
                  {r.courses.length > 0 && (
                    <span className="muted block text-xs">
                      {t('Örnek:')} {countGrades(r.courses.map((c) => c.grade)).map((g) => `${g.count} ${g.grade}`).join(' + ')}
                    </span>
                  )}
                </span>
                {r.courses.length > 0 && (
                  <button type="button" className="btn px-3 py-1 text-xs" onClick={() => tryInSimulation(r)} aria-label={t('{term} dönemini simülasyonda dene', { term: simTermName(r.semester, plan.startYear) })}>
                    {t('Simülasyonda dene')}
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
      {target != null && <TargetSuggestionCard plan={plan} target={target} />}
      <RetakeGainsCard plan={plan} />
    </div>
  );
}
