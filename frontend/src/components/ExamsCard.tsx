import { istanbulNow, splitExams, useExams, whenLabel } from '../exams';
import { t } from '../i18n';
import type { Plan } from '../types';
import { Countdown, examTitle } from './ExamRow';
import { RouteLink } from './RouteLink';

/** Genel Bakış: en yakın 3 sınav. */
export function ExamsCard({ plan }: { plan: Plan }) {
  const { exams } = useExams();
  const now = istanbulNow();
  const { upcoming } = splitExams(exams ?? [], now);
  if (!exams || !plan.courses.some((c) => c.status === 'IN_PROGRESS')) return null;
  return (
    <section className="card flex flex-col gap-2" aria-labelledby="exams-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="exams-title" className="text-lg font-bold tracking-tight">
          {t('Yaklaşan sınavlar')}
        </h2>
        <RouteLink route="exams" className="btn-link text-sm">
          {t('Sınav Takvimi')} →
        </RouteLink>
      </div>
      {upcoming.length ? (
        <ul className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
          {upcoming.slice(0, 3).map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{examTitle(e)}</span>
                <span className="muted block truncate text-xs">
                  {whenLabel(e, now)}
                  {e.location && ` · ${e.location}`}
                </span>
              </span>
              <Countdown exam={e} now={now} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="muted text-sm">{t('Vize ve final tarihlerini yaz, geri sayımı burada gör.')}</p>
          <RouteLink route="exams" className="btn-primary min-h-11">
            {t('Sınav tarihlerini ekle')}
          </RouteLink>
        </div>
      )}
    </section>
  );
}
