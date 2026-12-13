import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import { mockSignedIn, sampleMe } from '../test/fixtures';
import { deviceName, keyBytes } from '../push';

beforeEach(() => {
  window.history.replaceState(null, '', '/ayarlar');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

/** jsdom'da Push API yok: destekleyen bir tarayıcı taklidi. */
function supportedBrowser() {
  const requestPermission = vi.fn().mockResolvedValue('denied');
  vi.stubGlobal('PushManager', class {});
  vi.stubGlobal('Notification', { permission: 'default', requestPermission });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { getRegistration: vi.fn().mockResolvedValue(undefined) },
  });
  return requestPermission;
}

describe('Ayarlar: bildirimler', () => {
  it('izni yalnızca tıklayınca ister; tür anahtarını kaydeder', async () => {
    const requestPermission = supportedBrowser();
    mockSignedIn();
    const save = vi.spyOn(api, 'savePushPreferences').mockImplementation(async (p) => p);
    render(<App />);
    const enable = await screen.findByRole('button', { name: 'Bildirimleri aç' });
    expect(requestPermission).not.toHaveBeenCalled();

    await userEvent.click(enable);
    expect(requestPermission).toHaveBeenCalledOnce();
    expect(await screen.findByText('Bildirim izni verilmedi.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: /Sınav hatırlatması/ }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ examReminder: false, classReminder: true }));
  });

  it('desteklemeyen tarayıcıda bilgi mesajı gösterir', async () => {
    delete (navigator as { serviceWorker?: unknown }).serviceWorker;
    mockSignedIn();
    render(<App />);
    expect(await screen.findByText('Bu tarayıcı bildirimleri desteklemiyor.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bildirimleri aç' })).not.toBeInTheDocument();
  });

  it('misafire kayıt çağrısı gösterir', async () => {
    mockSignedIn({ me: { ...sampleMe, guest: true } });
    render(<App />);
    expect(await screen.findByText('Bildirimler için ücretsiz kayıt ol.')).toBeInTheDocument();
    expect(api.push).not.toHaveBeenCalled();
  });
});

describe('push yardımcıları', () => {
  it('cihaz adı ve anahtar baytları', () => {
    expect(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Version/18.0 Safari/604.1')).toBe('iPhone · Safari');
    expect(deviceName('Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537.36 Edg/130')).toBe('Windows · Edge');
    expect([...keyBytes('BAEC_w')]).toEqual([4, 1, 2, 255]);
  });
});
