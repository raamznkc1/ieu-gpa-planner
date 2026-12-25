import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { setLang } from '../i18n';
import { App } from '../App';
import { mockSignedIn } from '../test/fixtures';
import { LANDING_TITLE } from './LandingPage';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  vi.spyOn(api, 'siteInfo').mockResolvedValue({ linkedinUrl: null, programCount: 35, facultyCount: 8 });
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('Tanıtım sayfası', () => {
  it('İngilizcede ekran görüntüleri de İngilizce arayüzden', () => {
    setLang('en', false);
    render(<App />);
    expect(screen.getAllByRole('img', { name: /Overview screen/ })[0]).toHaveAttribute('src', '/screens/en/genel-bakis.jpg');
    expect(screen.getByRole('img', { name: /Overview screen on a phone/ })).toHaveAttribute('src', '/screens/en/mobil.jpg');
  });

  it('giriş yapmamış ziyaretçi başlığı, özellikleri, ekran görüntülerini ve butonları görür', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(LANDING_TITLE);
    expect(screen.getByText('GNO’nu saniyede gör.')).toBeInTheDocument();
    expect(document.title).toBe(LANDING_TITLE);
    for (const title of ['Transkriptten tek adımda', 'Hedef GNO', 'Mezuniyet takibi', 'Gizlilik önce']) {
      expect(screen.getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
    }
    expect(screen.getAllByRole('img', { name: /Genel Bakış ekranı/ })[0]).toHaveAttribute('src', '/screens/genel-bakis.jpg');
    expect(screen.getByRole('img', { name: /Hedef GNO ekranı/ })).toHaveAttribute('loading', 'lazy');
    expect(screen.getAllByRole('link', { name: /Ücretsiz başla/ })[0]).toHaveAttribute('href', '/kayit');
    expect(screen.queryByLabelText('Şifre')).not.toBeInTheDocument();
  });

  it('program ve fakülte sayısı sunucudaki verilerden gelir', async () => {
    render(<App />);
    expect(await screen.findByText(/8 fakülte ve yüksekokuldan 35 lisans ve ön lisans programı/)).toBeInTheDocument();
  });

  it('"Giriş yap" giriş formunu açar; sekme değişince adres de değişir; logo tanıtıma döner', async () => {
    render(<App />);
    const header = screen.getByRole('navigation', { name: 'Hesap' });
    await userEvent.click(within(header).getByRole('link', { name: 'Giriş yap' }));
    expect(window.location.pathname).toBe('/giris');
    expect(screen.getByRole('tab', { name: 'Giriş yap' })).toHaveAttribute('aria-selected', 'true');
    expect(document.title).toBe('Giriş yap · GNO Planlayıcı');

    await userEvent.type(screen.getByLabelText('E-posta'), 'ali@std.ieu.edu.tr');
    await userEvent.click(screen.getByRole('tab', { name: 'Kayıt ol' }));
    expect(window.location.pathname).toBe('/kayit');
    expect(screen.getByLabelText('E-posta')).toHaveValue('ali@std.ieu.edu.tr');

    await userEvent.click(screen.getByRole('link', { name: /GNO Planlayıcı/ }));
    expect(window.location.pathname).toBe('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(LANDING_TITLE);
  });

  it('uygulama içi bir adrese giriş yapmadan gelen ziyaretçi giriş formunu görür', () => {
    window.history.replaceState(null, '', '/yonetim');
    render(<App />);
    expect(screen.getByRole('tab', { name: 'Giriş yap' })).toHaveAttribute('aria-selected', 'true');
    expect(window.location.pathname).toBe('/yonetim');
  });

  it('giriş yapmış kullanıcı tanıtım yerine Genel Bakış\'ı görür', async () => {
    mockSignedIn();
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Merhaba Ayşe' })).toBeInTheDocument();
  });
});
