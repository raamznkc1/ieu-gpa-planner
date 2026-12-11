import { t } from '../i18n';
import { FILL_GRADES, retakeOptions, simTermName, type SimCourse, type SimTerm } from '../simulation';
import { formatGpa, type CatalogCourse, type LetterGrade, type Plan, type SimulatedTermResult } from '../types';
import { CoursePicker } from './CoursePicker';
import { GradeSelect } from './GradeSelect';

interface Props {
  term: SimTerm;
  index: number;
  plan: Plan;
  /** Taşıma seçeneği için bütün dönemler. */
  allSemesters: number[];
  catalog: CatalogCourse[];
  result?: SimulatedTermResult;
  onGrade: (key: string, grade: LetterGrade | null) => void;
  onRemove: (key: string) => void;
  onMove: (key: string, semester: number) => void;
  onAdd: (semester: number, course: Omit<SimCourse, 'key'>) => void;
  onFill: (semester: number, grade: LetterGrade) => void;
}

/** Bir dönemin simülasyon kartı: dersler, notlar, ekle/taşı/sil ve hızlı doldur. */
export function SimTermCard({ term, index, plan, allSemesters, catalog, result, onGrade, onRemove, onMove, onAdd, onFill }: Props) {
  const name = simTermName(term.semester, plan.startYear);
  const ects = term.courses.filter((c) => c.graded).reduce((sum, c) => sum + c.ects, 0);
  const inTerms = new Set(term.courses.map((c) => c.courseCode));
  const taken = new Set(plan.courses.filter((c) => c.status === 'TAKEN' && c.grade != null).map((c) => c.courseCode));
  const retakes = retakeOptions(plan).filter((c) => !inTerms.has(c.courseCode));

  return (
    <section className="card flex flex-col gap-3 motion-safe:animate-pop" aria-label={name}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-base font-bold tracking-tight">
          {index === 0 && <span className="mr-2 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800 dark:bg-orange-500/15 dark:text-orange-300">{t('Bu dönem')}</span>}
          {name}
          <span className="muted text-xs font-normal"> · {t('{n} AKTS', { n: ects })}</span>
        </h3>
        <p className="text-sm tabular-nums">
          {result?.termGpa != null ? (
            <>
              <span className="muted">{t('DNO')}</span> <strong>{formatGpa(result.termGpa)}</strong>
              <span className="muted"> · {t('GNO')}</span> <strong>{formatGpa(result.cumulativeGpa)}</strong>
            </>
          ) : (
            <span className="muted">{t('Not seçince hesaplanır')}</span>
          )}
        </p>
      </header>

      {term.courses.length === 0 && <p className="muted text-sm">{t('Bu dönemde ders yok.')}</p>}
      <ul className="flex flex-col divide-y divide-slate-100 dark:divide-slate-800">
        {term.courses.map((c) => (
          <li key={c.key} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2">
            <span className="min-w-0 flex-1 basis-40">
              <span className="block text-sm">
                <span className="font-semibold text-slate-900 dark:text-white">{c.courseCode}</span>
                <span className="muted text-xs"> · {t('{n} AKTS', { n: c.ects })}</span>
                {c.retake && (
                  <span className="ml-1.5 rounded-full bg-sky-100 px-1.5 py-0.5 text-[11px] font-semibold text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">
                    {t('tekrar')}
                  </span>
                )}
              </span>
              <span className="muted block truncate text-xs" title={c.courseName}>
                {c.courseName}
              </span>
            </span>
            {c.graded ? (
              <GradeSelect value={c.grade} label={t('{code} notu', { code: c.courseCode })} onChange={(g) => onGrade(c.key, g)} />
            ) : (
              <span className="muted text-xs" title={t('Staj: ortalamaya girmez')}>
                S/U
              </span>
            )}
            <select
              className="w-auto max-w-32 py-1 text-xs"
              aria-label={t('{code} dönemini değiştir', { code: c.courseCode })}
              value={term.semester}
              onChange={(e) => onMove(c.key, Number(e.target.value))}
            >
              {allSemesters.map((s) => (
                <option key={s} value={s}>
                  {simTermName(s, plan.startYear)}
                </option>
              ))}
            </select>
            <button type="button" className="btn-danger px-2 py-1 text-xs" onClick={() => onRemove(c.key)} aria-label={t('{code} dersini kaldır', { code: c.courseCode })}>
              {t('Kaldır')}
            </button>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-48 flex-1">
          <CoursePicker
            options={catalog.filter((c) => !inTerms.has(c.code))}
            label={t('{term} dönemine ders ekle', { term: name })}
            placeholder={t('+ Ders ekle (kod ya da ad)')}
            onPick={(c) => onAdd(term.semester, { courseCode: c.code, courseName: c.name, ects: c.ects, grade: null, graded: true, retake: taken.has(c.code) })}
          />
        </div>
        {retakes.length > 0 && (
          <select
            className="w-auto max-w-56 text-sm"
            aria-label={t('{term} dönemine tekrar al', { term: name })}
            value=""
            onChange={(e) => {
              const c = retakes.find((r) => r.courseCode === e.target.value);
              if (c) onAdd(term.semester, { courseCode: c.courseCode, courseName: c.courseName, ects: c.ects, grade: null, graded: true, retake: true });
            }}
          >
            <option value="">{t('↻ Tekrar al…')}</option>
            {retakes.map((r) => (
              <option key={r.courseCode} value={r.courseCode}>
                {r.courseCode} ({r.grade})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('{term} boş notlarını doldur', { term: name })}>
        <span className="muted text-xs">{t('Boş notları doldur:')}</span>
        {FILL_GRADES.map((g) => (
          <button key={g} type="button" className="btn rounded-full px-3 py-1 text-xs" onClick={() => onFill(term.semester, g)} aria-label={t('{term} boş notlarını {grade} yap', { term: name, grade: g })}>
            {g}
          </button>
        ))}
      </div>
    </section>
  );
}
