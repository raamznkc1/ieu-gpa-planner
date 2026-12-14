import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import { mockSignedIn, sampleMe } from '../test/fixtures';
import { initials } from './AppShell';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

describe('AppShell', () => {
  it('sol menüden sayfalar arasında gezilir; adres ve etkin öğe değişir', async () => {
    mockSignedIn();
    render(<App />);
    const nav = await screen.findByRole('navigation', { name: 'Ana menü' });
    expect(within(nav).getByRole('link', { name: 'Genel Bakış' })).toHaveAttribute('aria-current', 'page');

    await userEvent.click(within(nav).getByRole('link', { name: 'Dönemlerim' }));
    expect(window.location.pathname).toBe('/donemler');
    expect(await screen.findByRole('heading', { level: 1, name: 'Dönemlerim' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Dönemlerim' })).toHaveAttribute('aria-current', 'page');
    expect(document.title).toBe('Dönemlerim · GNO Planlayıcı');

    await userEvent.click(within(nav).getByRole('link', { name: 'Not Simülasyonu' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Not Simülasyonu' })).toBeInTheDocument();

    // Geri tuşu
    window.history.back();
    expect(await screen.findByRole('heading', { level: 1, name: 'Dönemlerim' })).toBeInTheDocument();
  });

  it('adresle doğrudan açılan sayfayı gösterir', async () => {
    window.history.replaceState(null, '', '/transkript');
    mockSignedIn();
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Transkript Yükle' })).toBeInTheDocument();
  });

  it('bölüm kutusu bölümü ve müfredatı gösterir, Ayarlar\'ı açar', async () => {
    mockSignedIn();
    render(<App />);
    const chip = await screen.findByRole('link', { name: /Bilgisayar Mühendisliği/ });
    expect(chip).toHaveTextContent('2020 müfredatı');
    await userEvent.click(chip);
    expect(await screen.findByRole('heading', { level: 1, name: 'Ayarlar' })).toBeInTheDocument();
  });

  it('profil kartında ad ve baş harfler; tıklanınca profil açılır', async () => {
    mockSignedIn();
    render(<App />);
    const card = await screen.findByRole('link', { name: /Ayşe Kaya.*Profil ve çıkış/ });
    expect(card).toHaveTextContent('AK');
    await userEvent.click(card);
    expect(await screen.findByRole('heading', { name: 'Profil' })).toBeInTheDocument();
  });

  it('profilde ad kaydedilince menü ve selamlama güncellenir; boş ad siler', async () => {
    window.history.replaceState(null, '', '/profil');
    mockSignedIn({ me: { ...sampleMe, displayName: null } });
    const save = vi
      .spyOn(api, 'updateProfile')
      .mockImplementation(async (displayName) => ({ ...sampleMe, displayName }));
    render(<App />);
    const input = await screen.findByRole('textbox', { name: 'Ad soyad' });
    expect(screen.getByRole('button', { name: 'Kaydet' })).toBeDisabled();
    await userEvent.type(input, '  Zeynep Arslan ');
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(save).toHaveBeenCalledWith('Zeynep Arslan');
    expect(await screen.findByRole('status')).toHaveTextContent('Adın kaydedildi.');
    expect(screen.getByRole('link', { name: /Zeynep Arslan.*Profil ve çıkış/ })).toHaveTextContent('ZA');

    await userEvent.click(screen.getByRole('link', { name: 'Genel Bakış' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Merhaba Zeynep' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('link', { name: /Profil ve çıkış/ }));
    await userEvent.clear(await screen.findByRole('textbox', { name: 'Ad soyad' }));
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(save).toHaveBeenLastCalledWith(null);
    expect(await screen.findByRole('status')).toHaveTextContent('Adın silindi.');
  });

  it('"Yönetim" yalnızca yöneticiye görünür', async () => {
    mockSignedIn();
    const { unmount } = render(<App />);
    await screen.findByRole('link', { name: /Ayşe Kaya/ });
    expect(screen.queryByRole('link', { name: 'Yönetim' })).not.toBeInTheDocument();
    unmount();
    vi.restoreAllMocks();

    mockSignedIn({ me: { ...sampleMe, admin: true } });
    render(<App />);
    expect(await screen.findByRole('link', { name: 'Yönetim' })).toHaveAttribute('href', '/yonetim');
  });

  it('mobilde menü çekmecesi açılır, bağlantıya basınca ve Esc ile kapanır', async () => {
    mockSignedIn();
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Menüyü aç' }));
    const drawer = screen.getByRole('dialog', { name: 'Menü' });
    await userEvent.click(within(drawer).getByRole('link', { name: 'Hedef GNO' }));
    expect(screen.queryByRole('dialog', { name: 'Menü' })).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/hedef');

    await userEvent.click(screen.getByRole('button', { name: 'Menüyü aç' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Menü' })).not.toBeInTheDocument();
  });

  it('menüdeki logo ve ad Genel Bakış\'a döndürür; mobilde çekmeceyi kapatır', async () => {
    window.history.replaceState(null, '', '/donemler');
    mockSignedIn();
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Menüyü aç' }));
    const drawer = screen.getByRole('dialog', { name: 'Menü' });
    const brand = within(drawer).getByRole('link', { name: /GNO Planlayıcı/ });
    expect(brand).toHaveAttribute('href', '/');
    await userEvent.click(brand);
    expect(screen.queryByRole('dialog', { name: 'Menü' })).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });

  it('tema anahtarı koyu/açık modu seçer ve saklar', async () => {
    mockSignedIn();
    render(<App />);
    const dark = await screen.findByRole('button', { name: 'Koyu mod' });
    await userEvent.click(dark);
    expect(document.documentElement).toHaveClass('dark');
    expect(dark).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('ieu-gpa-theme')).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Açık mod' }));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem('ieu-gpa-theme')).toBe('light');
  });

  it('henüz bölüm seçilmediyse her sayfada bölüm seçimi gösterilir', async () => {
    window.history.replaceState(null, '', '/donemler');
    mockSignedIn({ plan: null });
    render(<App />);
    expect(await screen.findByRole('heading', { name: '🎓 Bölümünü seç' })).toBeInTheDocument();
  });
});

describe('Sol menü', () => {
  it('Ana menü, Araçlar ve Diğer gruplarını gösterir; geri bildirim penceresi menüden açılır', async () => {
    mockSignedIn();
    render(<App />);
    const tools = await screen.findByRole('group', { name: 'Araçlar' });
    expect(within(tools).getAllByRole('link').map((l) => l.textContent)).toEqual([
      'Not Simülasyonu',
      'Not Hesaplayıcı',
      'Sınav Takvimi',
      'Devamsızlık',
      'Transkript Yükle',
      'Ders ekle',
    ]);
    expect(within(screen.getByRole('group', { name: 'Ana menü' })).getByRole('link', { name: 'Hedef GNO' })).toBeInTheDocument();
    const other = screen.getByRole('group', { name: 'Diğer' });
    expect(within(other).getByRole('link', { name: 'Ayarlar' })).toBeInTheDocument();
    await userEvent.click(within(other).getByRole('button', { name: 'Öneri / Hata bildir' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it("'Ders ekle' Dönemlerim'e gider ama etkin öğe Dönemlerim kalır", async () => {
    mockSignedIn();
    render(<App />);
    await userEvent.click(await screen.findByRole('link', { name: 'Ders ekle' }));
    expect(window.location.pathname).toBe('/donemler');
    expect(screen.getByRole('link', { name: 'Dönemlerim' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Ders ekle' })).not.toHaveAttribute('aria-current');
  });

  it('hedef belirlenmemişse "Hedef belirle" kartı Hedef GNO sayfasını açar', async () => {
    mockSignedIn();
    render(<App />);
    const card = await screen.findByRole('region', { name: 'Hedef belirle' });
    await userEvent.click(within(card).getByRole('link', { name: /Hedef belirle/ }));
    expect(window.location.pathname).toBe('/hedef');
  });

  it('kayıtlı hedefe kalan farkı ve ilerlemeyi gösterir', async () => {
    localStorage.setItem('ieu-gpa-target', '3,50');
    mockSignedIn();
    render(<App />);
    const card = await screen.findByRole('region', { name: 'Hedefine 0,33 kaldı' });
    expect(card).toHaveTextContent('Hedef GNO: 3,50 · Şu an: 3,17');
    expect(within(card).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '91');
  });

  it('hedefe ulaşıldıysa bunu söyler', async () => {
    localStorage.setItem('ieu-gpa-target', '3,00');
    mockSignedIn();
    render(<App />);
    expect(await screen.findByRole('region', { name: 'Hedefine ulaştın' })).toBeInTheDocument();
  });
});

describe('initials', () => {
  it('addan ya da e-postadan baş harfleri çıkarır', () => {
    expect(initials('Ayşe Nur Kaya', 'a@b.c')).toBe('AK');
    expect(initials('ilker', 'a@b.c')).toBe('İ');
    expect(initials(null, 'ramazan@std.ieu.edu.tr')).toBe('R');
    expect(initials('  ', 'ali@x.y')).toBe('A');
  });
});
