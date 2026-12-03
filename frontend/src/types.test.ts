import { describe, expect, it } from 'vitest';
import { formatDiff, formatGpa } from './types';

describe('biçimlendirme', () => {
  it('GNO iki ondalıkla gösterilir, yoksa tire', () => {
    expect(formatGpa(3.5)).toBe('3.50');
    expect(formatGpa(0)).toBe('0.00');
    expect(formatGpa(null)).toBe('—');
  });

  it('fark işaretli gösterilir', () => {
    expect(formatDiff(0.12)).toBe('+0.12');
    expect(formatDiff(-0.3)).toBe('−0.30');
    expect(formatDiff(0)).toBe('±0.00');
    expect(formatDiff(null)).toBe('');
  });
});
