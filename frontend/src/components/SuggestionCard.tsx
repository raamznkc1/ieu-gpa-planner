import { t, tn } from '../i18n';
import { navigate } from '../routes';
import { heavyCourses, retakeSuggestions, setPendingSimulation } from '../suggestions';
import { termRequirement, useSavedTarget } from '../target';
import { useTermPicks } from '../termPicks';
import { formatGpa, type Plan } from '../types';
import { Icon } from './icons';
import { RouteLink } from './RouteLink';

const strong = (text: string) => <strong className="font-semibold text-white">{text}</strong>;

/**
 * Lacivert "Öneri" kartı: FF/FD/DD notlu dersler tekrar alınırsa GNO'nun ne kadar artacağı (en etkili iki ders).
 * Tekrar edilecek ders yoksa bu dönemin en çok AKTS'li derslerini öne çıkarır: notları GNO'yu en çok onlar etkiler.
 */
export function SuggestionCard({ plan }: { plan: Plan }) {
  const retakes = retakeSuggestions(plan).slice(0, 2);
  const heavy = heavyCourses(plan);
  const { picks } = useTermPicks(plan);
  const target = useSavedTarget();
  const need = target == null ? null : termRequirement(plan, target);

  function tryInSimulation() {
    setPendingSimulation(
      retakes.length
        ? retakes.map((r) => ({ courseCode: r.courseCode, ects: r.ects, grade: r.to }))
        : // "Bu dönem aldıkların" kartındaki seçimlerle
          plan.courses
            .filter((c) => c.status === 'IN_PROGRESS')
            .map((c) => ({ courseCode: c.courseCode, ects: c.ects, grade: picks[c.courseCode] })),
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
  } else if (heavy.length) {
    body = (
      <>
        <p className="text-sm leading-relaxed text-slate-300">
          {t('Tekrar alman gereken düşük notlu ders yok.')}{' '}
          {need?.kind === 'needed'
            ? tn("Hedefine ulaşmak için bu dönem en az {average} ortalama gerekiyor; en çok AKTS'li derslerine odaklan.", {
                average: strong(formatGpa(need.average)),
              })
            : t("GNO'nu en çok en yüksek AKTS'li derslerin etkiler; önce onlara odaklan.")}
        </p>
        <ul className="flex flex-col gap-2" aria-label={t("En çok AKTS'li dersler")}>
          {heavy.map((c) => (
            <li
              key={c.courseCode}
              className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.06] px-3 py-2.5 text-sm ring-1 ring-white/10"
            >
              <span className="min-w-0">
                <span className="block truncate font-semibold text-white" title={c.courseName}>
                  {c.courseCode}
                </span>
                <span className="text-xs text-slate-400">{t('{n} AKTS', { n: c.ects })}</span>
              </span>
              <span className="shrink-0 text-right text-xs text-slate-300 tabular-nums">
                {tn('bir harf: {gpa} GNO', {
                  gpa: <strong className="font-bold text-emerald-300">±{formatGpa(c.perLetter)}</strong>,
                })}
              </span>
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
        {retakes.length || heavy.length ? (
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
