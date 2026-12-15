import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import type { ScheduleRow } from '../examSchedule';
import { AdminExamSchedule } from './AdminExamSchedule';

afterEach(() => {
  vi.restoreAllMocks();
});

const found: ScheduleRow[] = [
  { courseCode: 'SE 115', date: '2026-12-21', time: '10:00', location: 'M 201' },
  { courseCode: 'MATH 153', date: '2026-12-22', time: null, location: null },
];
const pdf = new File(['x'], 'vize.pdf', { type: 'application/pdf' });

describe('AdminExamSchedule', () => {
  it('PDF\'ten bulunan satırları gösterir, çıkarılanları atlayıp seçilen türle yükler', async () => {
    vi.spyOn(api, 'adminOfficialExams').mockResolvedValue([]);
    const upload = vi.spyOn(api, 'adminReplaceOfficialExams').mockResolvedValue([]);
    render(<AdminExamSchedule read={async () => found} />);
    await userEvent.selectOptions(screen.getByLabelText('Program türü'), 'FINAL');
    await userEvent.upload(screen.getByLabelText('PDF seç', { selector: 'input' }), pdf);

    const list = await screen.findByRole('list', { name: 'Final programı' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(list).toHaveTextContent('SE 115');
    expect(list).toHaveTextContent('Saat yok');

    await userEvent.click(screen.getByRole('button', { name: 'MATH 153 satırını çıkar' }));
    await userEvent.click(screen.getByRole('button', { name: '1 sınavı yükle' }));
    expect(upload).toHaveBeenCalledWith('FINAL', [found[0]]);
    expect(await screen.findByText('Program yüklendi.')).toBeInTheDocument();
  });

  it('PDF\'te satır bulunamazsa uyarır', async () => {
    vi.spyOn(api, 'adminOfficialExams').mockResolvedValue([]);
    render(<AdminExamSchedule read={async () => []} />);
    await userEvent.upload(screen.getByLabelText('PDF seç', { selector: 'input' }), pdf);
    expect(await screen.findByRole('alert')).toHaveTextContent('sınav satırı bulunamadı');
  });

  it('yüklenen programları sayar', async () => {
    vi.spyOn(api, 'adminOfficialExams').mockResolvedValue([
      { id: 1, type: 'MIDTERM', ...found[0] },
      { id: 2, type: 'MIDTERM', ...found[1] },
    ]);
    render(<AdminExamSchedule />);
    expect(await screen.findByText('Vize programı: 2 sınav')).toBeInTheDocument();
  });
});
