import { afterEach, describe, expect, it } from 'vitest';
import {
  clearPendingSimulation,
  heavyCourses,
  pendingSimulation,
  retakeSuggestions,
  setPendingSimulation,
} from './suggestions';
import { course, samplePlan } from './test/fixtures';
import type { Plan } from './types';

const plan = (courses: Plan['courses']): Plan => ({ ...samplePlan, courses });

afterEach(() => sessionStorage.clear());

describe('retakeSuggestions', () => {
  const courses = [
    course({ id: 1, semester: 1, courseCode: 'A 101', status: 'TAKEN', grade: 'AA' }),
    course({ id: 2, semester: 1, courseCode: 'PHYS 102', status: 'TAKEN', grade: 'FF' }),
    course({ id: 3, semester: 2, courseCode: 'SE 116', status: 'TAKEN', grade: 'DD' }),
    course({ id: 4, semester: 2, courseCode: 'C 201', status: 'TAKEN', grade: 'FD', ects: 3 }),
  ];

  it('FF/FD → CC, DD → BB varsayar; GNO artışına göre sıralar', () => {
    const list = retakeSuggestions(plan(courses));
    // şu an: (24 + 0 + 6 + 1,5) / 21 = 1,50
    // PHYS 102 FF→CC: +12 → 43,5/21 = 2,07 (+0,57); SE 116 DD→BB: +12 → 2,07 (+0,57); C 201 FD→CC: +4,5 → 1,71
    expect(list.map((s) => [s.courseCode, s.from, s.to, s.gain])).toEqual([
      ['PHYS 102', 'FF', 'CC', 0.57],
      ['SE 116', 'DD', 'BB', 0.57],
      ['C 201', 'FD', 'CC', 0.21],
    ]);
    expect(list[0].newGpa).toBe(2.07);
  });

  it('yalnızca en son alınışa bakar; şu an tekrar alınan ders önerilmez', () => {
    const list = retakeSuggestions(
      plan([
        ...courses,
        course({ id: 5, semester: 3, courseCode: 'PHYS 102', status: 'TAKEN', grade: 'BB' }),
        course({ id: 6, semester: 3, courseCode: 'SE 116', status: 'IN_PROGRESS' }),
      ]),
    );
    expect(list.map((s) => s.courseCode)).toEqual(['C 201']);
  });

  it('notlu ders yoksa ya da düşük not yoksa boş', () => {
    expect(retakeSuggestions(plan([]))).toEqual([]);
    expect(retakeSuggestions(samplePlan)).toEqual([]);
  });
});

describe('heavyCourses', () => {
  it("bu dönemin en çok AKTS'li derslerini ve bir harfin GNO etkisini verir", () => {
    const p = plan([
      ...samplePlan.courses,
      course({ id: 20, semester: 3, courseCode: 'CE 221', status: 'IN_PROGRESS', ects: 7 }),
      course({ id: 21, semester: 3, courseCode: 'CE 215', status: 'IN_PROGRESS', ects: 7 }),
      course({ id: 22, semester: 3, courseCode: 'HIST 100', status: 'IN_PROGRESS', ects: 2 }),
    ]);
    // Toplam 18 + 6 + 7 + 7 + 2 = 40 AKTS; 7 AKTS'lik derste bir harf: 0,5 × 7 / 40 ≈ 0,09
    expect(heavyCourses(p).map((c) => [c.courseCode, c.ects, c.perLetter])).toEqual([
      ['CE 215', 7, 0.09],
      ['CE 221', 7, 0.09],
      ['SE 116', 6, 0.08],
    ]);
  });

  it('alınan ders yoksa boş', () => {
    expect(heavyCourses(plan(samplePlan.courses.filter((c) => c.status !== 'IN_PROGRESS')))).toEqual([]);
  });
});

describe('simülasyona aktarılan satırlar', () => {
  it('saklanır, okunur ve silinir', () => {
    expect(pendingSimulation()).toBeNull();
    setPendingSimulation([{ courseCode: 'PHYS 102', ects: 6, grade: 'CC' }]);
    expect(pendingSimulation()).toEqual([{ courseCode: 'PHYS 102', ects: 6, grade: 'CC' }]);
    clearPendingSimulation();
    expect(pendingSimulation()).toBeNull();
  });
});
