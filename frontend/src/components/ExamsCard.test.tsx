import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import type { Exam } from '../exams';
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

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

function open(exams: Exam[]) {
  window.history.pushState(null, '', '/');
  mockSignedIn({ plan: { ...samplePlan, courses: [...samplePlan.courses, taking] } });
  vi.spyOn(api, 'exams').mockResolvedValue(exams);
  render(<App />);
}

describe('Genel Bakış sınav kartı', () => {
  it('sınav yoksa eklemeye çağırır', async () => {
    open([]);
    expect(await screen.findByRole('link', { name: 'Sınav tarihlerini ekle' })).toBeTruthy();
  });

  it('yaklaşan sınavı gösterir', async () => {
    open([exam]);
    expect(await screen.findByText('SE 302 Final')).toBeTruthy();
  });
});
