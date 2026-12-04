import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AddCourseRow } from './AddCourseRow';

const catalog = [
  { code: 'MATH 153', name: 'Calculus I', ects: 6 },
  { code: 'SE 115', name: 'Introduction to Programming I', ects: 6 },
  { code: 'CE 477', name: 'Data Science', ects: 5 },
];

describe('AddCourseRow', () => {
  it('müfredattan arayarak ders ekler', async () => {
    const onAdd = vi.fn().mockResolvedValue(true);
    render(<AddCourseRow semester={3} catalog={catalog} onAdd={onAdd} />);

    await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }));
    await userEvent.type(screen.getByRole('combobox', { name: '3. dönem için müfredatta ara' }), 'calc');
    await userEvent.click(screen.getByRole('option', { name: /MATH 153/ }));

    expect(screen.getByLabelText('Ders kodu')).toHaveValue('MATH 153');
    expect(screen.getByLabelText('Ders adı')).toHaveValue('Calculus I');

    await userEvent.click(screen.getByRole('button', { name: 'Ekle' }));
    expect(onAdd).toHaveBeenCalledWith({
      semester: 3,
      courseCode: 'MATH 153',
      courseName: 'Calculus I',
      ects: 6,
      status: 'IN_PROGRESS',
    });
    // başarılı olunca form kapanır
    expect(screen.getByRole('button', { name: '+ Ders ekle' })).toBeInTheDocument();
  });

  it('klavyeyle de seçilebilir, kod boşluksuz da aranabilir', async () => {
    render(<AddCourseRow semester={1} catalog={catalog} onAdd={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }));
    await userEvent.type(screen.getByRole('combobox', { name: /müfredatta ara/ }), 'se115{Enter}');
    expect(screen.getByLabelText('Ders kodu')).toHaveValue('SE 115');
  });

  it('müfredatta olmayan ders elle yazılabilir', async () => {
    const onAdd = vi.fn().mockResolvedValue(true);
    render(<AddCourseRow semester={5} catalog={catalog} onAdd={onAdd} />);

    await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }));
    await userEvent.type(screen.getByLabelText('Ders kodu'), 'PHIL 101');
    await userEvent.type(screen.getByLabelText('Ders adı'), 'Felsefe');
    await userEvent.clear(screen.getByLabelText('AKTS'));
    await userEvent.type(screen.getByLabelText('AKTS'), '4');
    await userEvent.selectOptions(screen.getByLabelText('Durum'), 'Aldım');
    await userEvent.click(screen.getByRole('button', { name: 'Ekle' }));

    expect(onAdd).toHaveBeenCalledWith({
      semester: 5,
      courseCode: 'PHIL 101',
      courseName: 'Felsefe',
      ects: 4,
      status: 'TAKEN',
    });
  });

  it('eklenemezse form açık kalır', async () => {
    const onAdd = vi.fn().mockResolvedValue(false);
    render(<AddCourseRow semester={1} catalog={catalog} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole('button', { name: '+ Ders ekle' }));
    await userEvent.type(screen.getByLabelText('Ders kodu'), 'SE 115');
    await userEvent.type(screen.getByLabelText('Ders adı'), 'X');
    await userEvent.click(screen.getByRole('button', { name: 'Ekle' }));
    expect(screen.getByLabelText('Ders kodu')).toHaveValue('SE 115');
  });
});
