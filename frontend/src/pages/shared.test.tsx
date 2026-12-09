import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChooseStart } from './shared';

describe('Bölüm seçildikten sonra', () => {
  it('elle giriş ve transkript yükleme seçeneklerini sunar', async () => {
    const onPick = vi.fn();
    render(<ChooseStart onPick={onPick} />);
    await userEvent.click(screen.getByRole('button', { name: /Notlarımı elle gireceğim/ }));
    expect(onPick).toHaveBeenLastCalledWith('semesters');
    await userEvent.click(screen.getByRole('button', { name: /Transkript yükle/ }));
    expect(onPick).toHaveBeenLastCalledWith('transcript');
  });
});
