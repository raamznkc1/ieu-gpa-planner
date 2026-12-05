import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, type FeedbackItem } from '../api';
import { AdminFeedback, readAdminLink } from './AdminFeedback';
import { Profile } from './Profile';

afterEach(() => {
  vi.restoreAllMocks();
});

const items: FeedbackItem[] = [
  { id: 2, type: 'BUG', message: 'Grafik taşıyor\nikinci satır', contactEmail: 'ali@ornek.test', createdAt: '2026-12-06T10:15:00Z' },
  { id: 1, type: 'SUGGESTION', message: 'Karanlık mod güzel', contactEmail: null, createdAt: '2026-12-05T08:00:00Z' },
];

describe('AdminFeedback', () => {
  it('mesajları türü, tarihi ve iletişim adresiyle listeler', async () => {
    vi.spyOn(api, 'adminFeedback').mockResolvedValue(items);
    render(<AdminFeedback onBack={vi.fn()} />);
    const list = await screen.findByRole('list', { name: 'Mesajlar' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('🐞 Hata');
    expect(rows[0]).toHaveTextContent('Grafik taşıyor');
    expect(within(rows[0]).getByRole('link', { name: 'ali@ornek.test' })).toHaveAttribute('href', 'mailto:ali@ornek.test');
    expect(rows[1]).toHaveTextContent('İletişim: belirtilmedi');
  });

  it('türe göre süzer', async () => {
    vi.spyOn(api, 'adminFeedback').mockResolvedValue(items);
    render(<AdminFeedback onBack={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: '💡 Öneri (1)' }));
    const rows = within(screen.getByRole('list', { name: 'Mesajlar' })).getAllByRole('listitem');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent('Karanlık mod güzel');
    expect(screen.getByRole('button', { name: 'Tümü (2)' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('onaylanınca mesajı siler ve listeyi yeniler', async () => {
    const load = vi.spyOn(api, 'adminFeedback').mockResolvedValueOnce(items).mockResolvedValueOnce([items[1]]);
    const del = vi.spyOn(api, 'deleteFeedback').mockResolvedValue(undefined);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<AdminFeedback onBack={vi.fn()} />);
    const rows = within(await screen.findByRole('list', { name: 'Mesajlar' })).getAllByRole('listitem');
    await userEvent.click(within(rows[0]).getByRole('button', { name: 'Sil' }));
    expect(del).toHaveBeenCalledWith(2);
    expect(load).toHaveBeenCalledTimes(2);
    expect(await screen.findByRole('button', { name: 'Tümü (1)' })).toBeInTheDocument();
  });

  it('yönetici değilse erişim hatasını gösterir', async () => {
    vi.spyOn(api, 'adminFeedback').mockRejectedValue(new ApiError('Bu sayfaya erişimin yok', 403));
    render(<AdminFeedback onBack={vi.fn()} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Bu sayfaya erişimin yok');
  });

  it('mesaj yoksa söyler', async () => {
    vi.spyOn(api, 'adminFeedback').mockResolvedValue([]);
    render(<AdminFeedback onBack={vi.fn()} />);
    expect(await screen.findByText('Henüz mesaj yok.')).toBeInTheDocument();
  });

  it('bildirim e-postasındaki bağlantıyı tanır', () => {
    expect(readAdminLink('?yonetim=1')).toBe(true);
    expect(readAdminLink('?yonetim=0')).toBe(false);
    expect(readAdminLink('')).toBe(false);
  });
});

describe('Profil: yönetici bağlantısı', () => {
  const props = {
    email: 'ayse@std.ieu.edu.tr',
    onChangePassword: vi.fn(),
    onLogout: vi.fn(),
    onLogoutAll: vi.fn(),
    onBack: vi.fn(),
  };

  it('yalnızca yöneticiye görünür', async () => {
    const me = vi.spyOn(api, 'me').mockResolvedValue({ id: 1, email: 'ayse@std.ieu.edu.tr', admin: false });
    const { unmount } = render(<Profile {...props} onOpenAdmin={vi.fn()} />);
    await vi.waitFor(() => expect(me).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: '📬 Geri bildirimler' })).not.toBeInTheDocument();
    unmount();

    vi.spyOn(api, 'me').mockResolvedValue({ id: 1, email: 'ayse@std.ieu.edu.tr', admin: true });
    const open = vi.fn();
    render(<Profile {...props} onOpenAdmin={open} />);
    await userEvent.click(await screen.findByRole('button', { name: '📬 Geri bildirimler' }));
    expect(open).toHaveBeenCalled();
  });
});
