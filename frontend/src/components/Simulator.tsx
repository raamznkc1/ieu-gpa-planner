import { useState, type FormEvent } from 'react';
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
}

type Row = { courseCode: string; ects: number; grade: LetterGrade };

const newRow = (): Row => ({ courseCode: '', ects: 6, grade: 'BB' });

/** "Ya şu notları alırsam?" paneli. Hiçbir şey kaydetmez. */
export function Simulator({ pendingCourses, onSimulate }: Props) {
  const [rows, setRows] = useState<Row[]>([newRow()]);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function update(i: number, patch: Partial<Row>) {
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    setResult(null);
  }

  function loadPending() {
    setRows(pendingCourses.map((c) => ({ ...c, grade: 'BB' as LetterGrade })));
    setResult(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      setResult(await onSimulate(rows));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Hesaplanamadı');
    }
  }

  const diff = result?.difference ?? null;
  return (
    <section className="card">
      <h2>Ya şu notları alırsam?</h2>
      <p className="muted">
        Alacağın ya da tekrar alacağın dersleri ve beklediğin notu gir. Daha önce aldığın bir dersi girersen eski notun
        yerine geçer. Hiçbir şey kaydedilmez.
      </p>
      {pendingCourses.length > 0 && (
        <button type="button" className="link" onClick={loadPending}>
          Şu an aldığım {pendingCourses.length} dersi ekle
        </button>
      )}

      <form onSubmit={handleSubmit} className="stack">
        {rows.map((r, i) => (
          <div className="row-form" key={i}>
            <input
              placeholder="Kod (MATH 153)"
              value={r.courseCode}
              onChange={(e) => update(i, { courseCode: e.target.value })}
              required
              maxLength={20}
              aria-label={`${i + 1}. ders kodu`}
            />
            <input
              type="number"
              min={1}
              max={30}
              value={r.ects}
              onChange={(e) => update(i, { ects: Number(e.target.value) })}
              required
              className="ects"
              aria-label={`${i + 1}. ders AKTS`}
            />
            <GradeSelect
              value={r.grade}
              allowEmpty={false}
              label={`${i + 1}. ders notu`}
              onChange={(grade) => grade && update(i, { grade })}
            />
            {rows.length > 1 && (
              <button type="button" className="link danger" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                Kaldır
              </button>
            )}
          </div>
        ))}
        <div className="actions">
          <button type="button" onClick={() => setRows([...rows, newRow()])}>
            + Satır
          </button>
          <button type="submit" className="primary">
            Hesapla
          </button>
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {result && (
        <p className="result" role="status">
          GNO şu olur: <strong>{formatGpa(result.simulatedGpa)}</strong>
          {diff != null && (
            <span className={diff > 0 ? 'up' : diff < 0 ? 'down' : ''}> ({formatDiff(diff)})</span>
          )}
          <span className="muted"> · şu an {formatGpa(result.currentGpa)}</span>
        </p>
      )}
    </section>
  );
}
