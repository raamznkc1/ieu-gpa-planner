import { useState, type FormEvent } from 'react';
import { STATUS_LABELS, type CatalogCourse, type PlanCourseInput, type PlanStatus } from '../types';
import { CoursePicker } from './CoursePicker';

interface Props {
  semester: number;
  catalog: CatalogCourse[];
  onAdd: (input: PlanCourseInput) => Promise<boolean>;
}

const empty = { courseCode: '', courseName: '', ects: 6, status: 'IN_PROGRESS' as PlanStatus };

/**
 * Dönemin altındaki "Ders ekle" satırı: alttan/üstten alınan dersi müfredattan arayarak seç
 * (kod, ad, AKTS dolar) ya da elle yaz.
 */
export function AddCourseRow({ semester, catalog, onAdd }: Props) {
  const [input, setInput] = useState(empty);
  const [open, setOpen] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (await onAdd({ semester, ...input })) {
      setInput(empty);
      setOpen(false);
    }
  }

  if (!open) {
    return (
      <button type="button" className="link add-course" onClick={() => setOpen(true)}>
        + Ders ekle
      </button>
    );
  }

  return (
    <form className="row-form add-course-form" onSubmit={handleSubmit} aria-label={`${semester}. döneme ders ekle`}>
      <CoursePicker
        options={catalog}
        label={`${semester}. dönem için müfredatta ara`}
        placeholder="Müfredatta ara (kod ya da ad)"
        onPick={(c) => setInput({ ...input, courseCode: c.code, courseName: c.name, ects: c.ects })}
      />
      <span className="muted small">ya da elle yaz:</span>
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
      <select
        aria-label="Durum"
        value={input.status}
        onChange={(e) => setInput({ ...input, status: e.target.value as PlanStatus })}
      >
        {(['IN_PROGRESS', 'TAKEN', 'NOT_TAKEN'] as PlanStatus[]).map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <div className="actions">
        <button type="button" onClick={() => setOpen(false)}>
          Vazgeç
        </button>
        <button type="submit" className="primary">
          Ekle
        </button>
      </div>
    </form>
  );
}
