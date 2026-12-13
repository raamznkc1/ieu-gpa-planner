import { useState } from 'react';
import type { Act, AttendanceCourse } from '../attendance';
import { t } from '../i18n';
import { EntryRow } from './AbsenceEntries';

/** Bütün derslerin kayıtları, en yeni üstte; derse göre süzülebilir. */
export function AllEntries({ courses, act }: { courses: AttendanceCourse[]; act: Act }) {
  const [filter, setFilter] = useState<number | null>(null);
  const rows = courses
    .filter((c) => filter == null || c.courseId === filter)
    .flatMap((course) => course.absences.map((entry) => ({ course, entry })))
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || b.entry.id - a.entry.id);

  return (
    <section className="card flex flex-col gap-3" aria-label={t('Tüm kayıtlar')}>
      <label className="field sm:w-64">
        {t('Ders')}
        <select value={filter ?? ''} onChange={(e) => setFilter(e.target.value ? Number(e.target.value) : null)}>
          <option value="">{t('Tüm dersler')}</option>
          {courses.map((c) => (
            <option key={c.courseId} value={c.courseId}>
              {c.courseCode}
            </option>
          ))}
        </select>
      </label>
      {rows.length === 0 ? (
        <p className="muted text-sm">{t('Henüz kayıt yok.')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-slate-100 text-sm dark:divide-slate-800">
          {rows.map(({ course, entry }) => (
            <EntryRow key={entry.id} course={course} entry={entry} act={act} showCourse />
          ))}
        </ul>
      )}
    </section>
  );
}
