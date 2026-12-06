import { api } from '../api';
import { PageHeader } from '../components/AppShell';
import { PlanSetup } from '../components/PlanSetup';
import { usePlanData } from '../planData';
import { semesterTermLabel, type Plan } from '../types';
import { ErrorBox } from './shared';

/** Ayarlar: bölüm ve müfredat. */
export function SettingsPage({ plan }: { plan: Plan }) {
  const { departments, run } = usePlanData();
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <PageHeader title="Ayarlar" subtitle="Bölümün, müfredatın ve planla ilgili tercihlerin." />
      <ErrorBox />
      <section className="card flex flex-col gap-3" aria-labelledby="program-title">
        <div>
          <h2 id="program-title" className="text-lg font-bold">
            Bölüm ve müfredat
          </h2>
          <p className="muted text-sm">
            Şu an: <strong className="text-slate-800 dark:text-slate-200">{plan.departmentName}</strong> ·{' '}
            {plan.curriculumLabel}
          </p>
        </div>
        {departments.length > 0 && (
          <PlanSetup
            departments={departments}
            current={plan}
            onChoose={async (department, curriculum) => {
              await run(() => api.choosePlan(department, curriculum));
            }}
          />
        )}
      </section>

      <section className="card flex flex-col gap-3" aria-labelledby="start-year-title">
        <div>
          <h2 id="start-year-title" className="text-lg font-bold">
            Başlangıç yılı
          </h2>
          <p className="muted text-sm">
            1. dönemine (hazırlık hariç) hangi akademik yılda başladın? Dönemlerin yanında "2023-24 Güz" gibi yazar ve
            tahmini mezuniyet yıl olarak gösterilir.
          </p>
        </div>
        <label className="field max-w-xs">
          1. dönem
          <select
            value={plan.startYear ?? ''}
            onChange={(e) => {
              const value = e.target.value ? Number(e.target.value) : null;
              void run(() => api.setStartYear(value));
            }}
          >
            <option value="">Belirtilmedi</option>
            {startYearOptions(plan.startYear).map((year) => (
              <option key={year} value={year}>
                {semesterTermLabel(1, year)}
              </option>
            ))}
          </select>
        </label>
      </section>
    </div>
  );
}

/** Son 10 akademik yıl (en yenisi önce); kayıtlı yıl daha eskiyse o da eklenir. */
export function startYearOptions(current: number | null, today = new Date()): number[] {
  const latest = today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1;
  const years = Array.from({ length: 10 }, (_, i) => latest - i);
  if (current != null && !years.includes(current)) years.push(current);
  return years;
}
