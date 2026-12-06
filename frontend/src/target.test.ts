import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  gpaOf,
  gpaTotals,
  graduationRequirement,
  parseTarget,
  requirement,
  saveTarget,
  termRequirement,
  useSavedTarget,
} from './target';
import { course, samplePlan, sampleSummary } from './test/fixtures';
import type { Plan } from './types';

describe('gpaTotals', () => {
  it('sunucunun GNO\'suyla aynı sonucu verir', () => {
    expect(gpaOf(gpaTotals(samplePlan.courses))).toBe(sampleSummary.cumulativeGpa);
  });

  it('her dersin en son notlu alınışını sayar; W/S ortalamaya girmez', () => {
    const courses = [
      course({ id: 1, semester: 1, courseCode: 'MATH 153', status: 'TAKEN', grade: 'FF' }),
      course({ id: 2, semester: 3, courseCode: 'MATH 153', status: 'TAKEN', grade: 'BB' }),
      course({ id: 3, semester: 1, courseCode: 'TURK 101', status: 'TAKEN', grade: 'S', ects: 2 }),
      course({ id: 4, semester: 2, courseCode: 'CE 100', status: 'TAKEN', grade: 'W' }),
      course({ id: 5, semester: 2, courseCode: 'CE 101', status: 'IN_PROGRESS' }),
    ];
    expect(gpaTotals(courses)).toEqual({ points: 18, ects: 6 });
  });

  it('atlanacak kodlar ve yalnızca geçer notlar seçilebilir', () => {
    const courses = [
      course({ id: 1, semester: 1, courseCode: 'A 1', status: 'TAKEN', grade: 'FF' }),
      course({ id: 2, semester: 1, courseCode: 'B 1', status: 'TAKEN', grade: 'AA' }),
    ];
    expect(gpaTotals(courses, new Set(['B 1']))).toEqual({ points: 0, ects: 6 });
    expect(gpaTotals(courses, new Set(), true)).toEqual({ points: 24, ects: 6 });
  });
});

describe('requirement', () => {
  const base = { points: 57, ects: 18 }; // GNO 3,17

  it('gereken ortalamayı ve onu karşılayan en düşük harfi verir', () => {
    expect(requirement(base, 6, 3.25)).toEqual({ kind: 'needed', ects: 6, average: 3.48, letter: 'BA' });
    expect(requirement(base, 6, 3)).toEqual({ kind: 'needed', ects: 6, average: 2.48, letter: 'CB' });
  });

  it('hepsi AA olsa bile yetmiyorsa ulaşılabilecek en yüksek GNO', () => {
    expect(requirement(base, 6, 3.5)).toEqual({ kind: 'unreachable', ects: 6, best: 3.38 });
  });

  it('hangi notu alsan da tutuyorsa güvende', () => {
    expect(requirement(base, 6, 2)).toEqual({ kind: 'secured', ects: 6 });
  });

  it('yuvarlamayı hesaba katar: 2,995 GNO 3,00 sayılır', () => {
    // 3 AKTS AA (12 puan) + 3 AKTS x: (12 + 3x) / 6 ≥ 2,995 → x ≥ 1,99 → CC
    expect(requirement({ points: 12, ects: 3 }, 3, 3)).toMatchObject({ average: 1.99, letter: 'CC' });
  });
});

describe('termRequirement', () => {
  it('"Alıyorum" derslerinden gereken ortalama; ders yoksa null', () => {
    expect(termRequirement(samplePlan, 3.25)).toEqual({ kind: 'needed', ects: 6, average: 3.48, letter: 'BA' });
    expect(termRequirement({ ...samplePlan, courses: samplePlan.courses.slice(0, 3) }, 3)).toBeNull();
  });

  it('tekrar alınan dersin eski notu yerine yenisi geçer', () => {
    const plan: Plan = {
      ...samplePlan,
      courses: [
        course({ id: 1, semester: 1, courseCode: 'MATH 153', status: 'TAKEN', grade: 'FF' }),
        course({ id: 2, semester: 1, courseCode: 'SE 115', status: 'TAKEN', grade: 'AA' }),
        course({ id: 3, semester: 3, courseCode: 'MATH 153', status: 'IN_PROGRESS' }),
      ],
    };
    // Eski FF sayılmaz: (24 + 6x) / 12 ≥ 2,995 → x ≥ 1,99
    expect(termRequirement(plan, 3)).toMatchObject({ kind: 'needed', average: 1.99, letter: 'CC' });
  });
});

describe('graduationRequirement', () => {
  it('kalan bütün AKTS\'den gereken ortalama', () => {
    expect(graduationRequirement(samplePlan, sampleSummary, 3)).toEqual({
      kind: 'needed',
      ects: 222,
      average: 2.99,
      letter: 'BB',
    });
  });

  it('mezuniyet tamamsa null', () => {
    expect(graduationRequirement(samplePlan, { ...sampleSummary, completedEcts: 240 }, 3)).toBeNull();
  });
});

describe('parseTarget', () => {
  it('virgüllü ya da noktalı sayıyı okur, 0–4 dışını reddeder', () => {
    expect(parseTarget('3,25')).toBe(3.25);
    expect(parseTarget(' 3.5 ')).toBe(3.5);
    expect(parseTarget('0')).toBe(0);
    expect(parseTarget('4,01')).toBeNull();
    expect(parseTarget('')).toBeNull();
    expect(parseTarget('abc')).toBeNull();
  });
});

describe('kayıtlı hedef', () => {
  afterEach(() => localStorage.clear());

  it('belirlenmemişse null; kaydedilince onu dinleyen her yer güncellenir', () => {
    const { result } = renderHook(() => useSavedTarget());
    expect(result.current).toBeNull();
    act(() => saveTarget('3,50'));
    expect(result.current).toBe(3.5);
  });

  it('geçersiz kayıt yok sayılır', () => {
    localStorage.setItem('ieu-gpa-target', 'abc');
    expect(renderHook(() => useSavedTarget()).result.current).toBeNull();
  });
});
