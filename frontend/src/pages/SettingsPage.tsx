import { api } from '../api';
import { PageHeader } from '../components/AppShell';
import { PlanSetup } from '../components/PlanSetup';
import { usePlanData } from '../planData';
import type { Plan } from '../types';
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
    </div>
  );
}
