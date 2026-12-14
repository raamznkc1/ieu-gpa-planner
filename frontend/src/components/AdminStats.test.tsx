import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, type StatsSummary } from '../api';
import { setLang } from '../i18n';
import { AdminStats, niceMax, statsPageTitle } from './AdminStats';

function summary(): StatsSummary {
  const days = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(2026, 10, 8 + i);
    const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return { day, visitors: 0, pageViews: 0, signups: 0, transcriptImports: 0, targetsSet: 0, guestStarts: 0, passkeyLogins: 0, attendanceLogs: 0, gradeCalcs: 0, examAdds: 0, pushSubscribes: 0, pushSends: 0, quickCommands: 0, accountDeletes: 0, dataExports: 0 };
  });
  days[29] = { ...days[29], visitors: 12, pageViews: 30, signups: 2, transcriptImports: 1, targetsSet: 3, guestStarts: 4, passkeyLogins: 5, attendanceLogs: 6, gradeCalcs: 0, examAdds: 0, pushSubscribes: 0, pushSends: 0, quickCommands: 0, accountDeletes: 0, dataExports: 0 };
  days[27] = { ...days[27], visitors: 1500, pageViews: 4200 };
  return {
    from: days[0].day,
    to: days[29].day,
    days,
    totals: { visitors: 1512, pageViews: 4230, signups: 2, transcriptImports: 1, targetsSet: 3, guestStarts: 4, passkeyLogins: 5, attendanceLogs: 6, gradeCalcs: 0, examAdds: 0, pushSubscribes: 0, pushSends: 0, quickCommands: 0, accountDeletes: 0, dataExports: 0 },
    pages: [
      { page: 'overview', views: 3000 },
      { page: 'landing', views: 1200 },
      { page: 'eski-sayfa', views: 30 },
    ],
  };
}

afterEach(() => vi.restoreAllMocks());

describe('AdminStats', () => {
  it('toplamları gösterir; günlük tekil ziyaretçi ilk sırada ve grafikte seçili', async () => {
    vi.spyOn(api, 'adminStats').mockResolvedValue(summary());
    render(<AdminStats />);

    const tiles = within(await screen.findByRole('group', { name: 'Grafikte gösterilen' })).getAllByRole('button');
    expect(tiles.map((b) => b.textContent)).toEqual([
      'Günlük tekil ziyaretçi1.512',
      'Sayfa görüntüleme4.230',
      'Yeni kayıt2',
      'Kayıt olmadan deneme4',
      'Passkey ile giriş5',
      'Devamsızlık kaydı6',
      'Transkript yükleme1',
      'Sınav ekleme0',
      'Bildirim aboneliği0',
      'Gönderilen bildirim0',
      'Hızlı komut0',
      'Veri indirme0',
      'Silinen hesap0',
      'Not hesaplayıcı0',
      'Hedef belirleme3',
    ]);
    expect(tiles[0]).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('figure', { name: 'Günlük tekil ziyaretçi, son 30 gün' })).toBeInTheDocument();

    await userEvent.click(tiles[2]);
    expect(tiles[2]).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('figure', { name: 'Yeni kayıt, son 30 gün' })).toBeInTheDocument();
  });

  it('tablo görünümü 30 günü en yeni önce listeler', async () => {
    vi.spyOn(api, 'adminStats').mockResolvedValue(summary());
    render(<AdminStats />);
    await userEvent.click(await screen.findByText('Tablo olarak göster'));
    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows).toHaveLength(31);
    expect(within(rows[1]).getAllByRole('cell').map((c) => c.textContent)).toEqual([
      '7 Ara 2026',
      '12',
      '30',
      '2',
      '4',
      '5',
      '6',
      '1',
      '0',
      '0',
      '0',
      '0',
      '0',
      '0',
      '0',
      '3',
    ]);
  });

  it('en çok görüntülenen sayfaları adlarıyla sıralar', async () => {
    vi.spyOn(api, 'adminStats').mockResolvedValue(summary());
    render(<AdminStats />);
    const list = await screen.findByRole('list', { name: 'En çok görüntülenen sayfalar' });
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Genel Bakış3.000',
      'Tanıtım sayfası1.200',
      'eski-sayfa30',
    ]);
  });

  it('boş dönemde sıfırlar ve "Henüz görüntüleme yok." görünür', async () => {
    vi.spyOn(api, 'adminStats').mockResolvedValue({
      ...summary(),
      days: summary().days.map((d) => ({ ...d, visitors: 0, pageViews: 0, signups: 0, transcriptImports: 0, targetsSet: 0, guestStarts: 0, passkeyLogins: 0, attendanceLogs: 0, gradeCalcs: 0, examAdds: 0, pushSubscribes: 0, pushSends: 0, quickCommands: 0, accountDeletes: 0, dataExports: 0 })),
      totals: { visitors: 0, pageViews: 0, signups: 0, transcriptImports: 0, targetsSet: 0, guestStarts: 0, passkeyLogins: 0, attendanceLogs: 0, gradeCalcs: 0, examAdds: 0, pushSubscribes: 0, pushSends: 0, quickCommands: 0, accountDeletes: 0, dataExports: 0 },
      pages: [],
    });
    render(<AdminStats />);
    expect(await screen.findByText('Henüz görüntüleme yok.')).toBeInTheDocument();
    expect(screen.getByTestId('total-visitors')).toHaveTextContent('0');
  });

  it('hata mesajını gösterir', async () => {
    vi.spyOn(api, 'adminStats').mockRejectedValue(new ApiError('Bu sayfa yalnızca yöneticiler içindir', 403));
    render(<AdminStats />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Bu sayfa yalnızca yöneticiler içindir');
  });

  it('İngilizcede etiketler ve sayfa adları çevrilir', async () => {
    setLang('en', false);
    vi.spyOn(api, 'adminStats').mockResolvedValue(summary());
    render(<AdminStats />);
    expect(await screen.findByRole('heading', { name: 'Usage, last 30 days' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Daily unique visitors/ })).toHaveTextContent('1,512');
    expect(statsPageTitle('landing')).toBe('Landing page');
    expect(statsPageTitle('admin')).toBe('Admin');
  });
});

describe('niceMax', () => {
  it('eksen üst sınırını yuvarlar', () => {
    expect([0, 3, 5, 12, 47, 180, 4200].map(niceMax)).toEqual([4, 4, 5, 20, 50, 200, 5000]);
  });
});
