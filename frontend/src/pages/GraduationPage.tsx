import { t } from '../i18n';
import { Icon } from '../components/icons';
import { curriculumRowStates, type CurriculumRowState } from '../academic';
import { PageHeader } from '../components/AppShell';
import { GraduationCard } from '../components/GraduationCard';
import { RouteLink } from '../components/RouteLink';
import { usePlanData } from '../planData';
import type { CourseType, Plan } from '../types';

const TYPE_LABELS: Record<CourseType, string> = {
  COMPULSORY: 'Zorunlu',
  ELECTIVE: 'Seçmeli',
  POOL: 'Havuz',
};

function StateBadge({ item }: { item: CurriculumRowState }) {
  if (item.state === 'ongoing') {
    return (
      <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-900 dark:bg-sky-400/15 dark:text-sky-300">
        {t('Alıyorsun')} · {t('{n}. dönem', { n: item.semester })}
      </span>
    );
  }
  if (item.state === 'failed') {
    return (
      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800 dark:bg-red-400/15 dark:text-red-300">
        {t('Tekrar alınmalı')} · {item.lastGrade}
      </span>
    );
  }
  return (
    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
      {t('Alınmadı')}
    </span>
  );
}

/** Mezuniyet Takibi: ilerleme ve müfredatta tamamlanmamış dersler. */
export function GraduationPage({ plan }: { plan: Plan }) {
  const { slots, departments } = usePlanData();
  const curriculum = departments
    .find((d) => d.code === plan.departmentCode)
    ?.curricula.find((c) => c.code === plan.curriculumCode);
  const states = curriculumRowStates(plan);
  const open = states.filter((s) => s.state !== 'done');
  const count = (state: CurriculumRowState['state']) => states.filter((s) => s.state === state).length;
  const poolName = (key: string | null) => (key ? slots?.pools.get(key)?.name : undefined);
  const bySemester = new Map<number, CurriculumRowState[]>();
  for (const s of open) bySemester.set(s.row.semester, [...(bySemester.get(s.row.semester) ?? []), s]);
  const missingEcts = open.filter((s) => s.state !== 'ongoing').reduce((sum, s) => sum + s.row.ects, 0);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader
        title={t('Mezuniyet Takibi')}
        subtitle={t('Müfredatındaki derslerden hangileri tamam, hangileri eksik?')}
      />
      {curriculum?.statedTotalEcts != null && (
        <p className="warn" role="note">
          {t('Resmi sayfada toplam {stated} AKTS yazıyor; ders tablosu {table} AKTS veriyor. Mezuniyet için bölümünle teyit et.', {
            stated: curriculum.statedTotalEcts,
            table: curriculum.totalEcts,
          })}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <GraduationCard plan={plan} showLink={false} />
        <section className="card grid grid-cols-3 content-center gap-3 text-center lg:col-span-2" aria-label={t('Müfredat dersleri')}>
          {[
            [t('Tamamlanan ders'), count('done'), 'text-emerald-700 dark:text-emerald-400'],
            [t('Devam eden ders'), count('ongoing'), 'text-sky-700 dark:text-sky-400'],
            [t('Eksik ders'), count('missing') + count('failed'), 'text-slate-900 dark:text-white'],
          ].map(([label, value, tone]) => (
            <div key={label as string} className="flex flex-col gap-1">
              <span className={`text-3xl font-extrabold tabular-nums sm:text-4xl ${tone}`}>{value}</span>
              <span className="muted text-sm">{label}</span>
            </div>
          ))}
          <p className="muted col-span-3 text-xs">
            {t('Müfredattaki {n} dersten. Seçmeli ve havuz yerleri ayrı birer ders sayılır.', { n: states.length })}
          </p>
        </section>
      </div>

      <section className="flex flex-col gap-3" aria-labelledby="missing-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="missing-title" className="text-lg font-bold tracking-tight">
            {t('Tamamlanmamış dersler')}
          </h2>
          {missingEcts > 0 && <span className="muted text-sm">{t('Henüz alınmamış: {n} AKTS', { n: missingEcts })}</span>}
        </div>
        {open.length === 0 ? (
          <p className="card flex items-center justify-center gap-2 font-semibold">
            <Icon name="cap" className="size-5" />
            {t('Müfredatındaki bütün dersler tamam!')}
          </p>
        ) : (
          [...bySemester.entries()]
            .sort(([a], [b]) => a - b)
            .map(([semester, items]) => (
              <section key={semester} className="card flex flex-col gap-2" aria-label={t('{n}. dönem', { n: semester })}>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">{t('{n}. dönem', { n: semester })}</h3>
                  <RouteLink route="semesters" hash={`donem-${semester}`} className="btn-link text-sm">
                    {t('Döneme git')} →
                  </RouteLink>
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item) => (
                    <li key={item.row.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                      <span className="w-24 shrink-0 font-mono text-sm font-semibold">{item.row.courseCode}</span>
                      <span className="order-last min-w-0 basis-full text-sm sm:order-none sm:basis-0 sm:flex-1">
                        {item.row.courseName}
                        {item.row.slotType && item.row.slotType !== 'COMPULSORY' && (
                          <span className="muted block text-xs">
                            {t(TYPE_LABELS[item.row.slotType])}
                            {poolName(item.row.poolKey) ? ` · ${t(poolName(item.row.poolKey)!)}` : ''}
                          </span>
                        )}
                      </span>
                      <span className="muted ml-auto text-sm tabular-nums sm:ml-0">{t('{n} AKTS', { n: item.row.ects })}</span>
                      <StateBadge item={item} />
                    </li>
                  ))}
                </ul>
              </section>
            ))
        )}
      </section>
    </div>
  );
}
