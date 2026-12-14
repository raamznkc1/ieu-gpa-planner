import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import { istanbulNow, type Exam } from '../exams';
import { course, mockSignedIn, samplePlan } from '../test/fixtures';

const taking = course({ id: 90, semester: 3, courseCode: 'SE 302', status: 'IN_PROGRESS', grade: null });
const exam: Exam = {
  id: 1,
  courseId: 90,
  courseCode: 'SE 302',
  courseName: taking.courseName,
  type: 'FINAL',
  date: '2099-01-08',
  time: '10:00:00',
  location: null,
  note: null,
};

// Sabit an: "bugünkü sınav geçti mi" gece yarısına ya da testin hızına bağlı kalmasın
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 14, 12, 0));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

function open(exams: Exam[], path = '/') {
  window.history.pushState(null, '', path);
  mockSignedIn({ plan: { ...samplePlan, courses: [...samplePlan.courses, taking] } });
  vi.spyOn(api, 'exams').mockResolvedValue(exams);
  render(<App />);
}

describe('Genel Bakış sınav kartı', () => {
  it('sınav yoksa eklemeye çağırır', async () => {
    open([]);
    expect(await screen.findByRole('link', { name: 'Sınav tarihlerini ekle' })).toBeTruthy();
  });

  it('Dönemlerim’de ders satırına rozet koyar', async () => {
    open([exam], '/donemler');
    expect(await screen.findByRole('link', { name: /^Final · \d+ gün kaldı$/ })).toBeTruthy();
  });

  it('yaklaşan sınavı ve geçen sınavın not hatırlatmasını gösterir', async () => {
    open([exam, { ...exam, id: 2, type: 'MIDTERM', date: istanbulNow().date, time: '00:00' }]);
    expect(await screen.findByRole('button', { name: 'SE 302 vizesinin notunu gir →' })).toBeTruthy();
    expect(screen.getByText('SE 302 Final')).toBeTruthy();
  });
});
