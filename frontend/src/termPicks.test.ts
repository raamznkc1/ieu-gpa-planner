import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { course, samplePlan } from './test/fixtures';
import { TERM_PICKS_KEY, parsePicks, picksFor, projectTerm, savePick, useTermPicks } from './termPicks';
import type { Plan } from './types';

afterEach(() => localStorage.clear());

describe('projectTerm', () => {
  it('seçim yoksa bu dönem dersleri BB sayılır', () => {
    // 57 puan / 18 AKTS + SE 116 BB (6 AKTS) → 75 / 24
    expect(projectTerm(samplePlan, picksFor(samplePlan, {}))).toEqual({ termGpa: 3, gpa: 3.13, ects: 6 });
  });

  it('seçilen notla DNO ve GNO hesaplanır', () => {
    expect(projectTerm(samplePlan, { 'SE 116': 'AA' })).toEqual({ termGpa: 4, gpa: 3.38, ects: 6 });
    expect(projectTerm(samplePlan, { 'SE 116': 'FF' })).toEqual({ termGpa: 0, gpa: 2.38, ects: 6 });
  });

  it('tekrar alınan dersin eski notu sayılmaz', () => {
    const plan: Plan = {
      ...samplePlan,
      courses: [
        ...samplePlan.courses,
        course({ id: 9, semester: 1, courseCode: 'PHYS 101', status: 'TAKEN', grade: 'FF' }),
        course({ id: 10, semester: 3, courseCode: 'PHYS 101', status: 'IN_PROGRESS' }),
      ],
    };
    // FF sayılmaz: 57 / 18 + SE 116 BB + PHYS 101 AA → 99 / 30
    expect(projectTerm(plan, { 'SE 116': 'BB', 'PHYS 101': 'AA' })?.gpa).toBe(3.3);
  });

  it('bu dönem ders yoksa null', () => {
    const plan = { ...samplePlan, courses: samplePlan.courses.filter((c) => c.status !== 'IN_PROGRESS') };
    expect(projectTerm(plan, {})).toBeNull();
  });
});

describe('seçimlerin saklanması', () => {
  it('artık alınmayan derslerin eski seçimleri yok sayılır', () => {
    expect(picksFor(samplePlan, { 'SE 116': 'CC', 'OLD 101': 'AA' })).toEqual({ 'SE 116': 'CC' });
  });

  it('bozuk ya da geçersiz kayıt boş sayılır', () => {
    expect(parsePicks('{bozuk')).toEqual({});
    expect(parsePicks('[1]')).toEqual({});
    expect(parsePicks('{"SE 116":"ZZ","CE 221":"BA"}')).toEqual({ 'CE 221': 'BA' });
  });

  it('seçim tarayıcıda saklanır ve kancayı kullanan her yer güncellenir', () => {
    const first = renderHook(() => useTermPicks(samplePlan));
    const second = renderHook(() => useTermPicks(samplePlan));
    expect(first.result.current.picks).toEqual({ 'SE 116': 'BB' });
    act(() => first.result.current.setPick('SE 116', 'BA'));
    expect(second.result.current.picks).toEqual({ 'SE 116': 'BA' });
    expect(JSON.parse(localStorage.getItem(TERM_PICKS_KEY)!)).toEqual({ 'SE 116': 'BA' });
  });

  it('yeniden açılınca saklanan seçim geri gelir', () => {
    savePick('SE 116', 'CB');
    expect(renderHook(() => useTermPicks(samplePlan)).result.current.picks).toEqual({ 'SE 116': 'CB' });
  });
});
