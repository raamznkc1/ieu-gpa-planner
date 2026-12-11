import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import { mockSignedIn, sampleMe, samplePlan } from '../test/fixtures';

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
    expect(screen.getByRole('region', { name: 'Bu dönem' })).toHaveTextContent('3,48→ derslerin çoğu BA, bir kısmı BB');
    expect(screen.getByRole('region', { name: 'Mezuniyete kadar' })).toHaveTextContent('222 AKTS');
    expect(screen.getByRole('region', { name: 'Dönem dönem yol haritası' })).toBeInTheDocument();
    await waitFor(() => expect(api.updateTarget).toHaveBeenLastCalledWith(3.25));
  });

  it('yol haritasında gerçek AKTS ile dönem şeritleri, kilometre taşları ve simülasyona geçiş vardır', async () => {
    mockSignedIn();
    render(<App />);
    await openWith('3,50');
    const road = screen.getByRole('region', { name: 'Dönem dönem yol haritası' });
    expect(within(road).queryByText('Tablo olarak göster')).not.toBeInTheDocument();
    expect(within(road).getByText(/Onur 3,00 · şimdiden geçtin/)).toBeInTheDocument();
    expect(within(road).getByText(/Yüksek onur 3,50 · /)).toBeInTheDocument();
    expect(within(road).getByText(/6 AKTS · gereken DNO/)).toBeInTheDocument();
    await userEvent.click(within(road).getAllByRole('button', { name: /simülasyonda dene/ })[0]);
    expect(window.location.pathname).toBe('/simulasyon');
    expect(await screen.findByLabelText('SE 116 notu')).toHaveValue('AA');
  });

  it('tarayıcıdaki eski hedefi hesaba taşır; hesaptaki hedef varsa onu gösterir', async () => {
    localStorage.setItem('ieu-gpa-target', '3,25');
    mockSignedIn();
    const first = render(<App />);
    await waitFor(() => expect(api.updateTarget).toHaveBeenCalledWith(3.25));
    await waitFor(() => expect(localStorage.getItem('ieu-gpa-target')).toBeNull());
    first.unmount();

    mockSignedIn({ me: { ...sampleMe, targetGpa: 3.8 } });
    render(<App />);
    expect(await screen.findByDisplayValue('3,80')).toBeInTheDocument();
  });

  it('ulaşılamayan ve garanti hedefleri söyler', async () => {
    mockSignedIn();
    render(<App />);
    await openWith('3,9');
    expect(screen.getByRole('region', { name: 'Bu dönem' })).toHaveTextContent('Bu dönem ulaşılamaz');
    expect(screen.getByRole('region', { name: 'Bu dönem' })).toHaveTextContent('Mezuniyete kadar ulaşılabilir: ortalama 3,96');
    expect(screen.getByRole('region', { name: 'Bu dönem' })).toHaveTextContent('Her dersten AA alırsan GNO en fazla 3,38');

    await userEvent.click(screen.getByRole('button', { name: 'Mezuniyet sınırı · 2,00' }));
    expect(screen.getByRole('button', { name: 'Mezuniyet sınırı · 2,00' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('region', { name: 'Bu dönem' })).toHaveTextContent('Hedef güvende');
  });

  it('ders ders öneri sunar; not değiştirince sonuç güncellenir', async () => {
    mockSignedIn();
    render(<App />);
    await openWith('3,25');
    const card = within(screen.getByRole('region', { name: 'Ders ders öneri' }));
    expect(card.getByRole('combobox', { name: 'SE 116 önerilen not' })).toHaveValue('BA');
    expect(card.getByRole('status')).toHaveTextContent('✓ Hedefe ulaşıyor');
    await userEvent.selectOptions(card.getByRole('combobox', { name: 'SE 116 önerilen not' }), 'CC');
    expect(card.getByRole('status')).toHaveTextContent('✕ Hedefin altında');
    await userEvent.click(card.getByRole('button', { name: /^Hepsi AA/ }));
    expect(card.getByRole('combobox', { name: 'SE 116 önerilen not' })).toHaveValue('AA');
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
