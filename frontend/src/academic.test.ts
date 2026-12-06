import { describe, expect, it } from 'vitest';
import { calendarTermLabel, curriculumRowStates, estimateGraduation, gpaTrend, inProgress, termCards } from './academic';
import { course, samplePlan, sampleSummary } from './test/fixtures';
import { semesterTermLabel, type GpaSummary, type Plan } from './types';

const summary = (completedEcts: number, terms: GpaSummary['terms'] = sampleSummary.terms): GpaSummary => ({
  ...sampleSummary,
  completedEcts,
  terms,
});

describe('gpaTrend', () => {
  it('önceki dönem sonuna göre GNO değişimini ve son notlu dönemi verir', () => {
    const trend = gpaTrend(sampleSummary);
    expect(trend.previousGpa).toBe(3.5);
    expect(trend.delta).toBe(-0.33);
    expect(trend.latest?.semester).toBe(2);
  });

  it('tek notlu dönemde değişim yoktur; özet yoksa hiçbir şey yoktur', () => {
    const one = { ...sampleSummary, terms: sampleSummary.terms.slice(0, 1), cumulativeGpa: 3.5 };
    expect(gpaTrend(one)).toEqual({ previousGpa: null, delta: null, latest: one.terms[0] });
    expect(gpaTrend(null)).toEqual({ previousGpa: null, delta: null, latest: null });
  });
});

describe('termCards', () => {
  it('notlu ve devam eden dönemleri yıl etiketiyle sıralar, en iyi dönemi işaretler', () => {
    const cards = termCards(samplePlan, sampleSummary);
    expect(cards).toEqual([
      { semester: 1, termLabel: '2023-24 Güz', gpa: 3.5, ects: 12, ongoing: false, best: true },
      { semester: 2, termLabel: '2023-24 Bahar', gpa: 2.5, ects: 6, ongoing: false, best: false },
    ]);
  });

  it('notu olmayan, "Alıyorum" dersli dönem devam ediyor sayılır', () => {
    const plan: Plan = {
      ...samplePlan,
      startYear: null,
      courses: [...samplePlan.courses, course({ id: 9, semester: 3, courseCode: 'CE 215', status: 'IN_PROGRESS', ects: 6 })],
    };
    const third = termCards(plan, sampleSummary).at(-1)!;
    expect(third).toEqual({ semester: 3, termLabel: null, gpa: null, ects: 6 + 0, ongoing: true, best: false });
  });

  it('tek notlu dönemde ya da eşit en iyilerde rozet yok', () => {
    const tie = summary(18, [
      { semester: 1, label: '1. Dönem', termGpa: 3, termEcts: 6, cumulativeGpa: 3 },
      { semester: 2, label: '2. Dönem', termGpa: 3, termEcts: 6, cumulativeGpa: 3 },
    ]);
    expect(termCards(samplePlan, tie).some((c) => c.best)).toBe(false);
  });
});

describe('akademik dönem etiketleri', () => {
  it('plan dönemini akademik ve takvim dönemine çevirir', () => {
    expect(semesterTermLabel(1, 2023)).toBe('2023-24 Güz');
    expect(semesterTermLabel(4, 2023)).toBe('2024-25 Bahar');
    expect(semesterTermLabel(1, 1999)).toBe('1999-00 Güz');
    expect(semesterTermLabel(1, null)).toBeNull();
    expect(calendarTermLabel(1, 2023)).toBe('2023 Güz');
    expect(calendarTermLabel(8, 2023)).toBe('2027 Bahar');
    expect(calendarTermLabel(8, null)).toBeNull();
  });
});

