import { t, tn } from '../i18n';
import { navigate } from '../routes';
import { retakeSuggestions, setPendingSimulation, termProjection } from '../suggestions';
import { formatGpa, type Plan } from '../types';
import { Icon } from './icons';
import { RouteLink } from './RouteLink';

const strong = (text: string) => <strong className="font-semibold text-white">{text}</strong>;

/**
 * Lacivert "Öneri" kartı: FF/FD/DD notlu dersler tekrar alınırsa GNO'nun ne kadar artacağı (en etkili iki ders).
 * Tekrar edilecek ders yoksa bu dönemin dersleri BB ile geçilirse GNO'yu gösterir.
 */
export function SuggestionCard({ plan }: { plan: Plan }) {
  const retakes = retakeSuggestions(plan).slice(0, 2);
  const inProgress = plan.courses.filter((c) => c.status === 'IN_PROGRESS');
  const projected = termProjection(plan, 'BB');

  function tryInSimulation() {
    setPendingSimulation(
      retakes.length
        ? retakes.map((r) => ({ courseCode: r.courseCode, ects: r.ects, grade: r.to }))
        : inProgress.map((c) => ({ courseCode: c.courseCode, ects: c.ects, grade: 'BB' as const })),
    );
    navigate('simulation');
  }

  let body;
  if (retakes.length) {
    const top = retakes[0];
    body = (
      <>
        <p className="text-sm leading-relaxed text-slate-300">
          {tn(
            "{from} aldığın {code} dersini tekrar alıp {to} ile geçersen GNO'n {gpa} olur. En çok etki eden ders bu.",
            { from: strong(top.from), code: strong(top.courseCode), to: strong(top.to), gpa: strong(formatGpa(top.newGpa)) },
          )}
        </p>
        <ul className="flex flex-col gap-2" aria-label={t('Tekrar alınabilecek dersler')}>
          {retakes.map((r) => (
            <li
              key={r.courseCode}
              className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.06] px-3 py-2.5 text-sm ring-1 ring-white/10"
            >
              <span className="min-w-0">
                <span className="block truncate font-semibold text-white" title={r.courseName}>
                  {r.courseCode}
                </span>
                <span className="text-xs text-slate-400">
                  {r.from} → {r.to}
                </span>
              </span>
              <span className="shrink-0 font-bold text-emerald-300 tabular-nums">+{formatGpa(r.gain)}</span>
            </li>
          ))}
        </ul>
      </>
    );
  } else if (projected != null) {
    body = (
      <>
        <p className="text-sm leading-relaxed text-slate-300">
          {tn("Tekrar alman gereken düşük notlu ders yok. Bu dönemki {n} dersin hepsinden BB alırsan GNO'n {gpa} olur.", {
            n: inProgress.length,
            gpa: strong(formatGpa(projected)),
          })}
        </p>
        <ul className="flex flex-col gap-2" aria-label={t('Bu dönemin notlarına göre GNO')}>
          {(['AA', 'BB', 'CC'] as const).map((grade) => (
            <li
              key={grade}
              className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.06] px-3 py-2.5 text-sm ring-1 ring-white/10"
            >
              <span className="text-slate-300">{t('Hepsi {grade} olursa', { grade })}</span>
              <span className="font-bold text-white tabular-nums">{formatGpa(termProjection(plan, grade))}</span>
            </li>
          ))}
        </ul>
      </>
    );
  } else {
    body = (
      <p className="text-sm leading-relaxed text-slate-300">
        {t(
          'Tekrar alman gereken düşük notlu ders yok. Bir hedef GNO belirle; her dönem hangi ortalamayı yapman gerektiğini gösterelim.',
        )}
      </p>
    );
  }

  return (
    <section
      aria-labelledby="suggestion-title"
      className="flex flex-col gap-4 rounded-2xl bg-slate-900 p-5 text-white shadow-sm ring-1 ring-slate-900 dark:ring-slate-800"
    >
      <h2 id="suggestion-title" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-400 text-slate-900">
          <Icon name="bulb" className="size-5" />
        </span>
        {t('Öneri')}
      </h2>
      {body}
      <div className="mt-auto">
        {retakes.length || projected != null ? (
          <button
            type="button"
            onClick={tryInSimulation}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-900/30 transition hover:bg-orange-500"
          >
            {t('Simülasyonda dene')} <Icon name="arrowRight" className="size-4" />
          </button>
        ) : (
          <RouteLink
            route="target"
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-500"
          >
            {t('Hedef GNO belirle')} <Icon name="arrowRight" className="size-4" />
          </RouteLink>
        )}
      </div>
    </section>
  );
}
