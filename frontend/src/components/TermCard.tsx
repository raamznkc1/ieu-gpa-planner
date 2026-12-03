import { useState, type FormEvent } from 'react';
import { formatGpa, type Grade, type GradeInput, type LetterGrade, type Term } from '../types';
import { GradeSelect } from './GradeSelect';

interface Props {
  term: Term;
  onAddGrade: (input: GradeInput) => Promise<void>;
  onUpdateGrade: (grade: Grade, input: GradeInput) => Promise<void>;
  onDeleteGrade: (grade: Grade) => Promise<void>;
  onDeleteTerm: () => Promise<void>;
}

const emptyInput: GradeInput = { courseCode: '', courseName: '', ects: 6, grade: null };

/** Bir dönem: ders tablosu, not değiştirme, ders ekleme. */
export function TermCard({ term, onAddGrade, onUpdateGrade, onDeleteGrade, onDeleteTerm }: Props) {
  const [input, setInput] = useState<GradeInput>(emptyInput);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    await onAddGrade(input);
    setInput(emptyInput);
  }

  function changeGrade(g: Grade, grade: LetterGrade | null) {
    void onUpdateGrade(g, { courseCode: g.courseCode, courseName: g.courseName, ects: g.ects, grade });
  }

  return (
    <section className="card">
      <header className="term-header">
        <h3>{term.label}</h3>
        <span className="badge" title="Dönem not ortalaması">
          DNO {formatGpa(term.gpa)}
        </span>
        <button
          className="link danger"
          onClick={() => {
            if (window.confirm(`${term.label} dönemi ve içindeki tüm dersler silinsin mi?`)) void onDeleteTerm();
          }}
        >
          Dönemi sil
        </button>
      </header>

      <table>
        <thead>
          <tr>
            <th>Kod</th>
            <th>Ders</th>
            <th className="num">AKTS</th>
            <th>Not</th>
            <th aria-label="İşlemler" />
          </tr>
        </thead>
        <tbody>
          {term.grades.length === 0 && (
            <tr>
              <td colSpan={5} className="muted">
                Henüz ders yok.
              </td>
            </tr>
          )}
          {term.grades.map((g) => (
            <tr key={g.id}>
              <td className="code">{g.courseCode}</td>
              <td>{g.courseName}</td>
              <td className="num">{g.ects}</td>
              <td>
                <GradeSelect value={g.grade} onChange={(grade) => changeGrade(g, grade)} label={`${g.courseCode} notu`} />
              </td>
              <td>
                <button className="link danger" aria-label={`${g.courseCode} sil`} onClick={() => void onDeleteGrade(g)}>
                  Sil
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form className="row-form" onSubmit={handleAdd}>
        <input
          placeholder="Kod (SE 115)"
          value={input.courseCode}
          onChange={(e) => setInput({ ...input, courseCode: e.target.value })}
          required
          maxLength={20}
          aria-label="Ders kodu"
        />
        <input
          placeholder="Ders adı"
          value={input.courseName}
          onChange={(e) => setInput({ ...input, courseName: e.target.value })}
          required
          maxLength={150}
          aria-label="Ders adı"
        />
        <input
          type="number"
          min={1}
          max={30}
          value={input.ects}
          onChange={(e) => setInput({ ...input, ects: Number(e.target.value) })}
          required
          aria-label="AKTS"
          className="ects"
        />
        <GradeSelect value={input.grade} onChange={(grade) => setInput({ ...input, grade })} />
        <button type="submit">Ders ekle</button>
      </form>
    </section>
  );
}
