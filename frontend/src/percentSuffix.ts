const UNITS = ['ı', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'];
const TENS = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'];

/** Yüzdenin okunuşuna uyan iyelik eki: %10’u, %20’si, %40’ı; ondalıkta son okunan kısma bakılır (%12,5’i). */
export function percentSuffix(value: number): string {
  const rounded = String(Math.round(value * 100) / 100);
  const last = Number(rounded.split('.')[1] ?? rounded);
  if (last > 0 && last % 100 === 0) return '’ü';
  return `’${last % 10 === 0 && last > 0 ? TENS[(last / 10) % 10] : UNITS[last % 10]}`;
}
