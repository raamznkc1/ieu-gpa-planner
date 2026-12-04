import { useState } from 'react';
import { applyTheme, initialTheme, type Theme } from '../theme';

/** Açık/koyu mod düğmesi. Tercih tarayıcıda saklanır. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : initialTheme(),
  );
  const next: Theme = theme === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      className="grid size-9 place-items-center rounded-full border border-slate-200 bg-white text-lg shadow-xs transition hover:rotate-12 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
      aria-label={next === 'dark' ? 'Koyu moda geç' : 'Açık moda geç'}
      title={next === 'dark' ? 'Koyu mod' : 'Açık mod'}
      onClick={() => {
        applyTheme(next, true);
        setTheme(next);
      }}
    >
      <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
    </button>
  );
}
