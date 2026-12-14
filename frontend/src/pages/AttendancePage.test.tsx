import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import { isoDate, type AttendanceCourse } from '../attendance';
import { mockSignedIn } from '../test/fixtures';

const course: AttendanceCourse = {
  courseId: 7,
  courseCode: 'SE 115',
  courseName: 'Programming',
  ects: 6,
  settings: { theoryHours: 3, practiceHours: 0, weeks: 14, theoryLimit: 70, practiceLimit: 80, theoryAllowance: null, practiceAllowance: null, schedule: [] },
  theory: {
    totalHours: 42,
    allowedHours: 12.6,
    usedHours: 3,
    remainingHours: 9.6,
    status: 'RAHAT',
  },
  practice: null,
  status: 'RAHAT',
  absences: [{ id: 1, date: '2026-10-05', hours: 3, kind: 'THEORY' }],
};

beforeEach(() => {
  // Sabit an (yalnız Date sahte): "bugün" test sürerken gün değiştirmesin
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 14, 12, 0));
  window.history.replaceState(null, '', '/devamsizlik');
  mockSignedIn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('Devamsızlık', () => {
  it('son hakta NA uyarısını simülasyon sonucuyla gösterir', async () => {
    vi.mocked(api.attendance).mockResolvedValue({ courses: [{ ...course, status: 'SON_HAK' }] });
    const simulate = vi.spyOn(api, 'simulate').mockResolvedValue({
      currentGpa: 3.1,
      currentEcts: 30,
      simulatedGpa: 2.6,
      simulatedEcts: 36,
      difference: -0.5,
    });
    render(<App />);
    expect(await screen.findByText(/GNO'n 3,10 → 2,60 olur/)).toHaveTextContent('Sınırı aşarsan NA alırsın');
    expect(simulate).toHaveBeenCalledWith([{ courseCode: 'SE 115', ects: 6, grade: 'NA' }]);
  });

  it('Tüm kayıtlar sekmesinde kayıtları en yeni üstte listeler, süzer ve düzenler', async () => {
    const other = { ...course, courseId: 8, courseCode: 'MATH 154', absences: [{ id: 2, date: '2026-11-09', hours: 1, kind: 'THEORY' as const }] };
    vi.mocked(api.attendance).mockResolvedValue({ courses: [course, other] });
    const update = vi.spyOn(api, 'updateAbsence').mockResolvedValue(course.absences[0]);
    render(<App />);
    await userEvent.click(await screen.findByRole('tab', { name: 'Tüm kayıtlar' }));
    const list = screen.getByRole('region', { name: 'Tüm kayıtlar' });
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('MATH 154 · 9 Kas Pzt · 1 saat · teorik');
    await userEvent.selectOptions(within(list).getByRole('combobox', { name: 'Ders' }), '7');
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    await userEvent.click(within(list).getByRole('button', { name: /kaydını düzenle/ }));
    const hours = within(list).getByRole('spinbutton', { name: 'Ders saati' });
    await userEvent.clear(hours);
    await userEvent.type(hours, '2');
    await userEvent.click(within(list).getByRole('button', { name: 'Kaydet' }));
    expect(update).toHaveBeenCalledWith(1, { date: '2026-10-05', hours: 2, kind: 'THEORY' });
  });

  it('ayarı olmayan derste haftalık saati sorar ve kaydeder', async () => {
    vi.mocked(api.attendance).mockResolvedValue({
      courses: [{ ...course, settings: null, theory: null, status: null, absences: [] }],
    });
    const save = vi.spyOn(api, 'saveAttendanceSettings').mockResolvedValue(course.settings!);
    render(<App />);
    const form = await screen.findByRole('form', { name: 'SE 115 devam ayarları' });
    await userEvent.click(within(form).getByRole('button', { name: 'Gün ekle' }));
    await userEvent.click(within(form).getByText('Hafta sayısı ve devam sınırı'));
    await userEvent.click(within(form).getByRole('checkbox', { name: 'Devamsızlık hakkımı kendim gireceğim' }));
    await userEvent.type(within(form).getByRole('spinbutton', { name: 'Teorik hak (saat)' }), '13');
    await userEvent.click(within(form).getByRole('button', { name: 'Kaydet' }));
    expect(save).toHaveBeenCalledWith(7, {
      theoryHours: 3,
      practiceHours: 0,
      weeks: 14,
      theoryLimit: 70,
      practiceLimit: 80,
      theoryAllowance: 13,
      practiceAllowance: null,
      schedule: [{ day: 'MONDAY', start: '09:00', hours: 2, kind: 'THEORY' }],
    });
  });

  it('kalan ders sayısını gösterir; Gitmedim ekler, kayıt silinir', async () => {
    vi.mocked(api.attendance).mockResolvedValue({ courses: [course] });
    const add = vi.spyOn(api, 'addAbsence').mockResolvedValue(course.absences[0]);
    const remove = vi.spyOn(api, 'deleteAbsence').mockResolvedValue();
    render(<App />);
    const card = await screen.findByRole('region', { name: 'SE 115' });
    const table = screen.getByRole('region', { name: 'Ders ders devamsızlık' });
    expect(within(table).getByRole('rowheader', { name: /SE 115/ }).closest('tr')).toHaveTextContent('3 / 12,6');
    expect(within(card).getByRole('img', { name: 'Teorik: 9,6 saat kaldı' })).toBeInTheDocument();
    expect(card).toHaveTextContent('Toplam hakkın 12,6 saat · 3 saat kullandın · 9,6 saat kaldı');
    expect(within(card).getByText('Rahat')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Gitmedim' }));
    await userEvent.click(within(card).getByRole('button', { name: 'Tamamı (3 saat)' }));
    expect(add).toHaveBeenCalledWith(7, { date: isoDate(new Date()), kind: 'THEORY', hours: 3 });
    await userEvent.click(within(card).getByText('Kayıtlar (1)'));
    expect(card).toHaveTextContent('5 Eki Pzt · 3 saat · teorik');
    await userEvent.click(within(card).getByRole('button', { name: /kaydını sil/ }));
    expect(remove).toHaveBeenCalledWith(1);
  });
});
