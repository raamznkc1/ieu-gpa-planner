import { describe, expect, it } from 'vitest';
import { gradeMix, suggestGrades } from './targetPlan';
import { course, samplePlan } from './test/fixtures';

const plan = {
  ...samplePlan,
  courses: [
    course({ id: 1, semester: 1, courseCode: 'A', status: 'TAKEN', grade: 'BB' }),
    course({ id: 2, semester: 2, courseCode: 'B', ects: 4, status: 'IN_PROGRESS' }),
    course({ id: 3, semester: 2, courseCode: 'C', ects: 8, status: 'IN_PROGRESS' }),
  ],
};

describe('hedef önerisi', () => {
  it('notları dengeli tutar, yüksek notu önce büyük AKTS\'li derse verir', () => {
    expect(suggestGrades(plan, 3.2)).toEqual({ B: 'BB', C: 'BA' });
  });

  it('ulaşılamayan hedefte hepsi AA, güvende olan hedefte hepsi DD', () => {
    expect(suggestGrades(plan, 4)).toEqual({ B: 'AA', C: 'AA' });
    expect(suggestGrades(plan, 1)).toEqual({ B: 'DD', C: 'DD' });
  });

  it('ortalamayı harf karışımıyla anlatır', () => {
    expect(gradeMix(3.77)).toBe('derslerin çoğu AA, bir kısmı BA');
    expect(gradeMix(3.5)).toBe('derslerin hepsi BA');
    expect(gradeMix(2.1)).toBe('derslerin çoğu CC, bir kısmı CB');
  });
});
