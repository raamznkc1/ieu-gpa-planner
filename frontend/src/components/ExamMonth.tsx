import { useState } from 'react';
import { formatDay, type Exam, type Moment } from '../exams';
import { t } from '../i18n';
import { examTitle } from './ExamRow';

const pad = (n: number) => String(n).padStart(2, '0');

/** Ay görünümü (hafta pazartesi başlar); sınavlı güne dokununca o günün sınavları altta yazar. */
export function ExamMonth({ exams, now }: { exams: Exam[]; now: Moment }) {
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [year, month] = now.date.split('-').map(Number);
  const first = new Date(Date.UTC(year, month - 1 + offset, 1));
  const prefix = `${first.getUTCFullYear()}-${pad(first.getUTCMonth() + 1)}`;
  const blanks = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const days = Array.from({ length }, (_, i) => `${prefix}-${pad(i + 1)}`);
  const on = (date: string) => exams.filter((e) => e.date === date);
  const chosen = selected?.startsWith(prefix) ? on(selected) : [];

  function move(step: number) {
    setOffset(offset + step);
    setSelected(null);
  }

  return (
    <section className="card flex flex-col gap-3" aria-labelledby="month-title">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn min-h-11 min-w-11" aria-label={t('Önceki ay')} onClick={() => move(-1)}>
          ‹
        </button>
        <h2 id="month-title" className="text-lg font-bold tracking-tight capitalize" aria-live="polite">
          {formatDay(`${prefix}-01`, { month: 'long', year: 'numeric' })}
        </h2>
        <button type="button" className="btn min-h-11 min-w-11" aria-label={t('Sonraki ay')} onClick={() => move(1)}>
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {/* 1 Ocak 2024 pazartesiydi */}
        {[1, 2, 3, 4, 5, 6, 7].map((d) => (
          <span key={d} aria-hidden="true" className="muted text-xs font-semibold">
            {formatDay(`2024-01-0${d}`, { weekday: 'short' })}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {days.map((date) => {
          const items = on(date);
          const today = date === now.date;
          const label = `${formatDay(date, { day: 'numeric', month: 'long' })}${
            items.length ? `: ${items.map(examTitle).join(', ')}` : ''
          }`;
          const base = `flex min-h-11 flex-col items-center gap-0.5 rounded-lg p-1 text-sm tabular-nums sm:min-h-16 ${
            today ? 'ring-2 ring-orange-500' : ''
          }`;
          const number = <span className={today ? 'font-extrabold' : ''}>{Number(date.slice(8))}</span>;
          return items.length ? (
            <button
              key={date}
              type="button"
              aria-label={label}
              aria-pressed={selected === date}
              className={`${base} cursor-pointer bg-orange-100 font-semibold text-orange-900 aria-pressed:bg-orange-200 dark:bg-orange-500/15 dark:text-orange-200 dark:aria-pressed:bg-orange-500/30`}
              onClick={() => setSelected(selected === date ? null : date)}
            >
              {number}
              <span aria-hidden="true" className="size-1.5 rounded-full bg-orange-600 sm:hidden dark:bg-orange-400" />
              <span aria-hidden="true" className="hidden w-full truncate text-[0.6875rem] leading-tight sm:block">
                {items.map((e) => e.courseCode).join(', ')}
              </span>
            </button>
          ) : (
            <span key={date} className={base}>
              {number}
            </span>
          );
        })}
      </div>
      {chosen.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {chosen.map((e) => (
            <li key={e.id}>
              <strong>{examTitle(e)}</strong>
              {e.time && ` · ${e.time.slice(0, 5)}`}
              {e.location && ` · ${e.location}`}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
