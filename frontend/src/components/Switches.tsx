// Girişsiz sayfalarda da kullanılan parçalar (AppShell'i ve bağımlılıklarını yüklemeden)
import { useState } from 'react';
import { getLang, setLang, t, type Lang } from '../i18n';
import { applyTheme, initialTheme, type Theme } from '../theme';
import { Icon, type IconName } from './icons';

/** Sağ üst köşede hafif bulanık turuncu ve mavi şekiller (yalnızca süs). */
export function Decorations() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-40 -right-24 size-[28rem] rounded-full bg-orange-300/35 blur-3xl dark:bg-orange-500/10" />
      <div className="absolute -top-24 right-[22rem] size-72 rounded-full bg-sky-300/25 blur-3xl dark:bg-sky-500/10" />
      <div className="absolute top-40 -right-10 size-56 rounded-full bg-amber-200/30 blur-3xl dark:bg-amber-400/5" />
    </div>
  );
}

/** Açık/koyu mod: iki düğmeli anahtar. Tercih tarayıcıda saklanır. */
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(() =>
    typeof document === 'undefined' ? 'light' : document.documentElement.classList.contains('dark') ? 'dark' : initialTheme(),
  );
  function choose(next: Theme) {
    applyTheme(next, true);
    setTheme(next);
  }
  const button = (value: Theme, icon: IconName, label: string) => (
    <button
      type="button"
      aria-pressed={theme === value}
      aria-label={label}
      title={label}
      onClick={() => choose(value)}
      className={`grid size-9 place-items-center rounded-lg transition ${
        theme === value
          ? 'bg-slate-900 text-white shadow-sm dark:bg-orange-500 dark:text-slate-950'
          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
      }`}
    >
      <Icon name={icon} className="size-4.5" />
    </button>
  );
  return (
    <div
      role="group"
      aria-label={t('Tema')}
      className="flex shrink-0 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
    >
      {button('light', 'sun', t('Açık mod'))}
      {button('dark', 'moon', t('Koyu mod'))}
    </div>
  );
}

/** Dil: tek düğme, diğer dile geçer (TR ↔ EN). Tercih tarayıcıda saklanır. */
export function LangSwitch() {
  const next: Lang = getLang() === 'tr' ? 'en' : 'tr';
  const label = next === 'en' ? 'Switch to English' : 'Türkçeye geç';
  return (
    <button
      type="button"
      onClick={() => {
        // /en İngilizce adrestir: Türkçeye geçilince ana adrese dönülür
        if (window.location.pathname === '/en') window.history.replaceState(null, '', '/');
        setLang(next);
      }}
      aria-label={label}
      title={label}
      lang={next}
      className="grid h-[2.875rem] shrink-0 place-items-center rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold tracking-wide text-slate-700 transition hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
    >
      {next.toUpperCase()}
    </button>
  );
}
