import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { planCourse as course } from '../test-fixtures';
import type { PlanCourse } from '../types';
import { CourseRow } from './CourseRow';

function renderRow(
  c: PlanCourse,
  onUpdate = vi.fn(),
  extra: { onDelete?: () => void; note?: string; onRetake?: (s: number) => void } = {},
) {
  render(
    <table>
      <tbody>
        <CourseRow course={c} onUpdate={onUpdate} {...extra} />
      </tbody>
    </table>,
  );
  return onUpdate;
}

describe('CourseRow', () => {
  it('"Almadım" dersinde not seçici yoktur', () => {
    renderRow(course());
    expect(screen.getByLabelText('SE 115 durumu')).toHaveValue('NOT_TAKEN');
    expect(screen.queryByLabelText('SE 115 notu')).not.toBeInTheDocument();
  });

  it('durum değişince güncelleme gönderir', async () => {
    const onUpdate = renderRow(course());
    await userEvent.selectOptions(screen.getByLabelText('SE 115 durumu'), 'Aldım');
    expect(onUpdate).toHaveBeenCalledWith({ status: 'TAKEN', grade: null });
  });

  it('staj dersinde "Aldım" S verir ve yalnızca S/U seçilir', async () => {
    const onUpdate = renderRow(course({ graded: false }));
    await userEvent.selectOptions(screen.getByLabelText('SE 115 durumu'), 'Aldım');
    expect(onUpdate).toHaveBeenCalledWith({ status: 'TAKEN', grade: 'S' });
  });

  it('staj dersinin not seçeneklerinde harf notu yoktur', () => {
    renderRow(course({ status: 'TAKEN', grade: 'S', graded: false }));
    const options = [...screen.getByLabelText('SE 115 notu').querySelectorAll('option')].map((o) => o.value);
    expect(options).toEqual(['S', 'U']);
  });

  it('"Aldım" dersinde not girilir', async () => {
    const onUpdate = renderRow(course({ status: 'TAKEN', grade: 'BB' }));
    expect(screen.getByLabelText('SE 115 notu')).toHaveValue('BB');
    await userEvent.selectOptions(screen.getByLabelText('SE 115 notu'), 'AA');
    expect(onUpdate).toHaveBeenCalledWith({ status: 'TAKEN', grade: 'AA' });
  });

  it('seçmeli yerine seçilen dersin altında müfredat kodu görünür', () => {
    renderRow(course({ slotCode: 'ELEC 001', slotType: 'ELECTIVE', courseCode: 'CE 477', courseName: 'Data Science' }));
    expect(screen.getByText('CE 477')).toBeInTheDocument();
    expect(screen.getByText('ELEC 001')).toBeInTheDocument();
  });

  it('müfredat dersinde Sil yoktur, ekstra derste vardır', async () => {
    renderRow(course());
    expect(screen.queryByRole('button', { name: 'SE 115 sil' })).not.toBeInTheDocument();
  });

  it('ekstra ders silinebilir ve not gösterilir', async () => {
    const onDelete = vi.fn();
    renderRow(course({ curriculumRow: false, slotCode: null, slotType: null }), vi.fn(), {
      onDelete,
      note: '3. dönemde alındı',
    });
    expect(screen.getByText('3. dönemde alındı')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'SE 115 sil' }));
    expect(onDelete).toHaveBeenCalled();
  });

  it('FF notlu derste "Tekrar al" seçilen sonraki döneme ekler', async () => {
    const onRetake = vi.fn();
    renderRow(course({ semester: 2, status: 'TAKEN', grade: 'FF' }), vi.fn(), { onRetake });

    await userEvent.click(screen.getByRole('button', { name: 'Tekrar al' }));
    const select = screen.getByLabelText('SE 115 hangi dönemde tekrar alınacak');
    expect(select).toHaveValue('3');
    expect(screen.getAllByRole('option', { name: /\. dönem$/ })).toHaveLength(10); // 3–12
    await userEvent.selectOptions(select, '5');
    await userEvent.click(screen.getByRole('button', { name: 'Ekle' }));
    expect(onRetake).toHaveBeenCalledWith(5);
  });

  it.each(['DD', 'DC'] as const)('%s notlu derste not yükseltmek için "Tekrar al" çıkar', (grade) => {
    renderRow(course({ semester: 2, status: 'TAKEN', grade }), vi.fn(), { onRetake: vi.fn() });
    expect(screen.getByRole('button', { name: 'Tekrar al' })).toBeInTheDocument();
  });

  it('DC üstü geçer notta ya da zaten tekrar alınmışsa "Tekrar al" çıkmaz', () => {
    const { unmount } = render(
      <table>
        <tbody>
          <CourseRow course={course({ status: 'TAKEN', grade: 'CC' })} onUpdate={vi.fn()} onRetake={vi.fn()} />
        </tbody>
      </table>,
    );
    expect(screen.queryByRole('button', { name: 'Tekrar al' })).not.toBeInTheDocument();
    unmount();

    renderRow(course({ status: 'TAKEN', grade: 'W' }), vi.fn(), { onRetake: vi.fn(), note: '3. dönemde tekrar alındı' });
    expect(screen.queryByRole('button', { name: 'Tekrar al' })).not.toBeInTheDocument();
    expect(screen.getByText('3. dönemde tekrar alındı')).toBeInTheDocument();
  });

  it('seçmeli yerinde ders seçilince kod, ad ve AKTS güncellenir; durum ve not korunur', async () => {
    const onUpdate = vi.fn();
    const elective = course({
      slotCode: 'POOL 003',
      slotType: 'POOL',
      poolKey: 'POOL 003',
      courseCode: 'POOL 003',
      courseName: 'GED - Social Sciences A: Economics',
      ects: 4,
      editable: true,
      status: 'TAKEN',
      grade: 'BA',
    });
    render(
      <table>
        <tbody>
          <CourseRow
            course={elective}
            onUpdate={onUpdate}
            slotData={{
              pools: new Map([
                ['POOL 003', { name: 'GED - Social Sciences A: Economics', courses: [{ code: 'GEEC 201', name: 'Introduction to Business', ects: 4 }] }],
              ]),
              slots: new Map(),
            }}
          />
        </tbody>
      </table>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Ders seç' }));
    await userEvent.type(screen.getByRole('combobox', { name: 'POOL 003 için ders seç' }), 'geec');
    await userEvent.click(screen.getByRole('option', { name: /GEEC 201/ }));
    expect(onUpdate).toHaveBeenCalledWith({
      status: 'TAKEN',
      grade: 'BA',
      courseCode: 'GEEC 201',
      courseName: 'Introduction to Business',
      ects: 4,
    });
  });

  it('zorunlu derste ders seçimi yoktur', () => {
    renderRow(course());
    expect(screen.queryByRole('button', { name: 'Ders seç' })).not.toBeInTheDocument();
  });
});

