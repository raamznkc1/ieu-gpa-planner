import { useState } from 'react';
import { useAttendance } from '../attendance';
import { AllEntries } from '../components/AllEntries';
import { PageHeader } from '../components/AppShell';
import { AttendanceCard } from '../components/AttendanceCard';
import { AttendanceSetup } from '../components/AttendanceSetup';
import { AttendanceTable } from '../components/AttendanceTable';
import { RouteLink } from '../components/RouteLink';
import { t } from '../i18n';
import { LoadingSkeleton } from './shared';

/** Devamsızlık: bu dönemki derslerin devam hakkı. */
export function AttendancePage() {
  const { courses, error, act } = useAttendance();
  const [tab, setTab] = useState<'courses' | 'entries'>('courses');
  const tabButton = (value: typeof tab, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === value}
      className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
        tab === value ? 'bg-slate-900 text-white dark:bg-orange-500 dark:text-slate-950' : 'muted'
      }`}
      onClick={() => setTab(value)}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader title={t('Devamsızlık')} subtitle={t('Bu dönem hangi derste ne kadar hakkın kaldı?')} tour="attendance" />
      <p data-tour="att-intro" className="warn">
        {t('Devam oranları derse göre değişebilir; kesin oran için ders izlencene bak. Buradaki veriler senin girdiklerindir, resmi kayıt değildir.')}
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {courses == null && !error && <LoadingSkeleton />}
      {courses?.length === 0 && (
        <p className="card">
          {t('Bu dönem aldığın ders yok. Derslerini “Alıyorum” olarak işaretle:')}{' '}
          <RouteLink route="semesters" className="btn-link">
            {t('Dönemlerim')}
          </RouteLink>
        </p>
      )}
      {courses && courses.length > 0 && (
        <div data-tour="att-tabs" className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 sm:w-80 dark:border-slate-800 dark:bg-slate-900" role="tablist">
          {tabButton('courses', t('Derslerim'))}
          {tabButton('entries', t('Tüm kayıtlar'))}
        </div>
      )}
      {tab === 'entries' && courses ? (
        <AllEntries courses={courses} act={act} />
      ) : (
        <>
          {courses && courses.length > 0 && <AttendanceTable courses={courses} />}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {courses?.map((course, i) => (
              <div key={course.courseId} data-tour={i === 0 ? 'att-card' : undefined}>
              {course.settings ? (
                <AttendanceCard course={course} act={act} />
              ) : (
                <section className="card flex flex-col gap-3" aria-label={course.courseCode}>
                  <h2 className="text-lg font-bold tracking-tight">
                    {course.courseCode} <span className="muted block text-sm font-medium">{course.courseName}</span>
                  </h2>
                  <p className="muted text-sm">{t('Başlamak için haftalık saatini gir; günü ve saati eklersen Genel Bakış’ta tek dokunuşla işaretlersin.')}</p>
                  <AttendanceSetup course={course} act={act} />
                </section>
              )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
