import { describe, expect, it } from 'vitest';
import { planCourse } from './test-fixtures';
import { applyRows, buildTerms, fillEmpty, honorOf, moveCourse, parseTerms, retakeOptions, serializeTerms, simTermName, toRequest } from './simulation';
import type { Plan } from './types';

const plan = (courses: ReturnType<typeof planCourse>[], startYear: number | null = 2024): Plan => ({
  departmentCode: 'se',
  departmentName: 'SE',
  curriculumCode: '2025',
  curriculumLabel: '2025',
  startYear,
  courses,
});

const sample = plan([
  planCourse({ id: 1, semester: 1, courseCode: 'MATH 153', status: 'TAKEN', grade: 'FF' }),
  planCourse({ id: 2, semester: 3, courseCode: 'SE 201', status: 'IN_PROGRESS' }),
  planCourse({ id: 3, semester: 3, courseCode: 'SE 202', status: 'IN_PROGRESS' }),
  planCourse({ id: 4, semester: 2, courseCode: 'PHYS 102', status: 'NOT_TAKEN' }),
  planCourse({ id: 5, semester: 4, courseCode: 'SE 211', status: 'NOT_TAKEN' }),
  planCourse({ id: 6, semester: 5, courseCode: 'SE 390', status: 'NOT_TAKEN', graded: false }),
]);

describe('buildTerms', () => {
  it('bu dönemi ve sonraki dönemleri kurar; geride kalan ders ilk karta girer', () => {
    const terms = buildTerms(sample);
    expect(terms.map((t) => t.semester)).toEqual([3, 4, 5]);
    expect(terms[0].courses.map((c) => c.courseCode)).toEqual(['SE 201', 'SE 202', 'PHYS 102']);
    expect(terms[0].courses.every((c) => c.grade == null)).toBe(true);
    expect(terms[2].courses[0].graded).toBe(false);
  });
});

describe('toRequest ve doldurma', () => {
  it('stajı istekten çıkarır, boş notları doldurur', () => {
    const filled = fillEmpty(buildTerms(sample), 'BB');
    const req = toRequest(filled);
    expect(req[0].courses.every((c) => c.grade === 'BB')).toBe(true);
    expect(req[2].courses).toEqual([]);
  });

  it('yalnızca verilen dönemi doldurur', () => {
    const filled = fillEmpty(buildTerms(sample), 'AA', 4);
    expect(filled[0].courses[0].grade).toBeNull();
    expect(filled[1].courses[0].grade).toBe('AA');
  });
});

describe('taşıma, kayıt, bekleyen satırlar', () => {
  it('dersi başka döneme taşır', () => {
    const moved = moveCourse(buildTerms(sample), 'p5', 3);
    expect(moved[0].courses.map((c) => c.courseCode)).toContain('SE 211');
    expect(moved[1].courses).toEqual([]);
  });

  it('senaryo metni gidiş dönüş yapar, bozuk metin null olur', () => {
    const terms = buildTerms(sample);
    expect(parseTerms(serializeTerms(terms))).toEqual(terms);
    expect(parseTerms('bozuk')).toBeNull();
  });

  it('bekleyen satır kartta varsa notunu doldurur, yoksa tekrar olarak ekler', () => {
    const terms = applyRows(
      buildTerms(sample),
      [
        { courseCode: 'SE 201', ects: 6, grade: 'AA' },
        { courseCode: 'MATH 153', ects: 6, grade: 'CC' },
      ],
      sample,
    );
    expect(terms[0].courses.find((c) => c.courseCode === 'SE 201')?.grade).toBe('AA');
    const retake = terms[0].courses.find((c) => c.courseCode === 'MATH 153');
    expect(retake).toMatchObject({ grade: 'CC', retake: true });
  });

  it('tekrar alınabilecek notlu dersleri listeler', () => {
    expect(retakeOptions(sample).map((c) => c.courseCode)).toEqual(['MATH 153']);
  });
});

describe('adlar ve onur', () => {
  it('dönem adı başlangıç yılına göre', () => {
    expect(simTermName(5, 2025)).toBe('2027 Güz');
    expect(simTermName(6, 2025)).toBe('2028 Bahar');
    expect(simTermName(5, null)).toBe('5. dönem');
  });

  it('onur sınırları', () => {
    expect([honorOf(2.99), honorOf(3), honorOf(3.5), honorOf(null)]).toEqual(['none', 'honor', 'high', null]);
  });
});
