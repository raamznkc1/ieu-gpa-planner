import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserInstallState, setInstallPromptForTest } from '../install';
import { InstallApp } from './InstallApp';

afterEach(() => {
  setInstallPromptForTest(null);
  delete (navigator as { maxTouchPoints?: number }).maxTouchPoints;
  vi.restoreAllMocks();
});

describe('InstallApp', () => {
  it('tarayıcı desteklemiyorsa görünmez', () => {
    const { container } = render(<InstallApp />);
    expect(container).toBeEmptyDOMElement();
  });

  it('yükleme olayı gelince düğme çıkar; tıklanınca tarayıcının penceresi açılır ve düğme gider', async () => {
    const prompt = vi.fn().mockResolvedValue(undefined);
    render(<InstallApp />);
    setInstallPromptForTest(
      Object.assign(new Event('beforeinstallprompt'), {
        prompt,
        userChoice: Promise.resolve({ outcome: 'accepted' as const }),
      }),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Uygulamayı yükle' }));
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Uygulamayı yükle' })).not.toBeInTheDocument();
  });

  const UA = {
    iosSafari:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    iosChrome:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
    iosEdge:
      'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) EdgiOS/131.0 Mobile/15E148 Safari/605.1.15',
    iosFirefox:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/133.0 Mobile/15E148 Safari/605.1.15',
    macSafari:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
    macChrome:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    androidFirefox: 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0',
    desktopFirefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  };

  it('tarayıcı türünü ayırt eder', () => {
    expect(browserInstallState(UA.iosSafari, 5)).toBe('ios-safari');
    expect(browserInstallState(UA.iosChrome, 5)).toBe('ios-other');
    expect(browserInstallState(UA.iosEdge, 5)).toBe('ios-other');
    expect(browserInstallState(UA.iosFirefox, 5)).toBe('ios-other');
    expect(browserInstallState(UA.macSafari, 0)).toBe('mac-safari');
    expect(browserInstallState(UA.macSafari, 5)).toBe('ios-safari'); // masaüstü modundaki iPad
    expect(browserInstallState(UA.macChrome, 0)).toBe('unavailable');
    expect(browserInstallState(UA.androidFirefox, 5)).toBe('android-firefox');
    expect(browserInstallState(UA.desktopFirefox, 0)).toBe('unavailable');
  });

  it.each([
    ['iPhone Safari', UA.iosSafari, 5, "Alttaki Paylaş düğmesine dokun, sonra Ana Ekrana Ekle'yi seç."],
    ['iPhone Chrome', UA.iosChrome, 5, "Adres çubuğundaki Paylaş düğmesine dokun, sonra Ana Ekrana Ekle'yi seç."],
    ['Mac Safari', UA.macSafari, 0, "Menüden Dosya → Dock'a Ekle'yi seç."],
    ['Android Firefox', UA.androidFirefox, 5, "Menüden (⋮) Yükle / Ana ekrana ekle'yi seç."],
  ])('%s: tıklanınca o tarayıcının adımlarını gösterir', async (_name, ua, touch, text) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
    Object.defineProperty(navigator, 'maxTouchPoints', { value: touch, configurable: true });
    render(<InstallApp />);
    const button = screen.getByRole('button', { name: 'Uygulamayı yükle' });
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('note')).toHaveTextContent(text);
    if (ua !== UA.iosSafari) expect(screen.getByRole('note')).not.toHaveTextContent('Safari');
  });

  it('masaüstü Firefox gibi desteklemeyen tarayıcıda görünmez', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(UA.desktopFirefox);
    const { container } = render(<InstallApp />);
    expect(container).toBeEmptyDOMElement();
  });
});
