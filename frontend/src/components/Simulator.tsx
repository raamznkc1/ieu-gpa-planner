import { t } from '../i18n';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../api';
import {
  formatDiff,
  formatGpa,
  type LetterGrade,
  type SimulatedCourse,
  type SimulationResult,
} from '../types';
import { GradeSelect } from './GradeSelect';

interface Props {
  /** Şu an alınan ("Alıyorum") dersler: tek tıkla simülasyona eklenebilir. */
  pendingCourses: { courseCode: string; ects: number }[];
  onSimulate: (courses: SimulatedCourse[]) => Promise<SimulationResult>;
  /** Başka sayfadan gelen satırlar (ör. Genel Bakış'taki "Simülasyonda dene"); verilirse hemen hesaplanır. */
  initialRows?: SimulatedCourse[] | null;
}

type Row = { courseCode: string; ects: number; grade: LetterGrade };

const newRow = (): Row => ({ courseCode: '', ects: 6, grade: 'BB' });

/** "Ya şu notları alırsam?" paneli. Hiçbir şey kaydetmez. */
export function Simulator({ pendingCourses, onSimulate, initialRows }: Props) {
  const [rows, setRows] = useState<Row[]>(() => (initialRows?.length ? initialRows : [newRow()]));
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const autoRun = useRef(false);

  useEffect(() => {
    if (!initialRows?.length || autoRun.current) return;
    autoRun.current = true;
    void run(initialRows);
    // yalnızca ilk açılışta
  }, []);

  function update(i: number, patch: Partial<Row>) {
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    setResult(null);
  }

  function loadPending() {
    setRows(pendingCourses.map((c) => ({ ...c, grade: 'BB' as LetterGrade })));
    setResult(null);
  }

  async function run(courses: SimulatedCourse[]) {
    setError(null);
    try {
      setResult(await onSimulate(courses));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('Hesaplanamadı'));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await run(rows);
  }

  const diff = result?.difference ?? null;
  return (
    <section className="card">
      <h2 className="text-lg font-bold tracking-tight">🔮 {t('Ya şu notları alırsam?')}</h2>
      <p className="muted mt-1 text-sm">
        {t(
          'Alacağın ya da tekrar alacağın dersleri ve beklediğin notu gir. Daha önce aldığın bir dersi girersen eski notun yerine geçer. Hiçbir şey kaydedilmez.',
        )}
      </p>
      {pendingCourses.length > 0 && (
        <button type="button" className="btn-link mt-2" onClick={loadPending}>
          {t('Şu an aldığım {n} dersi ekle', { n: pendingCourses.length })}
        </button>
      )}

      <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2">
        {rows.map((r, i) => (
          <div className="flex flex-wrap items-center gap-2 motion-safe:animate-pop" key={i}>
            <input
              placeholder={t('Kod (MATH 153)')}
              value={r.courseCode}
              onChange={(e) => update(i, { courseCode: e.target.value })}
              required
              maxLength={20}
              className="min-w-32 flex-1"
              aria-label={t('{n}. ders kodu', { n: i + 1 })}
            />
            <input
              type="number"
              min={1}
              max={30}
              value={r.ects}
              onChange={(e) => update(i, { ects: Number(e.target.value) })}
              required
              className="w-18"
              aria-label={t('{n}. ders AKTS', { n: i + 1 })}
            />
            <GradeSelect
              value={r.grade}
              allowEmpty={false}
              label={t('{n}. ders notu', { n: i + 1 })}
              onChange={(grade) => grade && update(i, { grade })}
            />
            {rows.length > 1 && (
              <button type="button" className="btn-danger" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                {t('Kaldır')}
              </button>
            )}
          </div>
        ))}
        <div className="mt-1 flex justify-end gap-2">
          <button type="button" className="btn" onClick={() => setRows([...rows, newRow()])}>
            + {t('Satır')}
          </button>
          <button type="submit" className="btn-primary">
            {t('Hesapla')}
          </button>
        </div>
      </form>

      {error && (
        <p className="error mt-3" role="alert">
          {error}
        </p>
      )}
      {result && (
        <p
          className="mt-4 rounded-xl bg-orange-50 px-4 py-3 text-base motion-safe:animate-pop dark:bg-orange-500/10"
          role="status"
        >
          {t('GNO şu olur:')} <strong className="text-xl tabular-nums">{formatGpa(result.simulatedGpa)}</strong>
          {diff != null && (
            <span
              className={`font-semibold ${diff > 0 ? 'text-emerald-600 dark:text-emerald-400' : diff < 0 ? 'text-red-600 dark:text-red-400' : ''}`}
            >
              {' '}
              ({formatDiff(diff)})
            </span>
          )}
          <span className="muted"> · {t('şu an {gpa}', { gpa: formatGpa(result.currentGpa) })}</span>
        </p>
      )}
    </section>
  );
}
