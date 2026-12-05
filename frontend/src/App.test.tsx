import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from './api';
import { App } from './App';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('App', () => {
  it('altta resmi site olmadığı notu görünür', () => {
    render(<App />);
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      "Bu site İzmir Ekonomi Üniversitesi'nin resmi sitesi değildir.",
    );
  });

  it('kayıttan sonra doğrulama ekranı açılır, kodla giriş yapılır', async () => {
    vi.spyOn(api, 'register').mockResolvedValue({ message: 'Kod gönderildi' });
    const verify = vi.spyOn(api, 'verifyEmail').mockResolvedValue({ token: 't', email: 'ayse@std.ieu.edu.tr' });
    vi.spyOn(api, 'getPlan').mockResolvedValue(null);
    vi.spyOn(api, 'gpa').mockResolvedValue({ cumulativeGpa: null, countedEcts: 0, completedEcts: 0, requiredEcts: 240, terms: [] });
    vi.spyOn(api, 'listCurricula').mockResolvedValue([]);
    render(<App />);

    await userEvent.click(screen.getByRole('tab', { name: 'Kayıt ol' }));
    await userEvent.type(screen.getByLabelText('E-posta'), 'ayse@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'gizli-sifre-1');
    await userEvent.click(screen.getByRole('button', { name: 'Hesap oluştur' }));

    expect(await screen.findByRole('heading', { name: 'E-postanı doğrula' })).toBeInTheDocument();
    expect(screen.getByText('ayse@std.ieu.edu.tr')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Doğrulama kodu'), '123456');
    await userEvent.click(screen.getByRole('button', { name: 'Doğrula ve giriş yap' }));

    expect(verify).toHaveBeenCalledWith('ayse@std.ieu.edu.tr', '123456');
    expect(await screen.findByRole('button', { name: 'Çıkış' })).toBeInTheDocument();
    expect(localStorage.getItem('ieu-gpa-token')).toBe('t');
  });

  it('doğrulanmamış hesapla girişte doğrulama ekranına geçer', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(
      new ApiError('E-posta adresin henüz doğrulanmadı.', 403, {}, 'EMAIL_NOT_VERIFIED'),
    );
    render(<App />);
    await userEvent.type(screen.getByLabelText('E-posta'), 'ali@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'gizli-sifre-1');
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }));

    expect(await screen.findByRole('heading', { name: 'E-postanı doğrula' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kodu tekrar gönder' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: '← Girişe dön' }));
    expect(screen.getByRole('tab', { name: 'Giriş yap' })).toBeInTheDocument();
  });
});
