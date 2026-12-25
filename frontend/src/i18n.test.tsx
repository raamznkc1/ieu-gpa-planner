import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { App } from './App';
import { EN } from './i18n.en';
import {
  formatDecimal,
  formatPercent,
  getLang,
  initialLang,
  setLang,
  t,
  termName,
  translateServerMessage,
} from './i18n';
import { ROUTE_PATHS, ROUTE_TITLES, type Route } from './routes';
import { METRICS } from './components/AdminStats';
import { PRIVACY_NOTES } from './components/Footer';
import { mockSignedIn, sampleMe } from './test/fixtures';
import { formatDiff, formatGpa, STATUS_LABELS } from './types';

// Kaynak dosyalardaki bütün t('...') / tn('...') / tr('...') anahtarları
const SOURCES = import.meta.glob(['./**/*.{ts,tsx}', '!./**/*.test.{ts,tsx}', '!./test/**', '!./i18n*.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const CALL = /\b(?:t|tn|tr)\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g;
const usedKeys = new Set(
  Object.values(SOURCES).flatMap((src) => [...src.matchAll(CALL)].map((m) => (m[1] ?? m[2]).replace(/\\'/g, "'"))),
);

/** Değişkenle (t(label) gibi) çevrilen sabit listeler. */
const INDIRECT_KEYS = [
  ...Object.values(ROUTE_TITLES),
  ...Object.values(STATUS_LABELS),
  ...METRICS.flatMap((m) => [m.label, m.hint]),
  ...PRIVACY_NOTES,
  'En düşük {n} tanesi sayılmaz',
  'En iyi {n} tanesi sayılır',
  'Tanıtım sayfası',
  'Zayıf',
  'Orta',
  'İyi',
  'Güçlü',
  'Zorunlu',
  'Seçmeli',
  'Havuz',
  'Öneri',
  'Hata',
  'Diğer',
  'Hedef GNO belirle',
  'Mezuniyet sınırı',
  'Onur',
  'Yüksek onur',
  'Transkript cihazından çıkmaz',
  'Gizlilik önce',
  'Planını gör',
  '2026 ve sonrası girişliler',
  '2025 ve sonrası girişliler',
  '2024 ve sonrası girişliler',
  '2020 ve sonrası girişliler',
  '2020–2024 girişliler',
  '2024–2025 girişliler',
  '2022–2024 girişliler',
  '2020–2023 girişliler',
  '2016–2021 girişliler',
  '2013–2019 girişliler',
  '2015 ve öncesi girişliler',
  // sol menü grupları ve hızlı işlemler
  'Ana menü',
  'Araçlar',
  'Ders ekle',
  'Not simülasyonu',
  'Transkript yükle',
  'Mezuniyet takibi',
  'Bölüm, müfredat ve başlangıç yılı',
  'Hangi ortalama gerekiyor?',
];

const placeholders = (s: string) => [...new Set([...s.matchAll(/\{(\w+)/g)].map((m) => m[1]))].sort();

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('çeviri sözlüğü', () => {
  it('kaynakta kullanılan her metnin İngilizcesi var', () => {
    expect(usedKeys.size).toBeGreaterThan(250);
    const missing = [...usedKeys, ...INDIRECT_KEYS].filter((key) => !(key in EN));
    expect(missing).toEqual([]);
  });

  it('İngilizce metinler Türkçedeki değişkenlerin aynısını kullanır', () => {
    const mismatched = Object.entries(EN).filter(([tr, en]) => placeholders(tr).join() !== placeholders(en).join());
    expect(mismatched).toEqual([]);
  });

  it('İngilizce metinlerde Türkçe harf kalmamış (adlar ve sabit örnekler hariç)', () => {
    const turkish = Object.values(EN).filter((en) => /[çğıöşüÇĞİÖŞÜ]/.test(en));
    expect(turkish).toEqual([]);
  });
});

describe('t ve biçimler', () => {
  it('değişkenleri ve İngilizce tekil/çoğulu doldurur', () => {
    expect(t('{n}. dönem', { n: 3 })).toBe('3. dönem');
    setLang('en', false);
    expect(t('{n}. dönem', { n: 3 })).toBe('Semester 3');
    expect(t('{n} ders', { n: 1 })).toBe('1 course');
    expect(t('{n} ders', { n: 4 })).toBe('4 courses');
    expect(t('sözlükte olmayan metin')).toBe('sözlükte olmayan metin');
  });

  it('İngilizcede ondalık nokta, yüzde işareti sonda, mevsim önde', () => {
    expect(formatGpa(3.2)).toBe('3,20');
    expect(formatPercent(38.4)).toBe('%38');
    expect(termName('2023-24', 'Güz')).toBe('2023-24 Güz');
    setLang('en', false);
    expect(formatGpa(3.2)).toBe('3.20');
    expect(formatDiff(-0.3)).toBe('−0.30');
    expect(formatDecimal(1.5, 1)).toBe('1.5');
    expect(formatPercent(38.4)).toBe('38%');
    expect(termName('2023-24', 'Bahar')).toBe('Spring 2023-24');
  });

  it('sunucunun sabit ve değişken içeren mesajlarını çevirir', () => {
    expect(translateServerMessage('E-posta veya şifre hatalı')).toBe('E-posta veya şifre hatalı');
    setLang('en', false);
    expect(translateServerMessage('E-posta veya şifre hatalı')).toBe('Incorrect email or password');
    expect(translateServerMessage('Çok fazla hatalı deneme. 7 dakika sonra tekrar dene.')).toBe(
      'Too many failed attempts. Try again in 7 min.',
    );
    expect(translateServerMessage('Bu ders bu dönemde zaten var: CE 221')).toBe(
      'This course is already in this semester: CE 221',
    );
    expect(translateServerMessage('Bilinmeyen bir mesaj')).toBe('Bilinmeyen bir mesaj');
  });
});

describe('dil seçimi', () => {
  beforeEach(() => window.history.replaceState(null, '', '/'));

  it('adres dili belirler: / Türkçe, /en İngilizce', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['de-DE']);
    expect(initialLang()).toBe('tr');
    window.history.replaceState(null, '', '/en');
    expect(initialLang()).toBe('en');
  });

  it('kayıtlı tercih yoksa tarayıcının diline bakar, sonra tercihi hatırlar', () => {
    window.history.replaceState(null, '', '/giris');
    const languages = vi.spyOn(navigator, 'languages', 'get');
    languages.mockReturnValue(['tr-TR', 'en']);
    expect(initialLang()).toBe('tr');
    languages.mockReturnValue(['de-DE', 'en']);
    expect(initialLang()).toBe('en');
    setLang('tr');
    expect(localStorage.getItem('ieu-gpa-lang')).toBe('tr');
    expect(initialLang()).toBe('tr');
    expect(document.documentElement.lang).toBe('tr');
  });

  it('tanıtım sayfasındaki düğmeyle İngilizceye geçilir ve tercih saklanır', async () => {
    vi.spyOn(api, 'siteInfo').mockResolvedValue({ linkedinUrl: null, programCount: 35, facultyCount: 8 });
    const { unmount } = render(<App />);
    await userEvent.click(screen.getByRole('button', { name: 'Switch to English' }));
    expect(getLang()).toBe('en');
    expect(localStorage.getItem('ieu-gpa-lang')).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    unmount();
    // Uygulama yeni dille baştan kurulur (main.tsx'teki key ile)
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('IEU GPA · IUE GPA Calculator and Planner');
    expect(document.title).toBe('IEU GPA · IUE GPA Calculator and Planner');
    expect(screen.getByRole('button', { name: 'Türkçeye geç' })).toBeInTheDocument();
  });
});

describe('İngilizce arayüz', () => {
  // Kullanıcı verisi (ad, ders adları) Türkçe harf içermiyor; kalan her Türkçe harf arayüzden gelir
  beforeEach(() => {
    setLang('en', false);
    mockSignedIn({ me: { ...sampleMe, displayName: 'Deniz Kaya' } });
    vi.spyOn(api, 'listCurricula').mockResolvedValue([
      { code: 'ce', name: 'Bilgisayar Mühendisliği', nameEn: 'Computer Engineering', level: 'LISANS' as const, faculty: 'Mühendislik Fakültesi', facultyEn: 'Faculty of Engineering', curricula: [] },
    ]);
  });

  const pages: Route[] = [
    'overview',
    'semesters',
    'target',
    'simulation',
    'graduation',
    'attendance',
    'transcript',
    'settings',
    'profile',
  ];
  it.each(pages)('%s sayfasında Türkçe metin kalmamış', async (route) => {
    window.history.replaceState(null, '', ROUTE_PATHS[route]);
    render(<App />);
    await screen.findByRole('heading', {
      level: 1,
      name: route === 'overview' ? 'Hello Deniz' : EN[route === 'transcript' ? ROUTE_TITLES.semesters : ROUTE_TITLES[route]],
    });
    await screen.findAllByText(/Computer Engineering/);
    expectNoTurkish();
  });

  it.each(['/', '/giris', '/kayit'])(
    'giriş yapmamış ziyaretçinin %s sayfasında Türkçe metin kalmamış',
    async (path) => {
      localStorage.clear();
      window.history.replaceState(null, '', path);
      render(<App />);
      await screen.findByRole('heading', { level: 1 });
      expectNoTurkish();
    },
  );
});

/** Ekrandaki metinde ve erişilebilirlik etiketlerinde Türkçe kalmamış olmalı. */
function expectNoTurkish() {
  // Geliştiricinin adı ve Türkçeye dönüş düğmesi dışında Türkçe harf, kısaltma ya da ondalık virgül kalmamalı
  const attributes = [...document.body.querySelectorAll('[aria-label],[placeholder],[title],[alt]')].flatMap((el) =>
    ['aria-label', 'placeholder', 'title', 'alt'].map((a) => el.getAttribute(a) ?? ''),
  );
  const text = [document.body.textContent ?? '', ...attributes]
    .join(' | ')
    .replaceAll('Ramazan Koç', '')
    .replaceAll('Türkçeye geç', '');
  expect(text.match(/.{0,30}[çğıöşüÇĞİÖŞÜ].{0,30}/g) ?? []).toEqual([]);
  expect(text.match(/.{0,30}\b(AKTS|GNO|DNO)\b.{0,30}/g) ?? []).toEqual([]);
  expect(text.match(/.{0,10}\d,\d.{0,10}/g) ?? []).toEqual([]);
}
