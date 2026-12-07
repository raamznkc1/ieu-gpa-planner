import { t } from '../i18n';
import { usePlanData } from '../planData';
import { currentCourses, PICK_GRADES, projectTerm, useTermPicks, type PickGrade } from '../termPicks';
import { formatDiff, formatGpa, gradeTone, type Plan } from '../types';
import { RouteLink } from './RouteLink';
import { TONE_CLASSES } from './tones';

/**
 * "Bu dönem aldıkların": her derse hedef harf notu seçilir, altta dönem sonu DNO/GNO tahmini anında güncellenir.
 * Yalnızca simülasyon: kayıtlı notlara dokunmaz, seçimler tarayıcıda saklanır.
 */
export function TermPicksCard({ plan, className = '' }: { plan: Plan; className?: string }) {
  const { summary } = usePlanData();
  const { picks, setPick } = useTermPicks(plan);
  const courses = currentCourses(plan);
  const projection = projectTerm(plan, picks);
  const current = summary?.cumulativeGpa ?? null;
  const diff =
    projection?.gpa != null && current != null ? Math.round((projection.gpa - current) * 100) / 100 : null;

  return (
    <section className={`card flex flex-col gap-3 ${className}`} aria-labelledby="term-picks-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="term-picks-title" className="text-lg font-bold tracking-tight">
          {t('Bu dönem aldıkların')}
        </h2>
        {projection && <span className="muted text-xs tabular-nums">{t('{n} AKTS', { n: projection.ects })}</span>}
      </div>

      {courses.length === 0 ? (
        <p className="muted text-sm">
          {t('Bu dönem aldığın ders yok. Dönemlerim sayfasında dersleri "Alıyorum" olarak işaretle.')}{' '}
          <RouteLink route="semesters" className="btn-link">
            {t('Dönemlerim')}
          </RouteLink>
        </p>
      ) : (
        <>
          <p className="muted -mt-1 text-xs">{t('Hedef notlarını seç; kayıtlı notların değişmez.')}</p>
          <ul className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
            {courses.map((c) => {
              const grade = picks[c.courseCode];
              return (
                <li key={c.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm">
                      <span className="font-semibold text-slate-900 dark:text-white">{c.courseCode}</span>
                      <span className="muted text-xs"> · {t('{n} AKTS', { n: c.ects })}</span>
                    </span>
                    <span className="muted block truncate text-xs" title={c.courseName}>
                      {c.courseName}
                    </span>
                  </span>
                  <select
                    aria-label={t('{code} hedef notu', { code: c.courseCode })}
                    className={`w-[4.75rem] shrink-0 rounded-full font-bold tabular-nums transition-colors ${TONE_CLASSES[gradeTone(grade)]}`}
                    value={grade}
                    onChange={(e) => setPick(c.courseCode, e.target.value as PickGrade)}
                  >
                    {PICK_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </li>
              );
            })}
          </ul>
          {projection && (
            <div
              className="flex items-end justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white ring-1 ring-slate-900 dark:ring-slate-700"
              aria-label={t('Dönem sonu tahmini')}
              role="group"
            >
              <span className="text-sm text-slate-300">
                {t('Dönem sonu tahmini')}
                <span className="block font-semibold text-white tabular-nums">
                  {t('DNO')} {formatGpa(projection.termGpa)}
                </span>
              </span>
              <span className="text-right">
                <span className="block text-3xl font-extrabold tracking-tight tabular-nums" data-testid="projected-gno">
                  {formatGpa(projection.gpa)}
                </span>
                {diff != null && (
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      diff > 0 ? 'text-emerald-300' : diff < 0 ? 'text-red-300' : 'text-slate-300'
                    }`}
                  >
                    {diff !== 0 && <span aria-hidden="true">{diff > 0 ? '▲ ' : '▼ '}</span>}
                    {t('{diff} şimdiye göre', { diff: formatDiff(diff) })}
                  </span>
                )}
              </span>
            </div>
          )}
        </>
      )}
    </section>
  );
}
