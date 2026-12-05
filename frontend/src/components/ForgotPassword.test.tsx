import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api';
import { ForgotPassword } from './ForgotPassword';

const SAME = 'Bu e-posta kayıtlıysa şifre sıfırlama kodu gönderildi.';

function setup(props: Partial<Parameters<typeof ForgotPassword>[0]> = {}) {
  const all = {
    onRequest: vi.fn().mockResolvedValue(SAME),
    onReset: vi.fn().mockResolvedValue(undefined),
    onBack: vi.fn(),
    ...props,
  };
  render(<ForgotPassword {...all} />);
  return all;
}

describe('ForgotPassword', () => {
  it('e-postayı gönderir, sunucunun her zaman aynı mesajını gösterir ve yeni şifre adımına geçer', async () => {
    const { onRequest, onReset } = setup({ initialEmail: 'ali@std.ieu.edu.tr' });
    expect(screen.getByLabelText('E-posta')).toHaveValue('ali@std.ieu.edu.tr');
    await userEvent.click(screen.getByRole('button', { name: 'Sıfırlama kodu gönder' }));

    expect(onRequest).toHaveBeenCalledWith('ali@std.ieu.edu.tr');
    expect(await screen.findByRole('heading', { name: 'Yeni şifre belirle' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(SAME);
    expect(screen.getByRole('button', { name: /Tekrar gönder \(\d+ sn\)/ })).toBeDisabled();

    const submit = screen.getByRole('button', { name: 'Şifreyi değiştir ve giriş yap' });
    await userEvent.type(screen.getByLabelText('Sıfırlama kodu'), '123456');
    await userEvent.type(screen.getByLabelText('Yeni şifre'), 'sadeceharf');
    expect(submit).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Yeni şifre'), '42');
    expect(screen.getByTestId('password-strength')).toBeInTheDocument();
    await userEvent.click(submit);

    expect(onReset).toHaveBeenCalledWith('ali@std.ieu.edu.tr', '123456', 'sadeceharf42');
  });

  it('e-postadaki bağlantıyla gelindiyse kod dolu, doğrudan yeni şifre adımı açılır', () => {
    setup({ initialEmail: 'ali@std.ieu.edu.tr', initialCode: '654321' });
    expect(screen.getByRole('heading', { name: 'Yeni şifre belirle' })).toBeInTheDocument();
    expect(screen.getByLabelText('Sıfırlama kodu')).toHaveValue('654321');
    expect(screen.getByLabelText('Yeni şifre')).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Kodu tekrar gönder' })).toBeEnabled();
  });

  it('hatalı kodda sunucu mesajını gösterir', async () => {
    setup({
      initialEmail: 'ali@std.ieu.edu.tr',
      initialCode: '000000',
      onReset: vi.fn().mockRejectedValue(new ApiError('Kod hatalı ya da süresi dolmuş.', 400)),
    });
    await userEvent.type(screen.getByLabelText('Yeni şifre'), 'yeni-sifre-1');
    await userEvent.click(screen.getByRole('button', { name: 'Şifreyi değiştir ve giriş yap' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Kod hatalı ya da süresi dolmuş.');
  });

  it('girişe dönülebilir', async () => {
    const { onBack } = setup();
    await userEvent.click(screen.getByRole('button', { name: '← Girişe dön' }));
    expect(onBack).toHaveBeenCalled();
  });
});