describe('estimateGraduation', () => {
  it('bu dönemden sonra kalan AKTS\'yi dönem başı 30 AKTS ile böler', () => {
    // 2. dönemde 6 AKTS alınıyor; 240 − 18 − 6 = 216 → 8 dönem daha → 10. dönem
    const estimate = estimateGraduation(samplePlan, summary(18));
    expect(estimate).toEqual({ done: false, semester: 10, label: '2028 Bahar', remainingAfterCurrent: 216 });
  });

  it('160 AKTS tamam, 5. dönemde 41 AKTS alınıyor: kalan 39 AKTS iki dönem daha → 7. dönem', () => {
    const plan: Plan = {
      ...samplePlan,
      startYear: 2023,
      courses: [course({ id: 1, semester: 5, courseCode: 'CE 315', status: 'IN_PROGRESS', ects: 41 })],
    };
    const terms = [{ semester: 4, label: '4. Dönem', termGpa: 3.13, termEcts: 28, cumulativeGpa: 3.12 }];
    expect(estimateGraduation(plan, summary(160, terms))).toMatchObject({ semester: 7, label: '2026 Güz' });
  });

  it('kalan AKTS bu dönem tamamlanıyorsa mezuniyet bu dönemdir; yıl yoksa dönem numarası', () => {
    const plan: Plan = {
      ...samplePlan,
      startYear: null,
      courses: [course({ id: 1, semester: 8, courseCode: 'FENG 498', status: 'IN_PROGRESS', ects: 30 })],
    };
    expect(estimateGraduation(plan, summary(210))).toEqual({
      done: false,
      semester: 8,
      label: '8. dönem sonu',
      remainingAfterCurrent: 0,
    });
  });

  it('gereken AKTS tamamsa mezuniyet tamamlandı', () => {
    expect(estimateGraduation(samplePlan, summary(240))).toMatchObject({ done: true, label: 'Tamamlandı' });
  });

  it('hiç not yokken 1. dönemden başlar', () => {
    const empty: Plan = { ...samplePlan, courses: [] };
    expect(estimateGraduation(empty, summary(0, []))).toMatchObject({ semester: 8, label: '2027 Bahar' });
  });
});

describe('inProgress', () => {
  it('alınan AKTS toplamı ve en geç dönem', () => {
    expect(inProgress(samplePlan)).toEqual({ ects: 6, semester: 2 });
    expect(inProgress({ ...samplePlan, courses: [] })).toEqual({ ects: 0, semester: null });
  });
});

describe('curriculumRowStates', () => {
  it('geçer notlu tamam, alınan devam, kalınan tekrar, hiç alınmayan eksik', () => {
    const states = curriculumRowStates(samplePlan).map((s) => [s.row.courseCode, s.state]);
    expect(states).toEqual([
      ['MATH 153', 'done'],
      ['SE 115', 'done'],
      ['MATH 154', 'done'],
      ['SE 116', 'ongoing'],
      ['CE 221', 'missing'],
    ]);
  });

  it('tekrarlar birlikte değerlendirilir: FF sonra alınıyor → devam; FF sonra CC → tamam; ekstra dersler sayılmaz', () => {
    const plan: Plan = {
      ...samplePlan,
      courses: [
        course({ id: 1, semester: 1, courseCode: 'MATH 153', status: 'TAKEN', grade: 'FF' }),
        course({ id: 2, semester: 3, courseCode: 'MATH 153', status: 'IN_PROGRESS', curriculumRow: false }),
        course({ id: 3, semester: 1, courseCode: 'SE 115', status: 'TAKEN', grade: 'FF' }),
        course({ id: 4, semester: 2, courseCode: 'SE 115', status: 'TAKEN', grade: 'CC', curriculumRow: false }),
        course({ id: 5, semester: 2, courseCode: 'CE 100', status: 'TAKEN', grade: 'W' }),
        course({ id: 6, semester: 2, courseCode: 'PHIL 101', status: 'TAKEN', grade: 'AA', curriculumRow: false }),
      ],
    };
    expect(curriculumRowStates(plan)).toEqual([
      { row: plan.courses[0], state: 'ongoing', lastGrade: 'FF', semester: 3 },
      { row: plan.courses[2], state: 'done', lastGrade: 'CC', semester: 2 },
      { row: plan.courses[4], state: 'failed', lastGrade: 'W', semester: 2 },
    ]);
  });
});
