// Passkey (WebAuthn) işlemleri: sunucu seçenekleri → tarayıcı penceresi → sunucu doğrulaması.
import { browserSupportsWebAuthn, startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { api, ApiError, type Passkey, type Session } from './api';
import { t } from './i18n';

export function passkeysSupported(): boolean {
  return browserSupportsWebAuthn();
}

/** Kullanıcı tarayıcının penceresini kapattı ya da vazgeçti: hata gösterilmez. */
export function isPasskeyCancel(err: unknown): boolean {
  return err instanceof Error && (err.name === 'NotAllowedError' || err.name === 'AbortError');
}

export async function signInWithPasskey(rememberMe: boolean): Promise<Session> {
  const optionsJSON = await api.passkeyLoginOptions();
  return api.passkeyLogin(await startAuthentication({ optionsJSON }), rememberMe);
}

/** Hesap silme onayı: kullanıcının kendi passkey'iyle imza. */
export async function passkeyAssertion() {
  return startAuthentication({ optionsJSON: await api.deletePasskeyOptions() });
}

export async function addPasskey(): Promise<Passkey> {
  const optionsJSON = await api.passkeyRegisterOptions();
  return api.passkeyRegister(await startRegistration({ optionsJSON }), deviceName());
}

/** Kullanıcının sonradan değiştirebileceği başlangıç adı. */
export function deviceName(userAgent = navigator.userAgent): string {
  if (/iPhone/.test(userAgent)) return 'iPhone';
  if (/iPad/.test(userAgent)) return 'iPad';
  if (/Android/.test(userAgent)) return 'Android';
  if (/Windows/.test(userAgent)) return 'Windows Hello';
  if (/Macintosh/.test(userAgent)) return 'Mac';
  return 'Passkey';
}

/** Passkey eklerken gösterilecek hata; vazgeçildiyse null. */
export function addPasskeyError(err: unknown): string | null {
  if (isPasskeyCancel(err)) return null;
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.name === 'InvalidStateError') return t('Bu cihazda zaten bir passkey var.');
  return t('Passkey eklenemedi. Lütfen tekrar dene.');
}
