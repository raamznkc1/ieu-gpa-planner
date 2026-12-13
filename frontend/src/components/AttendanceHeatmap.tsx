import { isoDate, parseDate, WEEKDAYS, type AttendanceCourse } from '../attendance';
import { getLang, t } from '../i18n';

const locale = () => (getLang() === 'tr' ? 'tr-TR' : 'en-GB');

const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const monday = (date: Date) => addDays(date, -((date.getDay() + 6) % 7));
const weeksBetween = (from: Date, to: Date) => Math.round((monday(to).getTime() - from.getTime()) / (7 * 86_400_000));

/** Dönemin yaklaşık ilk haftası: güzde eylülün sonu, baharda şubatın ikinci haftası. */
export function termStart(today: Date): Date {
  const year = today.getFullYear();
  const month = today.getMonth();
  if (month >= 7) return monday(new Date(year, 8, 22));
  return monday(month === 0 ? new Date(year - 1, 8, 22) : new Date(year, 1, 9));
}

/** 0, 1, 2, 3+ kaçırılan saat. */
const LEVELS = [
  'bg-slate-100 dark:bg-slate-800',
  'bg-orange-200 dark:bg-orange-500/35',
  'bg-orange-400 dark:bg-orange-500/65',
  'bg-orange-600 dark:bg-orange-500',
];

/** Haftalık takvim: sütunlar haftalar, satırlar günler; koyuluk o gün kaçırılan saat. */
export function AttendanceHeatmap({ courses, today = new Date() }: { courses: AttendanceCourse[]; today?: Date }) {
  const missed = new Map<string, { codes: string[]; hours: number }>();
  for (const course of courses) {
    for (const entry of course.absences) {
      const day = missed.get(entry.date) ?? { codes: [], hours: 0 };
      missed.set(entry.date, { codes: [...new Set([...day.codes, course.courseCode])], hours: day.hours + entry.hours });
    }
  }
  const dates = [...missed.keys()].sort();
  let start = termStart(today);
  if (dates.length && parseDate(dates[0]) < start) start = monday(parseDate(dates[0]));
  const termWeeks = Math.max(1, ...courses.map((c) => c.settings?.weeks ?? 14));
  const lastWeek = dates.length ? weeksBetween(start, parseDate(dates[dates.length - 1])) + 1 : 0;
  const weeks = Array.from({ length: Math.max(termWeeks, lastWeek) }, (_, i) => addDays(start, i * 7));

  // Hafta sonu satırları yalnızca kayıt ya da program varsa
  const used = new Set([
    ...dates.map((d) => (parseDate(d).getDay() + 6) % 7),
    ...courses.flatMap((c) => c.settings?.schedule.map((s) => WEEKDAYS.indexOf(s.day)) ?? []),
  ]);
  const days = [0, 1, 2, 3, 4, ...[5, 6].filter((d) => used.has(d))];
  const total = [...missed.values()].reduce((sum, day) => sum + day.hours, 0);
  const columns = { gridTemplateColumns: `2.25rem repeat(${weeks.length}, minmax(0, 1.75rem))` };
  const now = isoDate(today);

  return (
    <section className="card flex flex-col gap-3" aria-labelledby="heatmap-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="heatmap-title" className="text-lg font-bold tracking-tight">
          {t('Dönemin haritası')}
        </h2>
        <p className="muted text-sm tabular-nums">{t('Toplam {n} saat kaçırıldı', { n: total })}</p>
      </div>
      <div className="overflow-x-auto">
        <div className="flex min-w-fit flex-col gap-1">
          <div className="grid gap-1" style={columns} aria-hidden="true">
            <span />
            {weeks.map((week, i) => (
              <span key={isoDate(week)} className="muted text-[0.625rem] whitespace-nowrap">
                {i === 0 || week.getMonth() !== weeks[i - 1].getMonth() ? week.toLocaleDateString(locale(), { month: 'short' }) : ''}
              </span>
            ))}
          </div>
          {days.map((day) => (
            <div key={day} className="grid items-center gap-1" style={columns}>
              <span className="muted text-[0.6875rem]">
                {addDays(start, day).toLocaleDateString(locale(), { weekday: 'short' })}
              </span>
              {weeks.map((week) => {
                const date = addDays(week, day);
                const iso = isoDate(date);
                const miss = missed.get(iso);
                const label = `${date.toLocaleDateString(locale(), { day: 'numeric', month: 'long' })}: ${miss?.codes.join(', ')} (${t('{n} saat', { n: miss?.hours ?? 0 })})`;
                return (
                  <span
                    key={iso}
                    {...(miss ? { role: 'img', 'aria-label': label, title: label } : { 'aria-hidden': true })}
                    className={`aspect-square rounded-[4px] ${LEVELS[Math.min(3, miss?.hours ?? 0)]} ${
                      iso === now ? 'ring-2 ring-slate-400 dark:ring-slate-500' : ''
                    }`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="muted flex items-center justify-end gap-1.5 text-xs" aria-hidden="true">
        {t('Az')}
        {LEVELS.map((level) => (
          <span key={level} className={`size-3 rounded-[3px] ${level}`} />
        ))}
        {t('Çok')}
      </div>
    </section>
  );
}
