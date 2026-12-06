import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { setLang } from './i18n';

// Testler Türkçe arayüzle çalışır (jsdom'un tarayıcı dili en-US); İngilizce testler dili kendisi değiştirir
beforeEach(() => setLang('tr', false));
afterEach(() => cleanup());
