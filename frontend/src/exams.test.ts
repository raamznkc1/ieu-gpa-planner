import { describe, expect, it } from 'vitest';
import { countdownLabel, daysBetween, istanbulNow, matchComponent, needsScore, splitExams, termEnd, type Exam } from './exams';
import { component, DEFAULT_TABLE, emptySetup } from './gradeCalc';

const exam = (id: number, date: string, time: string | null = null): Exam => ({
  id,
  courseId: 1,
  courseCode: 'SE 302',
  courseName: 'x',
  type: 'FINAL',
  date,
  time,
  location: null,
  note: null,
});

describe('sınav takvimi', () => {
  it('saati İstanbul’a göre alır', () => {
    expect(istanbulNow(new Date('2026-12-13T22:30:00Z'))).toEqual({ date: '2026-12-14', time: '01:30' });
  });

  it('yaklaşanları yakından uzağa, geçmişleri yeniden eskiye sıralar', () => {
    const now = { date: '2026-12-14', time: '12:00' };
    const { upcoming, past } = splitExams(
      [exam(1, '2027-01-08'), exam(2, '2026-12-14', '13:00'), exam(3, '2026-12-14', '10:00'), exam(4, '2026-11-01'), exam(5, '2026-12-14')],
      now,
    );
    expect(upcoming.map((e) => e.id)).toEqual([2, 5, 1]);
    expect(past.map((e) => e.id)).toEqual([3, 4]);
  });

  it('gün sayar ve dönem sonunu bulur', () => {
    expect(daysBetween('2026-12-30', '2027-01-03')).toBe(4);
    expect(countdownLabel(0)).toBe('Bugün');
    expect(countdownLabel(4)).toBe('4 gün kaldı');
    expect(termEnd('2026-12-14')).toBe('2027-01-08');
    expect(termEnd('2027-03-01')).toBe('2027-06-05');
  });

  it('sınavı aynı türdeki hesaplayıcı bileşeniyle eşleştirir', () => {
    const setup = {
      ...emptySetup(DEFAULT_TABLE),
      components: [component('MIDTERM', 'Vize 1', 30), component('MIDTERM', 'Vize 2', 30), component('FINAL', 'Final', 40)],
    };
    expect(matchComponent('MIDTERM2', setup)?.name).toBe('Vize 2');
    expect(matchComponent('FINAL', setup)?.name).toBe('Final');
    expect(matchComponent('QUIZ', setup)).toBeNull();
    expect(needsScore(setup.components[0])).toBe(true);
    expect(needsScore({ ...setup.components[0], score: 70 })).toBe(false);
  });
});
