import { describe, expect, it } from 'vitest';
import { gradeMix, retakeGains, suggestGrades, targetTrajectory } from './targetPlan';
import { course, samplePlan, sampleSummary } from './test/fixtures';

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

describe('tekrar alma etkisi', () => {
  it('son notu düşük dersleri etkisi büyükten küçüğe sıralar', () => {
    const courses = [
      course({ id: 1, semester: 1, courseCode: 'A', status: 'TAKEN', grade: 'DD' }),
      course({ id: 2, semester: 1, courseCode: 'B', ects: 5, status: 'TAKEN', grade: 'FF' }),
      course({ id: 3, semester: 1, courseCode: 'C', status: 'TAKEN', grade: 'FF' }),
      course({ id: 4, semester: 2, courseCode: 'C', status: 'TAKEN', grade: 'AA' }),
    ];
    const gains = retakeGains({ ...samplePlan, courses });
    expect(gains.map((g) => [g.course.courseCode, g.gain])).toEqual([
      ['B', 0.89],
      ['A', 0.71],
    ]);
  });
});

describe('dönem dönem gereken ortalama', () => {
  it('bu dönemden başlar, kalan AKTS bitince durur ve hedefte biter', () => {
    const terms = targetTrajectory(samplePlan, sampleSummary, 3.5);
    expect(terms[0]).toMatchObject({ semester: 2, termEcts: 6 });
    expect(terms.reduce((sum, x) => sum + x.termEcts, 0)).toBe(222);
    expect(terms.at(-1)!.cumulativeGpa).toBeGreaterThanOrEqual(3.5);
  });
});
