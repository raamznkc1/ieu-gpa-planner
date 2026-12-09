import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CatalogCourse } from '../types';
import { CoursePicker } from './CoursePicker';

const options = Array.from({ length: 20 }, (_, i) => ({
  code: `GEEC ${100 + i}`,
  name: `Seçmeli ${i}`,
  ects: 5,
})) as CatalogCourse[];

function renderPicker(onPick = vi.fn()) {
  render(
    <div data-testid="kart" style={{ overflow: 'hidden' }}>
      <CoursePicker options={options} onPick={onPick} label="Ders ara" />
    </div>,
  );
  return onPick;
}

function placeInput(top: number) {
  vi.spyOn(screen.getByRole('combobox'), 'getBoundingClientRect').mockReturnValue({
    top,
    bottom: top + 40,
    left: 20,
    right: 320,
    width: 300,
    height: 40,
    x: 20,
    y: top,
    toJSON: () => ({}),
  });
}

afterEach(() => vi.restoreAllMocks());

describe('CoursePicker', () => {
  it('liste kartın dışına (body) çizilir; tüm sonuçlar liste içinde kaydırılır', async () => {
    renderPicker();
    placeInput(100);
    await userEvent.type(screen.getByRole('combobox'), 'geec');
    const list = screen.getByRole('listbox');
    expect(screen.getByTestId('kart')).not.toContainElement(list);
    expect(list.parentElement).toBe(document.body);
    expect(screen.getAllByRole('option')).toHaveLength(20);
    expect(list).toHaveClass('overflow-y-auto');
    expect(list.style.position).toBe('fixed');
    expect(list.style.top).toBe('144px');
    expect(parseInt(list.style.maxHeight)).toBeLessThanOrEqual(288);
  });

  it('altta yer yoksa yukarı açılır', async () => {
    renderPicker();
    placeInput(window.innerHeight - 50);
    await userEvent.type(screen.getByRole('combobox'), 'geec');
    const list = screen.getByRole('listbox');
    expect(list.style.top).toBe('');
    expect(list.style.bottom).toBe('54px');
  });

  it('klavyeyle ↑↓ Enter ile seçilir, Esc kapatır', async () => {
    const onPick = renderPicker();
    placeInput(100);
    const input = screen.getByRole('combobox');
    await userEvent.type(input, 'geec');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}');
    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[1].id);
    await userEvent.keyboard('{Enter}');
    expect(onPick).toHaveBeenCalledWith(options[1]);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    await userEvent.type(input, 'geec');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
