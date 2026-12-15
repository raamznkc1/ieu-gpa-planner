import { termCount } from '../academic';
import { t } from '../i18n';
import { useEffect } from 'react';
import { api } from '../api';
import { AddCourseRow } from '../components/AddCourseRow';
import { PageHeader } from '../components/AppShell';
import { Icon } from '../components/icons';
import { SemesterSection } from '../components/SemesterSection';
import { splitExams, useExams } from '../exams';
import { usePlanData } from '../planData';
import { useHash } from '../routes';
import { courseNotes, groupBySemester, MAX_SEMESTER, type Plan, type PlanCourseInput } from '../types';
import { ErrorBox } from './shared';
import { confirmDialog } from '../components/ConfirmDialog';

/** Dönemlerim: her dönemin dersleri, durumları ve notları. */
export function SemestersPage({ plan }: { plan: Plan }) {
  const { summary, catalog, slots, run, lastSemester, setLastSemester } = usePlanData();
  const hash = useHash();
  const terms = termCount(plan, summary);
  const semesters = groupBySemester(plan.courses, Math.max(terms, lastSemester));
  const notes = courseNotes(plan.courses);
  const { exams } = useExams();
  // Ders başına en yakın sınav (listenin sonundan başa: en yakın olan en son yazılır)
  const nextExams = new Map(splitExams(exams ?? []).upcoming.reverse().map((e) => [e.courseId, e]));
  const addCourse = (input: PlanCourseInput) => run(() => api.addPlanCourse(input));

  // "/donemler#donem-3" ile gelindiyse o döneme kaydır
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader
        title={t('Dönemlerim')}
        tour="semesters"
        subtitle={t('Her ders için "Aldım", "Alıyorum" ya da "Almadım" seç, aldığın derslerin notunu gir.')}
      />
      <ErrorBox />
      {semesters.map(({ semester, courses }) => (
        <div key={semester} id={`donem-${semester}`} className="scroll-mt-24">
          <SemesterSection
            semester={semester}
            termCount={terms}
            startYear={plan.startYear}
            courses={courses}
          nextExams={nextExams}
            gpa={summary?.terms.find((term) => term.semester === semester)}
            notes={notes}
            slotData={slots}
            onUpdate={(course, update) => void run(() => api.updatePlanCourse(course.id, update))}
            onRetake={(course, target) => {
              setLastSemester((last) => Math.max(last, target));
              void run(() => api.retakePlanCourse(course.id, target));
            }}
            onDelete={(course) => {
              void confirmDialog(t('{code} bu dönemden silinsin mi?', { code: course.courseCode }), {
                confirmLabel: t('Sil'),
                danger: true,
              }).then((ok) => ok && run(() => api.deletePlanCourse(course.id)));
            }}
          >
            <AddCourseRow semester={semester} catalog={catalog} onAdd={addCourse} />
          </SemesterSection>
        </div>
      ))}
      {semesters.length < MAX_SEMESTER && (
        <button
          type="button"
          className="btn self-center rounded-full px-5"
          onClick={() => setLastSemester(() => semesters.length + 1)}
        >
          <Icon name="plus" className="size-4" /> {t('Ek dönem ekle ({n}. dönem)', { n: semesters.length + 1 })}
        </button>
      )}
    </div>
  );
}
