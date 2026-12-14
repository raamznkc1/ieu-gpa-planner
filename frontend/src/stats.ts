// Gizliliğe saygılı kullanım sayacı: çerez yok, kimlik yok. Sunucu yalnızca günlük toplamları tutar.
import { api, loadSession } from './api';
import type { PublicPage, Route } from './routes';

export type StatsPage = Route | PublicPage;

/** Hedef değişikliğinden sonra bu kadar beklenir: her tuş ayrı sayılmasın. */
export const TARGET_DELAY_MS = 2000;

/**
 * Tarayıcı "beni izleme" (Do Not Track ya da Global Privacy Control) diyorsa ya da otomasyonla
 * (webdriver) çalışıyorsa hiçbir şey gönderilmez.
 */
export function trackingAllowed(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  const win = window as Window & { doNotTrack?: string };
  const dnt = nav.doNotTrack ?? win.doNotTrack ?? nav.msDoNotTrack;
  if (dnt === '1' || dnt === 'yes') return false;
  if (nav.globalPrivacyControl === true) return false;
  if (nav.webdriver) return false;
  return true;
}

let lastPage: StatsPage | null = null;
let targetTimer: ReturnType<typeof setTimeout> | null = null;
let gradeCalcSent = false;

/** Not hesaplayıcının kullanıldığını sayfa başına bir kez bildirir. */
export function trackGradeCalc() {
  if (gradeCalcSent || !trackingAllowed() || !loadSession()) return;
  gradeCalcSent = true;
  api.trackGradeCalc().catch(() => {});
}

/** Hızlı komutla yapılan bir kaydı bildirir. */
export function trackQuickCommand() {
  if (!trackingAllowed() || !loadSession()) return;
  api.trackQuickCommand().catch(() => {});
}

/** Sayfa görüntülemesini bildirir (aynı sayfa üst üste bir kez). Hatalar yok sayılır. */
export function trackView(page: StatsPage) {
  if (page === lastPage) return;
  lastPage = page;
  if (!trackingAllowed()) return;
  api.trackView(page).catch(() => {});
}

/** Hedef belirlendiğini, son değişiklikten {@link TARGET_DELAY_MS} sonra bir kez bildirir. */
export function trackTargetSet() {
  if (!trackingAllowed() || !loadSession()) return;
  if (targetTimer) clearTimeout(targetTimer);
  targetTimer = setTimeout(() => {
    targetTimer = null;
    api.trackTarget().catch(() => {});
  }, TARGET_DELAY_MS);
}

/** Testler için. */
export function resetStats() {
  lastPage = null;
  gradeCalcSent = false;
  if (targetTimer) clearTimeout(targetTimer);
  targetTimer = null;
}
