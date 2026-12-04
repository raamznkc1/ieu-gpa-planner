import { describe, expect, it } from 'vitest';
import { planCourse } from './test-fixtures';
import { formatDiff, formatGpa, groupBySemester } from './types';

describe('biçimlendirme', () => {
  it('GNO iki ondalıkla gösterilir, yoksa tire', () => {
    expect(formatGpa(3.5)).toBe('3.50');
    expect(formatGpa(0)).toBe('0.00');
    expect(formatGpa(null)).toBe('—');
  });

  it('fark işaretli gösterilir', () => {
    expect(formatDiff(0.12)).toBe('+0.12');
    expect(formatDiff(-0.3)).toBe('−0.30');
    expect(formatDiff(0)).toBe('±0.00');
    expect(formatDiff(null)).toBe('');
  });
});

describe('groupBySemester', () => {
  it('1–8. dönemler her zaman, ek dönemler yalnızca dersi varsa listelenir', () => {
    const groups = groupBySemester([planCourse({ id: 1, semester: 1 }), planCourse({ id: 2, semester: 3 })]);
    expect(groups.map((g) => g.semester)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(groups[0].courses).toHaveLength(1);
    expect(groups[1].courses).toHaveLength(0);

    expect(groupBySemester([planCourse({ semester: 10 })]).map((g) => g.semester)).toHaveLength(10);
  });
});
