import { PageHeader } from '../components/AppShell';
import { GpaChart } from '../components/GpaChart';
import { GpaHero } from '../components/GpaHero';
import { usePlanData } from '../planData';
import type { Plan } from '../types';
import { ErrorBox } from './shared';

/** Genel Bakış: akademik durumun özeti. */
export function OverviewPage({ plan }: { plan: Plan }) {
  const { summary, me } = usePlanData();
  const inProgress = plan.courses.filter((c) => c.status === 'IN_PROGRESS');
  const graded = summary?.terms.filter((t) => t.termGpa != null) ?? [];
  const firstName = me?.displayName?.trim().split(/\s+/)[0];
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader
        title={firstName ? `Merhaba ${firstName}` : 'Merhaba 👋'}
        subtitle="Akademik durumun tek bakışta. Notlarını girdikçe her şey kendiliğinden güncellenir."
      />
      <ErrorBox />
      <GpaHero summary={summary} inProgressEcts={inProgress.reduce((sum, c) => sum + c.ects, 0)} />
      {graded.length > 0 && summary && (
        <section className="card" aria-label="Dönemlere göre ortalamalar">
          <h2 className="mb-2 text-base font-bold tracking-tight">Ortalama gelişimi</h2>
          <GpaChart terms={summary.terms} />
        </section>
      )}
    </div>
  );
}
