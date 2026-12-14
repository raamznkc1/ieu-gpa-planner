import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from './api';
import { App } from './App';
import * as passkey from './passkey';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('App', () => {
  it('bildirim e-postasındaki eski /?yonetim=1 bağlantısı yönetici sayfasını (/yonetim) açar', async () => {
    localStorage.setItem('ieu-gpa-token', 't');
    localStorage.setItem('ieu-gpa-email', 'yonetici@ornek.test');
    window.history.replaceState(null, '', '/?yonetim=1');
    vi.spyOn(api, 'siteInfo').mockResolvedValue({ linkedinUrl: null, programCount: 35, facultyCount: 8 });
    vi.spyOn(api, 'adminFeedback').mockResolvedValue([]);
    vi.spyOn(api, 'adminStats').mockResolvedValue({
      from: '2026-11-08',
      to: '2026-12-07',
      days: [],
      totals: { visitors: 0, pageViews: 0, signups: 0, transcriptImports: 0, targetsSet: 0, guestStarts: 0, passkeyLogins: 0, attendanceLogs: 0, gradeCalcs: 0, examAdds: 0, pushSubscribes: 0, pushSends: 0, quickCommands: 0, accountDeletes: 0, dataExports: 0 },
      pages: [],
    });
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Yönetim' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: '📬 Geri bildirimler' })).toBeInTheDocument();
    expect(window.location.search).toBe('');
    expect(window.location.pathname).toBe('/yonetim');
  });

  it('kullanım sayacına sayfa adını bildirir: tanıtım, kayıt, giriş sonrası sayfalar', async () => {
    vi.spyOn(api, 'register').mockResolvedValue({ message: 'Kod gönderildi' });
    vi.spyOn(api, 'verifyEmail').mockResolvedValue({ token: 't', email: 'ayse@std.ieu.edu.tr' });
    vi.spyOn(api, 'getPlan').mockResolvedValue(null);
    vi.spyOn(api, 'gpa').mockResolvedValue({ cumulativeGpa: null, countedEcts: 0, completedEcts: 0, requiredEcts: 240, termCount: 8, terms: [] });
    vi.spyOn(api, 'listCurricula').mockResolvedValue([]);
    const pages = () => vi.mocked(api.trackView).mock.calls.map((c) => c[0]);
    render(<App />);
    expect(pages()).toEqual(['landing']);

    await userEvent.click(screen.getAllByRole('link', { name: /Ücretsiz başla/ })[0]);
    expect(pages()).toEqual(['landing', 'register']);

    // Doğrulama ekranı sayılmaz; girişten sonra Genel Bakış sayılır
    await userEvent.type(screen.getByLabelText('E-posta'), 'ayse@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'gizli-sifre-1');
    await userEvent.click(screen.getByRole('button', { name: 'Hesap oluştur' }));
    await screen.findByRole('heading', { name: 'E-postanı doğrula' });
    expect(pages()).toEqual(['landing', 'register']);
    await userEvent.type(screen.getByLabelText('Doğrulama kodu'), '123456');
    await userEvent.click(screen.getByRole('button', { name: 'Doğrula ve giriş yap' }));
    await screen.findByRole('navigation', { name: 'Ana menü' });
    expect(pages()).toEqual(['landing', 'register', 'overview']);

    await userEvent.click(screen.getByRole('link', { name: 'Ayarlar' }));
    expect(pages()).toEqual(['landing', 'register', 'overview', 'settings']);
  });

  it('doğrulamadan sonraki ilk girişte passkey önerir; kapatılınca kaybolur', async () => {
    window.history.replaceState(null, '', '/kayit');
    vi.spyOn(passkey, 'passkeysSupported').mockReturnValue(true);
    vi.spyOn(api, 'register').mockResolvedValue({ message: 'Kod gönderildi' });
    vi.spyOn(api, 'verifyEmail').mockResolvedValue({ token: 't', email: 'ayse@std.ieu.edu.tr' });
    vi.spyOn(api, 'getPlan').mockResolvedValue(null);
    vi.spyOn(api, 'gpa').mockResolvedValue({ cumulativeGpa: null, countedEcts: 0, completedEcts: 0, requiredEcts: 240, termCount: 8, terms: [] });
    vi.spyOn(api, 'listCurricula').mockResolvedValue([]);
    render(<App />);

    await userEvent.type(screen.getByLabelText('E-posta'), 'ayse@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'gizli-sifre-1');
    await userEvent.click(screen.getByRole('button', { name: 'Hesap oluştur' }));
    await userEvent.type(await screen.findByLabelText('Doğrulama kodu'), '123456');
    await userEvent.click(screen.getByRole('button', { name: 'Doğrula ve giriş yap' }));

    const card = await screen.findByRole('region', { name: 'Passkey önerisi' });
    expect(card).toHaveTextContent('Bir dahaki sefere tek dokunuşla gir: passkey ekle');
    await userEvent.click(within(card).getByRole('button', { name: 'Kapat' }));
    expect(screen.queryByRole('region', { name: 'Passkey önerisi' })).not.toBeInTheDocument();
  });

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
    vi.spyOn(api, 'gpa').mockResolvedValue({ cumulativeGpa: null, countedEcts: 0, completedEcts: 0, requiredEcts: 240, termCount: 8, terms: [] });
    vi.spyOn(api, 'listCurricula').mockResolvedValue([]);
    render(<App />);

    // Tanıtım sayfasından "Ücretsiz başla" → /kayit, Kayıt ol sekmesi seçili
    await userEvent.click(screen.getAllByRole('link', { name: /Ücretsiz başla/ })[0]);
    expect(window.location.pathname).toBe('/kayit');
    expect(screen.getByRole('tab', { name: 'Kayıt ol' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.type(screen.getByLabelText('E-posta'), 'ayse@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'gizli-sifre-1');
    await userEvent.click(screen.getByRole('button', { name: 'Hesap oluştur' }));

    expect(await screen.findByRole('heading', { name: 'E-postanı doğrula' })).toBeInTheDocument();
    expect(screen.getByText('ayse@std.ieu.edu.tr')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Doğrulama kodu'), '123456');
    await userEvent.click(screen.getByRole('button', { name: 'Doğrula ve giriş yap' }));

    // Kayıtta yazılan şifre doğrulamayla birlikte gider
    expect(verify).toHaveBeenCalledWith('ayse@std.ieu.edu.tr', '123456', 'gizli-sifre-1', true);
    expect(await screen.findByRole('navigation', { name: 'Ana menü' })).toBeInTheDocument();
    expect(localStorage.getItem('ieu-gpa-token')).toBe('t');
    expect(window.location.pathname).toBe('/');
  });

  it('doğrulanmamış hesapla girişte doğrulama ekranına geçer', async () => {
    window.history.replaceState(null, '', '/giris');
    vi.spyOn(api, 'login').mockRejectedValue(
      new ApiError('E-posta adresin henüz doğrulanmadı.', 403, {}, 'EMAIL_NOT_VERIFIED'),
    );
    render(<App />);
    await userEvent.type(screen.getByLabelText('E-posta'), 'ali@std.ieu.edu.tr');
    await userEvent.type(screen.getByLabelText('Şifre'), 'gizli-sifre-1');
    await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }));

    expect(await screen.findByRole('heading', { name: 'E-postanı doğrula' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kodu tekrar gönder' })).toBeEnabled();

    // Girişte yazılan şifre doğrulamayla birlikte gider
    const verify = vi.spyOn(api, 'verifyEmail').mockRejectedValue(new ApiError('Kod hatalı', 400));
    await userEvent.type(screen.getByLabelText('Doğrulama kodu'), '654321');
    await userEvent.click(screen.getByRole('button', { name: 'Doğrula ve giriş yap' }));
    expect(verify).toHaveBeenCalledWith('ali@std.ieu.edu.tr', '654321', 'gizli-sifre-1', true);

    await userEvent.click(screen.getByRole('button', { name: '← Girişe dön' }));
    expect(screen.getByRole('tab', { name: 'Giriş yap' })).toBeInTheDocument();
  });

  it('"Şifremi unuttum" yazılı e-postayla sıfırlama ekranını açar', async () => {
    window.history.replaceState(null, '', '/giris');
    const forgot = vi.spyOn(api, 'forgotPassword').mockResolvedValue({ message: 'Bu e-posta kayıtlıysa kod gönderildi.' });
    render(<App />);
    await userEvent.type(screen.getByLabelText('E-posta'), 'ali@std.ieu.edu.tr');
    await userEvent.click(screen.getByRole('button', { name: 'Şifremi unuttum' }));

    expect(screen.getByRole('heading', { name: 'Şifreni mi unuttun?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sıfırlama kodu gönder' }));
    expect(forgot).toHaveBeenCalledWith('ali@std.ieu.edu.tr');
    expect(await screen.findByRole('heading', { name: 'Yeni şifre belirle' })).toBeInTheDocument();
  });

  it('e-postadaki sıfırlama bağlantısı formu doldurur ve kodu adresten siler', async () => {
    window.history.replaceState(null, '', '/?sifirla=1&email=ali%40std.ieu.edu.tr&kod=123456');
    const reset = vi.spyOn(api, 'resetPassword').mockResolvedValue({ token: 't2', email: 'ali@std.ieu.edu.tr' });
    vi.spyOn(api, 'getPlan').mockResolvedValue(null);
    vi.spyOn(api, 'gpa').mockResolvedValue({ cumulativeGpa: null, countedEcts: 0, completedEcts: 0, requiredEcts: 240, termCount: 8, terms: [] });
    vi.spyOn(api, 'listCurricula').mockResolvedValue([]);
    render(<App />);

    expect(window.location.search).toBe('');
    expect(screen.getByLabelText('Sıfırlama kodu')).toHaveValue('123456');
    await userEvent.type(screen.getByLabelText('Yeni şifre'), 'yeni-sifre-1');
    await userEvent.click(screen.getByRole('button', { name: 'Şifreyi değiştir ve giriş yap' }));

    expect(reset).toHaveBeenCalledWith('ali@std.ieu.edu.tr', '123456', 'yeni-sifre-1', true);
    expect(await screen.findByRole('navigation', { name: 'Ana menü' })).toBeInTheDocument();
    expect(localStorage.getItem('ieu-gpa-token')).toBe('t2');
  });

  it('profilde şifre değişince yeni token saklanır; tüm cihazlardan çıkış oturumu kapatır', async () => {
    localStorage.setItem('ieu-gpa-token', 'eski');
    localStorage.setItem('ieu-gpa-email', 'ali@std.ieu.edu.tr');
    vi.spyOn(api, 'getPlan').mockResolvedValue(null);
    vi.spyOn(api, 'gpa').mockResolvedValue({ cumulativeGpa: null, countedEcts: 0, completedEcts: 0, requiredEcts: 240, termCount: 8, terms: [] });
    vi.spyOn(api, 'listCurricula').mockResolvedValue([]);
    const change = vi.spyOn(api, 'changePassword').mockResolvedValue({ token: 'yeni', email: 'ali@std.ieu.edu.tr' });
    const logoutAll = vi.spyOn(api, 'logoutAll').mockResolvedValue(undefined);
    render(<App />);

    await userEvent.click(await screen.findByRole('link', { name: /Profil ve çıkış/ }));
    expect(screen.getByRole('heading', { name: 'Profil' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Mevcut şifre'), 'eski-sifre-1');
    await userEvent.type(screen.getByLabelText('Yeni şifre'), 'yeni-sifre-2');
    await userEvent.click(screen.getByRole('button', { name: 'Şifreyi değiştir' }));
    expect(change).toHaveBeenCalledWith('eski-sifre-1', 'yeni-sifre-2', true);
    expect(await screen.findByRole('status')).toHaveTextContent('Şifren değişti');
    expect(localStorage.getItem('ieu-gpa-token')).toBe('yeni');

    await userEvent.click(screen.getByRole('button', { name: 'Tüm cihazlardan çık' }));
    await userEvent.click(screen.getByRole('button', { name: 'Evet, hepsinden çık' }));
    expect(logoutAll).toHaveBeenCalled();
    expect(await screen.findByRole('tab', { name: 'Giriş yap' })).toBeInTheDocument();
    expect(localStorage.getItem('ieu-gpa-token')).toBeNull();
  });
});
