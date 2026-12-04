import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { planCourse as course } from '../test-fixtures';
import type { PlanCourse } from '../types';
import { CourseRow } from './CourseRow';

function renderRow(c: PlanCourse, onUpdate = vi.fn()) {
  render(
    <table>
      <tbody>
        <CourseRow course={c} onUpdate={onUpdate} />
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
});
