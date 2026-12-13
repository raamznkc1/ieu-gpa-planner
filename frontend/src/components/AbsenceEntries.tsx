import { useState, type FormEvent } from 'react';
import { api } from '../api';
import {
  isoDate,
  KIND_LABELS,
  lessonHours,
  parseDate,
  type AbsenceEntry,
  type AbsenceKind,
  type Act,
  type AttendanceCourse,
} from '../attendance';
import { getLang, t } from '../i18n';

const locale = () => (getLang() === 'tr' ? 'tr-TR' : 'en-GB');

export const shortDate = (iso: string) =>
  parseDate(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'short', weekday: 'short' });

/** "14 Ara Pzt · 1 saat · teorik" */
export const entryText = (entry: AbsenceEntry) =>
  `${shortDate(entry.date)} · ${t('{n} saat', { n: entry.hours })} · ${t(KIND_LABELS[entry.kind]).toLocaleLowerCase(locale())}`;

/** Tarih, saat ve tür: yeni kayıt ({@code entry} yoksa) ya da var olan kaydı düzenleme. */
export function EntryForm({ course, entry, act, onDone }: { course: AttendanceCourse; entry?: AbsenceEntry; act: Act; onDone: () => void }) {
  const kinds = (['THEORY', 'PRACTICE'] as const).filter((k) => (k === 'THEORY' ? course.theory : course.practice));
  const [date, setDate] = useState(entry?.date ?? isoDate(new Date()));
  const [kind, setKind] = useState<AbsenceKind>(entry?.kind ?? kinds[0]);
  const [hours, setHours] = useState<string | null>(entry ? String(entry.hours) : null);
  const value = hours ?? String(lessonHours(course, kind, parseDate(date || isoDate(new Date()))));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const data = { date, kind, hours: Number(value) };
    if (await act(() => (entry ? api.updateAbsence(entry.id, data) : api.addAbsence(course.courseId, data)))) onDone();
  }

  return (
    <form className="grid w-full grid-cols-2 gap-2" onSubmit={submit} aria-label={entry ? t('Kaydı düzenle') : t('Geçmiş tarih ekle')}>
      <label className="field">
        {t('Tarih')}
        <input type="date" required max={isoDate(new Date())} value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="field">
        {t('Ders saati')}
        <input type="number" inputMode="numeric" required min={1} max={12} step={1} value={value} onChange={(e) => setHours(e.target.value)} />
      </label>
      {kinds.length > 1 && (
        <label className="field">
          {t('Tür')}
          <select value={kind} onChange={(e) => setKind(e.target.value as AbsenceKind)}>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {t(KIND_LABELS[k])}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="col-span-2 flex gap-2">
        <button type="submit" className="btn-primary">
          {entry ? t('Kaydet') : t('Ekle')}
        </button>
        <button type="button" className="btn" onClick={onDone}>
          {t('Vazgeç')}
        </button>
      </div>
    </form>
  );
}

/** Defterdeki bir satır: düzenlenebilir ve silinebilir. */
export function EntryRow({
  course,
  entry,
  act,
  showCourse = false,
}: {
  course: AttendanceCourse;
  entry: AbsenceEntry;
  act: Act;
  showCourse?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const text = (showCourse ? `${course.courseCode} · ` : '') + entryText(entry);
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      {editing ? (
        <EntryForm course={course} entry={entry} act={act} onDone={() => setEditing(false)} />
      ) : (
        <>
          <span className="min-w-0 tabular-nums">{text}</span>
          <span className="flex gap-3">
            <button type="button" className="btn-link" aria-label={t('{entry} kaydını düzenle', { entry: text })} onClick={() => setEditing(true)}>
              {t('Düzenle')}
            </button>
            <button type="button" className="btn-danger" aria-label={t('{entry} kaydını sil', { entry: text })} onClick={() => act(() => api.deleteAbsence(entry.id))}>
              {t('Sil')}
            </button>
          </span>
        </>
      )}
    </li>
  );
}
