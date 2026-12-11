import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { api } from '../api';
import { course, mockSignedIn, sampleMe, samplePlan, sampleSummary } from '../test/fixtures';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('Genel Bakış: selamlama', () => {
  const subtitle = async () => (await screen.findByRole('heading', { level: 1, name: 'Merhaba Ayşe' })).nextElementSibling!;

  it('hedef yoksa alınan ders sayısını ve hedef belirleme bağlantısını gösterir', async () => {
    mockSignedIn();
    render(<App />);
    const text = await subtitle();
    expect(text).toHaveTextContent('Bu dönem 1 ders alıyorsun.');
    expect(within(text as HTMLElement).getByRole('link', { name: 'Hedef GNO belirle' })).toHaveAttribute('href', '/hedef');
  });

  it('kayıtlı hedef için bu dönem gereken ortalamayı yazar', async () => {
    localStorage.setItem('ieu-gpa-target', '3,25');
    mockSignedIn();
    render(<App />);
    expect(await subtitle()).toHaveTextContent('Hedefine ulaşmak için ortalama 3,48 yapman yeterli.');
  });

  it('hedef bu dönem yetişmiyorsa ulaşılabilecek en yüksek GNO söylenir', async () => {
    localStorage.setItem('ieu-gpa-target', '3,50');
    mockSignedIn();
    render(<App />);
    expect(await subtitle()).toHaveTextContent("GNO'n en fazla 3,38 olur");
  });
});

