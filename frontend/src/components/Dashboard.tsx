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
    <p className="error" role="alert">
      {error}
    </p>
  );

  if (plan === undefined) {
    return errorBox || <p className="muted">Yükleniyor…</p>;
  }

  if (plan === null) {
    return (
      <div className="stack">
        <section className="card">
          <h2>Bölümünü seç</h2>
          <p className="muted">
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
    <div className="stack">
      <section className="card plan-info">
        <div>
          <strong>{plan.departmentName}</strong>
          <span className="muted"> · {plan.curriculumLabel}</span>
        </div>
        {!editingPlan && (
          <button className="link" onClick={() => setEditingPlan(true)}>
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

      <section className="card summary">
        <div>
          <div className="muted">Genel not ortalaması (GNO)</div>
          <div className="big">{formatGpa(summary?.cumulativeGpa)}</div>
          <div className="muted">{summary?.countedEcts ?? 0} AKTS ortalamaya giriyor</div>
        </div>
        {graded.length > 0 && (
          <table className="compact">
            <thead>
              <tr>
                <th>Dönem</th>
                <th className="num">DNO</th>
                <th className="num">GNO</th>
              </tr>
            </thead>
            <tbody>
              {graded.map((t) => (
                <tr key={t.semester}>
                  <td>{t.label}</td>
                  <td className="num">{formatGpa(t.termGpa)}</td>
                  <td className="num">{formatGpa(t.cumulativeGpa)}</td>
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
        <button type="button" className="link" onClick={() => setLastSemester(semesters.length + 1)}>
          + Ek dönem ekle ({semesters.length + 1}. dönem)
        </button>
      )}

      <Simulator pendingCourses={inProgress} onSimulate={api.simulate} />
    </div>
  );
}
