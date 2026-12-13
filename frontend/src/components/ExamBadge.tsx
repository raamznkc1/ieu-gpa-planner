import { countdownLabel, daysBetween, EXAM_TYPES, istanbulNow, type Exam } from '../exams';
import { t } from '../i18n';
import { RouteLink } from './RouteLink';

/** Ders satırındaki küçük rozet: "Final · 4 gün kaldı". */
export function ExamBadge({ exam }: { exam: Exam }) {
  const days = daysBetween(istanbulNow().date, exam.date);
  const tone =
    days <= 1
      ? 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300'
      : 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300';
  return (
    <RouteLink route="exams" className={`mt-1 block w-fit rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ${tone}`}>
      {t(EXAM_TYPES[exam.type])} · {countdownLabel(days)}
    </RouteLink>
  );
}
