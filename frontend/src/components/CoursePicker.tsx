import { useId, useState, type KeyboardEvent } from 'react';
import type { CatalogCourse } from '../types';

interface Props {
  options: CatalogCourse[];
  onPick: (course: CatalogCourse) => void;
  label: string;
  placeholder?: string;
  /** En fazla kaç sonuç gösterilsin. */
  limit?: number;
}

/** "se115", "SE 115", "programming" → karşılaştırma için sadeleştirilmiş metin. */
const simplify = (s: string) => s.toLocaleLowerCase('tr').replace(/\s+/g, '');

/** Ders kodu ya da adına göre arama yapan, klavyeyle de kullanılabilen seçim kutusu. */
export function CoursePicker({ options, onPick, label, placeholder = 'Ders ara (kod ya da ad)', limit = 8 }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const q = simplify(query);
  const matches = q
    ? options.filter((o) => simplify(o.code).includes(q) || simplify(o.name).includes(q)).slice(0, limit)
    : [];
  const visible = open && matches.length > 0;

  function pick(course: CatalogCourse) {
    onPick(course);
    setQuery('');
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' && matches.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % matches.length);
    } else if (e.key === 'ArrowUp' && matches.length) {
      e.preventDefault();
      setActive((a) => (a - 1 + matches.length) % matches.length);
    } else if (e.key === 'Enter' && visible) {
      e.preventDefault();
      pick(matches[active] ?? matches[0]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="picker">
      <input
        role="combobox"
        aria-label={label}
        aria-expanded={visible}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder={placeholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      />
      {visible && (
        <ul role="listbox" id={listId} className="picker-list">
          {matches.map((m, i) => (
            <li
              key={m.code}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : undefined}
              // onBlur'dan önce çalışsın diye mouseDown
              onMouseDown={(e) => {
                e.preventDefault();
                pick(m);
              }}
            >
              <strong>{m.code}</strong> {m.name} <span className="muted">· {m.ects} AKTS</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
