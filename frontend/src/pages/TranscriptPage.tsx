import { t } from '../i18n';
import { api } from '../api';
import { PageHeader } from '../components/AppShell';
import { TranscriptImport } from '../components/TranscriptImport';
import { usePlanData } from '../planData';
import type { Plan } from '../types';

/** Transkript Yükle: OBS transkript PDF'inden notları plana işler. */
export function TranscriptPage({ plan }: { plan: Plan }) {
  const { summary, reload } = usePlanData();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t('Transkript Yükle')}
        subtitle={t("OBS'den indirdiğin transkript PDF'inden dersler ve notlar plana otomatik işlenir.")}
      />
      <TranscriptImport
        currentGpa={summary?.cumulativeGpa}
        departmentName={plan.departmentName}
        onPreview={api.previewImport}
        onApply={async (courses, startYear) => {
          await api.importTranscript(courses, startYear);
          await reload();
        }}
      />
    </div>
  );
}
