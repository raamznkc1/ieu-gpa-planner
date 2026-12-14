import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DepartmentSummary } from '../types';
import { PlanSetup } from './PlanSetup';

const program = (code: string, label: string) => ({ code, label, firstYear: Number(code), lastYear: null, totalEcts: 240 });

const departments: DepartmentSummary[] = [
  {
    code: 'ce',
    name: 'Bilgisayar Mühendisliği',
    nameEn: 'Computer Engineering',
    level: 'LISANS' as const, faculty: 'Mühendislik Fakültesi', facultyEn: 'Faculty of Engineering',
    curricula: [program('2025', '2025 ve sonrası'), program('2020', '2025 öncesi (2020–2024)')],
  },
  {
    code: 'se',
    name: 'Yazılım Mühendisliği',
    nameEn: 'Software Engineering',
    level: 'LISANS' as const, faculty: 'Mühendislik Fakültesi', facultyEn: 'Faculty of Engineering',
    curricula: [program('2025', '2025 ve sonrası'), program('2020', '2025 öncesi (2020–2024)')],
  },
];

describe('PlanSetup', () => {
  afterEach(() => vi.restoreAllMocks());

  it('seçilen bölüm ve müfredat yılıyla plan oluşturur', async () => {
    const onChoose = vi.fn().mockResolvedValue(undefined);
    render(<PlanSetup departments={departments} onChoose={onChoose} />);

    await userEvent.click(screen.getByRole('button', { name: 'Yazılım Mühendisliği' }));
    await userEvent.selectOptions(screen.getByLabelText('Müfredat (giriş yılı)'), '2020');
    await userEvent.click(screen.getByRole('button', { name: 'Planımı oluştur' }));

    expect(onChoose).toHaveBeenCalledWith('se', '2020');
  });

  it('düğme yalnız program ve müfredat seçilince aktif olur; fakülte değişince sıfırlanır', async () => {
    render(<PlanSetup departments={departments} onChoose={vi.fn()} />);
    const submit = screen.getByRole('button', { name: 'Planımı oluştur' });
    const curriculum = screen.getByLabelText('Müfredat (giriş yılı)');
    expect(submit).toBeDisabled();
    expect(curriculum).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Yazılım Mühendisliği' }));
    expect(submit).toBeEnabled();
    expect(curriculum).toHaveValue('2025');

    await userEvent.selectOptions(screen.getByLabelText('Fakülte / Yüksekokul'), 'Tıp Fakültesi');
    expect(submit).toBeDisabled();
    expect(curriculum).toHaveValue('');
  });

  it('mevcut planı değiştirmeden önce onay ister', async () => {
    const onChoose = vi.fn().mockResolvedValue(undefined);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(
      <PlanSetup departments={departments} current={{ departmentCode: 'ce', curriculumCode: '2025' }} onChoose={onChoose} />,
    );

    await userEvent.selectOptions(screen.getByLabelText('Müfredat (giriş yılı)'), '2020');
    await userEvent.click(screen.getByRole('button', { name: 'Değiştir' }));

    expect(confirm).toHaveBeenCalled();
    expect(onChoose).not.toHaveBeenCalled();
  });

  it('Tıp, Tıp Fakültesi altında açıklamasıyla "yakında" görünür ve seçilemez', async () => {
    render(<PlanSetup departments={departments} onChoose={vi.fn()} />);

    await userEvent.selectOptions(screen.getByLabelText('Fakülte / Yüksekokul'), 'Tıp Fakültesi');

    expect(screen.getByRole('button', { name: /Tıp · yakında.*kurul sistemi/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Planımı oluştur' })).toBeDisabled();
  });

  it('arama tüm fakültelerde Türkçe harfsiz de bulur, verisi olmayanlar "yakında" kalır', async () => {
    const soon: DepartmentSummary = {
      code: 'law',
      name: 'İşletme',
      nameEn: 'Business Administration',
      level: 'LISANS',
      faculty: 'İşletme Fakültesi',
      facultyEn: 'Faculty of Business',
      curricula: [{ ...program('2020', '2020 ve sonrası'), available: false }],
    };
    render(<PlanSetup departments={[...departments, soon]} onChoose={vi.fn()} />);

    expect(screen.getByRole('button', { name: /Ön lisans.*yakında/ })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Program ara'), 'isletme');
    expect(screen.getByRole('button', { name: /İşletme.*yakında/ })).toBeDisabled();
  });
});
