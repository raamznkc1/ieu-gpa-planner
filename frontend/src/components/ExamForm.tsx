import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { EXAM_TYPES, matchComponent, type Exam, type ExamAct, type ExamType } from '../exams';
import { emptySetup, DEFAULT_TABLE } from '../gradeCalc';
import type { GradeData } from '../gradeStore';
import { t } from '../i18n';
import type { PlanCourse } from '../types';

/** Yeni sınav ({@code exam} yoksa) ya da var olanı düzenleme. */
export function ExamForm({
  courses,
  exam,
  grades,
  act,
  onDone,
}: {
  courses: PlanCourse[];
  exam?: Exam;
  grades: GradeData | null;
  act: ExamAct;
  onDone: () => void;
}) {
  const [courseId, setCourseId] = useState(exam?.courseId ?? courses[0].id);
  const [type, setType] = useState<ExamType>(exam?.type ?? 'MIDTERM');
  const [date, setDate] = useState(exam?.date ?? '');
  const [time, setTime] = useState(exam?.time?.slice(0, 5) ?? '');
  const [location, setLocation] = useState(exam?.location ?? '');
  const [note, setNote] = useState(exam?.note ?? '');
  const [busy, setBusy] = useState(false);

  const setup = grades?.setups[courseId] ?? emptySetup(grades?.defaultTable ?? DEFAULT_TABLE);
  const match = matchComponent(type, setup);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const input = { courseId, type, date, time: time || null, location: location || null, note: note || null };
    const ok = await act(() => (exam ? api.updateExam(exam.id, input) : api.addExam(input)));
    setBusy(false);
    if (ok) onDone();
  }

  return (
    <form className="grid grid-cols-2 gap-3" onSubmit={submit} aria-label={exam ? t('Sınavı düzenle') : t('Sınav ekle')}>
      <label className="field col-span-2">
        {t('Ders')}
        <select value={courseId} onChange={(e) => setCourseId(Number(e.target.value))}>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.courseCode} · {c.courseName}
            </option>
          ))}
        </select>
      </label>
      <label className="field col-span-2 sm:col-span-1">
        {t('Tür')}
        <select value={type} onChange={(e) => setType(e.target.value as ExamType)}>
          {Object.entries(EXAM_TYPES).map(([value, label]) => (
            <option key={value} value={value}>
              {t(label)}
            </option>
          ))}
        </select>
      </label>
      <label className="field col-span-2 sm:col-span-1">
        {t('Tarih')}
        <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="field">
        {t('Saat (isteğe bağlı)')}
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <label className="field">
        {t('Yer (isteğe bağlı)')}
        <input maxLength={100} value={location} onChange={(e) => setLocation(e.target.value)} />
      </label>
      <label className="field col-span-2">
        {t('Not (isteğe bağlı)')}
        <input maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {type !== 'OTHER' && (
        <p className="muted col-span-2 text-xs">
          {match
            ? t('Not Hesaplayıcı’daki “{name}” bileşeniyle eşleşir.', { name: match.name })
            : t('Not Hesaplayıcı’da bu derste henüz bu türde bileşen yok; notu girerken ekleyebilirsin.')}
        </p>
      )}
      <div className="col-span-2 flex gap-2">
        <button type="submit" className="btn-primary min-h-11" disabled={busy}>
          {exam ? t('Kaydet') : t('Ekle')}
        </button>
        <button type="button" className="btn min-h-11" onClick={onDone}>
          {t('Vazgeç')}
        </button>
      </div>
    </form>
  );
}
