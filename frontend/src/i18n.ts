// Arayüz dili: Türkçe (kaynak) ve İngilizce.
//
// Metinler Türkçe yazılır ve t() ile sarılır: t('Genel Bakış'). Anahtar Türkçe metnin kendisidir; İngilizce
// karşılığı i18n.en.ts'teki sözlüktedir (yoksa Türkçe gösterilir; i18n.test.ts eksik çeviriyi yakalar).
//
// Değişkenler süslü parantezle: t('{n}. dönem', { n: 3 }). İngilizcede tekil/çoğul: '{n} {n|course|courses}'.
// Dil değişince uygulama yeniden kurulur (main.tsx'te key), bu yüzden t() düz bir fonksiyondur.
import { Fragment, createElement, useSyncExternalStore, type ReactNode } from 'react';
import { EN } from './i18n.en';

export type Lang = 'tr' | 'en';
export const LANGS: Lang[] = ['tr', 'en'];

const STORAGE_KEY = 'ieu-gpa-lang';
const listeners = new Set<() => void>();

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Kayıtlı tercih; yoksa tarayıcının dili (Türkçe değilse İngilizce). */
export function initialLang(): Lang {
  // Arama motorlarına açık adreslerde dili adres belirler: /en İngilizce, / (tercih yoksa) Türkçe
  const { pathname, search } = window.location;
  if (pathname === '/en' || new URLSearchParams(search).get('lang') === 'en') return 'en';
  const saved = storage()?.getItem(STORAGE_KEY);
  if (!saved && pathname === '/') return 'tr';
  if (saved === 'tr' || saved === 'en') return saved;
  const browser = typeof navigator === 'undefined' ? 'tr' : (navigator.languages?.[0] ?? navigator.language ?? 'tr');
  return browser.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

let current: Lang = typeof window === 'undefined' ? 'tr' : initialLang();
if (typeof document !== 'undefined') document.documentElement.lang = current;

export function getLang(): Lang {
  return current;
}

/** Dili değiştirir ve saklar; uygulama yeni dille yeniden kurulur. */
export function setLang(lang: Lang, persist = true) {
  current = lang;
  if (persist) storage()?.setItem(STORAGE_KEY, lang);
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

export function useLang(): Lang {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
}

/** Verideki alan adı: Türkçe arayüzde resmi Türkçe adı, İngilizcede İngilizcesi. */
export function areaLabel(area?: string | null, areaEn?: string | null): string | null {
  return (current === 'tr' ? area : areaEn) ?? null;
}

type Vars = Record<string, string | number>;

/** "{n} {n|course|courses}" → "1 course" / "3 courses"; "{name}" → değer. */
function interpolate(template: string, vars: Vars = {}): string {
  return template.replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (whole, key: string, one?: string, many?: string) => {
    if (!(key in vars)) return whole;
    if (one !== undefined) return Number(vars[key]) === 1 ? one : (many ?? '');
    return String(vars[key]);
  });
}

/** Türkçe metnin geçerli dildeki hâli. */
export function t(tr: string, vars?: Vars): string {
  const template = current === 'tr' ? tr : (EN[tr] ?? tr);
  return interpolate(template, vars);
}

/** Bir sözlük anahtarının çevirisi var mı (sunucu mesajları ve veriden gelen etiketler için). */
export function hasTranslation(tr: string): boolean {
  return tr in EN;
}

/**
 * Metnin içine öğe yerleştirir: tn('GNO en az {gpa} olmalı', { gpa: <strong>3,00</strong> }).
 * Dizgi değişkenler de verilebilir.
 */
export function tn(tr: string, vars: Record<string, ReactNode>): ReactNode {
  const template = current === 'tr' ? tr : (EN[tr] ?? tr);
  const parts = template.split(/(\{\w+\})/g);
  return createElement(
    Fragment,
    null,
    ...parts.map((part: string, i: number) => {
      const m = /^\{(\w+)\}$/.exec(part);
      return createElement(Fragment, { key: i }, m && m[1] in vars ? vars[m[1]] : part);
    }),
  );
}

// --- Sunucudan gelen mesajlar ---

/** Değişken içeren sunucu mesajları (Türkçe kalıp → İngilizce). */
const SERVER_PATTERNS: [RegExp, (...groups: string[]) => string][] = [
  [
    /^Çok fazla hatalı deneme\. (\d+) dakika sonra tekrar dene\.$/,
    (n) => `Too many failed attempts. Try again in ${n} min.`,
  ],
  [
    /^Çok fazla mesaj gönderdin\. (\d+) dakika sonra tekrar dene\.$/,
    (n) => `Too many messages. Try again in ${n} min.`,
  ],
  [
    /^Çok fazla deneme oturumu açıldı\. (\d+) dakika sonra tekrar dene ya da ücretsiz kayıt ol\.$/,
    (n) => `Too many trial sessions were started. Try again in ${n} min or sign up for free.`,
  ],
  [
    /^Çok fazla passkey denemesi\. (\d+) dakika sonra tekrar dene\.$/,
    (n) => `Too many passkey attempts. Try again in ${n} min.`,
  ],
  [
    /^Çok fazla indirme isteği\. (\d+) dakika sonra tekrar dene\.$/,
    (n) => `Too many downloads. Try again in ${n} min.`,
  ],
  [/^Müfredat bulunamadı: (.+)$/, (x) => `Curriculum not found: ${x}`],
  [/^Ders bulunamadı: id=(\d+)$/, (x) => `Course not found: id=${x}`],
  [/^Bu ders bu dönemde zaten var: (.+)$/, (x) => `This course is already in this semester: ${x}`],
  [
    /^(.+) (\d+)\. dönemde zaten var; bu satır atlandı$/,
    (c, n) => `${c} is already in semester ${n}; this row was skipped`,
  ],
  [/^Dönem en fazla (\d+) olabilir$/, (n) => `Semester can be at most ${n}`],
  [/^Ad en fazla (\d+) karakter olabilir$/, (n) => `Name can be at most ${n} characters`],
  [/^Mesaj en fazla (\d+) karakter olabilir$/, (n) => `Message can be at most ${n} characters`],
  [/^İstek gövdesi okunamadı/, () => 'The request could not be read: check the values (e.g. letter grade, semester)'],
];

/** Sunucunun Türkçe mesajını geçerli dile çevirir; bilinmiyorsa olduğu gibi bırakır. */
export function translateServerMessage(message: string): string {
  if (current === 'tr') return message;
  if (message in EN) return EN[message];
  for (const [pattern, english] of SERVER_PATTERNS) {
    const m = pattern.exec(message);
    if (m) return english(...m.slice(1));
  }
  return message;
}

// --- Biçimler ---

/** 3.2 → "3,20" (tr) / "3.20" (en). */
export function formatDecimal(value: number, digits: number): string {
  const text = value.toFixed(digits);
  return current === 'tr' ? text.replace('.', ',') : text;
}

/** 38 → "%38" (tr) / "38%" (en). */
export function formatPercent(value: number): string {
  const n = Math.round(value);
  return current === 'tr' ? `%${n}` : `${n}%`;
}

const SEASONS: Record<string, string> = { Güz: 'Fall', Bahar: 'Spring', Yaz: 'Summer' };

/** Dönem adı: ("2023-24", "Güz") → "2023-24 Güz" / "Fall 2023-24". */
export function termName(year: string | number, season: 'Güz' | 'Bahar' | 'Yaz'): string {
  return current === 'tr' ? `${year} ${season}` : `${SEASONS[season]} ${year}`;
}
