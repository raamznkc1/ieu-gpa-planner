import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api';
import { VerifyEmail } from './VerifyEmail';

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
});

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

function renderVerify(props: Partial<Parameters<typeof VerifyEmail>[0]> = {}) {
  const all = {
    email: 'ali@std.ieu.edu.tr',
    justSent: true,
    onVerify: vi.fn().mockResolvedValue(undefined),
    onResend: vi.fn().mockResolvedValue('Yeni kod gönderildi'),
    onBack: vi.fn(),
    ...props,
  };
  render(<VerifyEmail {...all} />);
  return all;
}

describe('VerifyEmail', () => {
  it('6 haneli kodu gönderir; rakam olmayanları atar', async () => {
    const { onVerify } = renderVerify();
    const submit = screen.getByRole('button', { name: 'Doğrula ve giriş yap' });
    expect(submit).toBeDisabled();

    await user().type(screen.getByLabelText('Doğrulama kodu'), '12a 34-56789');
    expect(screen.getByLabelText('Doğrulama kodu')).toHaveValue('123456');
    await user().click(submit);
    expect(onVerify).toHaveBeenCalledWith('123456');
  });

  it('yanlış kodda sunucu mesajını gösterir', async () => {
    renderVerify({ onVerify: vi.fn().mockRejectedValue(new ApiError('Kod hatalı ya da süresi dolmuş.', 400)) });
    await user().type(screen.getByLabelText('Doğrulama kodu'), '000000');
    await user().click(screen.getByRole('button', { name: 'Doğrula ve giriş yap' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Kod hatalı ya da süresi dolmuş.');
  });

  it('"Kodu tekrar gönder" 60 saniye geri sayımla kapalı, sonra açılır', async () => {
    const { onResend } = renderVerify();
    expect(screen.getByRole('button', { name: 'Tekrar gönder (60 sn)' })).toBeDisabled();

    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.getByRole('button', { name: 'Tekrar gönder (30 sn)' })).toBeDisabled();

    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    const resend = screen.getByRole('button', { name: 'Kodu tekrar gönder' });
    expect(resend).toBeEnabled();
    await user().click(resend);
    expect(onResend).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('status')).toHaveTextContent('Yeni kod gönderildi');
    expect(screen.getByRole('button', { name: /Tekrar gönder \(\d+ sn\)/ })).toBeDisabled();
  });

  it('girişten gelindiyse (kod az önce gitmediyse) hemen tekrar gönderilebilir', () => {
    renderVerify({ justSent: false });
    expect(screen.getByRole('button', { name: 'Kodu tekrar gönder' })).toBeEnabled();
  });
});
