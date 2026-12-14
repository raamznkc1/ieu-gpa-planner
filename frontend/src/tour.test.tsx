import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { App } from './App';
import { mockSignedIn, sampleMe, samplePlan } from './test/fixtures';

const BANNER = 'Yeni: Devamsızlık takibi ve çok dönemli simülasyon. Kısa tura göz at →';
const popover = () => document.querySelector<HTMLElement>('.driver-popover');
const unseen = { ...sampleMe, tourSeen: false };
const guest = { id: 9, email: '', displayName: null, admin: false, guest: true, tourSeen: false };

let marked: ReturnType<typeof vi.fn>;

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  marked = vi.spyOn(api, 'markTourSeen').mockResolvedValue(undefined) as never;
});

afterEach(() => {
  popover()?.remove();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

const tourOpens = () => waitFor(() => expect(popover()).not.toBeNull());
const skip = () => userEvent.click(within(popover()!).getByRole('button', { name: 'Atla', hidden: true }));

describe('ürün turu', () => {
  it('bölümünü ilk kez seçen kullanıcıda açılır; atlanınca kaydedilir ve şerit de çıkmaz', async () => {
    mockSignedIn({ plan: null, me: unseen });
    vi.spyOn(api, 'listCurricula').mockResolvedValue([
      { code: 'se', name: 'Yazılım Mühendisliği', nameEn: 'Software Engineering', level: 'LISANS', faculty: 'Mühendislik Fakültesi', facultyEn: 'Faculty of Engineering', curricula: [{ code: '2024', label: '2024' }] },
    ] as never);
    vi.spyOn(api, 'choosePlan').mockImplementation(async () => {
      vi.mocked(api.getPlan).mockResolvedValue(samplePlan);
      return samplePlan;
    });
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: /^Program / }));
    await userEvent.click(screen.getByRole('option', { name: /Yazılım/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Planımı oluştur' }));

    await tourOpens();
    expect(popover()).toHaveTextContent('Genel Bakış');
    expect(popover()).toHaveTextContent('1/10');
    expect(screen.queryByRole('button', { name: BANNER })).not.toBeInTheDocument();
    await skip();

    await waitFor(() => expect(popover()).toBeNull());
    expect(marked).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: BANNER })).not.toBeInTheDocument();
  });

  it('planı olan kullanıcıda açılmaz, şerit görünür; kapatınca bir daha çıkmaz', async () => {
    mockSignedIn({ me: unseen });
    render(<App />);
    await screen.findByRole('button', { name: BANNER });
    expect(popover()).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Duyuruyu kapat' }));
    expect(screen.queryByRole('button', { name: BANNER })).not.toBeInTheDocument();
    expect(marked).toHaveBeenCalledTimes(1);
  });

  it('şeride tıklayınca tur başlar; Esc kapatır ve görüldü sayılır', async () => {
    mockSignedIn({ me: unseen });
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: BANNER }));
    await tourOpens();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(popover()).toBeNull());
    expect(marked).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: BANNER })).not.toBeInTheDocument();
  });

  it('görmüş kullanıcıda şerit yok; menüden tekrar başlatılır', async () => {
    mockSignedIn({ me: { ...sampleMe, tourSeen: true } });
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Turu tekrar başlat' }));
    await tourOpens();
    expect(popover()).toHaveTextContent('1/10');
    expect(screen.queryByRole('button', { name: BANNER })).not.toBeInTheDocument();
    await skip();
    expect(marked).not.toHaveBeenCalled();
  });

  it('misafirde kapatma sekmede saklanır', async () => {
    mockSignedIn({ me: guest });
    // Misafir oturumu sekmede durur
    localStorage.clear();
    sessionStorage.setItem('ieu-gpa-guest-token', 't');
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Duyuruyu kapat' }));
    expect(sessionStorage.getItem('ieu-gpa-tour-seen')).toBe('1');
    expect(marked).not.toHaveBeenCalled();
  });

  it('misafirken görülen tur yeni hesaba taşınır', async () => {
    sessionStorage.setItem('ieu-gpa-tour-seen', '1');
    mockSignedIn({ me: unseen });
    render(<App />);
    await waitFor(() => expect(marked).toHaveBeenCalledTimes(1));
    expect(sessionStorage.getItem('ieu-gpa-tour-seen')).toBeNull();
    expect(screen.queryByRole('button', { name: BANNER })).not.toBeInTheDocument();
  });

  it('sayfa başlığındaki (?) o sayfanın mini turunu açar', async () => {
    window.history.replaceState(null, '', '/donemler');
    mockSignedIn({ me: { ...sampleMe, tourSeen: true } });
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Bu sayfayı tanıt' }));
    await tourOpens();
    expect(popover()).toHaveTextContent('Dönemler');
    expect(popover()).toHaveTextContent('1/3');
  });
});
