import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api';
import { AuthForm } from './AuthForm';

describe('AuthForm', () => {
  it('giriş bilgilerini gönderir', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AuthForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('E-posta'), 'ali@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'sifre12345');
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }));

    expect(onSubmit).toHaveBeenCalledWith('login', 'ali@std.ieu.edu.tr', 'sifre12345');
  });

  it('kayıt sekmesinde "register" modunu kullanır', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AuthForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('tab', { name: 'Kayıt ol' }));
    await userEvent.type(screen.getByLabelText('E-posta'), 'ayse@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'sifre12345');
    await userEvent.click(screen.getByRole('button', { name: 'Hesap oluştur' }));

    expect(onSubmit).toHaveBeenCalledWith('register', 'ayse@std.ieu.edu.tr', 'sifre12345');
  });

  it('sunucu hatasını gösterir', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError('E-posta veya şifre hatalı', 401));
    render(<AuthForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('E-posta'), 'ali@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'yanlis');
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-posta veya şifre hatalı');
  });
});