describe('CourseRow S/U seçeneği', () => {
  const openMenu = () => userEvent.click(screen.getByLabelText('SE 115 ders seçenekleri'));
  const toggle = () => screen.getByRole('checkbox', { name: 'Bu ders S/U ile notlanıyor' });

  it('menüden açılır ve seçimi gönderir', async () => {
    const onUpdate = renderRow(course({ status: 'TAKEN', grade: 'BB' }));
    await openMenu();
    expect(toggle()).not.toBeChecked();
    await userEvent.click(toggle());
    expect(onUpdate).toHaveBeenCalledWith({ status: 'TAKEN', grade: 'BB', passFail: true });
  });

  it('S/U derste işaretlidir ve kapatılabilir', async () => {
    const onUpdate = renderRow(course({ status: 'TAKEN', grade: 'S', graded: false }));
    await openMenu();
    expect(toggle()).toBeChecked();
    await userEvent.click(toggle());
    expect(onUpdate).toHaveBeenCalledWith({ status: 'TAKEN', grade: 'S', passFail: false });
  });

  it('S/U sayılan stajda ipucu gösterir', () => {
    renderRow(course({ courseName: 'Internship (4 weeks)', graded: false }));
    expect(screen.getByText(/harf notluysa/)).toBeInTheDocument();
  });

  it('harf notlu işletmede mesleki eğitimde S/U ipucu gösterir, S/U yapılınca gizler', () => {
    const hint = 'Bu ders S/U ile notlanıyorsa menüden değiştirebilirsin.';
    renderRow(course({ courseName: 'Work-based Vocational Training' }));
    expect(screen.getByText(hint)).toBeInTheDocument();

    renderRow(course({ courseCode: 'X 1', courseName: 'Work-based Vocational Training', graded: false }));
    expect(screen.getAllByText(hint)).toHaveLength(1);
  });
});
