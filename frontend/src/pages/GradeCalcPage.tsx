import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PageHeader } from '../components/AppShell';
import { GradeMode } from '../components/GradeMode';
import { GradeParts } from '../components/GradeParts';
import { GradeResults } from '../components/GradeResults';
import { RouteLink } from '../components/RouteLink';
import { DEFAULT_TABLE, emptySetup, type GradeSetup } from '../gradeCalc';
import { loadGradeData, pickedGradeCourse, pickGradeCourse, saveDefaultTable, saveSetup, type GradeData } from '../gradeStore';
import { t } from '../i18n';
import { loadSyllabus, syllabusComponents, type SyllabusTable } from '../syllabus';
import { usePlanData } from '../planData';
import { trackGradeCalc } from '../stats';
import { isGraded, type Plan } from '../types';
import { LoadingSkeleton } from './shared';

const SAVE_DELAY_MS = 600;

/** Not Hesaplayıcı: "Finalden kaç almalıyım?" Bu dönemin dersleri için. */
export function GradeCalcPage({ plan }: { plan: Plan }) {
  const { me } = usePlanData();
  const courses = plan.courses.filter((c) => c.status === 'IN_PROGRESS' && isGraded(c));
  const [data, setData] = useState<GradeData | null>(null);
  const [syllabus, setSyllabus] = useState<SyllabusTable | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState(pickedGradeCourse);
  const [savedDefault, setSavedDefault] = useState(false);
  const pending = useRef(new Map<number, { timer: number; save: () => void }>());
  const guest = me?.guest === true;
  const known = me != null;

  useEffect(() => {
    if (!known) return;
    loadGradeData(guest)
      .then(setData)
      .catch(() => setError(t('Veriler yüklenemedi')));
  }, [known, guest]);

  useEffect(() => {
    void loadSyllabus().then(setSyllabus);
  }, []);

  // Sayfadan çıkarken bekleyen kayıtlar hemen yazılır
  useEffect(() => {
    const waiting = pending.current;
    return () => {
      waiting.forEach(({ timer, save }) => {
        window.clearTimeout(timer);
        save();
      });
      waiting.clear();
    };
  }, []);

  const course = courses.find((c) => c.id === selected) ?? courses[0];
  const defaultTable = data?.defaultTable ?? DEFAULT_TABLE;
  const syllabusParts = (course && syllabus?.[course.courseCode]) || null;
  // Kayıtlı kurulumu olmayan derste bileşenler syllabus'tan önerilir; kullanıcı bir şey değiştirince kaydedilir
  const suggestion = useMemo(
    () => syllabusParts && { ...emptySetup(defaultTable), components: syllabusComponents(syllabusParts) },
    [syllabusParts, defaultTable],
  );
  const saved = course && data?.setups[course.id];
  const setup = saved || suggestion || emptySetup(defaultTable);

  const change = useCallback(
    (courseId: number, next: GradeSetup) => {
      setData((old) => old && { ...old, setups: { ...old.setups, [courseId]: next } });
      setSavedDefault(false);
      trackGradeCalc();
      window.clearTimeout(pending.current.get(courseId)?.timer);
      const save = () => {
        pending.current.delete(courseId);
        saveSetup(guest, courseId, next).catch(() => setError(t('Kaydedilemedi')));
      };
      pending.current.set(courseId, { timer: window.setTimeout(save, SAVE_DELAY_MS), save });
    },
    [guest],
  );

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <PageHeader title={t('Not Hesaplayıcı')} subtitle={t('Finalden kaç almalısın? Bileşenlerini gir, gereken puanı gör.')} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!course ? (
        <p className="card">
          {t('Bu dönem aldığın ders yok. Derslerini “Alıyorum” olarak işaretle:')}{' '}
          <RouteLink route="semesters" className="btn-link">
            {t('Dönemlerim')}
          </RouteLink>
        </p>
      ) : !data || !syllabus ? (
        !error && <LoadingSkeleton />
      ) : (
        <>
          <label className="field">
            {t('Ders')}
            <select
              value={course.id}
              onChange={(e) => {
                setSelected(Number(e.target.value));
                pickGradeCourse(Number(e.target.value));
              }}
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.courseCode} · {c.courseName}
                </option>
              ))}
            </select>
          </label>
          {/* Ders değişince kutulardaki yazım ve seçimler sıfırlanır */}
          <div key={course.id} className="flex flex-col gap-4">
            <GradeParts
              setup={setup}
              syllabus={syllabusParts}
              suggested={!saved && suggestion != null}
              onChange={(patch) => change(course.id, { ...setup, ...patch })}
            />
            <GradeMode
              setup={setup}
              defaultTable={defaultTable}
              saved={savedDefault}
              onChange={(patch) => change(course.id, { ...setup, ...patch })}
              onSaveDefault={() => {
                saveDefaultTable(guest, setup.table)
                  .then(() => {
                    setData((old) => old && { ...old, defaultTable: { ...setup.table } });
                    setSavedDefault(true);
                  })
                  .catch(() => setError(t('Kaydedilemedi')));
              }}
            />
            <GradeResults setup={setup} course={course} />
          </div>
        </>
      )}
    </div>
  );
}
