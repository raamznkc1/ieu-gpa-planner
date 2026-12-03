import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Simulator } from './Simulator';

const result = { currentGpa: 2.35, currentEcts: 13, simulatedGpa: 3.27, simulatedEcts: 13, difference: 0.92 };

describe('Simulator', () => {
  it('girilen dersleri gönderir ve sonucu gösterir', async () => {
    const onSimulate = vi.fn().mockResolvedValue(result);
    render(<Simulator pendingCourses={[]} onSimulate={onSimulate} />);

    await userEvent.type(screen.getByLabelText('1. ders kodu'), 'MATH 153');
    await userEvent.selectOptions(screen.getByLabelText('1. ders notu'), 'AA');
    await userEvent.click(screen.getByRole('button', { name: 'Hesapla' }));

    expect(onSimulate).toHaveBeenCalledWith([{ courseCode: 'MATH 153', ects: 6, grade: 'AA' }]);
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('GNO şu olur: 3.27');
    expect(status).toHaveTextContent('+0.92');
    expect(status).toHaveTextContent('şu an 2.35');
  });

  it('notu girilmemiş dersleri tek tıkla ekler', async () => {
    const onSimulate = vi.fn().mockResolvedValue({ ...result, difference: -0.1 });
    render(
      <Simulator
        pendingCourses={[
          { courseCode: 'SE 116', ects: 7 },
          { courseCode: 'MATH 154', ects: 6 },
        ]}
        onSimulate={onSimulate}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Notu girilmemiş 2 dersimi ekle/ }));
    expect(screen.getByLabelText('1. ders kodu')).toHaveValue('SE 116');
    expect(screen.getByLabelText('2. ders kodu')).toHaveValue('MATH 154');

    await userEvent.click(screen.getByRole('button', { name: 'Hesapla' }));
    expect(onSimulate).toHaveBeenCalledWith([
      { courseCode: 'SE 116', ects: 7, grade: 'BB' },
      { courseCode: 'MATH 154', ects: 6, grade: 'BB' },
    ]);
    expect(await screen.findByRole('status')).toHaveTextContent('−0.10');
  });
});
