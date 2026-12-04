import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from './ThemeToggle';

afterEach(() => {
  document.documentElement.classList.remove('dark');
  localStorage.clear();
});

describe('ThemeToggle', () => {
  it('koyu moda geçer, tercihi saklar ve geri döner', async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole('button', { name: 'Koyu moda geç' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('ieu-gpa-theme')).toBe('dark');

    await userEvent.click(screen.getByRole('button', { name: 'Açık moda geç' }));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem('ieu-gpa-theme')).toBe('light');
  });
});
