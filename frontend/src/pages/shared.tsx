import { t } from '../i18n';
import { PageHeader } from '../components/AppShell';
import { PlanSetup } from '../components/PlanSetup';
import { usePlanData } from '../planData';
import { api } from '../api';

/** Son işlemin hatası (ör. sunucu reddetti). */
export function ErrorBox() {
  const { error } = usePlanData();
  if (!error) return null;
  return (
    <p className="error motion-safe:animate-pop" role="alert">
      {error}
    </p>
  );
}

/** Veriler gelene kadar iskelet. */
export function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <p className="sr-only">{t('Yükleniyor…')}</p>
      <div className="h-9 w-64 animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800/70" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
    </div>
  );
}

/** Henüz bölüm seçilmediyse: bölüm ve müfredat seçimi. */
export function ChooseProgram() {
  const { departments, run } = usePlanData();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <PageHeader title={`🎓 ${t('Bölümünü seç')}`} />
      <section className="card">
        <p className="muted mb-4 text-sm">
          {t(
            'Bölümünü ve müfredat yılını seç; 8 dönemlik dersler otomatik gelsin. Sonra her ders için "Aldım", "Alıyorum" ya da "Almadım" seçip notlarını gir.',
          )}
        </p>
        {departments.length > 0 && (
          <PlanSetup
            departments={departments}
            onChoose={async (department, curriculum) => {
              await run(() => api.choosePlan(department, curriculum));
            }}
          />
        )}
      </section>
      <ErrorBox />
    </div>
  );
}
