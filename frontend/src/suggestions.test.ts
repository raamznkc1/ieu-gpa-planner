import { afterEach, describe, expect, it } from 'vitest';
import {
  clearPendingSimulation,
  pendingSimulation,
  retakeSuggestions,
  setPendingSimulation,
  termProjection,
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

describe('termProjection', () => {
  it("bu dönemin dersleri BB ile geçilirse GNO'yu verir", () => {
    // (18 + 24 + 15 + 3 × 6) / 24 = 3,125 → 3,13
    expect(termProjection(samplePlan)).toBe(3.13);
    expect(termProjection(samplePlan, 'AA')).toBe(3.38);
  });

  it('alınan ders yoksa null', () => {
    expect(termProjection(plan(samplePlan.courses.filter((c) => c.status !== 'IN_PROGRESS')))).toBeNull();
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
