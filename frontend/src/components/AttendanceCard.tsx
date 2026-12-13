import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api';
import {
  formatHours,
  isoDate,
  KIND_LABELS,
  parseDate,
  lessonHours,
  STATUS,
  type AbsenceKind,
  type Act,
  type Allowance,
  type AttendanceCourse,
} from '../attendance';
import { getLang, t } from '../i18n';
import { formatGpa } from '../types';
import { AttendanceSetup } from './AttendanceSetup';
import { DonutRing } from './DonutRing';
import { HourChoice } from './HourChoice';
import { TONE_CLASSES } from './tones';

export const shortDate = (iso: string) =>
  parseDate(iso).toLocaleDateString(getLang() === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short', weekday: 'short' });

/** Bir türün hakkı: solda kalan saat oranını gösteren halka, sağda saat dökümü. */
function AllowanceRow({ kind, allowance }: { kind: AbsenceKind; allowance: Allowance }) {
  const { allowedHours, usedHours, remainingHours, status } = allowance;
  const over = status === 'NA_RISKI';
  const percent = over ? 100 : allowedHours > 0 ? (remainingHours / allowedHours) * 100 : 0;
  const left = over
    ? t('{n} saat aştın', { n: formatHours(usedHours - allowedHours) })
    : t('{n} saat kaldı', { n: formatHours(remainingHours) });
  return (
    <div className="flex items-center gap-4">
      <DonutRing size={88} stroke={10} label={`${t(KIND_LABELS[kind])}: ${left}`} segments={[{ percent, className: STATUS[status].ring }]}>
        <span className="text-lg font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white">
          {over ? '!' : formatHours(remainingHours)}
        </span>
      </DonutRing>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold">{t(KIND_LABELS[kind])}</h3>
        <p className="muted text-sm tabular-nums">
          {t('Toplam hakkın {total} saat · {used} saat kullandın', {
            total: formatHours(allowedHours),
            used: formatHours(usedHours),
          })}{' '}
          · <strong className="text-slate-900 dark:text-white">{left}</strong>
        </p>
      </div>
    </div>
  );
}

/** Geçmiş bir tarihe devamsızlık ekleme. */
function PastForm({ course, kinds, act, onDone }: { course: AttendanceCourse; kinds: AbsenceKind[]; act: Act; onDone: () => void }) {
  const [date, setDate] = useState(isoDate(new Date()));
  const [kind, setKind] = useState(kinds[0]);
  const [hours, setHours] = useState<string | null>(null);
  const value = hours ?? String(lessonHours(course, kind, parseDate(date || isoDate(new Date()))));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await act(() => api.addAbsence(course.courseId, { date, kind, hours: Number(value) }))) onDone();
  }

  return (
    <form className="grid grid-cols-2 gap-2" onSubmit={submit} aria-label={t('Geçmiş tarih ekle')}>
      <label className="field">
        {t('Tarih')}
        <input type="date" required max={isoDate(new Date())} value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="field">
        {t('Ders saati')}
        <input type="number" inputMode="numeric" required min={1} max={12} value={value} onChange={(e) => setHours(e.target.value)} />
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
          {t('Ekle')}
        </button>
        <button type="button" className="btn" onClick={onDone}>
          {t('Vazgeç')}
        </button>
      </div>
    </form>
  );
}

