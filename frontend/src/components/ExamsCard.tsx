import { useEffect, useState } from 'react';
import { daysBetween, istanbulNow, matchComponent, needsScore, splitExams, useExams, whenLabel, type Exam, type ExamType } from '../exams';
import { emptySetup } from '../gradeCalc';
import { loadGradeData, pickGradeCourse, type GradeData } from '../gradeStore';
import { t } from '../i18n';
import { usePlanData } from '../planData';
import { navigate } from '../routes';
import { isGraded, type Plan } from '../types';
import { Countdown, examTitle } from './ExamRow';
import { RouteLink } from './RouteLink';

/** Sınavdan sonra not hatırlatması bu kadar gün sürer. */
const REMIND_DAYS = 30;

function reminder(type: ExamType, code: string): string | null {
  switch (type) {
    case 'MIDTERM':
      return t('{code} vizesinin notunu gir', { code });
    case 'MIDTERM2':
      return t('{code} 2. vizesinin notunu gir', { code });
    case 'QUIZ':
      return t('{code} quizinin notunu gir', { code });
    case 'FINAL':
      return t('{code} finalinin notunu gir', { code });
    case 'PROJECT':
      return t('{code} projesinin notunu gir', { code });
    default:
      return null;
  }
}

/** Geçmiş ama notu hesaplayıcıya girilmemiş sınavlar (ders ve tür başına bir kez). */
function missingScores(past: Exam[], plan: Plan, grades: GradeData, today: string): Exam[] {
  const graded = new Set(plan.courses.filter((c) => c.status === 'IN_PROGRESS' && isGraded(c)).map((c) => c.id));
  const seen = new Set<string>();
  return past.filter((e) => {
    const key = `${e.courseId}-${e.type}`;
    if (e.type === 'OTHER' || !graded.has(e.courseId) || seen.has(key) || daysBetween(e.date, today) > REMIND_DAYS) {
      return false;
    }
    seen.add(key);
    const match = matchComponent(e.type, grades.setups[e.courseId] ?? emptySetup());
    return !match || needsScore(match);
  });
}

/** Genel Bakış: en yakın 3 sınav ve geçmiş sınavların not hatırlatması. */
export function ExamsCard({ plan }: { plan: Plan }) {
  const { me } = usePlanData();
  const { exams } = useExams();
  const [grades, setGrades] = useState<GradeData | null>(null);
  const now = istanbulNow();
  const { upcoming, past } = splitExams(exams ?? [], now);
  const known = me != null;
  const guest = me?.guest === true;
  const hasPast = past.length > 0;

  useEffect(() => {
    if (known && hasPast) loadGradeData(guest).then(setGrades).catch(() => undefined);
  }, [known, guest, hasPast]);

  if (!exams || !plan.courses.some((c) => c.status === 'IN_PROGRESS')) return null;
  const reminders = grades ? missingScores(past, plan, grades, now.date) : [];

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
      {reminders.map((e) => (
        <button
          key={e.id}
          type="button"
          className="btn min-h-11 justify-start text-left"
          onClick={() => {
            pickGradeCourse(e.courseId);
            navigate('gradeCalc');
          }}
        >
          {reminder(e.type, e.courseCode)} →
        </button>
      ))}
    </section>
  );
}
