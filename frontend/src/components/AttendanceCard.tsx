import { useEffect, useState } from 'react';
import { api } from '../api';
import {
  formatHours,
  isoDate,
  KIND_LABELS,
  lessonHours,
  STATUS,
  type AbsenceKind,
  type Act,
  type Allowance,
  type AttendanceCourse,
} from '../attendance';
import { t } from '../i18n';
import { formatGpa } from '../types';
import { EntryForm, EntryRow } from './AbsenceEntries';
import { AttendanceSetup } from './AttendanceSetup';
import { DonutRing } from './DonutRing';
import { HourChoice } from './HourChoice';
import { TONE_CLASSES } from './tones';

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
          {past && <EntryForm course={course} act={act} onDone={() => setPast(false)} />}

          {course.absences.length > 0 && (
            <details>
              <summary className="btn-link w-fit cursor-pointer">{t('Kayıtlar ({n})', { n: course.absences.length })}</summary>
              <ul className="mt-2 flex flex-col divide-y divide-slate-100 text-sm dark:divide-slate-800" aria-label={t('Devamsızlık kayıtları')}>
                {course.absences.map((entry) => (
                  <EntryRow key={entry.id} course={course} entry={entry} act={act} />
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
