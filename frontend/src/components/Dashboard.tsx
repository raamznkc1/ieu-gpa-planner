import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../api';
import { formatGpa, SEASON_LABELS, type GpaSummary, type Season, type Term } from '../types';
import { Simulator } from './Simulator';
import { TermCard } from './TermCard';

/** Şu anki akademik yılın başladığı yıl (Eylül ve sonrası yeni yıl). */
function currentAcademicYear() {
  const now = new Date();
  return now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
}

/** Ana ekran: GNO özeti, dönemler, simülasyon. */
export function Dashboard() {
  const [terms, setTerms] = useState<Term[]>([]);
  const [summary, setSummary] = useState<GpaSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [year, setYear] = useState(currentAcademicYear());
  const [season, setSeason] = useState<Season>('FALL');

  const reload = useCallback(async () => {
    const [t, s] = await Promise.all([api.listTerms(), api.gpa()]);
    setTerms(t);
    setSummary(s);
  }, []);

  /** Bir işlemi çalıştırır, hatayı gösterir, sonra verileri yeniler. */
  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      setError(null);
      try {
        await action();
      } catch (err) {
        if (err instanceof ApiError) {
          const fields = Object.values(err.fieldErrors);
          setError(fields.length > 0 ? fields.join(' · ') : err.message);
        } else {
          setError('Sunucuya ulaşılamadı');
        }
      }
      await reload().catch(() => undefined);
    },
    [reload],
  );

  useEffect(() => {
    reload().catch(() => setError('Veriler yüklenemedi'));
  }, [reload]);

  function addTerm(e: FormEvent) {
    e.preventDefault();
    void run(() => api.createTerm(year, season));
  }

  const pending = terms.flatMap((t) => t.grades.filter((g) => g.grade == null));
  const years = Array.from({ length: 10 }, (_, i) => currentAcademicYear() + 1 - i);

  return (
    <div className="stack">
      <section className="card summary">
        <div>
          <div className="muted">Genel not ortalaması (GNO)</div>
          <div className="big">{formatGpa(summary?.cumulativeGpa)}</div>
          <div className="muted">{summary?.countedEcts ?? 0} AKTS ortalamaya giriyor</div>
        </div>
        {summary && summary.terms.length > 0 && (
          <table className="compact">
            <thead>
              <tr>
                <th>Dönem</th>
                <th className="num">DNO</th>
                <th className="num">GNO</th>
              </tr>
            </thead>
            <tbody>
              {summary.terms.map((t) => (
                <tr key={t.termId}>
                  <td>{t.label}</td>
                  <td className="num">{formatGpa(t.termGpa)}</td>
                  <td className="num">{formatGpa(t.cumulativeGpa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <form className="card row-form" onSubmit={addTerm}>
        <strong>Yeni dönem:</strong>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Akademik yıl">
          {years.map((y) => (
            <option key={y} value={y}>
              {y}-{y + 1}
            </option>
          ))}
        </select>
        <select value={season} onChange={(e) => setSeason(e.target.value as Season)} aria-label="Dönem">
          {(Object.keys(SEASON_LABELS) as Season[]).map((s) => (
            <option key={s} value={s}>
              {SEASON_LABELS[s]}
            </option>
          ))}
        </select>
        <button type="submit" className="primary">
          Dönem ekle
        </button>
      </form>

      {terms.length === 0 && <p className="muted">Başlamak için bir dönem ekle, sonra derslerini ve notlarını gir.</p>}

      {terms.map((term) => (
        <TermCard
          key={term.id}
          term={term}
          onAddGrade={(input) => run(() => api.addGrade(term.id, input))}
          onUpdateGrade={(g, input) => run(() => api.updateGrade(term.id, g.id, input))}
          onDeleteGrade={(g) => run(() => api.deleteGrade(term.id, g.id))}
          onDeleteTerm={() => run(() => api.deleteTerm(term.id))}
        />
      ))}

      <Simulator pendingCourses={pending} onSimulate={api.simulate} />
    </div>
  );
}
