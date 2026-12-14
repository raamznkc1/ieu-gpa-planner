import { areaLabel, t } from '../i18n';
import { api } from '../api';
import { PageHeader } from '../components/AppShell';
import { NotificationSettings } from '../components/NotificationSettings';
import { PlanResetActions } from '../components/PlanResetActions';
import { PlanSetup } from '../components/PlanSetup';
import { useTour } from '../components/Tour';
import { useDepartmentName, usePlanData } from '../planData';
import { semesterTermLabel, type Plan, type SwitchPreview } from '../types';
import { ErrorBox } from './shared';

/** Ayarlar: bölüm ve müfredat. */
export function SettingsPage({ plan }: { plan: Plan }) {
  const { departments, run } = usePlanData();
  const departmentName = useDepartmentName();
  const { startTour } = useTour();
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <PageHeader title={t('Ayarlar')} subtitle={t('Bölümün, müfredatın ve planla ilgili tercihlerin.')} />
      <ErrorBox />
      <section className="card flex flex-col gap-3" aria-labelledby="program-title">
        <div>
          <h2 id="program-title" className="text-lg font-bold">
            {t('Bölüm ve müfredat')}
          </h2>
          <p className="muted text-sm">
            {t('Şu an:')} <strong className="text-slate-800 dark:text-slate-200">{departmentName}</strong> ·{' '}
            {[t(plan.curriculumLabel), areaLabel(plan.curriculumArea, plan.curriculumAreaEn)].filter(Boolean).join(' · ')}
          </p>
        </div>
        {departments.length > 0 && (
          <PlanSetup
            departments={departments}
            current={plan}
            onChoose={async (department, curriculum) => {
              await run(() => api.choosePlan(department, curriculum));
            }}
            onPreview={async (department, curriculum) => {
              let preview: SwitchPreview | null = null;
              await run(async () => {
                preview = await api.previewPlan(department, curriculum);
              });
              return preview;
            }}
          />
        )}
      </section>

      <section className="card flex flex-col gap-3" aria-labelledby="start-year-title">
        <div>
          <h2 id="start-year-title" className="text-lg font-bold">
            {t('Başlangıç yılı')}
          </h2>
          <p className="muted text-sm">
            {t(
              '1. dönemine (hazırlık hariç) hangi akademik yılda başladın? Dönemlerin yanında "2023-24 Güz" gibi yazar ve tahmini mezuniyet yıl olarak gösterilir.',
            )}
          </p>
        </div>
        <label className="field max-w-xs">
          {t('{n}. dönem', { n: 1 })}
          <select
            value={plan.startYear ?? ''}
            onChange={(e) => {
              const value = e.target.value ? Number(e.target.value) : null;
              void run(() => api.setStartYear(value));
            }}
          >
            <option value="">{t('Belirtilmedi')}</option>
            {startYearOptions(plan.startYear).map((year) => (
              <option key={year} value={year}>
                {semesterTermLabel(1, year)}
              </option>
            ))}
          </select>
        </label>
      </section>

      <NotificationSettings />

      <section className="card flex flex-col gap-3" aria-labelledby="reset-title">
        <div>
          <h2 id="reset-title" className="text-lg font-bold">
            {t('Notları temizle')}
          </h2>
          <p className="muted text-sm">
            {t('Transkripti kaldırınca ondan gelen notlar silinir; elle girdiğin notlar kalır. Planı sıfırlamak her şeyi siler.')}
          </p>
        </div>
        <PlanResetActions plan={plan} />
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-3" aria-labelledby="tour-title">
        <div>
          <h2 id="tour-title" className="text-lg font-bold">
            {t('Ürün turu')}
          </h2>
          <p className="muted text-sm">{t('Sitede ne nerede, bir dakikada tekrar gör.')}</p>
        </div>
        <button type="button" className="btn" onClick={startTour}>
          {t('Turu tekrar başlat')}
        </button>
      </section>
    </div>
  );
}

/** Son 10 akademik yıl (en yenisi önce); kayıtlı yıl daha eskiyse o da eklenir. */
export function startYearOptions(current: number | null, today = new Date()): number[] {
  const latest = today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1;
  const years = Array.from({ length: 10 }, (_, i) => latest - i);
  if (current != null && !years.includes(current)) years.push(current);
  return years;
}
