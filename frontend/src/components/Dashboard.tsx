import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import { formatGpa, groupBySemester, type DepartmentSummary, type GpaSummary, type Plan } from '../types';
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
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [p, s] = await Promise.all([api.getPlan(), api.gpa()]);
    setPlan(p);
    setSummary(s);
  }, []);

  /** Bir işlemi çalıştırır, hatayı gösterir, sonra verileri yeniler. */
  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      setError(null);
      try {
        await action();
      } catch (err) {
        if (err instanceof ApiError) {
          const fields = Object.values(err.fieldErrors);
          setError(fields.length > 0 ? fields.join(' · ') : err.message);
        } else {
          setError('Sunucuya ulaşılamadı');
        }
      }
      await reload().catch(() => undefined);
    },
    [reload],
  );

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

  const semesters = groupBySemester(plan.courses);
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
          onUpdate={(course, update) => void run(() => api.updatePlanCourse(course.id, update))}
        />
      ))}

      <Simulator pendingCourses={inProgress} onSimulate={api.simulate} />
    </div>
  );
}
