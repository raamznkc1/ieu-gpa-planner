import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { useLang } from './i18n';
import './styles.css';
import { applyTheme, initialTheme } from './theme';

applyTheme(initialTheme());

/** Dil değişince uygulama yeni dille baştan kurulur (metinler t() ile çizim anında çevrilir). */
function Root() {
  const lang = useLang();
  return <App key={lang} />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);

// Yayındaki derlemede hizmet çalışanı: telefona yüklenebilir uygulama ve çevrimdışı açılış (public/sw.js)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
