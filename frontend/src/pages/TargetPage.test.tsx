import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { mockSignedIn, samplePlan } from '../test/fixtures';

beforeEach(() => {
  window.history.replaceState(null, '', '/hedef');
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

async function openWith(target: string) {
  const input = await screen.findByRole('textbox', { name: 'Hedef GNO' });
  await userEvent.clear(input);
  await userEvent.type(input, target);
}

describe('Hedef GNO', () => {
  it('varsayılan hedef GNO\'nun üstündeki ilk yarım puandır', async () => {
    mockSignedIn();
    render(<App />);
    expect(await screen.findByRole('textbox', { name: 'Hedef GNO' })).toHaveValue('3,50');
  });

  it('bu dönem ve mezuniyete kadar gereken ortalamayı ve harfi gösterir; hedef saklanır', async () => {
    mockSignedIn();
    render(<App />);
    await openWith('3,25');
    expect(screen.getByRole('region', { name: 'Bu dönem' })).toHaveTextContent('3,48≈ BA');
    expect(screen.getByRole('region', { name: 'Mezuniyete kadar' })).toHaveTextContent('222 AKTS');
    expect(localStorage.getItem('ieu-gpa-target')).toBe('3,25');
  });

  it('ulaşılamayan ve garanti hedefleri söyler', async () => {
    mockSignedIn();
    render(<App />);
    await openWith('3,9');
    expect(screen.getByRole('region', { name: 'Bu dönem' })).toHaveTextContent('Hepsinden AA alsan bile GNO en fazla 3,38');

    await userEvent.click(screen.getByRole('button', { name: 'Mezuniyet sınırı · 2,00' }));
    expect(screen.getByRole('button', { name: 'Mezuniyet sınırı · 2,00' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('region', { name: 'Bu dönem' })).toHaveTextContent('Hedef güvende');
  });

  it('geçersiz hedefte uyarı verir, sonuç göstermez', async () => {
    mockSignedIn();
    render(<App />);
    await openWith('5');
    expect(screen.getByRole('textbox', { name: 'Hedef GNO' })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('0 ile 4 arasında bir sayı yaz (ör. 3,25).')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Bu dönem' })).not.toBeInTheDocument();
  });

  it('bu dönem ders alınmıyorsa Dönemlerim\'e yönlendirir', async () => {
    mockSignedIn({ plan: { ...samplePlan, courses: samplePlan.courses.filter((c) => c.status !== 'IN_PROGRESS') } });
    render(<App />);
    await openWith('3');
    expect(screen.getByRole('region', { name: 'Bu dönem' })).toHaveTextContent('"Alıyorum" olarak işaretlenmiş ders yok');
  });

  it('menüdeki "Planı gör" hedef sayfasında gizlenir, diğer sayfalarda oraya götürür', async () => {
    localStorage.setItem('ieu-gpa-target', '3,50');
    mockSignedIn();
    window.history.replaceState(null, '', '/');
    render(<App />);
    await userEvent.click((await screen.findAllByRole('link', { name: 'Planı gör' }))[0]);
    expect(window.location.pathname).toBe('/hedef');
    expect(screen.queryByRole('link', { name: 'Planı gör' })).not.toBeInTheDocument();
  });
});
