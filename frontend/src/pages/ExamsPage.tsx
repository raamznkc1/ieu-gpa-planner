import { useEffect, useState } from 'react';
import { api } from '../api';
import { PageHeader } from '../components/AppShell';
import { ExamExport } from '../components/ExamExport';
import { ExamForm } from '../components/ExamForm';
import { ExamMonth } from '../components/ExamMonth';
import { examTitle, ExamRow } from '../components/ExamRow';
import { RouteLink } from '../components/RouteLink';
import { istanbulNow, splitExams, useExams, type Exam } from '../exams';
import { loadGradeData, type GradeData } from '../gradeStore';
import { t } from '../i18n';
import { usePlanData } from '../planData';
import type { Plan } from '../types';
import { LoadingSkeleton } from './shared';
import { confirmDialog } from '../components/ConfirmDialog';

/** Sınav Takvimi: bu dönemin derslerinin sınav ve teslim tarihleri. */
export function ExamsPage({ plan }: { plan: Plan }) {
  const { me } = usePlanData();
  const courses = plan.courses.filter((c) => c.status === 'IN_PROGRESS');
  const { exams, error, act } = useExams();
  const [grades, setGrades] = useState<GradeData | null>(null);
  /** 'new' ya da düzenlenen sınavın kimliği. */
  const [editing, setEditing] = useState<'new' | number | null>(null);
  const now = istanbulNow();
  const { upcoming, past } = splitExams(exams ?? [], now);
  const known = me != null;
  const guest = me?.guest === true;

  // Yalnızca formdaki "hangi bileşenle eşleşir" ipucu için
  useEffect(() => {
    if (known) loadGradeData(guest).then(setGrades).catch(() => undefined);
  }, [known, guest]);

  const form = (exam?: Exam) => (
    <ExamForm courses={courses} exam={exam} grades={grades} act={act} onDone={() => setEditing(null)} />
  );

  const list = (items: Exam[], label: string) => (
    <ul className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800" aria-label={label}>
      {items.map((exam) => (
        <li key={exam.id} className="py-3 first:pt-0 last:pb-0">
          {editing === exam.id ? (
            form(exam)
          ) : (
            <ExamRow
              exam={exam}
              now={now}
              onEdit={() => setEditing(exam.id)}
              onDelete={() => {
                void confirmDialog(t('{name} silinsin mi?', { name: examTitle(exam) }), {
                  confirmLabel: t('Sil'),
                  danger: true,
                }).then((ok) => ok && act(() => api.deleteExam(exam.id)));
              }}
            />
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <PageHeader title={t('Sınav Takvimi')} subtitle={t('Vize, final ve teslim tarihlerin, geri sayımla.')} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!courses.length ? (
        <p className="card">
          {t('Bu dönem aldığın ders yok. Derslerini “Alıyorum” olarak işaretle:')}{' '}
          <RouteLink route="semesters" className="btn-link">
            {t('Dönemlerim')}
          </RouteLink>
        </p>
      ) : !exams ? (
        !error && <LoadingSkeleton />
      ) : (
        <>
          {editing === 'new' ? (
            <div className="card">{form()}</div>
          ) : (
            <button type="button" className="btn-primary min-h-11 self-start" onClick={() => setEditing('new')}>
              + {t('Sınav ekle')}
            </button>
          )}
          <section className="card flex flex-col gap-3" aria-labelledby="upcoming-title">
            <h2 id="upcoming-title" className="text-lg font-bold tracking-tight">
              {t('Yaklaşan sınavlar')}
            </h2>
            {upcoming.length ? list(upcoming, t('Yaklaşan sınavlar')) : <p className="muted text-sm">{t('Yaklaşan sınav yok.')}</p>}
          </section>
          <ExamMonth exams={exams} now={now} />
          <ExamExport guest={guest} />
          {past.length > 0 && (
            <details className="card">
              <summary className="cursor-pointer font-semibold">{t('Geçmiş sınavlar ({n})', { n: past.length })}</summary>
              <div className="mt-3">{list(past, t('Geçmiş sınavlar'))}</div>
            </details>
          )}
        </>
      )}
    </div>
  );
}
