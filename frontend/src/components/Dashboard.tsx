import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import {
  courseNotes,
  curriculumCatalog,
  formatGpa,
  groupBySemester,
  type CatalogCourse,
  type DepartmentSummary,
  type GpaSummary,
  type Plan,
  type PlanCourseInput,
  type SlotData,
  slotData as toSlotData,
} from '../types';
import { AddCourseRow } from './AddCourseRow';
import { PlanSetup } from './PlanSetup';
import { SemesterSection } from './SemesterSection';
import { Simulator } from './Simulator';

/** Ana ekran: bölüm/müfredat seçimi, GNO özeti, dönemler, simülasyon. */
export function Dashboard() {
  /** undefined = yükleniyor, null = henüz bölüm seçilmedi. */
  const [plan, setPlan] = useState<Plan | null | undefined>(undefined);
  const [summary, setSummary] = useState<GpaSummary | null>(null);
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [editingPlan, setEditingPlan] = useState(false);
  /** Seçili programın aranabilir dersleri ("Ders ekle" araması için). */
  const [catalog, setCatalog] = useState<CatalogCourse[]>([]);
  /** Seçmeli/GEC yerleri için havuzlar. */
  const [slots, setSlots] = useState<SlotData | undefined>(undefined);
  /** Kullanıcının açtığı ek dönemler (9+), henüz dersi olmasa da gösterilir. */
  const [lastSemester, setLastSemester] = useState(8);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [p, s] = await Promise.all([api.getPlan(), api.gpa()]);
    setPlan(p);
    setSummary(s);
  }, []);

  /** Bir işlemi çalıştırır, hatayı gösterir, sonra verileri yeniler. Başarılıysa true döner. */
  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      setError(null);
      let ok = true;
      try {
        await action();
      } catch (err) {
        ok = false;
        if (err instanceof ApiError) {
          const fields = Object.values(err.fieldErrors);
          setError(fields.length > 0 ? fields.join(' · ') : err.message);
        } else {
          setError('Sunucuya ulaşılamadı');
        }
      }
      await reload().catch(() => undefined);
      return ok;
    },
    [reload],
  );

  // Program değişince aranabilir ders listesini yükle
  const programKey = plan ? `${plan.departmentCode}/${plan.curriculumCode}` : null;
  useEffect(() => {
    if (!programKey) return;
    const [department, curriculum] = programKey.split('/');
    api
      .getCurriculum(department, curriculum)
      .then((detail) => {
        setCatalog(curriculumCatalog(detail));
        setSlots(toSlotData(detail));
      })
      .catch(() => {
        setCatalog([]);
        setSlots(undefined);
      });
  }, [programKey]);

  useEffect(() => {
    reload().catch(() => setError('Veriler yüklenemedi'));
    api
      .listCurricula()
      .then(setDepartments)
      .catch(() => setError('Bölümler yüklenemedi'));
  }, [reload]);

  async function choose(department: string, curriculum: string) {
    await run(() => api.choosePlan(department, curriculum));
    setEditingPlan(false);
  }

  const errorBox = error && (
    <p className="error motion-safe:animate-pop" role="alert">
      {error}
    </p>
  );

  if (plan === undefined) {
    return (
      errorBox || (
        <div className="flex flex-col gap-4" aria-busy="true">
          <p className="sr-only">Yükleniyor…</p>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
          ))}
        </div>
      )
    );
  }

  if (plan === null) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <section className="card">
          <h2 className="text-xl font-bold tracking-tight">🎓 Bölümünü seç</h2>
          <p className="muted mt-1 mb-4 text-sm">
            Bölümünü ve müfredat yılını seç; 8 dönemlik dersler otomatik gelsin. Sonra her ders için "Aldım", "Alıyorum"
            ya da "Almadım" seçip notlarını gir.
          </p>
          {departments.length > 0 && <PlanSetup departments={departments} onChoose={choose} />}
        </section>
        {errorBox}
      </div>
    );
  }

  const semesters = groupBySemester(plan.courses, lastSemester);
  const notes = courseNotes(plan.courses);
  const addCourse = (input: PlanCourseInput) => run(() => api.addPlanCourse(input));
  const inProgress = plan.courses.filter((c) => c.status === 'IN_PROGRESS');
  const graded = summary?.terms.filter((t) => t.termGpa != null) ?? [];

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <section className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="muted text-xs font-semibold tracking-wide uppercase">Bölüm · Müfredat</div>
          <strong className="font-semibold">{plan.departmentName}</strong>
          <span className="muted"> · {plan.curriculumLabel}</span>
        </div>
        {!editingPlan && (
          <button className="btn" onClick={() => setEditingPlan(true)}>
            Bölümü / müfredatı değiştir
          </button>
        )}
        {editingPlan && departments.length > 0 && (
          <PlanSetup
            departments={departments}
            current={plan}
            onChoose={choose}
            onCancel={() => setEditingPlan(false)}
          />
        )}
      </section>

      <section className="card flex flex-wrap items-start justify-between gap-6">
        <div>
          <div className="muted text-sm">Genel not ortalaması (GNO)</div>
          <div className="text-5xl font-black tracking-tight tabular-nums">{formatGpa(summary?.cumulativeGpa)}</div>
          <div className="muted text-sm">{summary?.countedEcts ?? 0} AKTS ortalamaya giriyor</div>
        </div>
        {graded.length > 0 && (
          <table className="min-w-64 text-sm">
            <thead>
              <tr className="muted border-b border-slate-200 text-left text-xs uppercase dark:border-slate-700">
                <th className="py-1.5 pr-4">Dönem</th>
                <th className="py-1.5 text-right">DNO</th>
                <th className="py-1.5 text-right">GNO</th>
              </tr>
            </thead>
            <tbody>
              {graded.map((t) => (
                <tr key={t.semester} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="py-1.5 pr-4">{t.label}</td>
                  <td className="py-1.5 text-right tabular-nums">{formatGpa(t.termGpa)}</td>
                  <td className="py-1.5 text-right font-semibold tabular-nums">{formatGpa(t.cumulativeGpa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {errorBox}

      {semesters.map(({ semester, courses }) => (
        <SemesterSection
          key={semester}
          semester={semester}
          courses={courses}
          gpa={summary?.terms.find((t) => t.semester === semester)}
          notes={notes}
          slotData={slots}
          onUpdate={(course, update) => void run(() => api.updatePlanCourse(course.id, update))}
          onRetake={(course, target) => {
            setLastSemester((last) => Math.max(last, target));
            void run(() => api.retakePlanCourse(course.id, target));
          }}
          onDelete={(course) => {
            if (window.confirm(`${course.courseCode} bu dönemden silinsin mi?`)) {
              void run(() => api.deletePlanCourse(course.id));
            }
          }}
        >
          <AddCourseRow semester={semester} catalog={catalog} onAdd={addCourse} />
        </SemesterSection>
      ))}

      {semesters.length < 12 && (
        <button
          type="button"
          className="btn self-center rounded-full px-5"
          onClick={() => setLastSemester(semesters.length + 1)}
        >
          + Ek dönem ekle ({semesters.length + 1}. dönem)
        </button>
      )}

      <Simulator pendingCourses={inProgress} onSimulate={api.simulate} />
    </div>
  );
}
