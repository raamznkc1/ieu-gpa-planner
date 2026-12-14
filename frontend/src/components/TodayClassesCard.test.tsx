import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { isoDate, weekdayOf, type AttendanceCourse } from '../attendance';
import { TodayClassesCard } from './TodayClassesCard';

// Sabit bir pazartesi: ders günü ve devamsızlık tarihi gece yarısında kaymasın
const today = new Date(2026, 11, 14, 12, 0);
const course: AttendanceCourse = {
  courseId: 7,
  courseCode: 'SE 115',
  courseName: 'Programming',
  ects: 6,
  settings: {
    theoryHours: 3,
    practiceHours: 0,
    weeks: 14,
    theoryLimit: 70,
    practiceLimit: 80,
    theoryAllowance: null,
    practiceAllowance: null,
    schedule: [{ day: weekdayOf(today), start: '09:30:00', hours: 2, kind: 'THEORY' }],
  },
  theory: null,
  practice: null,
  status: 'RAHAT',
  absences: [],
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(today);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Bugünkü derslerin', () => {
  it('tek dokunuşla işaretler ve geri alır', async () => {
    const entry = { id: 3, date: isoDate(today), hours: 2, kind: 'THEORY' as const };
    vi.spyOn(api, 'attendance')
      .mockResolvedValueOnce({ courses: [course] })
      .mockResolvedValueOnce({ courses: [{ ...course, absences: [entry] }] })
      .mockResolvedValue({ courses: [course] });
    const add = vi.spyOn(api, 'addAbsence').mockResolvedValue(entry);
    const remove = vi.spyOn(api, 'deleteAbsence').mockResolvedValue();
    render(<TodayClassesCard />);
    await userEvent.click(await screen.findByRole('button', { name: 'SE 115 · Teorik dersine gitmedim' }));
    expect(add).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: '1 saat' }));
    expect(add).toHaveBeenCalledWith(7, { date: isoDate(today), kind: 'THEORY', hours: 1 });
    await userEvent.click(await screen.findByRole('button', { name: 'SE 115 · Teorik işaretini geri al' }));
    expect(remove).toHaveBeenCalledWith(3);
    expect(await screen.findByRole('button', { name: 'SE 115 · Teorik dersine gitmedim' })).toBeInTheDocument();
  });
});
