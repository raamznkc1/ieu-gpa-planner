import { useState } from 'react';
import { Icon } from './icons';
import { t } from '../i18n';
import { suggestGrades, uniformGrades } from '../targetPlan';
import { currentCourses, PICK_GRADES, projectTerm, type PickGrade, type TermPicks } from '../termPicks';
import { formatGpa, gradeTone, type Plan } from '../types';
import { TONE_CLASSES } from './tones';

const SCENARIOS = ['BB', 'BA', 'AA'] as const;

/**
 * Bu dönemin dersleri için önerilen not dağılımı; notlar değiştirilebilir, dönem ortalaması ve GNO anında
 * güncellenir. Yalnızca simülasyondur, hiçbir şey kaydedilmez.
 */
export function TargetSuggestionCard({ plan, target }: { plan: Plan; target: number }) {
  // Elle yapılan değişiklikler hedefe bağlıdır; hedef değişince yeni öneri gösterilir
  const [edited, setEdited] = useState<{ target: number; picks: TermPicks } | null>(null);
  const courses = currentCourses(plan);
  if (courses.length === 0) return null;
  const changed = edited?.target === target;
  const picks = changed ? edited.picks : suggestGrades(plan, target);
  const result = projectTerm(plan, picks)!;
  const reached = result.gpa != null && result.gpa >= target - 1e-9;

  return (
    <section className="card flex flex-col gap-3" aria-labelledby="target-suggestion-title">
      <div>
        <h2 id="target-suggestion-title" className="text-lg font-bold tracking-tight">
          {t('Ders ders öneri')}
        </h2>
        <p className="muted text-xs">{t('Notları değiştirip sonucu hemen gör; kayıtlı notların değişmez.')}</p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('Hazır senaryolar')}>
        {SCENARIOS.map((grade) => {
          const scenario = uniformGrades(plan, grade);
          return (
            <button
              key={grade}
              type="button"
              className="btn rounded-full px-3.5 py-1.5 text-sm tabular-nums"
              aria-pressed={courses.every((c) => picks[c.courseCode] === grade)}
              onClick={() => setEdited({ target, picks: scenario })}
            >
              {t('Hepsi {grade}', { grade })} → {formatGpa(projectTerm(plan, scenario)!.gpa)}
            </button>
          );
        })}
        {changed && (
          <button type="button" className="btn-link text-sm" onClick={() => setEdited(null)}>
            {t('Öneriye dön')}
          </button>
        )}
      </div>
      <ul className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
        {courses.map((c) => {
          const grade = picks[c.courseCode];
          return (
            <li key={c.id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block text-sm">
                  <span className="font-semibold text-slate-900 dark:text-white">{c.courseCode}</span>
                  <span className="muted text-xs"> · {t('{n} AKTS', { n: c.ects })}</span>
                </span>
                <span className="muted block truncate text-xs" title={c.courseName}>
                  {c.courseName}
                </span>
              </span>
              <select
                aria-label={t('{code} önerilen not', { code: c.courseCode })}
                className={`w-[4.75rem] shrink-0 rounded-full font-bold tabular-nums transition-colors ${TONE_CLASSES[gradeTone(grade)]}`}
                value={grade}
                onChange={(e) => setEdited({ target, picks: { ...picks, [c.courseCode]: e.target.value as PickGrade } })}
              >
                {PICK_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </li>
          );
        })}
      </ul>
      <p className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-orange-50 px-4 py-3 text-sm dark:bg-orange-500/10" role="status">
        <span className="tabular-nums">
          {t('DNO')} <strong>{formatGpa(result.termGpa)}</strong> · {t('GNO')}{' '}
          <strong className="text-xl">{formatGpa(result.gpa)}</strong>
        </span>
        <span
          className={`inline-flex items-center gap-1.5 font-semibold ${reached ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}
        >
          <Icon name={reached ? 'check' : 'close'} className="size-4" />
          {reached ? t('Hedefe ulaşıyor') : t('Hedefin altında')}
        </span>
      </p>
    </section>
  );
}
