import { useSyncExternalStore } from 'react';

/** Tarayıcının "uygulamayı yükle" olayı (Chrome, Edge, Android). */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallState =
  /** Tarayıcı yükleme penceresini açabilir. */
  | 'prompt'
  /** iPhone/iPad Safari: yükleme elle, alttaki Paylaş → Ana Ekrana Ekle. */
  | 'ios-safari'
  /** iPhone/iPad'de Chrome, Edge, Firefox vb.: adres çubuğundaki Paylaş → Ana Ekrana Ekle. */
  | 'ios-other'
  /** Mac Safari: Dosya → Dock'a Ekle. */
  | 'mac-safari'
  /** Android Firefox: menü → Yükle / Ana ekrana ekle. */
  | 'android-firefox'
  /** Zaten uygulama olarak açık ya da tarayıcı yüklemeyi desteklemiyor. */
  | 'unavailable';

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function installState(): InstallState {
  if (isStandalone()) return 'unavailable';
  if (deferred) return 'prompt';
  return browserInstallState(navigator.userAgent, navigator.maxTouchPoints ?? 0);
}

/** Tarayıcı yükleme penceresi açamıyorsa, yardım metni için tarayıcı türü. */
export function browserInstallState(ua: string, maxTouchPoints: number): InstallState {
  const touchMac = ua.includes('Macintosh') && maxTouchPoints > 1; // masaüstü modundaki iPad
  if (/iPhone|iPad|iPod/.test(ua) || touchMac) {
    const otherBrowser = /CriOS|EdgiOS|FxiOS|OPiOS|OPT\/|GSA\/|YaBrowser|DuckDuckGo|Brave/.test(ua) || !ua.includes('Safari/');
    return otherBrowser ? 'ios-other' : 'ios-safari';
  }
  if (ua.includes('Macintosh') && ua.includes('Safari/') && !/Chrome|Chromium|Edg|Firefox|OPR/.test(ua)) {
    return 'mac-safari';
  }
  if (ua.includes('Android') && ua.includes('Firefox')) return 'android-firefox';
  return 'unavailable';
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    installState,
    () => 'unavailable' as const,
  );
}

/** Yükleme penceresini açar; kabul edilirse true. */
export async function promptInstall(): Promise<boolean> {
  const event = deferred;
  if (!event) return false;
  deferred = null;
  notify();
  await event.prompt();
  return (await event.userChoice).outcome === 'accepted';
}

/** Testler için: tarayıcının yükleme olayını taklit eder. */
export function setInstallPromptForTest(event: InstallPromptEvent | null) {
  deferred = event;
  notify();
}
