import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api';
import { Profile } from './Profile';

function setup(props: Partial<Parameters<typeof Profile>[0]> = {}) {
  const all = {
    email: 'ali@std.ieu.edu.tr',
    onChangePassword: vi.fn().mockResolvedValue(undefined),
    onLogout: vi.fn(),
    onLogoutAll: vi.fn().mockResolvedValue(undefined),
    onBack: vi.fn(),
    ...props,
  };
  render(<Profile {...all} />);
  return all;
}

describe('Profile', () => {
  it('e-postayı gösterir ve şifreyi değiştirir', async () => {
    const { onChangePassword } = setup();
    expect(screen.getByText('ali@std.ieu.edu.tr')).toBeInTheDocument();

    const submit = screen.getByRole('button', { name: 'Şifreyi değiştir' });
    await userEvent.type(screen.getByLabelText('Mevcut şifre'), 'eski-sifre-1');
    await userEvent.type(screen.getByLabelText('Yeni şifre'), 'sadeceharf');
    expect(submit).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Yeni şifre'), '9');
    await userEvent.click(submit);

    expect(onChangePassword).toHaveBeenCalledWith('eski-sifre-1', 'sadeceharf9');
    expect(await screen.findByRole('status')).toHaveTextContent('Şifren değişti');
    expect(screen.getByLabelText('Mevcut şifre')).toHaveValue('');
  });

  it('yanlış mevcut şifrede hatayı gösterir', async () => {
    setup({ onChangePassword: vi.fn().mockRejectedValue(new ApiError('Mevcut şifre hatalı', 400)) });
    await userEvent.type(screen.getByLabelText('Mevcut şifre'), 'yanlis-1');
    await userEvent.type(screen.getByLabelText('Yeni şifre'), 'yeni-sifre-1');
    await userEvent.click(screen.getByRole('button', { name: 'Şifreyi değiştir' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Mevcut şifre hatalı');
  });

  it('çıkış yapar; "tüm cihazlardan çık" önce onay ister', async () => {
    const { onLogout, onLogoutAll } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Çıkış yap' }));
    expect(onLogout).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Tüm cihazlardan çık' }));
    expect(onLogoutAll).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Vazgeç' }));
    await userEvent.click(screen.getByRole('button', { name: 'Tüm cihazlardan çık' }));
    await userEvent.click(screen.getByRole('button', { name: 'Evet, hepsinden çık' }));
    expect(onLogoutAll).toHaveBeenCalledTimes(1);
  });
});
