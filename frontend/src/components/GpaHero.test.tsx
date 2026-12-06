import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GpaHero } from './GpaHero';

describe('GpaHero', () => {
  it('GNO, AKTS sayıları ve ilerleme çubuğunu gösterir', () => {
    render(
      <GpaHero
        summary={{ cumulativeGpa: 3.25, countedEcts: 66, completedEcts: 60, requiredEcts: 240, terms: [] }}
        inProgressEcts={30}
      />,
    );
    expect(screen.getByTestId('gno')).toHaveTextContent('3,25');
    expect(screen.getByText('66 AKTS')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: 'Mezuniyete ilerleme' });
    expect(bar).toHaveAttribute('aria-valuenow', '60');
    expect(bar).toHaveAttribute('aria-valuetext', '60 / 240 AKTS, 180 AKTS kaldı');
    expect(screen.getByText('Mezuniyete 180 AKTS kaldı (%25 tamam).')).toBeInTheDocument();
  });

  it('henüz not yoksa GNO boş görünür', () => {
    render(<GpaHero summary={null} inProgressEcts={0} />);
    expect(screen.getByTestId('gno')).toHaveTextContent('—');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });
});
