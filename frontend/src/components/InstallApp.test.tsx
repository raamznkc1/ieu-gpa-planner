import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setInstallPromptForTest } from '../install';
import { InstallApp } from './InstallApp';

afterEach(() => {
  setInstallPromptForTest(null);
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

  it("iPhone'da Ana Ekrana Ekle adımlarını gösterir", async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    render(<InstallApp />);
    const button = screen.getByRole('button', { name: 'Uygulamayı yükle' });
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('note')).toHaveTextContent('Ana Ekrana Ekle');
  });
});
