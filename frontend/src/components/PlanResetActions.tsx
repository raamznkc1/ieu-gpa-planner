import { t } from '../i18n';
import { confirmDialog } from './ConfirmDialog';
import { api } from '../api';
import { usePlanData } from '../planData';
import type { Plan } from '../types';

/** "Transkripti kaldır" ve "Planı sıfırla" düğmeleri; ikisi de onay ister, geri alınamaz. */
export function PlanResetActions({ plan }: { plan: Plan }) {
  const { run } = usePlanData();
  const hasTranscript = plan.courses.some((c) => c.source === 'TRANSCRIPT');
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="btn"
        disabled={!hasTranscript}
        title={hasTranscript ? undefined : t('Plana işlenmiş transkript yok.')}
        onClick={() => {
          void confirmDialog(
            t('Transkriptten gelen dersler ve notlar plandan kaldırılsın mı? Elle girdiğin notlar kalır. Bu işlem geri alınamaz.'),
            { confirmLabel: t('Evet, sil'), danger: true },
          ).then((ok) => ok && run(() => api.clearTranscript()));
        }}
      >
        {t('Transkripti kaldır')}
      </button>
      <button
        type="button"
        className="btn-danger"
        onClick={() => {
          void confirmDialog(
            t('Plandaki tüm notlar ve eklediğin dersler silinip plan müfredatın boş haline döndürülsün mü? Bu işlem geri alınamaz.'),
            { confirmLabel: t('Evet, sil'), danger: true },
          ).then((ok) => ok && run(() => api.resetPlan()));
        }}
      >
        {t('Planı sıfırla')}
      </button>
    </div>
  );
}
