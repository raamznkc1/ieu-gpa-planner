import { t } from '../i18n';
import { retakeGains } from '../targetPlan';
import { formatDiff, type Plan } from '../types';

/** "BB'ye çekersen GNO +0,xx": tekrar alınabilecek dersler, etkisi büyükten küçüğe. */
export function RetakeGainsCard({ plan }: { plan: Plan }) {
  const gains = retakeGains(plan);
  if (gains.length === 0) return null;
  return (
    <section className="card flex flex-col gap-2" aria-labelledby="retake-gains-title">
      <h2 id="retake-gains-title" className="text-lg font-bold tracking-tight">
        {t('Tekrar alırsan')}
      </h2>
      <p className="muted text-xs">{t("Dersi BB'ye çekersen GNO'nun ne kadar artacağı (son not geçerli).")}</p>
      <ul className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
        {gains.map(({ course, gain }) => (
          <li key={course.id} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0">
              <span className="block text-sm">
                <span className="font-semibold text-slate-900 dark:text-white">{course.courseCode}</span>
                <span className="muted text-xs">
                  {' '}
                  · {course.grade} · {t('{n} AKTS', { n: course.ects })}
                </span>
              </span>
              <span className="muted block truncate text-xs" title={course.courseName}>
                {course.courseName}
              </span>
            </span>
            <span className="shrink-0 font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
              {t('GNO')} {formatDiff(gain)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
