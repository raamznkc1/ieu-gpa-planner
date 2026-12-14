import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DepartmentSummary } from '../types';
import { PlanSetup } from './PlanSetup';

const program = (code: string, label: string) => ({ code, label, firstYear: Number(code), lastYear: null, totalEcts: 240 });
const NEW = program('2025', '2025 ve sonrası girişliler');
const MID = program('2020', '2020–2024 girişliler');
const OLD = program('2013', '2013–2019 girişliler');

const engineering = { level: 'LISANS' as const, faculty: 'Mühendislik Fakültesi', facultyEn: 'Faculty of Engineering' };
const health = { level: 'LISANS' as const, faculty: 'Sağlık Bilimleri Fakültesi', facultyEn: 'Faculty of Health Sciences' };

const departments: DepartmentSummary[] = [
  { code: 'ce', name: 'Bilgisayar Mühendisliği', nameEn: 'Computer Engineering', ...engineering, curricula: [NEW, MID, OLD] },
  { code: 'se', name: 'Yazılım Mühendisliği', nameEn: 'Software Engineering', ...engineering, curricula: [NEW, MID] },
  { code: 'physio', name: 'Fizyoterapi ve Rehabilitasyon', nameEn: 'Physiotherapy', ...health, curricula: [NEW, MID] },
  {
    code: 'ba',
    name: 'İşletme',
    nameEn: 'Business Administration',
    level: 'LISANS',
    faculty: 'İşletme Fakültesi',
    facultyEn: 'Faculty of Business',
    // En yeni yıl doğrulanamamış: ilk uygun seçenek bir sonraki
    curricula: [{ ...NEW, available: false }, MID],
  },
];

const faculty = () => screen.getByLabelText<HTMLSelectElement>('Fakülte / Yüksekokul');
const programBox = () => screen.getByRole('button', { name: /^Program / });
const curriculum = () => screen.getByLabelText<HTMLSelectElement>('Giriş yılı');
const curriculumCodes = () => [...curriculum().options].map((o) => o.value);
const submit = () => screen.getByRole('button', { name: /Planımı oluştur|Değiştir/ });

async function pick(name: RegExp) {
  await userEvent.click(programBox());
  await userEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name }));
}

function setup(props: Partial<Parameters<typeof PlanSetup>[0]> = {}) {
  const onChoose = vi.fn().mockResolvedValue(undefined);
  render(<PlanSetup departments={departments} onChoose={onChoose} {...props} />);
  return onChoose;
}

