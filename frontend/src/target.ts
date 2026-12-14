// Hedef GNO hesabı: hedefe ulaşmak için gereken ortalama (sunucudaki GpaCalculator kuralıyla aynı temel)
import { requiredEcts } from './academic';
import { useSyncExternalStore } from 'react';
import { api } from './api';
import type { Me } from './planData';
import { trackTargetSet } from './stats';
import { formatGpa, isGraded, type GpaSummary, type LetterGrade, type Plan, type PlanCourse } from './types';

/** Ortalamaya giren notların katsayıları (W, S, U, EX, I ortalamaya girmez). */
export const GRADE_POINTS: Partial<Record<LetterGrade, number>> = {
  AA: 4,
  BA: 3.5,
  BB: 3,
  CB: 2.5,
  CC: 2,
  DC: 1.5,
  DD: 1,
  FD: 0.5,
  FF: 0,
  NA: 0,
};

/** Geçer notlar, düşükten yükseğe (gereken ortalamaya en yakın harf için). */
const PASSING_LADDER: LetterGrade[] = ['DD', 'DC', 'CC', 'CB', 'BB', 'BA', 'AA'];
const PASSING: ReadonlySet<LetterGrade> = new Set<LetterGrade>([...PASSING_LADDER, 'S', 'EX']);

export interface Totals {
  /** Σ katsayı × AKTS */
  points: number;
  /** Ortalamaya giren AKTS */
  ects: number;
}

/** Her dersin en son notlu alınışı (dönem sırasıyla): "son not geçerli". */
export function latestGraded(courses: PlanCourse[]): PlanCourse[] {
  const latest = new Map<string, PlanCourse>();
  [...courses]
    .filter((c) => c.status === 'TAKEN' && c.grade != null)
    .sort((a, b) => a.semester - b.semester)
    .forEach((c) => latest.set(c.courseCode, c));
  return [...latest.values()];
}

/**
 * Her dersin en son notlu alınışı (dönem sırasıyla); sunucunun GNO'suyla aynı küme.
 * @param skip bu kodlar sayılmaz (ör. şu an tekrar alınan dersler: yeni not eskisinin yerine geçecek)
 * @param passingOnly yalnızca geçer notlar (kalınan dersler mezuniyete kadar tekrar alınacağı için)
 */
export function gpaTotals(courses: PlanCourse[], skip: ReadonlySet<string> = new Set(), passingOnly = false): Totals {
  let points = 0;
  let ects = 0;
  for (const c of latestGraded(courses)) {
    const p = GRADE_POINTS[c.grade!];
    if (p == null || skip.has(c.courseCode) || (passingOnly && !PASSING.has(c.grade!))) continue;
    points += p * c.ects;
    ects += c.ects;
  }
  return { points, ects };
}

export const gpaOf = (t: Totals): number | null => (t.ects ? Math.round((t.points / t.ects) * 100) / 100 : null);

export type Requirement =
  /** Gereken ortalama 0 ya da altında: hangi notu alırsan al hedef tutar. */
  | { kind: 'secured'; ects: number }
  /** Gereken ortalama 4'ü aşıyor; hepsi AA olsa ulaşılacak en yüksek GNO. */
  | { kind: 'unreachable'; ects: number; best: number }
  /** Gereken ortalama ve onu karşılayan en düşük harf notu. */
  | { kind: 'needed'; ects: number; average: number; letter: LetterGrade };

/** base üzerine `ects` AKTS eklenince GNO'nun `target` olması için gereken ortalama. */
export function requirement(base: Totals, ects: number, target: number): Requirement {
  // Yuvarlama payı: GNO iki ondalığa yuvarlanır, 2,995 → 3,00 (sunucuda HALF_UP)
  const goal = target - 0.005;
  const needed = (goal * (base.ects + ects) - base.points) / ects;
  if (needed <= 0) return { kind: 'secured', ects };
  if (needed > 4 + 1e-9) {
    return { kind: 'unreachable', ects, best: gpaOf({ points: base.points + 4 * ects, ects: base.ects + ects })! };
  }
  const average = Math.ceil(needed * 100 - 1e-9) / 100;
  const letter = PASSING_LADDER.find((g) => GRADE_POINTS[g]! >= needed - 1e-9) ?? 'AA';
  return { kind: 'needed', ects, average, letter };
}

/** Bu dönem: "Alıyorum" derslerinden gereken ortalama. Alınan ders yoksa null. */
export function termRequirement(plan: Plan, target: number): Requirement | null {
  const current = plan.courses.filter((c) => c.status === 'IN_PROGRESS' && isGraded(c));
  const ects = current.reduce((sum, c) => sum + c.ects, 0);
  if (ects === 0) return null;
  const base = gpaTotals(plan.courses, new Set(current.map((c) => c.courseCode)));
  return requirement(base, ects, target);
}

