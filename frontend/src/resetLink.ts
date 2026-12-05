/** E-postadaki sıfırlama bağlantısı: `/?sifirla=1&email=...&kod=...` */
export interface ResetLink {
  email: string;
  code?: string;
}

export function readResetLink(search: string): ResetLink | null {
  const params = new URLSearchParams(search);
  if (params.get('sifirla') !== '1') return null;
  const code = (params.get('kod') ?? '').replace(/\D/g, '');
  return { email: params.get('email') ?? '', code: code.length === 6 ? code : undefined };
}

/** Kod adres çubuğunda ve tarayıcı geçmişinde kalmasın. */
export function clearResetLink() {
  const url = new URL(window.location.href);
  for (const key of ['sifirla', 'email', 'kod']) url.searchParams.delete(key);
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
}
