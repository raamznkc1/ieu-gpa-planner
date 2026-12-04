import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { SemesterGpa } from '../types';
import { chartTerms, GpaChart } from './GpaChart';

const term = (semester: number, termGpa: number | null, cumulativeGpa: number | null): SemesterGpa => ({
  semester,
  label: `${semester}. Dönem`,
  termGpa,
  termEcts: termGpa == null ? 0 : 30,
  cumulativeGpa,
});

const terms = [term(1, 2.5, 2.5), term(2, 3.5, 3.0), term(3, null, null), term(4, 3.0, 3.0), term(5, null, null)];

describe('chartTerms', () => {
  it('ilk ve son notlu dönem arasını alır', () => {
    expect(chartTerms(terms).map((t) => t.semester)).toEqual([1, 2, 3, 4]);
    expect(chartTerms([term(1, null, null)])).toEqual([]);
  });
});

describe('GpaChart', () => {
  it('notlu dönem yoksa çizilmez', () => {
    const { container } = render(<GpaChart terms={[term(1, null, null)]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('notsuz dönemde çizgi kesilir; çizgi sonlarında etiket olur', () => {
    const { container } = render(<GpaChart terms={terms} />);
    // her seri 2 parça (1–2 ve 4)
    expect(container.querySelectorAll('path')).toHaveLength(4);
    expect(screen.getByText('GNO 3.00')).toBeInTheDocument();
    expect(screen.getByText('DNO 3.00')).toBeInTheDocument();
  });

  it('ok tuşlarıyla dönemler arasında gezilir', () => {
    render(<GpaChart terms={terms} />);
    const chart = screen.getByRole('img', { name: /DNO ve GNO grafiği/ });
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    const tip = screen.getByRole('status');
    expect(within(tip).getByText('2. Dönem')).toBeInTheDocument();
    expect(within(tip).getByText('3.50')).toBeInTheDocument();
    fireEvent.keyDown(chart, { key: 'Escape' });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('tablo görünümü tüm değerleri içerir', () => {
    render(<GpaChart terms={terms} />);
    const rows = within(screen.getByRole('table', { hidden: true })).getAllByRole('row', { hidden: true });
    expect(rows).toHaveLength(5); // başlık + 4 dönem
  });
});