/** Sınıra dayanan derste: NA'nın GNO'ya etkisi (hesap sunucudaki not simülasyonunda). */
function NaWarning({ course }: { course: AttendanceCourse }) {
  const [gpa, setGpa] = useState<{ current: number | null; simulated: number | null } | null>(null);
  useEffect(() => {
    let active = true;
    api
      .simulate([{ courseCode: course.courseCode, ects: course.ects, grade: 'NA' }])
      .then((r) => active && setGpa({ current: r.currentGpa, simulated: r.simulatedGpa }))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [course.courseCode, course.ects]);

  return (
    <p className="error">
      {t('Sınırı aşarsan NA alırsın')}
      {gpa?.simulated != null &&
        (gpa.current != null
          ? t("; NA alırsan GNO'n {from} → {to} olur", { from: formatGpa(gpa.current), to: formatGpa(gpa.simulated) })
          : t("; NA alırsan GNO'n {to} olur", { to: formatGpa(gpa.simulated) }))}
      .
    </p>
  );
}

/** Ayarı girilmiş bir dersin kartı. */
export function AttendanceCard({ course, act }: { course: AttendanceCourse; act: Act }) {
  const [editing, setEditing] = useState(false);
  const [past, setPast] = useState(false);
  const [busy, setBusy] = useState(false);
  const [choosing, setChoosing] = useState<AbsenceKind | null>(null);
  const kinds = (['THEORY', 'PRACTICE'] as const).filter((k) => (k === 'THEORY' ? course.theory : course.practice));
  const status = course.status && STATUS[course.status];

  async function missedToday(kind: AbsenceKind, hours: number) {
    setBusy(true);
    await act(() => api.addAbsence(course.courseId, { date: isoDate(new Date()), kind, hours }));
    setBusy(false);
    setChoosing(null);
  }

  return (
    <section className="card flex flex-col gap-4" aria-label={course.courseCode}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="min-w-0 flex-1 text-lg font-bold tracking-tight">
          {course.courseCode} <span className="muted block text-sm font-medium">{course.courseName}</span>
        </h2>
        {status && (
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE_CLASSES[status.tone]}`}>
            {t(status.label)}
          </span>
        )}
      </div>

      {editing ? (
        <AttendanceSetup course={course} act={act} onDone={() => setEditing(false)} />
      ) : (
        <>
          {(course.status === 'SON_HAK' || course.status === 'NA_RISKI') && <NaWarning course={course} />}
          <div className="flex flex-col gap-3">
            {kinds.map((kind) => (
              <AllowanceRow key={kind} kind={kind} allowance={(kind === 'THEORY' ? course.theory : course.practice)!} />
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {kinds.map((kind) => (
              <button key={kind} type="button" className="btn-primary min-h-11 flex-1" aria-expanded={choosing === kind} onClick={() => setChoosing(kind)}>
                {kinds.length > 1 ? t('Gitmedim ({kind})', { kind: t(KIND_LABELS[kind]) }) : t('Gitmedim')}
              </button>
            ))}
          </div>
          {choosing && (
            <HourChoice
              key={choosing}
              total={lessonHours(course, choosing, new Date())}
              busy={busy}
              onPick={(hours) => missedToday(choosing, hours)}
              onCancel={() => setChoosing(null)}
            />
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className="btn-link" aria-expanded={past} onClick={() => setPast(!past)}>
              {t('Geçmiş tarih ekle')}
            </button>
            <button type="button" className="btn-link" onClick={() => setEditing(true)}>
              {t('Saat ve programı düzenle')}
            </button>
          </div>
          {past && <PastForm course={course} kinds={kinds} act={act} onDone={() => setPast(false)} />}

          {course.absences.length > 0 && (
            <details>
              <summary className="btn-link w-fit cursor-pointer">{t('Kayıtlar ({n})', { n: course.absences.length })}</summary>
              <ul className="mt-2 flex flex-col divide-y divide-slate-100 text-sm dark:divide-slate-800" aria-label={t('Devamsızlık kayıtları')}>
                {course.absences.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-2 py-1.5">
                    <span className="tabular-nums">
                      {shortDate(entry.date)} · {t('{n} saat', { n: entry.hours })}
                      {kinds.length > 1 && ` · ${t(KIND_LABELS[entry.kind])}`}
                    </span>
                    <button
                      type="button"
                      className="btn-danger"
                      aria-label={t('{date} kaydını sil', { date: shortDate(entry.date) })}
                      onClick={() => act(() => api.deleteAbsence(entry.id))}
                    >
                      {t('Sil')}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
