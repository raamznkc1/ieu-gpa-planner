import { t } from '../i18n';
import { Icon } from './icons';
import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../api';
import {
  addCourse,
  applyRows,
  buildTerms,
  fillEmpty,
  FILL_GRADES,
  honorOf,
  moveCourse,
  newKey,
  parseTerms,
  removeCourse,
  serializeTerms,
  simTermName,
  syncGraded,
  toRequest,
  updateCourse,
  type SimCourse,
  type SimTerm,
} from '../simulation';
import type { ScenarioStore } from '../scenarios';
import {
  formatDiff,
  formatGpa,
  type CatalogCourse,
  type LetterGrade,
  type Plan,
  type SavedScenario,
  type SimulatedCourse,
  type SimulatedTermInput,
  type SimulationResult,
} from '../types';
import { GpaChart } from './GpaChart';
import { SimTermCard } from './SimTermCard';

interface Props {
  plan: Plan;
  catalog: CatalogCourse[];
  onSimulate: (terms: SimulatedTermInput[]) => Promise<SimulationResult>;
  /** Başka sayfadan gelen satırlar (öneri kartları, Hedef sayfası); ilgili derslerin notunu doldurur. */
  initialRows?: SimulatedCourse[] | null;
  /** initialRows'un ait olduğu dönem (yoksa ilk kart). */
  initialSemester?: number;
  /** Kayıtlı hedef GNO. */
  target?: number | null;
  /** Senaryo saklama yeri; henüz bilinmiyorsa null. */
  store?: ScenarioStore | null;
}

const DEBOUNCE_MS = 250;
const SESSION_KEY = 'sim-terms';

function loadSession(plan: Plan): SimTerm[] | null {
  try {
    const text = sessionStorage.getItem(SESSION_KEY);
    const terms = text ? parseTerms(text) : null;
    return terms && syncGraded(terms, plan);
  } catch {
    return null;
  }
}

function saveSession(terms: SimTerm[]) {
  try {
    sessionStorage.setItem(SESSION_KEY, serializeTerms(terms));
  } catch {
    // depolama kapalı ya da dolu: sessizce geç
  }
}

/** Onur durumu rozeti. */
function HonorBadge({ gpa }: { gpa: number | null }) {
  const honor = honorOf(gpa);
  if (honor == null) return null;
  const cls =
    honor === 'none'
      ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300';
  const text = honor === 'high' ? t('Yüksek onur (3,50)') : honor === 'honor' ? t('Onur (3,00)') : t('Onur sınırının altında');
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>
      {honor !== 'none' && <Icon name="medal" className="size-3.5" />}
      {text}
    </span>
  );
}

