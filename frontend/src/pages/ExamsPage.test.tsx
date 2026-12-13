import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import type { Exam } from '../exams';
import { component, emptySetup } from '../gradeCalc';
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
  location: 'M 201',
  note: null,
};

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

function open(exams: Exam[]) {
  window.history.pushState(null, '', '/sinav-takvimi');
  mockSignedIn({ plan: { ...samplePlan, courses: [...samplePlan.courses, taking] } });
  vi.spyOn(api, 'exams').mockResolvedValue(exams);
  const setup = { ...emptySetup(), components: [component('FINAL', 'Final', 60)] };
  vi.spyOn(api, 'gradeCalc').mockResolvedValue({ setups: [{ courseId: 90, data: JSON.stringify(setup) }], defaultTable: null });
  vi.spyOn(api, 'calendarSubscription').mockResolvedValue({ token: null });
  render(<App />);
}

describe('Sınav Takvimi sayfası', () => {
  it('abonelik bağlantısını oluşturur', async () => {
    open([exam]);
    vi.spyOn(api, 'renewCalendarSubscription').mockResolvedValue({ token: 'gizli' });
    await userEvent.click(await screen.findByRole('button', { name: 'Abonelik bağlantısı oluştur' }));
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Abonelik bağlantısı' });
    expect(input.value).toBe(`webcal://${window.location.host}/api/calendar/gizli.ics?classes=false&lang=tr`);
  });

  it('yaklaşan ve geçmiş sınavları gösterir, yenisini ekler', async () => {
    open([exam, { ...exam, id: 2, type: 'MIDTERM', date: '2020-01-01' }]);
    const add = vi.spyOn(api, 'addExam').mockResolvedValue(exam);
    const upcoming = await screen.findByRole('list', { name: 'Yaklaşan sınavlar' });
    expect(within(upcoming).getByText('SE 302 Final')).toBeTruthy();
    expect(within(upcoming).queryByText('SE 302 Vize')).toBeNull();
    expect(screen.getByText('Geçmiş sınavlar (1)')).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: '+ Sınav ekle' }));
    const form = screen.getByRole('form', { name: 'Sınav ekle' });
    await userEvent.selectOptions(within(form).getByLabelText('Ders'), '90');
    await userEvent.selectOptions(within(form).getByLabelText('Tür'), 'FINAL');
    await userEvent.type(within(form).getByLabelText('Tarih'), '2099-02-03');
    expect(within(form).getByText('Not Hesaplayıcı’daki “Final” bileşeniyle eşleşir.')).toBeTruthy();
    await userEvent.click(within(form).getByRole('button', { name: 'Ekle' }));
    expect(add).toHaveBeenCalledWith({
      courseId: 90,
      type: 'FINAL',
      date: '2099-02-03',
      time: null,
      location: null,
      note: null,
    });
  });
});
