import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { SemesterGpa } from '../types';
import { chartTerms, GpaChart, yDomain } from './GpaChart';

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
    // her seri 2 parça (1–2 ve 4); GNO parçalarının altı dolgulu
    expect(container.querySelectorAll('path[fill="none"]')).toHaveLength(4);
    expect(container.querySelectorAll('[data-testid="gno-area"]')).toHaveLength(2);
    // DNO kesikli
    expect(container.querySelector('path[stroke="var(--series-dno)"]')).toHaveAttribute('stroke-dasharray');
    expect(container.querySelector('path[stroke="var(--series-gno)"]')).not.toHaveAttribute('stroke-dasharray');
    expect(screen.getByText('GNO 3,00')).toBeInTheDocument();
    expect(screen.getByText('DNO 3,00')).toBeInTheDocument();
  });

  it('ok tuşlarıyla dönemler arasında gezilir', () => {
    render(<GpaChart terms={terms} />);
    const chart = screen.getByRole('img', { name: /GNO ve DNO grafiği/ });
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    const tip = screen.getByRole('status');
    expect(tip).toHaveTextContent('2. dönem');
    expect(within(tip).getByText('3,50')).toBeInTheDocument();
    fireEvent.keyDown(chart, { key: 'Escape' });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('ipucunda verilen takvim etiketi görünür', () => {
    render(<GpaChart terms={terms} termLabel={(n) => (n === 1 ? '2023-24 Güz' : null)} />);
    fireEvent.keyDown(screen.getByRole('img'), { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent('1. dönem · 2023-24 Güz');
    fireEvent.keyDown(screen.getByRole('img'), { key: 'ArrowRight' });
    expect(screen.getByRole('status')).not.toHaveTextContent('·');
  });

  it('tablo görünümü tüm değerleri içerir', () => {
    render(<GpaChart terms={terms} />);
    const rows = within(screen.getByRole('table', { hidden: true })).getAllByRole('row', { hidden: true });
    expect(rows).toHaveLength(5); // başlık + 4 dönem
  });

  it('tek seri gösterilebilir: lejant yok, yalnızca o serinin çizgisi ve etiketi var', () => {
    const { container } = render(<GpaChart terms={terms} series={['cumulativeGpa']} />);
    expect(screen.getByRole('img', { name: /Dönemlere göre GNO grafiği\. Son GNO 3,00\./ })).toBeInTheDocument();
    expect(screen.queryByText('DNO 3,00')).not.toBeInTheDocument();
    expect(container.querySelectorAll('path[stroke="var(--series-dno)"]')).toHaveLength(0);
    expect(container.querySelectorAll('path[stroke="var(--series-gno)"]').length).toBeGreaterThan(0);
  });
});

describe('yDomain', () => {
  it("4'te biter, verinin altındaki tam sayıdan başlar", () => {
    expect(yDomain([2.91, 3.24])).toEqual([2, 3, 4]);
    expect(yDomain([3.05, 3.5])).toEqual([2, 3, 4]);
    expect(yDomain([3.5, 4])).toEqual([3, 4]);
    expect(yDomain([4])).toEqual([3, 4]);
    expect(yDomain([0.8, 2])).toEqual([0, 1, 2, 3, 4]);
    expect(yDomain([0])).toEqual([0, 1, 2, 3, 4]);
  });
});
