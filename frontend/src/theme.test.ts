import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialTheme } from './theme';

describe('initialTheme', () => {
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('kayıtlı tercih yoksa sistem koyu olsa da açık başlar', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(initialTheme()).toBe('light');
  });

  it('kayıtlı koyu tercihi korunur', () => {
    localStorage.setItem('ieu-gpa-theme', 'dark');
    expect(initialTheme()).toBe('dark');
  });
});
