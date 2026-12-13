import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { KIND_LABELS, WEEKDAYS, type Act, type AttendanceCourse, type ClassSession, type Weekday } from '../attendance';
import { t } from '../i18n';
import { Icon } from './icons';

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  MONDAY: 'Pazartesi',
  TUESDAY: 'Salı',
  WEDNESDAY: 'Çarşamba',
  THURSDAY: 'Perşembe',
  FRIDAY: 'Cuma',
  SATURDAY: 'Cumartesi',
  SUNDAY: 'Pazar',
};

/** Bir dersin haftalık saati, isteğe bağlı programı ve (kapalı bölümde) sınırları. */
export function AttendanceSetup({ course, act, onDone }: { course: AttendanceCourse; act: Act; onDone?: () => void }) {
  const saved = course.settings;
  const [theory, setTheory] = useState(String(saved?.theoryHours ?? 3));
  const [practice, setPractice] = useState(String(saved?.practiceHours ?? 0));
  const [weeks, setWeeks] = useState(String(saved?.weeks ?? 14));
  const [theoryLimit, setTheoryLimit] = useState(String(saved?.theoryLimit ?? 70));
  const [practiceLimit, setPracticeLimit] = useState(String(saved?.practiceLimit ?? 80));
  const [ownMode, setOwnMode] = useState(saved?.theoryAllowance != null || saved?.practiceAllowance != null);
  const [ownTheory, setOwnTheory] = useState(String(saved?.theoryAllowance ?? ''));
  const [ownPractice, setOwnPractice] = useState(String(saved?.practiceAllowance ?? ''));
  const [schedule, setSchedule] = useState<ClassSession[]>(
    saved?.schedule.map((s) => ({ ...s, start: s.start.slice(0, 5) })) ?? [],
  );

  const patch = (index: number, change: Partial<ClassSession>) =>
    setSchedule((rows) => rows.map((row, i) => (i === index ? { ...row, ...change } : row)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ok = await act(() =>
      api.saveAttendanceSettings(course.courseId, {
        theoryHours: Number(theory),
        practiceHours: Number(practice),
        weeks: Number(weeks),
        theoryLimit: Number(theoryLimit),
        practiceLimit: Number(practiceLimit),
        theoryAllowance: ownMode && ownTheory !== '' ? Number(ownTheory) : null,
        practiceAllowance: ownMode && ownPractice !== '' ? Number(ownPractice) : null,
        schedule,
      }),
    );
    if (ok) onDone?.();
  }

  const number = (label: string, value: string, set: (v: string) => void, min: number, max: number) => (
    <label className="field">
      {label}
      <input type="number" inputMode="numeric" required min={min} max={max} value={value} onChange={(e) => set(e.target.value)} />
    </label>
  );

  const own = (label: string, value: string, set: (v: string) => void) => (
    <label className="field">
      {label}
      <input type="number" inputMode="numeric" min={0} max={600} value={value} onChange={(e) => set(e.target.value)} />
    </label>
  );

  return (
    <form className="flex flex-col gap-3" onSubmit={submit} aria-label={t('{code} devam ayarları', { code: course.courseCode })}>
      <div className="grid grid-cols-2 gap-3">
        {number(t('Haftalık teorik saat'), theory, setTheory, 0, 20)}
        {number(t('Haftalık uygulama/lab saati'), practice, setPractice, 0, 20)}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-slate-700 dark:text-slate-300">
          {t('Ders günü ve saati (isteğe bağlı)')}
        </legend>
        {schedule.map((row, i) => (
          <div key={i} className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[1fr_7rem_5rem_8rem_auto]">
            <select aria-label={t('Gün')} value={row.day} onChange={(e) => patch(i, { day: e.target.value as Weekday })}>
              {WEEKDAYS.map((day) => (
                <option key={day} value={day}>
                  {t(WEEKDAY_LABELS[day])}
                </option>
              ))}
            </select>
            <input type="time" required aria-label={t('Başlangıç saati')} value={row.start} onChange={(e) => patch(i, { start: e.target.value })} />
            <input type="number" required min={1} max={10} aria-label={t('Süre (ders saati)')} value={row.hours || ''} onChange={(e) => patch(i, { hours: Number(e.target.value) })} />
            <select aria-label={t('Tür')} value={row.kind} onChange={(e) => patch(i, { kind: e.target.value as ClassSession['kind'] })}>
              <option value="THEORY">{t(KIND_LABELS.THEORY)}</option>
              <option value="PRACTICE">{t(KIND_LABELS.PRACTICE)}</option>
            </select>
            <button type="button" className="btn-danger justify-self-end" onClick={() => setSchedule((rows) => rows.filter((_, j) => j !== i))}>
              {t('Sil')}
            </button>
          </div>
        ))}
        {schedule.length < 10 && (
          <button
            type="button"
            className="btn-link flex w-fit items-center gap-1"
            onClick={() => setSchedule((rows) => [...rows, { day: 'MONDAY', start: '09:00', hours: 2, kind: 'THEORY' }])}
          >
            <Icon name="plus" className="size-4" />
            {t('Gün ekle')}
          </button>
        )}
      </fieldset>

      <details>
        <summary className="btn-link w-fit cursor-pointer">{t('Hafta sayısı ve devam sınırı')}</summary>
        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {number(t('Dönem hafta sayısı'), weeks, setWeeks, 1, 30)}
          {number(t('Teorik devam sınırı (%)'), theoryLimit, setTheoryLimit, 0, 100)}
          {number(t('Uygulama devam sınırı (%)'), practiceLimit, setPracticeLimit, 0, 100)}
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={ownMode} onChange={(e) => setOwnMode(e.target.checked)} />
          {t('Devamsızlık hakkımı kendim gireceğim')}
        </label>
        {ownMode && (
          <>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {own(t('Teorik hak (saat)'), ownTheory, setOwnTheory)}
              {own(t('Uygulama hak (saat)'), ownPractice, setOwnPractice)}
            </div>
            <p className="muted mt-1 text-xs">{t('Boş bıraktığın alan yüzdeden hesaplanır.')}</p>
          </>
        )}
      </details>

      <div className="flex gap-2">
        <button type="submit" className="btn-primary flex-1 sm:flex-none">
          {t('Kaydet')}
        </button>
        {onDone && (
          <button type="button" className="btn" onClick={onDone}>
            {t('Vazgeç')}
          </button>
        )}
      </div>
    </form>
  );
}
