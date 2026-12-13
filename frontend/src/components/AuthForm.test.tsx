import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api';
import * as passkey from '../passkey';
import { AuthForm } from './AuthForm';

describe('AuthForm', () => {
  it('giriş bilgilerini gönderir', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AuthForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('E-posta'), 'ali@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'sifre12345');
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }));

    expect(onSubmit).toHaveBeenCalledWith('login', 'ali@std.ieu.edu.tr', 'sifre12345', true);
  });

  it('"Beni hatırla" varsayılan işaretlidir; kaldırılınca false gönderir', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AuthForm onSubmit={onSubmit} />);
    const box = screen.getByRole('checkbox', { name: 'Beni hatırla' });
    expect(box).toBeChecked();

    await userEvent.click(box);
    await userEvent.type(screen.getByLabelText('E-posta'), 'ali@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'sifre12345');
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }));

    expect(onSubmit).toHaveBeenCalledWith('login', 'ali@std.ieu.edu.tr', 'sifre12345', false);
  });

  it('passkey düğmesi yalnızca destekleyen tarayıcıda görünür ve "Beni hatırla" seçimini iletir', async () => {
    const onPasskey = vi.fn().mockResolvedValue(undefined);
    const support = vi.spyOn(passkey, 'passkeysSupported').mockReturnValue(false);
    const { unmount } = render(<AuthForm onSubmit={vi.fn()} onPasskey={onPasskey} />);
    expect(screen.queryByRole('button', { name: /Passkey ile giriş yap/ })).not.toBeInTheDocument();
    unmount();

    support.mockReturnValue(true);
    render(<AuthForm onSubmit={vi.fn()} onPasskey={onPasskey} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Beni hatırla' }));
    await userEvent.click(screen.getByRole('button', { name: /Passkey ile giriş yap/ }));
    expect(onPasskey).toHaveBeenCalledWith(false);
    support.mockRestore();
  });

  it('kayıt sekmesinde "register" modunu kullanır', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AuthForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('tab', { name: 'Kayıt ol' }));
    await userEvent.type(screen.getByLabelText('E-posta'), 'ayse@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'sifre12345');
    await userEvent.click(screen.getByRole('button', { name: 'Hesap oluştur' }));

    expect(onSubmit).toHaveBeenCalledWith('register', 'ayse@std.ieu.edu.tr', 'sifre12345', true);
  });

  it('sunucu hatasını gösterir', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError('E-posta veya şifre hatalı', 401));
    render(<AuthForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('E-posta'), 'ali@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'yanlis');
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-posta veya şifre hatalı');
  });

  it('kayıtta şifre gücünü gösterir; kurallar sağlanmadan gönderilemez', async () => {
    render(<AuthForm onSubmit={vi.fn()} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Kayıt ol' }));
    const submit = screen.getByRole('button', { name: 'Hesap oluştur' });

    await userEvent.type(screen.getByLabelText('Şifre'), 'sadeceharf');
    expect(screen.getByText('Şifre gücü:', { exact: false }).parentElement).toHaveTextContent('Zayıf');
    expect(screen.getByText(/En az bir rakam/)).toHaveTextContent('(eksik)');
    expect(submit).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Şifre'), '-2025-X');
    expect(screen.getByText('Şifre gücü:', { exact: false }).parentElement).toHaveTextContent('Güçlü');
    expect(submit).toBeEnabled();
  });

  it('girişte şifre gücü gösterilmez', () => {
    render(<AuthForm onSubmit={vi.fn()} />);
    expect(screen.queryByTestId('password-strength')).not.toBeInTheDocument();
  });
});
