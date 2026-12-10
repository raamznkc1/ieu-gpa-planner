export type Theme = 'light' | 'dark';

const KEY = 'ieu-gpa-theme';

/** Kayıtlı tema; yoksa açık (sistem tercihine bakılmaz). */
export function initialTheme(): Theme {
  const saved = localStorage.getItem(KEY);
  return saved === 'dark' ? 'dark' : 'light';
}

/** <html>'e "dark" sınıfını koyar/kaldırır; save ise tercihi saklar. */
export function applyTheme(theme: Theme, save = false) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  if (save) localStorage.setItem(KEY, theme);
}