describe('PlanSetup', () => {
  afterEach(() => vi.restoreAllMocks());

  it('seçilen bölüm ve müfredat yılıyla plan oluşturur', async () => {
    const onChoose = setup();

    await pick(/Yazılım/);
    await userEvent.selectOptions(curriculum(), '2020');
    await userEvent.click(submit());

    expect(onChoose).toHaveBeenCalledWith('se', '2020');
  });

  it('liste kapalı başlar; seçince kapanır ve seçili program kutuda ve listede görünür', async () => {
    setup();

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(programBox()).toHaveTextContent('Program seç');

    await pick(/Yazılım/);

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(programBox()).toHaveTextContent('Yazılım Mühendisliği');
    await userEvent.click(programBox());
    expect(screen.getByRole('option', { name: /Yazılım/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: /Bilgisayar/ })).toHaveAttribute('aria-selected', 'false');
  });

  it('düğme yalnız fakülte, program ve müfredat geçerliyken aktiftir', async () => {
    setup();
    expect(submit()).toBeDisabled();
    expect(curriculum()).toBeDisabled();

    await userEvent.selectOptions(faculty(), 'Mühendislik Fakültesi');
    expect(submit()).toBeDisabled();

    await pick(/Bilgisayar/);
    expect(submit()).toBeEnabled();
  });

  it('fakülte değişince program ve müfredat sıfırlanır', async () => {
    setup();
    await pick(/Yazılım/);

    await userEvent.selectOptions(faculty(), 'Sağlık Bilimleri Fakültesi');

    expect(programBox()).toHaveTextContent('Program seç');
    expect(curriculumCodes()).toEqual(['']);
    expect(submit()).toBeDisabled();
    await userEvent.click(programBox());
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(1);
  });

  it('program değişince müfredat listesi yeniden dolar ve ilk uygun seçenek seçilir', async () => {
    setup();
    await pick(/Bilgisayar/);
    expect(curriculumCodes()).toEqual(['2025', '2020', '2013']);
    await userEvent.selectOptions(curriculum(), '2013');

    await pick(/Yazılım/);
    expect(curriculumCodes()).toEqual(['2025', '2020']);
    expect(curriculum()).toHaveValue('2025');

    await userEvent.selectOptions(faculty(), 'İşletme Fakültesi');
    await pick(/^İşletme/);
    expect(curriculum()).toHaveValue('2020');
  });

  it('aramayla başka fakülteden seçince fakülte de güncellenir', async () => {
    const onChoose = setup();
    await userEvent.selectOptions(faculty(), 'Mühendislik Fakültesi');
    await userEvent.click(programBox());

    await userEvent.type(screen.getByRole('combobox', { name: 'Program ara' }), 'fizyo');
    await userEvent.click(screen.getByRole('option', { name: /Fizyoterapi.*Sağlık Bilimleri/ }));

    expect(faculty()).toHaveValue('Sağlık Bilimleri Fakültesi');
    await userEvent.click(submit());
    expect(onChoose).toHaveBeenCalledWith('physio', '2025');
  });

  it('klavyeyle açılır, ok tuşlarıyla gezilir, Enter seçer, Esc kapatır', async () => {
    const onChoose = setup();
    await userEvent.selectOptions(faculty(), 'Mühendislik Fakültesi');

    programBox().focus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(programBox()).toHaveTextContent('Yazılım Mühendisliği');
    expect(programBox()).toHaveFocus();
    expect(onChoose).not.toHaveBeenCalled();

    await userEvent.keyboard('{ArrowDown}{ArrowUp}{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(programBox()).toHaveTextContent('Yazılım Mühendisliği');
    expect(programBox()).toHaveFocus();
  });

  it('dışarı tıklayınca liste kapanır', async () => {
    setup();
    await userEvent.click(programBox());
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await userEvent.click(document.body);

    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('mevcut planı değiştirmeden önce onay ister', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const onChoose = setup({ current: { departmentCode: 'ce', curriculumCode: '2025' } });
    expect(programBox()).toHaveTextContent('Bilgisayar Mühendisliği');

    await userEvent.selectOptions(curriculum(), '2020');
    await userEvent.click(submit());

    expect(confirm).toHaveBeenCalled();
    expect(onChoose).not.toHaveBeenCalled();
  });

  it('alanlı programda giriş yılı ve alan ayrı seçilir; yıl değişince alan korunur', async () => {
    const area = (code: string, label: string, name: string, nameEn: string) => ({
      ...program(code.split('-')[0], label),
      code,
      area: name,
      areaEn: nameEn,
    });
    const design: DepartmentSummary = {
      ...departments[0],
      code: 'id',
      name: 'Endüstriyel Tasarım',
      curricula: [
        area('2025-dm', '2025 ve sonrası girişliler', 'Tasarım Yönetimi', 'Design Management'),
        area('2025-pd', '2025 ve sonrası girişliler', 'Ürün Tasarımı', 'Product Design'),
        area('2020-dm', '2013–2019 girişliler', 'Tasarım Yönetimi', 'Design Management'),
        area('2020-pd', '2013–2019 girişliler', 'Ürün Tasarımı', 'Product Design'),
      ],
    };
    const onChoose = setup({ departments: [...departments, design] });
    expect(screen.queryByLabelText('Alan')).toBeNull();

    await pick(/Endüstriyel/);
    expect(curriculumCodes()).toEqual(['2025', '2020']);
    await userEvent.selectOptions(screen.getByLabelText('Alan'), 'Ürün Tasarımı');
    await userEvent.selectOptions(curriculum(), '2020');
    expect(screen.getByLabelText('Alan')).toHaveValue('2020-pd');
    expect(screen.getByLabelText('Alan')).toHaveAccessibleDescription(/3\. sınıfta yapılır/);
    await userEvent.click(submit());

    expect(onChoose).toHaveBeenCalledWith('id', '2020-pd');
  });

  it('aynı bölümde değişiklikten önce taşınacak ve ek derse dönecek dersleri özetler', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const onPreview = vi.fn().mockResolvedValue({ reset: false, carried: 3, extra: ['PD 314'] });
    const onChoose = setup({ current: { departmentCode: 'ce', curriculumCode: '2025' }, onPreview });

    await userEvent.selectOptions(curriculum(), '2020');
    await userEvent.click(submit());

    expect(onPreview).toHaveBeenCalledWith('ce', '2020');
    expect(confirm.mock.calls[0][0]).toMatch(/3 dersin durumu ve notu[\s\S]*PD 314[\s\S]*Hiçbir not silinmez/);
    expect(onChoose).toHaveBeenCalledWith('ce', '2020');
  });

  it('Tıp, Tıp Fakültesi altında açıklamasıyla "yakında" görünür ve seçilemez', async () => {
    setup();

    await userEvent.selectOptions(faculty(), 'Tıp Fakültesi');
    await userEvent.click(programBox());
    const medicine = screen.getByRole('option', { name: /Tıp · yakında.*kurul sistemi/ });
    await userEvent.click(medicine);

    expect(medicine).toHaveAttribute('aria-disabled', 'true');
    expect(programBox()).toHaveTextContent('Program seç');
    expect(submit()).toBeDisabled();
  });

  it('müfredatı yayımlanmamış ön lisans programı açıklamasıyla "yakında" görünür', async () => {
    const vocational = { ...departments[0], code: 'cp', level: 'ON_LISANS' as const, faculty: 'Meslek Yüksekokulu' };
    render(<PlanSetup departments={[...departments, vocational]} onChoose={async () => {}} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ön lisans' }));
    await userEvent.selectOptions(faculty(), 'Adalet Meslek Yüksekokulu');
    await userEvent.click(screen.getByRole('button', { name: /Program seç/ }));

    const justice = screen.getByRole('option', { name: /Adalet · yakında.*henüz resmi sitede yayımlanmadı/ });
    expect(justice).toHaveAttribute('aria-disabled', 'true');
  });

  it('arama Türkçe harfsiz de bulur, verisi olmayanlar "yakında" kalır', async () => {
    const soon: DepartmentSummary = {
      ...departments[3],
      code: 'law',
      name: 'Hukuk Işığı',
      curricula: [{ ...MID, available: false }],
    };
    setup({ departments: [...departments, soon] });

    expect(screen.getByRole('button', { name: /Ön lisans.*yakında/ })).toBeDisabled();
    await userEvent.click(programBox());
    await userEvent.type(screen.getByRole('combobox', { name: 'Program ara' }), 'isigi');

    expect(screen.getByRole('option', { name: /Hukuk Işığı · yakında/ })).toHaveAttribute('aria-disabled', 'true');
  });
});