describe('Genel Bakış: bu dönem aldıkların', () => {
  it('bu dönem derslerini listeler; not seçimi tahmini anında günceller ve kayıtlı notlara dokunmaz', async () => {
    mockSignedIn();
    const simulate = vi.spyOn(api, 'simulate');
    const update = vi.spyOn(api, 'updatePlanCourse');
    render(<App />);
    const card = await screen.findByRole('region', { name: 'Bu dönem aldıkların' });
    expect(card).toHaveTextContent('SE 116');
    expect(card).toHaveTextContent('Introduction to Programming II');
    const estimate = within(card).getByRole('group', { name: 'Dönem sonu tahmini' });
    expect(estimate).toHaveTextContent('DNO 3,00');
    expect(within(estimate).getByTestId('projected-gno')).toHaveTextContent('3,13');
    expect(estimate).toHaveTextContent('−0,04 şimdiye göre');

    await userEvent.selectOptions(within(card).getByRole('combobox', { name: 'SE 116 hedef notu' }), 'AA');
    expect(estimate).toHaveTextContent('DNO 4,00');
    expect(within(estimate).getByTestId('projected-gno')).toHaveTextContent('3,38');
    expect(estimate).toHaveTextContent('+0,21 şimdiye göre');
    expect(screen.getByRole('region', { name: 'Dönem sonu tahmini GNO' })).toHaveTextContent('3,38DNO 4,00 · +0,21 şimdiye göre');
    expect(simulate).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it('seçim sayfa yenilenince geri gelir', async () => {
    localStorage.setItem('ieu-gpa-term-picks', JSON.stringify({ 'SE 116': 'CC' }));
    mockSignedIn();
    render(<App />);
    const card = await screen.findByRole('region', { name: 'Bu dönem aldıkların' });
    expect(within(card).getByRole('combobox', { name: 'SE 116 hedef notu' })).toHaveValue('CC');
    expect(within(card).getByTestId('projected-gno')).toHaveTextContent('2,88');
  });

  it('bu dönem ders yoksa Dönemlerim sayfasına yönlendirir', async () => {
    mockSignedIn({ plan: { ...samplePlan, courses: samplePlan.courses.filter((c) => c.status !== 'IN_PROGRESS') } });
    render(<App />);
    const card = await screen.findByRole('region', { name: 'Bu dönem aldıkların' });
    expect(card).toHaveTextContent('Bu dönem aldığın ders yok.');
    expect(within(card).getByRole('link', { name: 'Dönemlerim' })).toHaveAttribute('href', '/donemler');
  });
});

describe('Genel Bakış: mezuniyet halkası', () => {
  it('tamamlanan, alınan ve kalan AKTS ile tahmini mezuniyeti gösterir', async () => {
    mockSignedIn();
    render(<App />);
    const card = await screen.findByRole('region', { name: 'Mezuniyet' });
    expect(within(card).getByRole('img')).toHaveAccessibleName(
      'Mezuniyet: %8 tamamlandı, 6 AKTS alınıyor, 216 AKTS kaldı',
    );
    expect(card).toHaveTextContent('18 AKTS tamam');
    expect(card).toHaveTextContent('6 AKTS alınıyor');
    expect(card).toHaveTextContent('216 AKTS kaldı');
    expect(card).toHaveTextContent('Tahmini: 2028 Bahar');
    expect(within(card).getAllByTestId('ring-segment')).toHaveLength(2);
  });
});

describe('Genel Bakış: hedef kartı', () => {
  // Menüdeki hedef kartı da aynı adı taşıyabilir; sağ sütundakini al
  const targetCard = async (name: string) =>
    within(await screen.findByRole('complementary', { name: 'Bu dönem' })).getByRole('region', { name });

  it('hedef yoksa Hedef belirle butonu gösterir', async () => {
    mockSignedIn();
    render(<App />);
    const card = await targetCard('Hedef GNO');
    expect(within(card).getByRole('link', { name: /Hedef belirle/ })).toHaveAttribute('href', '/hedef');
    expect(within(card).queryByRole('progressbar')).toBeNull();
  });

  it('bu dönem gereken ortalamayı ve seçimlerle çıkan DNO’yu gösterir; seçim değişince güncellenir', async () => {
    localStorage.setItem('ieu-gpa-target', '3,25');
    mockSignedIn();
    render(<App />);
    const card = await targetCard('Hedef GNO: 3,25');
    expect(card).toHaveTextContent('Bu dönem en az 3,48 ortalama yapman gerekiyor. Şu anki seçimlerinle 3,00 çıkıyor.');
    expect(within(card).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '86');

    const picks = screen.getByRole('region', { name: 'Bu dönem aldıkların' });
    await userEvent.selectOptions(within(picks).getByRole('combobox', { name: 'SE 116 hedef notu' }), 'AA');
    expect(card).toHaveTextContent('Şu anki seçimlerinle 4,00 çıkıyor.');
    expect(within(card).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  });

  it('hedef bu dönem yetişmiyorsa ulaşılabilecek en yüksek GNO’yu söyler', async () => {
    localStorage.setItem('ieu-gpa-target', '3,50');
    mockSignedIn();
    render(<App />);
    const card = await targetCard('Hedef GNO: 3,50');
    expect(card).toHaveTextContent("GNO'n en fazla 3,38 olur");
  });
});

describe('Genel Bakış', () => {
  it('adla selamlar; GNO, değişim, son DNO ve AKTS kartlarını gösterir', async () => {
    mockSignedIn();
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Merhaba Ayşe' })).toBeInTheDocument();

    const gpa = screen.getByRole('region', { name: 'Genel not ortalaması' });
    expect(within(gpa).getByTestId('gno')).toHaveTextContent('3,17');
    expect(gpa).toHaveTextContent('−0,33');
    expect(gpa).toHaveTextContent('Önceki dönem sonu: 3,50');

    expect(screen.getByRole('region', { name: "Son dönemin DNO'su" })).toHaveTextContent('2,502. dönem · 6 AKTS');
    expect(screen.getByRole('region', { name: 'Tamamlanan AKTS' })).toHaveTextContent('18 / 240');
    expect(screen.getByRole('region', { name: 'Dönem sonu tahmini GNO' })).toHaveTextContent('3,13DNO 3,00 · −0,04 şimdiye göre');
  });

  it('GNO ve DNO kartlarında son dönemlerin gidişatını küçük grafikle gösterir', async () => {
    mockSignedIn();
    render(<App />);
    const gpa = await screen.findByRole('region', { name: 'Genel not ortalaması' });
    expect(within(gpa).getByTestId('sparkline')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: "Son dönemin DNO'su" })).getByTestId('sparkline')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Tamamlanan AKTS' })).queryByTestId('sparkline')).toBeNull();
  });

  it('ad yoksa yalnızca "Merhaba" der', async () => {
    mockSignedIn({ me: { ...sampleMe, displayName: null } });
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Merhaba' })).toBeInTheDocument();
  });

  it('grafik GNO ve DNO’yu birlikte gösterir; ipucunda dönemin takvim adı yazar', async () => {
    mockSignedIn();
    render(<App />);
    const chart = await screen.findByRole('img', { name: /Dönemlere göre GNO ve DNO grafiği/ });
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent('1. dönem · 2023-24 Güz');
    expect(screen.getByRole('status')).toHaveTextContent('GNO3,50');
    expect(screen.getByRole('status')).toHaveTextContent('DNO3,50');
  });

  it('Öneri: düşük notlu ders yoksa en çok AKTS’li dersleri öne çıkarır; simülasyona seçilen notlarla gider', async () => {
    localStorage.setItem('ieu-gpa-term-picks', JSON.stringify({ 'SE 116': 'BA' }));
    mockSignedIn();
    const simulate = vi
      .spyOn(api, 'simulateTerms')
      .mockResolvedValue({ currentGpa: 3.17, currentEcts: 18, simulatedGpa: 3.25, simulatedEcts: 24, difference: 0.08, terms: [] });
    render(<App />);
    const card = await screen.findByRole('region', { name: 'Öneri' });
    expect(card).toHaveTextContent("Tekrar alman gereken düşük notlu ders yok. GNO'nu en çok en yüksek AKTS'li derslerin etkiler");
    expect(card).not.toHaveTextContent('Hepsi');
    const items = within(within(card).getByRole('list', { name: "En çok AKTS'li dersler" })).getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual(['SE 1166 AKTSbir harf: ±0,13 GNO']);

    await userEvent.click(within(card).getByRole('button', { name: 'Simülasyonda dene' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Not Simülasyonu' })).toBeInTheDocument();
    expect(screen.getByLabelText('SE 116 notu')).toHaveValue('BA');
    await waitFor(() => expect(simulate).toHaveBeenCalled());
    expect(JSON.stringify(simulate.mock.calls.at(-1))).toContain('{"courseCode":"SE 116","ects":6,"grade":"BA"}');
  });

  it('Öneri: hedef varsa ipucunda bu dönem gereken ortalamayı söyler', async () => {
    localStorage.setItem('ieu-gpa-target', '3,25');
    mockSignedIn();
    render(<App />);
    const card = await screen.findByRole('region', { name: 'Öneri' });
    expect(card).toHaveTextContent('Hedefine ulaşmak için bu dönem en az 3,48 ortalama gerekiyor');
  });

  it('Öneri: FF/FD/DD notlu derslerden en etkili ikisini gösterir', async () => {
    const plan = {
      ...samplePlan,
      courses: [
        ...samplePlan.courses,
        course({ id: 6, semester: 1, courseCode: 'PHYS 101', status: 'TAKEN', grade: 'FF' }),
        course({ id: 7, semester: 2, courseCode: 'ENG 102', status: 'TAKEN', grade: 'DD', ects: 4 }),
        course({ id: 8, semester: 2, courseCode: 'TURK 100', status: 'TAKEN', grade: 'FD', ects: 2 }),
      ],
    };
    mockSignedIn({ plan });
    render(<App />);
    const card = await screen.findByRole('region', { name: 'Öneri' });
    expect(card).toHaveTextContent("FF aldığın PHYS 101 dersini tekrar alıp CC ile geçersen GNO'n");
    const items = within(within(card).getByRole('list', { name: 'Tekrar alınabilecek dersler' })).getAllByRole('listitem');
    expect(items.map((li) => li.textContent?.split('+')[0])).toEqual(['PHYS 101FF → CC', 'ENG 102DD → BB']);
  });

  it('dönem kartları yıl etiketini ve en iyi dönemi gösterir; tıklanınca o döneme gider', async () => {
    mockSignedIn();
    render(<App />);
    const strip = await screen.findByRole('region', { name: 'Dönemlerim' });
    const first = within(strip).getByRole('link', { name: /1\. dönem/ });
    expect(first).toHaveTextContent('En iyi');
    expect(within(first).getByTestId('term-bar')).toHaveClass('bg-emerald-500'); // DNO 3,50
    expect(within(strip).getByRole('link', { name: /2\. dönem/ }).querySelector('[data-testid="term-bar"]')).toHaveClass(
      'bg-amber-400', // DNO 2,50
    );
    expect(first).toHaveTextContent('2023-24 Güz');
    expect(first).toHaveTextContent('3,50');
    expect(first).toHaveAttribute('href', '/donemler#donem-1');
    await userEvent.click(within(strip).getByRole('link', { name: /2\. dönem/ }));
    expect(window.location.pathname + window.location.hash).toBe('/donemler#donem-2');
  });

  it('devam eden dönem "Aktif" rozeti ve "Devam" değeriyle gösterilir', async () => {
    mockSignedIn({
      summary: {
        ...sampleSummary,
        terms: [
          { semester: 1, label: '1. Dönem', termGpa: 3.5, termEcts: 12, cumulativeGpa: 3.5 },
          { semester: 2, label: '2. Dönem', termGpa: null, termEcts: 0, cumulativeGpa: null },
        ],
      },
    });
    render(<App />);
    const strip = await screen.findByRole('region', { name: 'Dönemlerim' });
    const ongoing = within(strip).getByRole('link', { name: /2\. dönem/ });
    expect(ongoing).toHaveTextContent('Aktif');
    expect(ongoing).toHaveTextContent('Devam');
    expect(ongoing).toHaveTextContent('6 AKTS alınıyor');
  });

  it('notu olmayan planda GNO tire, grafik ve dönem şeridi yok', async () => {
    mockSignedIn({
      summary: { ...sampleSummary, cumulativeGpa: null, completedEcts: 0, countedEcts: 0, terms: [] },
    });
    render(<App />);
    expect(await screen.findByTestId('gno')).toHaveTextContent('—');
    expect(screen.queryByRole('heading', { name: 'Ortalama gelişimi' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Genel not ortalaması' })).toHaveTextContent(
      'Notlarını girdikçe hesaplanır',
    );
  });

  it('hızlı işlemler ilgili sayfaları açar', async () => {
    mockSignedIn();
    render(<App />);
    const actions = await screen.findByRole('region', { name: 'Hızlı işlemler' });
    await userEvent.click(within(actions).getByRole('link', { name: /Not simülasyonu/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Not Simülasyonu' })).toBeInTheDocument();
  });
});
