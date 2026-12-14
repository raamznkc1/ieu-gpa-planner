import { describe, expect, it } from 'vitest';
import { planCourse } from './test-fixtures';
import {
  courseNotes,
  curriculumCatalog,
  formatDiff,
  formatGpa,
  gpaTone,
  gradeTone,
  graduationProgress,
  groupBySemester,
} from './types';

describe('biçimlendirme', () => {
  it('GNO iki ondalıkla gösterilir, yoksa tire', () => {
    expect(formatGpa(3.5)).toBe('3,50');
    expect(formatGpa(0)).toBe('0,00');
    expect(formatGpa(null)).toBe('—');
  });

  it('fark işaretli gösterilir', () => {
    expect(formatDiff(0.12)).toBe('+0,12');
    expect(formatDiff(-0.3)).toBe('−0,30');
    expect(formatDiff(0)).toBe('±0,00');
    expect(formatDiff(null)).toBe('');
  });
});

describe('groupBySemester', () => {
  it('istenen döneme kadar hepsi, sonrası yalnızca dersi varsa listelenir', () => {
    const groups = groupBySemester([planCourse({ id: 1, semester: 1 }), planCourse({ id: 2, semester: 3 })], 8);
    expect(groups.map((g) => g.semester)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(groups[0].courses).toHaveLength(1);
    expect(groups[1].courses).toHaveLength(0);

    expect(groupBySemester([planCourse({ semester: 10 })]).map((g) => g.semester)).toHaveLength(10);
  });
});

describe('courseNotes', () => {
  it('"Almadım" duran ders başka dönemde alındıysa not düşer', () => {
    const notes = courseNotes([
      planCourse({ id: 1, semester: 4, courseCode: 'MATH 240' }),
      planCourse({ id: 2, semester: 3, courseCode: 'MATH 240', status: 'TAKEN', grade: 'BB', curriculumRow: false }),
      planCourse({ id: 3, semester: 2, courseCode: 'PHYS 102' }),
      planCourse({ id: 4, semester: 5, courseCode: 'PHYS 102', status: 'IN_PROGRESS', curriculumRow: false }),
      planCourse({ id: 5, semester: 1, courseCode: 'SE 115' }),
    ]);
    expect(notes.get(1)).toBe('3. dönemde alındı');
    expect(notes.get(3)).toBe('5. dönemde alınıyor');
    expect(notes.has(5)).toBe(false);
    expect(notes.has(2)).toBe(false);
  });

  it('sonraki dönemde tekrar alınan derse "tekrar alındı" yazar', () => {
    const notes = courseNotes([
      planCourse({ id: 1, semester: 1, courseCode: 'MATH 153', status: 'TAKEN', grade: 'FF' }),
      planCourse({ id: 2, semester: 3, courseCode: 'MATH 153', status: 'TAKEN', grade: 'FF', curriculumRow: false }),
      planCourse({ id: 3, semester: 5, courseCode: 'MATH 153', status: 'TAKEN', grade: 'CC', curriculumRow: false }),
      planCourse({ id: 4, semester: 1, courseCode: 'PHYS 100', status: 'TAKEN', grade: 'W' }),
      planCourse({ id: 5, semester: 2, courseCode: 'PHYS 100', status: 'IN_PROGRESS', curriculumRow: false }),
    ]);
    expect(notes.get(1)).toBe('5. dönemde tekrar alındı');
    expect(notes.get(2)).toBe('5. dönemde tekrar alındı');
    expect(notes.has(3)).toBe(false);
    expect(notes.get(4)).toBe('2. dönemde tekrar alınıyor');
  });
});

describe('curriculumCatalog', () => {
  it('yer tutucuları atlar, havuz derslerini ekler, koda göre tekil ve sıralı', () => {
    const catalog = curriculumCatalog({
      departmentCode: 'ce',
      departmentName: 'Bilgisayar Mühendisliği',
      curriculum: { code: '2025', label: '2025 ve sonrası girişliler', firstYear: 2025, lastYear: null, totalEcts: 240 },
      courses: [
        { semester: 1, code: 'SE 115', name: 'Programming I', ects: 6, type: 'COMPULSORY', poolKey: null },
        { semester: 7, code: 'ELEC 001', name: 'Elective Course I', ects: 5, type: 'ELECTIVE', poolKey: 'ELECTIVE' },
      ],
      pools: [
        {
          key: 'ELECTIVE',
          name: 'Elective Courses',
          courses: [
            { code: 'CE 477', name: 'Data Science', ects: 5 },
            { code: 'SE 115', name: 'Programming I', ects: 6 },
          ],
        },
      ],
    });
    expect(catalog.map((c) => c.code)).toEqual(['CE 477', 'SE 115']);
  });
});

describe('graduationProgress', () => {
  it('tamamlanan ve alınmakta olan AKTS yüzdesi, kalan AKTS', () => {
    expect(graduationProgress(60, 30, 240)).toEqual({ completedPercent: 25, inProgressPercent: 12.5, remainingEcts: 180 });
  });

  it('240 aşılırsa çubuk %100de durur, kalan 0 olur', () => {
    expect(graduationProgress(250, 10, 240)).toEqual({ completedPercent: 100, inProgressPercent: 0, remainingEcts: 0 });
    expect(graduationProgress(230, 30, 240)).toMatchObject({ inProgressPercent: 100 - (230 / 240) * 100 });
  });
});

describe('gradeTone', () => {
  it.each([
    ['AA', 'green'],
    ['BA', 'green'],
    ['BB', 'green'],
    ['CB', 'yellow'],
    ['CC', 'yellow'],
    ['DC', 'yellow'],
    ['DD', 'orange'],
    ['FD', 'red'],
    ['FF', 'red'],
    ['NA', 'red'],
    ['W', 'gray'],
    ['S', 'gray'],
    ['U', 'gray'],
    ['EX', 'gray'],
    ['I', 'gray'],
  ] as const)('%s → %s', (grade, tone) => {
    expect(gradeTone(grade)).toBe(tone);
  });
});

describe('gpaTone', () => {
  it('ortalamayı aynı renk ölçeğine çevirir', () => {
    expect(gpaTone(null)).toBe('gray');
    expect(gpaTone(3.5)).toBe('green');
    expect(gpaTone(3)).toBe('green');
    expect(gpaTone(2.99)).toBe('yellow');
    expect(gpaTone(1.5)).toBe('orange');
    expect(gpaTone(0.5)).toBe('red');
  });
});
