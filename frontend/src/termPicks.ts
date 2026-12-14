// Genel Bakış'taki "Bu dönem aldıkların" seçimleri: bu dönemin derslerine hedef harf notu seçilir, dönem sonu
// DNO/GNO tahmini anında hesaplanır. Yalnızca simülasyondur (kayıtlı notlar değişmez); seçimler tarayıcıda saklanır.
import { useCallback, useSyncExternalStore } from 'react';
import { GRADE_POINTS, gpaOf, gpaTotals } from './target';
import { isGraded, type LetterGrade, type Plan, type PlanCourse } from './types';

/** Seçicide sunulan notlar, yüksekten düşüğe. */
export const PICK_GRADES = ['AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD', 'FF'] as const satisfies readonly LetterGrade[];
export type PickGrade = (typeof PICK_GRADES)[number];

/** Seçim yapılmamış derste varsayılan not. */
export const DEFAULT_PICK: PickGrade = 'BB';

export const TERM_PICKS_KEY = 'ieu-gpa-term-picks';

export type TermPicks = Record<string, PickGrade>;

const listeners = new Set<() => void>();
const isPick = (value: unknown): value is PickGrade => PICK_GRADES.includes(value as PickGrade);

/** Saklanan seçimlerin ham metni (useSyncExternalStore aynı değeri karşılaştırabilsin diye metin). */
function storedText(): string {
  try {
    return localStorage.getItem(TERM_PICKS_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Saklanan seçimler; bozuk ya da geçersiz girdiler yok sayılır. */
export function parsePicks(text: string): TermPicks {
  try {
    const raw: unknown = text ? JSON.parse(text) : null;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([, grade]) => isPick(grade))) as TermPicks;
  } catch {
    return {};
  }
}

/** Bir dersin seçimini saklar ve seçimleri gösteren her yeri günceller. */
export function savePick(courseCode: string, grade: PickGrade) {
  const picks = { ...parsePicks(storedText()), [courseCode]: grade };
  try {
    localStorage.setItem(TERM_PICKS_KEY, JSON.stringify(picks));
  } catch {
    // depolama kapalıysa seçim yalnızca bu oturumda kalmaz; hesap yine çalışır
  }
  listeners.forEach((l) => l());
}

/** Bu dersin saklanan seçimi (hook dışında). */
export const savedPick = (courseCode: string): PickGrade | undefined => parsePicks(storedText())[courseCode];

/** Seçimi kaldırır (ders varsayılana döner). */
export function removePick(courseCode: string) {
  const picks = parsePicks(storedText());
  delete picks[courseCode];
  try {
    localStorage.setItem(TERM_PICKS_KEY, JSON.stringify(picks));
  } catch {
    // depolama kapalı
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** Bu dönem alınan notlu dersler ("Alıyorum"; stajlar hariç). */
export const currentCourses = (plan: Plan): PlanCourse[] => plan.courses.filter((c) => c.status === 'IN_PROGRESS' && isGraded(c));

/** Bu dönemin her dersi için seçilen not (seçilmemişse BB); başka derslerin eski seçimleri yok sayılır. */
export function picksFor(plan: Plan, stored: TermPicks): TermPicks {
  return Object.fromEntries(currentCourses(plan).map((c) => [c.courseCode, stored[c.courseCode] ?? DEFAULT_PICK]));
}

export interface TermProjection {
  /** Seçimlerle bu dönemin ortalaması. */
  termGpa: number | null;
  /** Seçimlerle dönem sonu GNO. */
  gpa: number | null;
  /** Bu dönem alınan AKTS. */
  ects: number;
}

/**
 * Seçilen notlarla dönem sonu DNO ve GNO. Tekrar alınan dersin eski notu sayılmaz, yeni not onun yerine geçer
 * (sunucudaki GNO kuralı). Bu dönem ders yoksa null.
 */
export function projectTerm(plan: Plan, picks: TermPicks): TermProjection | null {
  const current = currentCourses(plan);
  if (current.length === 0) return null;
  const base = gpaTotals(plan.courses, new Set(current.map((c) => c.courseCode)));
  let points = 0;
  let ects = 0;
  for (const c of current) {
    points += GRADE_POINTS[picks[c.courseCode] ?? DEFAULT_PICK]! * c.ects;
    ects += c.ects;
  }
  return {
    termGpa: gpaOf({ points, ects }),
    gpa: gpaOf({ points: base.points + points, ects: base.ects + ects }),
    ects,
  };
}

/** Kullanıcının bu ders için seçtiği beklenen not (seçmediyse undefined). */
export function useSavedPick(courseCode: string): PickGrade | undefined {
  return parsePicks(useSyncExternalStore(subscribe, storedText))[courseCode];
}

/** Bu dönemin seçimleri ve seçim değiştirme; aynı sayfadaki bütün kartlar aynı seçimleri görür. */
export function useTermPicks(plan: Plan): { picks: TermPicks; setPick: (courseCode: string, grade: PickGrade) => void } {
  const text = useSyncExternalStore(subscribe, storedText);
  const setPick = useCallback((courseCode: string, grade: PickGrade) => savePick(courseCode, grade), []);
  return { picks: picksFor(plan, parsePicks(text)), setPick };
}
