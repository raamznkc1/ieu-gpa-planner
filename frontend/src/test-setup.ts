import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { api } from './api';
import { setLang } from './i18n';
import { resetStats } from './stats';

// Testler Türkçe arayüzle çalışır (jsdom'un tarayıcı dili en-US); İngilizce testler dili kendisi değiştirir
beforeEach(() => setLang('tr', false));
// Kullanım sayacı testlerde ağa çıkmaz (fetch sayan testleri de bozmaz); stats.test.ts kendisi denetler
beforeEach(() => {
  resetStats();
  vi.spyOn(api, 'trackView').mockResolvedValue(undefined);
  vi.spyOn(api, 'trackTarget').mockResolvedValue(undefined);
});
afterEach(() => cleanup());
