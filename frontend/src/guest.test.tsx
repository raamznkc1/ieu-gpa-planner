import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { App } from './App';
import { samplePlan, sampleSummary } from './test/fixtures';

function mockGuestApi(plan: typeof samplePlan | null) {
  vi.spyOn(api, 'getPlan').mockResolvedValue(plan);
  vi.spyOn(api, 'gpa').mockResolvedValue(sampleSummary);
  vi.spyOn(api, 'listCurricula').mockResolvedValue([]);
  vi.spyOn(api, 'me').mockResolvedValue({ id: 9, email: '', displayName: null, admin: false, guest: true });
  vi.spyOn(api, 'getCurriculum').mockRejectedValue(new Error('gerek yok'));
}

beforeEach(() => {
  vi.spyOn(api, 'siteInfo').mockResolvedValue({ linkedinUrl: null, programCount: 35, facultyCount: 8 });
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe('Kayıt olmadan deneme', () => {
  it('tanıtım sayfasındaki düğme misafir oturumu açar; token yalnızca bu sekmede tutulur', async () => {
    window.history.replaceState(null, '', '/');
    mockGuestApi(null);
    vi.spyOn(api, 'startGuest').mockResolvedValue({ token: 'misafir', email: '', guest: true });
    render(<App />);
    expect(screen.getByRole('link', { name: 'Ücretsiz kayıt ol' })).toHaveAttribute('href', '/kayit');
    expect(screen.getByText('GNO’nu ve hedefini anında gör')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Kayıt olmadan dene/ }));
    expect(await screen.findByRole('heading', { name: '🎓 Bölümünü seç' })).toBeInTheDocument();
    expect(sessionStorage.getItem('ieu-gpa-guest-token')).toBe('misafir');
    expect(localStorage.getItem('ieu-gpa-token')).toBeNull();
  });

  it('sekme kapanınca misafir token\'ıyla silme isteği gönderir; geri/ileri önbelleğinde göndermez', async () => {
    const sendBeacon = vi.fn(() => true);
    Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true });
    sessionStorage.setItem('ieu-gpa-guest-token', 'misafir');
    mockGuestApi(samplePlan);
    render(<App />);
    await screen.findByText(/Kayıt olmadan kullanıyorsun/);

    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    expect(sendBeacon).not.toHaveBeenCalled();
    window.dispatchEvent(new PageTransitionEvent('pagehide'));
    expect(sendBeacon).toHaveBeenCalledWith('/api/auth/guest/end', 'misafir');
    expect(sessionStorage.getItem('ieu-gpa-guest-token')).toBe('misafir');
  });

  it('misafire şerit, transkript sayfasında yükleme notu ve menüde "Kayıt ol" gösterilir', async () => {
    window.history.replaceState(null, '', '/transkript');
    sessionStorage.setItem('ieu-gpa-guest-token', 'misafir');
    mockGuestApi(samplePlan);
    render(<App />);

    expect(await screen.findByText(/Kayıt olmadan kullanıyorsun/)).toBeInTheDocument();
    expect(await screen.findByText(/misafir olarak yüklediğin notlar sekmeyi kapatınca silinir/)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Kayıt ol' }).length).toBeGreaterThan(0);
    expect(screen.queryByText('Profil ve çıkış')).not.toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    expect(screen.queryByText(/Kayıt olmadan kullanıyorsun/)).not.toBeInTheDocument();

    // Kayıt formuna geçince misafir oturumu sekmede kalır (doğrulanınca plan yeni hesaba taşınır)
    await userEvent.click(screen.getAllByRole('button', { name: 'Kayıt ol' })[0]);
    expect(await screen.findByLabelText('Şifre')).toBeInTheDocument();
    expect(sessionStorage.getItem('ieu-gpa-guest-token')).toBe('misafir');
  });
});
