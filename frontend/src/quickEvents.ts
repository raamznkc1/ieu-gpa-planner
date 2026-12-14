// Hızlı komutun olayları ve son komut geçmişi (tarayıcıda, hesap başına).
import { useEffect, useState } from 'react';

/** Palette'i açar (menüdeki "Hızlı komut"). */
export const QUICK_OPEN = 'ieu-gpa:quick-open';
/** Bir komut veriyi değiştirdi: açık sayfa yeniden kurulur. */
export const QUICK_CHANGED = 'ieu-gpa:quick-changed';

const MAX = 5;
const key = (account: number) => `ieu-gpa-quick-history:${account}`;

export function readHistory(account: number): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(key(account)) ?? '[]');
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function remember(account: number, command: string) {
  const list = [command, ...readHistory(account).filter((c) => c !== command)].slice(0, MAX);
  try {
    localStorage.setItem(key(account), JSON.stringify(list));
  } catch {
    // depolama kapalıysa geçmiş tutulmaz
  }
}

/** Her komut kaydında artan sayı: sayfa içeriğinin anahtarı olur, veriler baştan yüklenir. */
export function useQuickVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(QUICK_CHANGED, bump);
    return () => window.removeEventListener(QUICK_CHANGED, bump);
  }, []);
  return version;
}