/** Çok dönemli "Ya şu notları alırsam?" paneli: dönem kartları, tahmini mezuniyet GNO'su ve senaryolar. Hiçbir şey plana yazılmaz. */
export function Simulator({ plan, catalog, onSimulate, initialRows, initialSemester, target = null, store = null }: Props) {
  const [terms, setTerms] = useState<SimTerm[]>(() => {
    const restored = loadSession(plan);
    const base = restored ?? buildTerms(plan);
    return initialRows?.length ? applyRows(base, initialRows, plan, initialSemester) : base;
  });
  // Sayfalar arası gezince girdiler kalsın; sekme kapanınca sessionStorage ile silinir
  useEffect(() => saveSession(terms), [terms]);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedScenario[]>([]);
  const [name, setName] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const runId = useRef(0);

  // Her değişiklikte (kısa gecikmeyle) sunucudan hesaplat; eski cevap yenisini ezmesin
  useEffect(() => {
    const id = ++runId.current;
    const timer = setTimeout(async () => {
      try {
        const next = await onSimulate(toRequest(terms));
        if (id === runId.current) {
          setResult(next);
          setError(null);
        }
      } catch (err) {
        if (id === runId.current) setError(err instanceof ApiError ? err.message : t('Hesaplanamadı'));
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [terms]);

  useEffect(() => {
    let live = true;
    store?.list().then((list) => live && setSaved(list), () => live && setSaved([]));
    return () => {
      live = false;
    };
  }, [store]);

  const semesters = terms.map((x) => x.semester);
  const final = result?.simulatedGpa ?? null;
  const termResults = result?.terms ?? [];
  const chartData = termResults.map((r) => ({ semester: r.semester, label: '', termGpa: r.termGpa, termEcts: r.termEcts, cumulativeGpa: r.cumulativeGpa }));
  const hasGrades = terms.some((x) => x.courses.some((c) => c.graded && c.grade != null));

  function grade(key: string, g: LetterGrade | null) {
    setTerms((cur) => updateCourse(cur, key, { grade: g }));
  }
  function add(semester: number, course: Omit<SimCourse, 'key'>) {
    setTerms((cur) => addCourse(cur, semester, { ...course, key: newKey() }));
  }

  async function save() {
    const trimmed = name.trim();
    if (!trimmed || !store) return;
    try {
      const s = await store.save(trimmed, serializeTerms(terms));
      setSaved((cur) => [s, ...cur.filter((x) => x.id !== s.id && x.name !== s.name)]);
      setNote(t('"{name}" kaydedildi', { name: trimmed }));
    } catch (err) {
      setNote(err instanceof ApiError ? err.message : t('Senaryo kaydedilemedi'));
    }
  }

  function load(id: string) {
    const s = saved.find((x) => String(x.id) === id);
    const loaded = s && parseTerms(s.data);
    if (!s || !loaded) return;
    setTerms(syncGraded(loaded, plan));
    setName(s.name);
    setNote(null);
  }

  async function remove(id: string) {
    const s = saved.find((x) => String(x.id) === id);
    if (!s || !store) return;
    try {
      await store.remove(s.id);
      setSaved((cur) => cur.filter((x) => x.id !== s.id));
      setNote(t('"{name}" silindi', { name: s.name }));
    } catch {
      setNote(t('Senaryo silinemedi'));
    }
  }

  const matched = saved.find((s) => s.name === name.trim());
  return (
    <div className="flex flex-col gap-4">
      <section data-tour="sim-result" className="card flex flex-col gap-3" aria-label={t('Tahmini mezuniyet GNO\'su')}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="muted flex items-center gap-1.5 text-sm font-medium">
              <Icon name="cap" className="size-4" />
              {t("Tahmini mezuniyet GNO'su")}
            </h2>
            <p className="flex flex-wrap items-baseline gap-x-3">
              <strong className="text-4xl font-extrabold tracking-tight tabular-nums" role="status">
                {formatGpa(final)}
              </strong>
              {result?.difference != null && (
                <span className={`text-sm font-semibold ${result.difference > 0 ? 'text-emerald-600 dark:text-emerald-400' : result.difference < 0 ? 'text-red-600 dark:text-red-400' : 'muted'}`}>
                  {formatDiff(result.difference)} <span className="muted font-normal">· {t('şu an {gpa}', { gpa: formatGpa(result.currentGpa) })}</span>
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <HonorBadge gpa={final} />
            {target != null && final != null && (
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${final >= target ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300'}`}
              >
                {final >= target
                  ? t('Hedef {target}: ulaşılıyor ✓', { target: formatGpa(target) })
                  : t('Hedef {target}: {diff} eksik', { target: formatGpa(target), diff: formatGpa(target - final) })}
              </span>
            )}
          </div>
        </div>
        {!hasGrades && <p className="muted text-sm">{t('Derslere not seç ya da aşağıdan boş notları doldur; GNO anında hesaplanır.')}</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {chartData.some((d) => d.termGpa != null) && (
          <GpaChart terms={chartData} termLabel={(s) => simTermName(s, plan.startYear)} />
        )}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('Bütün boş notları doldur')}>
          <span className="muted text-sm">{t('Bütün boş notları doldur:')}</span>
          {FILL_GRADES.map((g) => (
            <button key={g} type="button" className="btn rounded-full px-3.5 py-1.5 text-sm" onClick={() => setTerms((cur) => fillEmpty(cur, g))} aria-label={t('Bütün boş notları {grade} yap', { grade: g })}>
              {g}
            </button>
          ))}
          <button type="button" className="btn-link ml-auto text-sm" onClick={() => setTerms(buildTerms(plan))}>
            {t('Senaryoyu sıfırla')}
          </button>
        </div>
      </section>

      <section data-tour="sim-scenarios" className="card flex flex-col gap-3" aria-label={t('Senaryolar')}>
        <h2 className="text-base font-bold tracking-tight">{t('Senaryolar')}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder={t('Senaryo adı (ör. İyimser)')}
            aria-label={t('Senaryo adı')}
            className="min-w-40 flex-1"
          />
          <button type="button" className="btn-primary" disabled={!name.trim() || !store} onClick={save}>
            {matched ? t('Üzerine kaydet') : t('Kaydet')}
          </button>
        </div>
        {saved.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select className="w-auto min-w-40 flex-1" aria-label={t('Kayıtlı senaryolar')} value={matched ? String(matched.id) : ''} onChange={(e) => load(e.target.value)}>
              <option value="">{t('Kayıtlı senaryo seç…')}</option>
              {saved.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>
            <button type="button" className="btn-danger" disabled={!matched} onClick={() => matched && remove(String(matched.id))}>
              {t('Sil')}
            </button>
          </div>
        )}
        <p className="muted text-xs">{t('Senaryolar planını değiştirmez.')}</p>
        {note && (
          <p className="text-sm" role="status">
            {note}
          </p>
        )}
      </section>

      {terms.map((term, i) => (
        <div key={term.semester} data-tour={i === 0 ? 'sim-terms' : undefined}>
        <SimTermCard
          term={term}
          index={i}
          plan={plan}
          allSemesters={semesters}
          catalog={catalog}
          result={termResults.find((r) => r.semester === term.semester)}
          onGrade={grade}
          onRemove={(key) => setTerms((cur) => removeCourse(cur, key))}
          onMove={(key, semester) => setTerms((cur) => moveCourse(cur, key, semester))}
          onAdd={add}
          onFill={(semester, g) => setTerms((cur) => fillEmpty(cur, g, semester))}
        />
        </div>
      ))}
    </div>
  );
}
