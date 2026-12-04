import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { planCourse } from '../test-fixtures';
import { SlotChooser } from './SlotChooser';

const elective = planCourse({
  id: 7,
  semester: 7,
  slotCode: 'ELEC 001',
  slotType: 'ELECTIVE',
  poolKey: 'ELECTIVE',
  courseCode: 'ELEC 001',
  courseName: 'Elective Course I',
  ects: 5,
  editable: true,
});

const options = [
  { code: 'CE 477', name: 'Data Science', ects: 5 },
  { code: 'CE 455', name: 'Deep Neural Networks', ects: 5 },
  { code: 'SE 344', name: 'Software Testing', ects: 5 },
];

const slot = { code: 'ELEC 001', name: 'Elective Course I', ects: 5 };

describe('SlotChooser', () => {
  it('havuzda arayarak asıl alınan dersi seçer', async () => {
    const onChoose = vi.fn();
    render(<SlotChooser course={elective} options={options} poolName="Elective Courses" slot={slot} onChoose={onChoose} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ders seç' }));
    const search = screen.getByRole('combobox', { name: 'ELEC 001 için ders seç' });
    expect(search).toHaveAttribute('placeholder', 'Elective Courses içinde ara');
    await userEvent.type(search, 'neural');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    await userEvent.click(screen.getByRole('option', { name: /CE 455/ }));

    expect(onChoose).toHaveBeenCalledWith({ code: 'CE 455', name: 'Deep Neural Networks', ects: 5 });
  });

  it('listede olmayan ders elle yazılabilir', async () => {
    const onChoose = vi.fn();
    render(<SlotChooser course={elective} options={options} slot={slot} onChoose={onChoose} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ders seç' }));
    await userEvent.click(screen.getByRole('button', { name: 'Listede yok, elle yaz' }));
    await userEvent.type(screen.getByLabelText('ELEC 001 yerine alınan dersin kodu'), 'MATH 380');
    await userEvent.type(screen.getByLabelText('ELEC 001 yerine alınan dersin adı'), 'Graph Theory');
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }));

    expect(onChoose).toHaveBeenCalledWith({ code: 'MATH 380', name: 'Graph Theory', ects: 5 });
  });

  it('seçim kaldırılınca müfredattaki yer tutucuya döner', async () => {
    const onChoose = vi.fn();
    render(
      <SlotChooser
        course={{ ...elective, courseCode: 'CE 477', courseName: 'Data Science' }}
        options={options}
        slot={slot}
        onChoose={onChoose}
      />,
    );
    expect(screen.getByRole('button', { name: 'Değiştir' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Seçimi kaldır' }));
    expect(onChoose).toHaveBeenCalledWith(slot);
  });
});
