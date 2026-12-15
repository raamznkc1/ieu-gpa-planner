import { t } from '../i18n';
import { PageHeader } from '../components/AppShell';
import { PlanSetup } from '../components/PlanSetup';
import { usePlanData } from '../planData';
import { api } from '../api';
import { Icon } from '../components/icons';
import type { Route } from '../routes';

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
export function ChooseProgram({ onChosen }: { onChosen?: () => void } = {}) {
  const { departments, run } = usePlanData();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2.5">
            <Icon name="cap" className="size-7" />
            {t('Bölümünü seç')}
          </span>
        }
      />
      <section className="card">
        <p className="muted mb-4 text-sm">
          {t(
            'Bölümünü ve müfredat yılını seç; dönem dersleri otomatik gelsin. Sonra her ders için "Aldım", "Alıyorum" ya da "Almadım" seçip notlarını gir.',
          )}
        </p>
        {departments.length > 0 && (
          <PlanSetup
            departments={departments}
            onChoose={async (department, curriculum) => {
              if (await run(() => api.choosePlan(department, curriculum))) onChosen?.();
            }}
          />
        )}
      </section>
      <ErrorBox />
    </div>
  );
}

/** Bölüm seçildikten sonra: notlar elle mi girilecek, transkript mi yüklenecek? */
export function ChooseStart({ onPick }: { onPick: (route: Route) => void }) {
  const options: { route: Route; icon: 'layers' | 'upload'; title: string; text: string }[] = [
    {
      route: 'semesters',
      icon: 'layers',
      title: t('Notlarımı elle gireceğim'),
      text: t('Dönemler sayfasında her ders için durumunu ve notunu seç.'),
    },
    {
      route: 'transcript',
      icon: 'upload',
      title: t('Transkript yükle'),
      text: t("OBS'den indirdiğin transkript PDF'inden notların otomatik gelsin."),
    },
  ];
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <PageHeader title={t('Notlarını nasıl girmek istersin?')} />
      <div className="grid gap-4 sm:grid-cols-2">
        {options.map((o) => (
          <button
            key={o.route}
            type="button"
            className="card flex flex-col items-start gap-2 text-left transition hover:ring-2 hover:ring-indigo-400"
            onClick={() => onPick(o.route)}
          >
            <Icon name={o.icon} />
            <span className="text-lg font-bold">{o.title}</span>
            <span className="muted text-sm">{o.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
