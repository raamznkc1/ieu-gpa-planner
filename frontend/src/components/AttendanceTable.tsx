import { formatHours, STATUS, type Allowance, type AttendanceCourse } from '../attendance';
import { t } from '../i18n';
import { TONE_CLASSES } from './tones';

/** Dersi tabloda ayırt eden renk; durum rengi ayrıca etikette. */
const COLORS = [
  { bar: 'bg-sky-500', soft: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200' },
  { bar: 'bg-violet-500', soft: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200' },
  { bar: 'bg-emerald-500', soft: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200' },
  { bar: 'bg-pink-500', soft: 'bg-pink-100 text-pink-800 dark:bg-pink-500/20 dark:text-pink-200' },
  { bar: 'bg-amber-500', soft: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200' },
  { bar: 'bg-teal-500', soft: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200' },
  { bar: 'bg-indigo-500', soft: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200' },
  { bar: 'bg-rose-500', soft: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200' },
];

/** "kullanılan / hak" ve altında doluluk çubuğu; o türde ders yoksa çizgi. */
function Hours({ allowance, bar }: { allowance: Allowance | null; bar: string }) {
  if (!allowance) return <span className="muted">—</span>;
  const { usedHours, allowedHours } = allowance;
  const percent = usedHours > 0 ? Math.min(100, allowedHours > 0 ? (usedHours / allowedHours) * 100 : 100) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="whitespace-nowrap">
        <strong className="text-base">{formatHours(usedHours)}</strong>
        <span className="muted text-xs"> / {formatHours(allowedHours)}</span>
      </span>
      <span className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
        <span className={`block h-full rounded-full ${bar}`} style={{ width: `${percent}%` }} />
      </span>
    </div>
  );
}

/** Hangi dersten kaç saat devamsızlık yapıldı. */
export function AttendanceTable({ courses }: { courses: AttendanceCourse[] }) {
  const rows = courses
    .filter((course) => course.settings)
    .map((course, i) => ({
      course,
      color: COLORS[i % COLORS.length],
      total: course.absences.reduce((sum, entry) => sum + entry.hours, 0),
    }));
  if (!rows.length) return null;
  const total = rows.reduce((sum, row) => sum + row.total, 0);

  return (
    <section data-tour="att-table" className="card flex flex-col gap-3" aria-labelledby="absence-table-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="absence-table-title" className="text-lg font-bold tracking-tight">
          {t('Ders ders devamsızlık')}
        </h2>
        <p className="muted text-sm tabular-nums">{t('Toplam {n} saat kaçırıldı', { n: formatHours(total) })}</p>
      </div>
      <table className="w-full table-fixed text-left text-sm tabular-nums">
        <thead>
          <tr className="muted border-b border-slate-200 text-xs dark:border-slate-800">
            <th scope="col" className="w-[36%] py-2 font-semibold">{t('Ders')}</th>
            <th scope="col" className="px-2 py-2 font-semibold">{t('Teorik')}</th>
            <th scope="col" className="px-2 py-2 font-semibold">{t('Uygulama')}</th>
            <th scope="col" className="w-16 py-2 text-right font-semibold">{t('Toplam')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map(({ course, color, total }) => (
            <tr key={course.courseId}>
              <th scope="row" className="py-3 pr-1 align-top font-semibold">
                <span className="flex items-center gap-2">
                  <span className={`h-4 w-1.5 shrink-0 rounded-full ${color.bar}`} aria-hidden="true" />
                  {course.courseCode}
                </span>
                <span className="muted hidden truncate pl-3.5 text-xs font-medium sm:block">{course.courseName}</span>
                {course.status && (
                  <span
                    className={`mt-1 inline-block rounded-full border px-1.5 py-0.5 whitespace-nowrap sm:ml-3.5 sm:px-2 text-[0.6875rem] font-semibold ${TONE_CLASSES[STATUS[course.status].tone]}`}
                  >
                    {t(STATUS[course.status].label)}
                  </span>
                )}
              </th>
              <td className="px-2 py-3 align-top">
                <Hours allowance={course.theory} bar={color.bar} />
              </td>
              <td className="px-2 py-3 align-top">
                <Hours allowance={course.practice} bar={color.bar} />
              </td>
              <td className="py-3 text-right align-top">
                <span className={`inline-block min-w-9 rounded-lg px-2 py-1 text-center font-bold ${color.soft}`}>
                  {formatHours(total)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
