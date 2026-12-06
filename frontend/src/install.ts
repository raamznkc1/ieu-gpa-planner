import { useSyncExternalStore } from 'react';

/** Tarayıcının "uygulamayı yükle" olayı (Chrome, Edge, Android). */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallState =
  /** Tarayıcı yükleme penceresini açabilir. */
  | 'prompt'
  /** iPhone/iPad Safari: yükleme elle, Paylaş → Ana Ekrana Ekle. */
  | 'ios'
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

function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function installState(): InstallState {
  if (isStandalone()) return 'unavailable';
  if (deferred) return 'prompt';
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  return ios ? 'ios' : 'unavailable';
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    installState,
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