/**
 * Mezuniyete kadar hesabının temeli: sabit kalan notlar ve nota dönüşecek kalan AKTS. Kalınan dersler tekrar
 * alınacağı için temele katılmaz; kalan AKTS = gereken − tamamlanan. Mezuniyet tamamsa null.
 */
export function graduationBase(plan: Plan, summary: GpaSummary | null): { base: Totals; remaining: number } | null {
  const required = requiredEcts(plan, summary);
  // Henüz geçilmemiş stajlar nota dönüşmez: ortalaması hesaplanan AKTS'den düşülür
  const ungraded = plan.courses
    .filter((c) => !isGraded(c) && !(c.status === 'TAKEN' && c.grade === 'S'))
    .reduce((sum, c) => sum + c.ects, 0);
  const remaining = required - (summary?.completedEcts ?? 0) - ungraded;
  if (remaining <= 0) return null;
  return { base: gpaTotals(plan.courses, new Set(), true), remaining };
}

/** Mezuniyete kadar: kalan bütün AKTS'den gereken ortalama (yaklaşık). Mezuniyet tamamsa null. */
export function graduationRequirement(plan: Plan, summary: GpaSummary | null, target: number): Requirement | null {
  const rest = graduationBase(plan, summary);
  return rest && requirement(rest.base, rest.remaining, target);
}

/** "3,25" ya da "3.25" → 3.25; 0–4 dışı ya da sayı değilse null. */
export function parseTarget(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  if (!text.trim() || !Number.isFinite(value) || value < 0 || value > 4) return null;
  return Math.round(value * 100) / 100;
}

// --- Kayıtlı hedef (Hedef GNO sayfasında yazılır; menüdeki kart ve Genel Bakış da okur) ---
// Kayıtlı kullanıcıda sunucuda (hesapta), misafirde tarayıcıda saklanır.

export const TARGET_STORAGE_KEY = 'ieu-gpa-target';
/** Yazarken her tuşta istek gitmesin. */
export const TARGET_SAVE_DELAY_MS = 500;

const targetListeners = new Set<() => void>();
const notify = () => targetListeners.forEach((l) => l());
/** Giriş yapmış kullanıcının hesabındaki hedef; misafirde ve girişten önce null. */
let account: { text: string | null } | null = null;
let pendingSave: ReturnType<typeof setTimeout> | undefined;

function browserTarget(): string | null {
  try {
    const text = localStorage.getItem(TARGET_STORAGE_KEY);
    return text != null && parseTarget(text) != null ? text : null;
  } catch {
    return null;
  }
}

/**
 * Kullanıcı yüklenince hedefin kaynağını hesaba bağlar. Hesapta hedef yoksa tarayıcıdaki eski hedef sunucuya
 * taşınır; taşınan ya da geçersiz kalan tarayıcı kaydı silinir (aynı tarayıcıdaki başka hesaba geçmesin).
 * @returns bağlantıyı koparan temizlik işlevi
 */
export function connectTarget(me: Me): (() => void) | undefined {
  if (me.guest) return undefined;
  const forget = () => localStorage.removeItem(TARGET_STORAGE_KEY);
  const local = browserTarget();
  if (me.targetGpa != null) {
    account = { text: formatGpa(me.targetGpa) };
    forget();
  } else {
    account = { text: local };
    // Gönderilemezse tarayıcıda kalır, sonraki girişte yeniden denenir
    if (local != null) api.updateTarget(parseTarget(local)).then(forget, () => {});
  }
  notify();
  return () => {
    clearTimeout(pendingSave);
    account = null;
    notify();
  };
}

/** Kayıtlı hedefin metni ("3,50"); yoksa ya da geçersizse null. */
export function savedTargetText(): string | null {
  if (!account) return browserTarget();
  return account.text != null && parseTarget(account.text) != null ? account.text : null;
}

/** Hedefi saklar ve onu gösteren her yeri günceller. */
export function saveTarget(text: string) {
  const value = parseTarget(text);
  if (account) {
    account.text = text;
    clearTimeout(pendingSave);
    if (value != null) pendingSave = setTimeout(() => api.updateTarget(value).catch(() => {}), TARGET_SAVE_DELAY_MS);
  } else {
    localStorage.setItem(TARGET_STORAGE_KEY, text);
  }
  notify();
  if (value != null) trackTargetSet();
}

/** Kayıtlı hedef GNO; belirlenmemişse null. */
export function useSavedTarget(): number | null {
  const text = useSyncExternalStore(
    (l) => {
      targetListeners.add(l);
      window.addEventListener('storage', l);
      return () => {
        targetListeners.delete(l);
        window.removeEventListener('storage', l);
      };
    },
    savedTargetText,
  );
  return text == null ? null : parseTarget(text);
}
