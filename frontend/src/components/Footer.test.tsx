import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { Footer } from './Footer';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Footer', () => {
  it('geliştiriciyi, GitHub bağlantısını ve resmi site olmadığı notunu gösterir', async () => {
    vi.spyOn(api, 'siteInfo').mockResolvedValue({ linkedinUrl: null });
    render(<Footer />);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent('Ramazan Koç tarafından geliştirildi');
    expect(footer).toHaveTextContent("Bu site İzmir Ekonomi Üniversitesi'nin resmi sitesi değildir.");
    const github = screen.getByRole('link', { name: 'GitHub' });
    expect(github).toHaveAttribute('href', 'https://github.com/raamznkc1');
    expect(github).toHaveAttribute('target', '_blank');
    expect(github).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('LinkedIn adresi ayarlıysa simgeyi gösterir', async () => {
    vi.spyOn(api, 'siteInfo').mockResolvedValue({ linkedinUrl: 'https://www.linkedin.com/in/deneme' });
    render(<Footer />);
    expect(await screen.findByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/deneme',
    );
  });

  it('LinkedIn adresi boşsa ya da okunamazsa simge gizlenir', async () => {
    const info = vi.spyOn(api, 'siteInfo').mockResolvedValue({ linkedinUrl: null });
    const { unmount } = render(<Footer />);
    await vi.waitFor(() => expect(info).toHaveBeenCalled());
    expect(screen.queryByRole('link', { name: 'LinkedIn' })).not.toBeInTheDocument();
    unmount();

    vi.spyOn(api, 'siteInfo').mockRejectedValue(new Error('ağ yok'));
    render(<Footer />);
    await Promise.resolve();
    expect(screen.queryByRole('link', { name: 'LinkedIn' })).not.toBeInTheDocument();
  });

  it('site bilgisi isteği token göndermez', async () => {
    localStorage.setItem('ieu-gpa-token', 'eski-token');
    localStorage.setItem('ieu-gpa-email', 'ayse@std.ieu.edu.tr');
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ linkedinUrl: null }), { status: 200 }));
    await api.siteInfo();
    const headers = new Headers((fetchSpy.mock.calls[0][1] as RequestInit).headers);
    expect(headers.has('Authorization')).toBe(false);
    localStorage.clear();
  });
});
