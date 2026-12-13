// Web Push: bu tarayıcının aboneliği. İzin yalnızca kullanıcı "Bildirimleri aç"a tıklayınca istenir.
import { api } from './api';
import { browserInstallState, isStandalone } from './install';
import { getLang } from './i18n';

export interface PushPreferences {
  classReminder: boolean;
  attendanceWarning: boolean;
  examReminder: boolean;
  gradeReminder: boolean;
  leadMinutes: number;
  /** "23:00" ya da "23:00:00" */
  quietStart: string;
  quietEnd: string;
}

export interface PushDevice {
  id: number;
  endpoint: string;
  name: string;
  createdAt: string;
  lastSuccessAt: string | null;
}

export interface PushOverview {
  /** Sunucuda bildirim ayarlı değilse null. */
  publicKey: string | null;
  preferences: PushPreferences;
  devices: PushDevice[];
}

export interface PushSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
  deviceName: string;
  lang: string;
}

/** iPhone/iPad'de bildirim yalnızca ana ekrana eklenmiş uygulamada çalışır. */
export type PushSupport = 'supported' | 'ios-install' | 'unsupported';

export function pushSupport(): PushSupport {
  const ios = browserInstallState(navigator.userAgent, navigator.maxTouchPoints ?? 0).startsWith('ios');
  if (ios && !isStandalone()) return 'ios-install';
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
    ? 'supported'
    : 'unsupported';
}

export function deviceName(ua = navigator.userAgent): string {
  const system = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua)
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /Windows/.test(ua)
          ? 'Windows'
          : /Macintosh/.test(ua)
            ? 'Mac'
            : 'Linux';
  const browser = /Edg/.test(ua)
    ? 'Edge'
    : /OPR/.test(ua)
      ? 'Opera'
      : /SamsungBrowser/.test(ua)
        ? 'Samsung Internet'
        : /Firefox|FxiOS/.test(ua)
          ? 'Firefox'
          : /Chrome|CriOS/.test(ua)
            ? 'Chrome'
            : 'Safari';
  return `${system} · ${browser}`;
}

/** base64url → bayt dizisi (applicationServerKey). */
export function keyBytes(key: string): Uint8Array<ArrayBuffer> {
  const binary = atob(key.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (pushSupport() !== 'supported') return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

function input(subscription: PushSubscription): PushSubscriptionInput {
  const { keys } = subscription.toJSON();
  return {
    endpoint: subscription.endpoint,
    p256dh: keys?.p256dh ?? '',
    auth: keys?.auth ?? '',
    deviceName: deviceName(),
    lang: getLang(),
  };
}

/** İzin ister, abone olur ve sunucuya kaydeder. İzin verilmezse false. Yalnızca bir tıklamadan çağrılır. */
export async function enablePush(publicKey: string): Promise<boolean> {
  if ((await Notification.requestPermission()) !== 'granted') return false;
  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  const options = { userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) };
  let subscription: PushSubscription;
  try {
    subscription = await registration.pushManager.subscribe(options);
  } catch {
    // Sunucu anahtarı değiştiyse eski abonelik yenisine engel olur
    await (await registration.pushManager.getSubscription())?.unsubscribe();
    subscription = await registration.pushManager.subscribe(options);
  }
  await api.pushSubscribe(input(subscription));
  return true;
}

/** Uygulama açılınca: kayıtlı cihazın adresi ve dili güncel kalsın. */
export async function syncPush(): Promise<void> {
  const subscription = await currentSubscription();
  if (subscription && Notification.permission === 'granted') await api.pushSubscribe(input(subscription), true);
}

/** Çıkışta: bu tarayıcıya artık bildirim gelmesin (sunucudaki kayıt ilk gönderimde silinir). */
export async function forgetPush(): Promise<void> {
  await (await currentSubscription())?.unsubscribe();
}
