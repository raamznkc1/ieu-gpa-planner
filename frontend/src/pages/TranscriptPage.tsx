import { t } from '../i18n';
import { api } from '../api';
import { PageHeader } from '../components/AppShell';
import { PlanResetActions } from '../components/PlanResetActions';
import { TranscriptImport } from '../components/TranscriptImport';
import { usePlanData } from '../planData';
import { navigate } from '../routes';
import type { Plan } from '../types';

/** Transkript Yükle: OBS transkript PDF'inden notları plana işler. */
export function TranscriptPage({ plan }: { plan: Plan }) {
  const { summary, reload, me, departments } = usePlanData();
  const faculty = departments.find((d) => d.code === plan.departmentCode)?.facultyEn;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t('Transkript Yükle')}
        subtitle={t("OBS'den indirdiğin transkript PDF'inden dersler ve notlar plana otomatik işlenir.")}
      />
      {me?.guest && (
        <p className="muted text-sm">
          {t('PDF cihazından çıkmaz; misafir olarak yüklediğin notlar sekmeyi kapatınca silinir.')}
        </p>
      )}
      <TranscriptImport
        currentGpa={summary?.cumulativeGpa}
        departmentName={plan.departmentName}
        trial={faculty !== undefined && faculty !== 'Faculty of Engineering and Computer Science'}
        onPreview={api.previewImport}
        onDone={() => navigate('overview')}
        onApply={async (courses, startYear) => {
          await api.importTranscript(courses, startYear);
          await reload();
        }}
      />
      <section className="card flex flex-col gap-3" aria-labelledby="transcript-undo-title">
        <h2 id="transcript-undo-title" className="text-lg font-bold">
          {t('Transkripti geri al')}
        </h2>
        <p className="muted text-sm">
          {t('Transkripti kaldırınca ondan gelen notlar silinir; elle girdiğin notlar kalır. Planı sıfırlamak her şeyi siler.')}
        </p>
        <PlanResetActions plan={plan} />
      </section>
    </div>
  );
}
