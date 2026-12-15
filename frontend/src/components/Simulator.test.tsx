import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { guestScenarios } from '../scenarios';
import { planCourse } from '../test-fixtures';
import type { Plan, SimulationResult } from '../types';
import { Simulator } from './Simulator';

const plan: Plan = {
  departmentCode: 'se',
  departmentName: 'SE',
  curriculumCode: '2025',
  curriculumLabel: '2025',
  startYear: 2024,
  courses: [
    planCourse({ id: 1, semester: 1, courseCode: 'MATH 153', status: 'TAKEN', grade: 'FF' }),
    planCourse({ id: 2, semester: 3, courseCode: 'SE 201', status: 'IN_PROGRESS' }),
    planCourse({ id: 3, semester: 4, courseCode: 'SE 211', status: 'NOT_TAKEN' }),
  ],
};

const result: SimulationResult = {
  currentGpa: 0,
  currentEcts: 6,
  simulatedGpa: 3.1,
  simulatedEcts: 18,
  difference: 3.1,
  terms: [
    { semester: 3, termGpa: 3.5, termEcts: 6, cumulativeGpa: 1.75 },
    { semester: 4, termGpa: 3, termEcts: 6, cumulativeGpa: 3.1 },
  ],
};

beforeEach(() => sessionStorage.clear());

describe('Simulator', () => {
  it('dönem kartlarını kurar, notları sunucuya gönderir ve özeti gösterir', async () => {
    const onSimulate = vi.fn().mockResolvedValue(result);
    render(<Simulator plan={plan} catalog={[]} onSimulate={onSimulate} />);

    expect(screen.getByRole('region', { name: '2025 Güz' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '2026 Bahar' })).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText('SE 201 notu'), 'AA');
    await waitFor(() =>
      expect(onSimulate).toHaveBeenLastCalledWith([
        { semester: 3, courses: [{ courseCode: 'SE 201', ects: 6, grade: 'AA' }] },
        { semester: 4, courses: [{ courseCode: 'SE 211', ects: 6, grade: null }] },
      ]),
    );
    expect(await screen.findByRole('status', { name: '' })).toHaveTextContent('3,10');
    expect(screen.getByText(/Yüksek onur|Onur \(3,00\)/)).toBeInTheDocument();
  });

  it('sayfadan çıkıp dönünce seçilen notları oturum boyunca korur', async () => {
    const onSimulate = vi.fn().mockResolvedValue(result);
    const first = render(<Simulator plan={plan} catalog={[]} onSimulate={onSimulate} />);
    await userEvent.selectOptions(screen.getByLabelText('SE 201 notu'), 'AA');
    first.unmount();

    render(<Simulator plan={plan} catalog={[]} onSimulate={onSimulate} />);
    expect(screen.getByLabelText('SE 201 notu')).toHaveValue('AA');
  });

  it('boş notları dönem bazında ve toplu doldurur', async () => {
    const onSimulate = vi.fn().mockResolvedValue(result);
    render(<Simulator plan={plan} catalog={[]} onSimulate={onSimulate} />);

    await userEvent.click(screen.getByRole('button', { name: '2026 Bahar boş notlarını BA yap' }));
    expect(screen.getByLabelText('SE 211 notu')).toHaveValue('BA');
    expect(screen.getByLabelText('SE 201 notu')).toHaveValue('');
    await userEvent.click(screen.getByRole('button', { name: 'Bütün boş notları AA yap' }));
    expect(screen.getByLabelText('SE 201 notu')).toHaveValue('AA');
    expect(screen.getByLabelText('SE 211 notu')).toHaveValue('BA');
  });

  it('dersi başka döneme taşır ve tekrar al ile ekler', async () => {
    const onSimulate = vi.fn().mockResolvedValue(result);
    render(<Simulator plan={plan} catalog={[]} onSimulate={onSimulate} />);

    await userEvent.selectOptions(screen.getByLabelText('SE 211 dönemini değiştir'), '3');
    expect(screen.getByRole('region', { name: '2025 Güz' })).toHaveTextContent('SE 211');

    await userEvent.selectOptions(screen.getByLabelText('2025 Güz dönemine tekrar al'), 'MATH 153');
    expect(screen.getByRole('region', { name: '2025 Güz' })).toHaveTextContent('MATH 153');
    expect(screen.getByRole('region', { name: '2025 Güz' })).toHaveTextContent('tekrar');
  });

  it('senaryoyu adıyla kaydeder, yükler ve siler', async () => {
    const onSimulate = vi.fn().mockResolvedValue(result);
    render(<Simulator plan={plan} catalog={[]} onSimulate={onSimulate} store={guestScenarios} />);

    await userEvent.click(screen.getByRole('button', { name: 'Bütün boş notları BB yap' }));
    await userEvent.type(screen.getByLabelText('Senaryo adı'), 'Iyimser');
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(await screen.findByText('"Iyimser" kaydedildi')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Senaryoyu sıfırla' }));
    expect(screen.getByLabelText('SE 201 notu')).toHaveValue('');
    await userEvent.selectOptions(screen.getByLabelText('Kayıtlı senaryolar'), 'Iyimser');
    expect(screen.getByLabelText('SE 201 notu')).toHaveValue('BB');

    await userEvent.click(screen.getByRole('button', { name: 'Sil' }));
    await waitFor(() => expect(screen.queryByLabelText('Kayıtlı senaryolar')).not.toBeInTheDocument());
  });

  it('öneri kartından gelen satırlar notları doldurur', async () => {
    const onSimulate = vi.fn().mockResolvedValue(result);
    render(<Simulator plan={plan} catalog={[]} onSimulate={onSimulate} initialRows={[{ courseCode: 'SE 201', ects: 6, grade: 'BA' }]} />);
    expect(screen.getByLabelText('SE 201 notu')).toHaveValue('BA');
  });
});
