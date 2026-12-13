// Passkey (WebAuthn) işlemleri: sunucu seçenekleri → tarayıcı penceresi → sunucu doğrulaması.
import { browserSupportsWebAuthn, startAuthentication } from '@simplewebauthn/browser';
import { api, type Session } from './api';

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
