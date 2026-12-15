import { countdownLabel, daysBetween, EXAM_TYPES, formatDay, whenLabel, type Exam, type Moment } from '../exams';
import { t } from '../i18n';

/** Geri sayım rozeti: bugün ve yarın vurgulu. */
export function Countdown({ exam, now }: { exam: Exam; now: Moment }) {
  const days = daysBetween(now.date, exam.date);
  const tone =
    days === 0
      ? 'bg-red-600 text-white'
      : days === 1
        ? 'bg-orange-500 text-white'
        : days > 1 && days <= 7
          ? 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300'
          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tone}`}>
      {countdownLabel(days)}
    </span>
  );
}

export const examTitle = (exam: Exam) => `${exam.courseCode} ${t(EXAM_TYPES[exam.type])}`;

/** Listedeki bir sınav: tarih kutucuğu, ders, gün/saat/yer ve geri sayım. */
export function ExamRow({
  exam,
  now,
  onEdit,
  onDelete,
}: {
  exam: Exam;
  now: Moment;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const name = examTitle(exam);
  return (
    <div className="flex gap-3">
      <div
        aria-hidden="true"
        className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-slate-100 leading-tight dark:bg-slate-800"
      >
        <span className="text-lg font-extrabold tabular-nums">{Number(exam.date.slice(8))}</span>
        <span className="muted text-[0.6875rem] font-semibold uppercase">{formatDay(exam.date, { month: 'short' })}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold">{name}</span>
          <Countdown exam={exam} now={now} />
        </div>
        <span className="muted truncate text-xs">{exam.courseName}</span>
        <span className="text-sm">
          {whenLabel(exam, now)}
          {exam.location && ` · ${exam.location}`}
        </span>
        {exam.note && <span className="muted text-sm break-words">{exam.note}</span>}
        {exam.official ? (
          <span className="muted text-xs">{t('Resmî sınav programından')}</span>
        ) : (
          <div className="flex gap-4">
            <button type="button" className="btn-link min-h-9" aria-label={t('{name} sınavını düzenle', { name })} onClick={onEdit}>
              {t('Düzenle')}
            </button>
            <button type="button" className="btn-danger min-h-9" aria-label={t('{name} sınavını sil', { name })} onClick={onDelete}>
              {t('Sil')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
