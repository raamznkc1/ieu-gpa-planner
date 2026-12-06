import { t } from '../i18n';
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
export function CoursePicker({ options, onPick, label, placeholder = t('Ders ara (kod ya da ad)'), limit = 8 }: Props) {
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
    <div className="relative min-w-56 flex-1">
      <input
        role="combobox"
        aria-label={label}
        aria-expanded={visible}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder={placeholder}
        className="w-full"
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
        <ul
          role="listbox"
          id={listId}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl shadow-slate-900/10 motion-safe:animate-pop dark:border-slate-700 dark:bg-slate-900"
        >
          {matches.map((m, i) => (
            <li
              key={m.code}
              role="option"
              aria-selected={i === active}
              className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-sm ${i === active ? 'bg-orange-50 text-orange-900 dark:bg-orange-500/15 dark:text-orange-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              // onBlur'dan önce çalışsın diye mouseDown
              onMouseDown={(e) => {
                e.preventDefault();
                pick(m);
              }}
            >
              <strong className="font-semibold">{m.code}</strong> {m.name} <span className="muted">· {t('{n} AKTS', { n: m.ects })}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
