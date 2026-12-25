import { setLang, t, termName } from './i18n';
import { useSyncExternalStore } from 'react';

/** Uygulamanın sayfaları. Adresler (ve /giris, /kayit) sunucudaki SpaRoutesController ile aynı tutulmalı. */
export type Route =
  | 'overview'
  | 'semesters'
  | 'target'
  | 'simulation'
  | 'graduation'
  | 'attendance'
  | 'gradeCalc'
  | 'exams'
  | 'transcript'
  | 'settings'
  | 'profile'
  | 'admin';

export const ROUTE_PATHS: Record<Route, string> = {
  overview: '/',
  semesters: '/donemler',
  target: '/hedef',
  simulation: '/simulasyon',
  graduation: '/mezuniyet',
  attendance: '/devamsizlik',
  gradeCalc: '/not-hesaplayici',
  exams: '/sinav-takvimi',
  transcript: '/transkript',
  settings: '/ayarlar',
  profile: '/profil',
  admin: '/yonetim',
};

export const ROUTE_TITLES: Record<Route, string> = {
  overview: 'Genel Bakış',
  semesters: 'Dönemlerim',
  target: 'Hedef GNO',
  simulation: 'Not Simülasyonu',
  graduation: 'Mezuniyet Takibi',
  attendance: 'Devamsızlık',
  gradeCalc: 'Not Hesaplayıcı',
  exams: 'Sınav Takvimi',
  transcript: 'Transkript Yükle',
  settings: 'Ayarlar',
  profile: 'Profil',
  admin: 'Yönetim',
};

/** Sayfanın geçerli dildeki adı. */
export function routeTitle(route: Route): string {
  return t(ROUTE_TITLES[route]);
}

/** Bilinmeyen adres Genel Bakış'a düşer. */
export function routeFromPath(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/';
  const found = (Object.keys(ROUTE_PATHS) as Route[]).find((r) => ROUTE_PATHS[r] === path);
  return found ?? 'overview';
}

const CHANGE_EVENT = 'ieu-gpa:navigate';

/**
 * Sayfayı değiştirir (tarayıcı geçmişine eklenir, geri tuşu çalışır).
 * @param hash sayfadaki bir bölüm, ör. "donem-3"
 */
export function navigate(route: Route, hash?: string) {
  const url = ROUTE_PATHS[route] + (hash ? `#${hash}` : '');
  if (window.location.pathname + window.location.hash !== url) {
    window.history.pushState(null, '', url);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  if (!hash) window.scrollTo?.({ top: 0 });
}

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** Şu anki sayfa; adres değişince yeniden çizer. */
export function useRoute(): Route {
  return useSyncExternalStore(subscribe, () => routeFromPath(window.location.pathname));
}

/** Şu anki adresin #bölümü ("donem-3"). */
export function useHash(): string {
  return useSyncExternalStore(subscribe, () => decodeURIComponent(window.location.hash.slice(1)));
}

/** "Şu anki" akademik dönem (takvime göre): Eylül–Ocak Güz, Şubat–Haziran Bahar, Temmuz–Ağustos Yaz. */
export function currentAcademicTerm(date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  if (month >= 9) return termName(`${year}-${year + 1}`, 'Güz');
  if (month === 1) return termName(`${year - 1}-${year}`, 'Güz');
  if (month <= 6) return termName(`${year - 1}-${year}`, 'Bahar');
  return termName(`${year - 1}-${year}`, 'Yaz');
}

// --- Giriş yapmamış ziyaretçinin adresleri ---

/** Tanıtım (`/`), giriş (`/giris`) ve kayıt (`/kayit`). Diğer adreslerde giriş formu açılır. */
export type PublicPage = 'landing' | 'login' | 'register';

export const PUBLIC_PATHS: Record<PublicPage, string> = { landing: '/', login: '/giris', register: '/kayit' };

export function publicPageFromPath(pathname: string): PublicPage {
  const path = pathname.replace(/\/+$/, '') || '/';
  // /en: tanıtım sayfasının İngilizce adresi
  if (path === PUBLIC_PATHS.landing || path === '/en') return 'landing';
  return path === PUBLIC_PATHS.register ? 'register' : 'login';
}

/** Tanıtım/giriş/kayıt sayfaları arasında geçer; `replace` geçmişe yeni kayıt eklemez. */
export function navigatePublic(page: PublicPage, replace = false) {
  const url = PUBLIC_PATHS[page];
  if (window.location.pathname !== url) {
    window.history[replace ? 'replaceState' : 'pushState'](null, '', url);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  if (!replace) window.scrollTo?.({ top: 0 });
}

/** Adres çubuğundaki yol; değişince yeniden çizer. */
export function usePathname(): string {
  return useSyncExternalStore(subscribe, () => window.location.pathname);
}

export function usePublicPage(): PublicPage {
  return useSyncExternalStore(subscribe, () => publicPageFromPath(window.location.pathname));
}

/** Giriş yapılınca `/giris` ve `/kayit` adresleri Genel Bakış'a çevrilir; diğer adresler (ör. `/yonetim`) korunur. */
export function leavePublicPath() {
  const page = publicPageFromPath(window.location.pathname);
  // İngilizce tanıtımdan giren İngilizce devam eder
  if (window.location.pathname === '/en') {
    setLang('en');
    window.history.replaceState(null, '', '/');
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return;
  }
  if (page !== 'landing' && window.location.pathname !== '/' && routeFromPath(window.location.pathname) === 'overview') {
    window.history.replaceState(null, '', '/');
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}
