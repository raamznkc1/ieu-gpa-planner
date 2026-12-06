import { t } from '../i18n';
import { api } from '../api';
import { PageHeader } from '../components/AppShell';
import { Simulator } from '../components/Simulator';
import type { Plan } from '../types';

/** Not Simülasyonu: "Ya şu notları alırsam?" */
export function SimulationPage({ plan }: { plan: Plan }) {
  const inProgress = plan.courses.filter((c) => c.status === 'IN_PROGRESS');
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t('Not Simülasyonu')}
        subtitle={t("Alacağın ya da tekrar alacağın derslerden beklediğin notları gir, GNO'nun ne olacağını gör.")}
      />
      <Simulator pendingCourses={inProgress} onSimulate={api.simulate} />
    </div>
  );
}
