import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { planCourse } from '../test-fixtures';
import { SemesterSection } from './SemesterSection';

function renderSection(termGpa: number | null) {
  render(
    <SemesterSection termCount={8}
      semester={3}
      courses={[
        planCourse({ id: 1, semester: 3, courseCode: 'CE 221', ects: 6, status: 'TAKEN', grade: 'BA' }),
        planCourse({ id: 2, semester: 3, courseCode: 'MATH 250', ects: 5 }),
      ]}
      gpa={{ semester: 3, label: '3. Dönem', termGpa, termEcts: 6, cumulativeGpa: termGpa }}
      onUpdate={vi.fn()}
      onDelete={vi.fn()}
      onRetake={vi.fn()}
    />,
  );
}

describe('SemesterSection', () => {
  it('başlıkta dönem, AKTS ve renkli DNO rozeti', () => {
    renderSection(3.5);
    expect(screen.getByRole('button', { name: /3\. Dönem · 2\. yıl Güz/ })).toBeInTheDocument();
    expect(screen.getByText('11 AKTS · 1/2 ders alındı')).toBeInTheDocument();
    expect(screen.getByTitle('Dönem not ortalaması')).toHaveTextContent('DNO 3,50');
    expect(screen.getByTitle('Dönem not ortalaması').className).toContain('emerald');
  });

  it('not rozeti notun rengini alır', () => {
    renderSection(3.5);
    expect(screen.getByLabelText('CE 221 notu')).toHaveAttribute('data-tone', 'green');
  });

  it('dönem kapatılıp açılabilir', async () => {
    renderSection(null);
    const toggle = screen.getByRole('button', { name: /3\. Dönem/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById(toggle.getAttribute('aria-controls')!)).toHaveAttribute('inert');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('SemesterSection: taşma', () => {
  it('geçiş olayı gelmese de açıldıktan sonra gövde overflow-hidden kalmaz', async () => {
    renderSection(null);
    const toggle = screen.getByRole('button', { name: /3\. Dönem/ });
    await userEvent.click(toggle);
    await userEvent.click(toggle);
    const body = document.getElementById(toggle.getAttribute('aria-controls')!)!.firstElementChild!;
    expect(body).toHaveClass('overflow-hidden');
    await waitFor(() => expect(body).not.toHaveClass('overflow-hidden'), { timeout: 1500 });
  });
});
