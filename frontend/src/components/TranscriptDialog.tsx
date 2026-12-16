import { useEffect } from 'react';
import { Icon } from './icons';
import { api } from '../api';
import { t } from '../i18n';
import { usePlanData } from '../planData';
import type { Plan } from '../types';
import { PlanResetActions } from './PlanResetActions';
import { TranscriptImport } from './TranscriptImport';

/** Transkript Yükle penceresi: OBS transkript PDF'inden notları plana işler, yüklenen transkripti geri alır. */
export function TranscriptDialog({ plan, onClose, onDone }: { plan: Plan; onClose: () => void; onDone?: () => void }) {
  const { summary, reload, me, departments } = usePlanData();
  const faculty = departments.find((d) => d.code === plan.departmentCode)?.facultyEn;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center overflow-y-auto overscroll-contain bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transcript-dialog-title"
        className="my-auto flex w-full max-w-2xl flex-col gap-4 rounded-2xl bg-slate-50 p-4 shadow-xl motion-safe:animate-pop sm:p-5 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="transcript-dialog-title" className="text-xl font-extrabold tracking-tight">
              {t('Transkript Yükle')}
            </h2>
            <p className="muted mt-1 text-sm">
              {t("OBS'den indirdiğin transkript PDF'inden dersler ve notlar plana otomatik işlenir.")}
            </p>
          </div>
          <button type="button" className="btn shrink-0" onClick={onClose} aria-label={t('Kapat')}>
            <Icon name="close" className="size-4" />
          </button>
        </div>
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
          onDone={onDone ?? onClose}
          onApply={async (courses, startYear) => {
            await api.importTranscript(courses, startYear);
            await reload();
          }}
        />
        <section className="card flex flex-col gap-3" aria-labelledby="transcript-undo-title">
          <h3 id="transcript-undo-title" className="text-lg font-bold">
            {t('Transkripti geri al')}
          </h3>
          <p className="muted text-sm">
            {t('Transkripti kaldırınca ondan gelen notlar silinir; elle girdiğin notlar kalır. Planı sıfırlamak her şeyi siler.')}
          </p>
          <PlanResetActions plan={plan} />
        </section>
      </div>
    </div>
  );
}
