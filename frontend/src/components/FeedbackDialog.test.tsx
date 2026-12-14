import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '../api';
import { FeedbackDialog } from './FeedbackDialog';
import { Footer } from './Footer';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

const thanks = { message: 'Teşekkürler! Mesajın bize ulaştı.' };

describe('FeedbackDialog', () => {
  it('altbilgideki bağlantı formu açar, Vazgeç ve Esc kapatır', async () => {
    vi.spyOn(api, 'siteInfo').mockResolvedValue({ linkedinUrl: null, programCount: 35, facultyCount: 8 });
    render(<Footer />);
    const link = screen.getByRole('button', { name: '💬 Öneri / Hata bildir' });
    await userEvent.click(link);
    expect(screen.getByRole('dialog', { name: '💬 Öneri / Hata bildir' })).toBeInTheDocument();
    expect(screen.getByLabelText('Mesaj')).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(link).toHaveFocus();

    await userEvent.click(link);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('tür, mesaj ve isteğe bağlı e-postayı gönderir; bal küpü boş gider', async () => {
    const onSend = vi.fn().mockResolvedValue(thanks);
    render(<FeedbackDialog onClose={vi.fn()} onSend={onSend} />);

    await userEvent.click(screen.getByRole('radio', { name: '🐞 Hata' }));
    await userEvent.type(screen.getByLabelText('Mesaj'), '  Grafik mobilde taşıyor  ');
    await userEvent.click(screen.getByRole('button', { name: 'Gönder' }));

    expect(onSend).toHaveBeenCalledWith({
      type: 'BUG',
      message: 'Grafik mobilde taşıyor',
      contactEmail: null,
      website: '',
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Teşekkürler! Mesajın bize ulaştı.');
  });

  it('giriş yapılmışsa e-postayı önerir, kullanıcı değiştirebilir', async () => {
    const onSend = vi.fn().mockResolvedValue(thanks);
    render(<FeedbackDialog defaultEmail="ayse@std.ieu.edu.tr" onClose={vi.fn()} onSend={onSend} />);
    const email = screen.getByLabelText(/İletişim e-postası/);
    expect(email).toHaveValue('ayse@std.ieu.edu.tr');
    await userEvent.clear(email);
    await userEvent.type(email, 'baska@ornek.test');
    await userEvent.type(screen.getByLabelText('Mesaj'), 'Merhaba');
    await userEvent.click(screen.getByRole('button', { name: 'Gönder' }));
    expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ type: 'SUGGESTION', contactEmail: 'baska@ornek.test' }));
  });

  it('mesaj en fazla 2000 karakter; sayaç gösterilir; boş mesaj gönderilmez', async () => {
    const onSend = vi.fn();
    render(<FeedbackDialog onClose={vi.fn()} onSend={onSend} />);
    const textarea = screen.getByLabelText('Mesaj');
    expect(textarea).toHaveAttribute('maxLength', '2000');
    await userEvent.type(textarea, 'abc');
    expect(screen.getByText('3 / 2000')).toBeInTheDocument();

    await userEvent.clear(textarea);
    await userEvent.type(textarea, '   ');
    await userEvent.click(screen.getByRole('button', { name: 'Gönder' }));
    expect(screen.getByText('Mesaj boş olamaz')).toBeInTheDocument();
    expect(onSend).not.toHaveBeenCalled();
  });

  it('sunucunun alan hatalarını ve sınır mesajını gösterir', async () => {
    const onSend = vi
      .fn()
      .mockRejectedValueOnce(new ApiError('Gönderilen veri geçersiz', 400, { contactEmail: 'Geçerli bir e-posta girin' }))
      .mockRejectedValueOnce(new ApiError('Çok fazla mesaj gönderdin. 42 dakika sonra tekrar dene.', 429));
    render(<FeedbackDialog onClose={vi.fn()} onSend={onSend} />);
    await userEvent.type(screen.getByLabelText('Mesaj'), 'Merhaba');
    await userEvent.click(screen.getByRole('button', { name: 'Gönder' }));
    expect(await screen.findByText('Geçerli bir e-posta girin')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Gönder' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('42 dakika sonra tekrar dene');
  });

  it('bal küpü alanı görünmez ve klavyeyle ulaşılamaz', () => {
    render(<FeedbackDialog onClose={vi.fn()} />);
    const honeypot = document.querySelector('input[name="website"]')!;
    expect(honeypot).toHaveAttribute('tabIndex', '-1');
    expect(honeypot.closest('[aria-hidden="true"]')).not.toBeNull();
    // Erişilebilirlik ağacında yok (ekran okuyucu duyurmaz)
    expect(screen.queryByRole('textbox', { name: 'Web siteniz' })).not.toBeInTheDocument();
  });

  it('istek token göndermez, giriş yapılmamışken de çalışır', async () => {
    localStorage.setItem('ieu-gpa-token', 'eski-token');
    localStorage.setItem('ieu-gpa-email', 'ayse@std.ieu.edu.tr');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(thanks), { status: 202 }));
    await api.sendFeedback({ type: 'OTHER', message: 'Selam', contactEmail: null, website: '' });
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('/api/feedback');
    expect(new Headers((init as RequestInit).headers).has('Authorization')).toBe(false);
    expect(JSON.parse((init as RequestInit).body as string)).toEqual({
      type: 'OTHER',
      message: 'Selam',
      contactEmail: null,
      website: '',
    });
  });
});
