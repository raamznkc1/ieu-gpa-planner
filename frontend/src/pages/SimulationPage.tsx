import { t } from '../i18n';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { PageHeader } from '../components/AppShell';
import { Simulator } from '../components/Simulator';
import { usePlanData } from '../planData';
import { accountScenarios, guestScenarios } from '../scenarios';
import { clearPendingSimulation, pendingSimulation, pendingSimulationSemester } from '../suggestions';
import { useSavedTarget } from '../target';
import type { Plan } from '../types';

/** Not Simülasyonu: "Ya şu notları alırsam?" Bu dönemden mezuniyete dönem dönem. */
export function SimulationPage({ plan }: { plan: Plan }) {
  const { catalog, me } = usePlanData();
  const target = useSavedTarget();
  const [initialRows] = useState(pendingSimulation);
  const [initialSemester] = useState(pendingSimulationSemester);
  useEffect(clearPendingSimulation, []);
  const store = me == null ? null : me.guest ? guestScenarios : accountScenarios;
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <PageHeader
        tour="simulation"
        title={t('Not Simülasyonu')}
        subtitle={t("Bu dönemden mezuniyete derslere beklediğin notları seç, her dönemin DNO'sunu ve mezuniyet GNO'nu gör. Plana hiçbir şey yazılmaz.")}
      />
      <Simulator
        plan={plan}
        catalog={catalog}
        onSimulate={api.simulateTerms}
        initialRows={initialRows}
        initialSemester={initialSemester}
        target={target}
        store={store}
      />
    </div>
  );
}
