import { useState } from 'react';
import { api } from '../api';
import { isoDate, KIND_LABELS, sessionHoursOn, useAttendance, weekdayOf, type AbsenceKind, type AttendanceCourse } from '../attendance';
import { t } from '../i18n';
import { RouteLink } from './RouteLink';

interface Lesson {
  course: AttendanceCourse;
  kind: AbsenceKind;
  start: string;
}

/** Programdaki bugünün dersleri (ders ve tür başına bir satır), saat sırasıyla. */
function todaysLessons(courses: AttendanceCourse[], today: Date): Lesson[] {
  const day = weekdayOf(today);
  return courses
    .flatMap((course) =>
      (['THEORY', 'PRACTICE'] as const).flatMap((kind) => {
        const rows = (course.settings?.schedule ?? []).filter((s) => s.day === day && s.kind === kind);
        return rows.length ? [{ course, kind, start: rows.map((s) => s.start.slice(0, 5)).sort()[0] }] : [];
      }),
    )
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** Genel Bakış: bugünkü dersler, tek dokunuşla "Gitmedim". Bugün ders yoksa hiç görünmez. */
export function TodayClassesCard() {
  const { courses, error, act } = useAttendance();
  const [busy, setBusy] = useState(false);
  const today = new Date();
  const lessons = todaysLessons(courses ?? [], today);
  if (lessons.length === 0) return null;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    await act(action);
    setBusy(false);
  }

  return (
    <section className="card flex flex-col gap-2" aria-labelledby="today-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="today-title" className="text-lg font-bold tracking-tight">
          {t('Bugünkü derslerin')}
        </h2>
        <RouteLink route="attendance" className="btn-link text-sm">
          {t('Devamsızlık')} →
        </RouteLink>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <ul className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
        {lessons.map(({ course, kind, start }) => {
          const marked = course.absences.filter((a) => a.date === isoDate(today) && a.kind === kind);
          const name = `${course.courseCode} · ${t(KIND_LABELS[kind])}`;
          return (
            <li key={`${course.courseId}-${kind}`} className="flex items-center gap-3 py-2">
              <span className="text-sm font-semibold tabular-nums">{start}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{name}</span>
                <span className="muted block truncate text-xs">
                  {marked.length ? t('Devamsızlık olarak işaretlendi') : course.courseName}
                </span>
              </span>
              {marked.length ? (
                <button
                  type="button"
                  className="btn min-h-11"
                  disabled={busy}
                  aria-label={t('{name} işaretini geri al', { name })}
                  onClick={() => run(() => Promise.all(marked.map((a) => api.deleteAbsence(a.id))))}
                >
                  {t('Geri al')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary min-h-11"
                  disabled={busy}
                  aria-label={t('{name} dersine gitmedim', { name })}
                  onClick={() =>
                    run(() =>
                      api.addAbsence(course.courseId, { date: isoDate(today), kind, hours: sessionHoursOn(course, kind, today) }),
                    )
                  }
                >
                  {t('Gitmedim')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
