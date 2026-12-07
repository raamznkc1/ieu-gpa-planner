import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { resetStats, TARGET_DELAY_MS, trackingAllowed, trackTargetSet, trackView } from './stats';
import { saveTarget } from './target';

function setNavigator(key: string, value: unknown) {
  Object.defineProperty(navigator, key, { value, configurable: true });
}

beforeEach(() => {
  localStorage.setItem('ieu-gpa-token', 't');
  localStorage.setItem('ieu-gpa-email', 'ayse@std.ieu.edu.tr');
});

afterEach(() => {
  for (const key of ['doNotTrack', 'globalPrivacyControl', 'webdriver']) {
    delete (navigator as unknown as Record<string, unknown>)[key];
  }
  vi.useRealTimers();
  resetStats();
  localStorage.clear();
});

describe('trackView', () => {
  it('sayfa adını bir kez gönderir; aynı sayfa üst üste yeniden gönderilmez', () => {
    trackView('landing');
    trackView('landing');
    trackView('register');
    trackView('landing');
    expect(api.trackView).toHaveBeenCalledTimes(3);
    expect(vi.mocked(api.trackView).mock.calls.map((c) => c[0])).toEqual(['landing', 'register', 'landing']);
  });

  it('sunucu hatası sessizce yutulur', async () => {
    vi.mocked(api.trackView).mockRejectedValue(new Error('ağ yok'));
    expect(() => trackView('overview')).not.toThrow();
    await Promise.resolve();
  });

  it.each([
    ['Do Not Track', 'doNotTrack', '1'],
    ['Global Privacy Control', 'globalPrivacyControl', true],
    ['otomasyon (webdriver)', 'webdriver', true],
  ])('%s açıksa hiçbir şey gönderilmez', (_name, key, value) => {
    setNavigator(key, value);
    expect(trackingAllowed()).toBe(false);
    trackView('overview');
    trackTargetSet();
    expect(api.trackView).not.toHaveBeenCalled();
  });
});

describe('trackTargetSet', () => {
  it('hedef yazılırken her tuşta değil, son değişiklikten 2 sn sonra bir kez gönderir', () => {
    vi.useFakeTimers();
    saveTarget('3');
    vi.advanceTimersByTime(500);
    saveTarget('3,');
    vi.advanceTimersByTime(500);
    saveTarget('3,5');
    vi.advanceTimersByTime(TARGET_DELAY_MS - 1);
    expect(api.trackTarget).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(api.trackTarget).toHaveBeenCalledTimes(1);
  });

  it('geçersiz hedef ve girişsiz kullanım bildirilmez', () => {
    vi.useFakeTimers();
    saveTarget('5');
    vi.advanceTimersByTime(TARGET_DELAY_MS);
    localStorage.removeItem('ieu-gpa-token');
    trackTargetSet();
    vi.advanceTimersByTime(TARGET_DELAY_MS);
    expect(api.trackTarget).not.toHaveBeenCalled();
  });
});
