// Uçtan uca testler: çalışan bir uygulamaya (H2, misafir modu) karşı telefon ve masaüstü boyutunda.
// Önce arayüz derlenip jar paketlenmeli (bkz. .github/workflows/ci.yml, "e2e" işi); sonra: npm run e2e
// Yerelde tarayıcı indirmeden Edge ile: E2E_CHANNEL=msedge
import { readdirSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const jar = readdirSync('../target').find((f) => /^ieu-gpa-planner-.*\.jar$/.test(f));
const PORT = 8090;

export default defineConfig({
  testDir: 'e2e',
  // .spec/.test değil: Vitest bu dosyaları toplamasın
  testMatch: '*.e2e.ts',
  timeout: 120_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 2 : 0,
  fullyParallel: true,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.E2E_CHANNEL,
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    actionTimeout: 15_000,
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'telefon', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: 'masaustu', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    // Doğrulama kodlarını okuyabilmek için sahte posta sunucusu
    { command: 'node e2e/mail-sink.mjs', url: 'http://localhost:2580/', reuseExistingServer: false },
    {
      command: `java -jar ../target/${jar} --server.port=${PORT} --spring.mail.port=2525`,
      url: `http://localhost:${PORT}/`,
      timeout: 120_000,
      reuseExistingServer: false,
    },
  ],
});
