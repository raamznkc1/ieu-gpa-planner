import { t } from '../i18n';
import { api } from '../api';
import { PageHeader } from '../components/AppShell';
import { SignUpCall } from '../components/GuestBanner';
import { PlanResetActions } from '../components/PlanResetActions';
import { TranscriptImport } from '../components/TranscriptImport';
import { usePlanData } from '../planData';
import type { Plan } from '../types';

/** Transkript Yükle: OBS transkript PDF'inden notları plana işler. */
export function TranscriptPage({ plan }: { plan: Plan }) {
  const { summary, reload, me } = usePlanData();
  if (me?.guest) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title={t('Transkript Yükle')} />
        <SignUpCall
          text={t('Transkript yüklemek ve notlarını kalıcı saklamak için ücretsiz kayıt ol. Şimdiye kadar girdiğin notlar yeni hesabına taşınır.')}
        />
      </div>
    );
  }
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
