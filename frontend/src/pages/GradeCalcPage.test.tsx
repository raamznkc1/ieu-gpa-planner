import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import { mockSignedIn } from '../test/fixtures';

// Gerçek syllabus verisi yerine sabit bir tablo (SE 116 fixture'daki "Alıyorum" dersi)
const syllabus = vi.hoisted(() => ({ table: {} as Record<string, [string, number, number][]> }));
vi.mock('../syllabus', async (original) => ({
  ...(await original<typeof import('../syllabus')>()),
  loadSyllabus: () => Promise.resolve(syllabus.table),
}));

beforeEach(() => {
  syllabus.table = {};
  window.history.replaceState(null, '', '/not-hesaplayici');
  vi.spyOn(api, 'gradeCalc').mockResolvedValue({ setups: [], defaultTable: null });
  vi.spyOn(api, 'trackGradeCalc').mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe('Not Hesaplayıcı', () => {
  it('şablonla gereken final notunu gösterir, kaydeder ve beklenen notu yazar', async () => {
    mockSignedIn();
    const save = vi.spyOn(api, 'saveGradeSetup').mockResolvedValue(undefined);
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Vize %40 + Final %60' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Vize notu' }), '70');

    const required = screen.getByRole('list', { name: 'Gereken puanlar' });
    expect(required).toHaveTextContent('BB için finalden en az 87');
    expect(screen.getByRole('status')).toHaveTextContent('Ham not 64 → DD');
    await userEvent.click(screen.getByRole('button', { name: 'Beklenen not yap' }));
    expect(localStorage.getItem('ieu-gpa-term-picks')).toContain('DD');
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.lastCall![1]).toContain('"score":70');

    await userEvent.type(screen.getByRole('textbox', { name: 'Final notu' }), '90');
    expect(screen.queryByRole('list', { name: 'Gereken puanlar' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Sonuç' })).getByText(/Ham not 82 → BB/)).toBeInTheDocument();
  });

  it('ağırlık 100 değilse uyarır; çanda bilgi ister', async () => {
    mockSignedIn();
    vi.spyOn(api, 'saveGradeSetup').mockResolvedValue(undefined);
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Bileşen ekle' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Ağırlıkların toplamı %10');
    expect(screen.queryByRole('radio', { name: 'Hocanın sınırları' })).not.toBeInTheDocument();
    expect(screen.getByText('Hocan harf sınırlarını açıkladıysa buradaki sayıları değiştir.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Çan (bağıl)' }));
    expect(screen.getByText('Çan için sınıf ortalamasını ve standart sapmayı gir.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Örnek değerleri kullan' }));
    expect(screen.getByText('tahmini')).toBeInTheDocument();
  });

  it('syllabus yüzdelerini dersi seçince hazır getirir, düzenleyince kaydeder, istenince geri yükler', async () => {
    syllabus.table = { 'SE 116': [['MIDTERM', 1, 30], ['QUIZ', 4, 20], ['FINAL', 1, 50]] };
    mockSignedIn();
    const save = vi.spyOn(api, 'saveGradeSetup').mockResolvedValue(undefined);
    render(<App />);
    expect(await screen.findByText(/syllabus’undan geldi/)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Vize notu' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Quiz 1' })).toBeInTheDocument();
    expect(screen.queryByText(/Ağırlıkların toplamı/)).not.toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();

    await userEvent.type(screen.getByRole('textbox', { name: 'Vize notu' }), '70');
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.lastCall![1]).toContain('"weight":30');
    expect(screen.queryByText(/syllabus’undan geldi/)).not.toBeInTheDocument();

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await userEvent.click(screen.getByRole('button', { name: 'Vize %40 + Final %60' }));
    expect(screen.queryByRole('textbox', { name: 'Quiz 1' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Syllabus’tan yükle' }));
    expect(screen.getByRole('textbox', { name: 'Quiz 1' })).toBeInTheDocument();
  });

  it('birden fazla quiz: sayı sorulur, kutular açılır, kural seçilir ve tek nota dönülür', async () => {
    mockSignedIn();
    const save = vi.spyOn(api, 'saveGradeSetup').mockResolvedValue(undefined);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Vize %30 + Quiz %10 + Ödev %10 + Final %50' }));
    const quiz = within(screen.getByRole('listitem', { name: 'Quiz' }));
    expect(screen.getByText('Birden fazla ödev var mı?')).toBeInTheDocument();
    for (const name of ['Vize', 'Final']) {
      expect(within(screen.getByRole('listitem', { name })).queryByText(/Birden fazla/)).not.toBeInTheDocument();
    }

    await userEvent.type(quiz.getByRole('textbox', { name: 'Quiz notu' }), '60');
    await userEvent.click(quiz.getByRole('button', { name: 'Birden fazla quiz var mı? Evet' }));
    await userEvent.selectOptions(quiz.getByRole('combobox', { name: 'Kaç tane?' }), '5');
    expect(quiz.getByRole('textbox', { name: 'Quiz 1' })).toHaveValue('60');
    expect(quiz.getByRole('textbox', { name: 'Quiz 5' })).toHaveValue('');
    await userEvent.type(quiz.getByRole('textbox', { name: 'Quiz 2' }), '85');
    expect(quiz.getByText('Quiz ortalaman: 72,5 (bu, notunun %10’u)')).toBeInTheDocument();

    await userEvent.click(quiz.getByRole('radio', { name: 'En düşük 1 tanesi sayılmaz' }));
    expect(quiz.getByText(/Quiz ortalaman: 85 /)).toBeInTheDocument();
    await userEvent.selectOptions(quiz.getByRole('combobox', { name: 'Sayılacak not sayısı' }), '2');
    expect(quiz.getByRole('radio', { name: 'En iyi 2 tanesi sayılır' })).toBeChecked();
    expect(quiz.getByText(/Quiz ortalaman: 72,5 /)).toBeInTheDocument();
    await waitFor(() => expect(save.mock.lastCall?.[1]).toContain('"items":[60,85,null,null,null]'));

    await userEvent.click(quiz.getByRole('button', { name: 'Tek not gireceğim' }));
    expect(await quiz.findByRole('textbox', { name: 'Quiz notu' })).toHaveValue('');
  });

  it('syllabus’ta birden çok olan vize kutularıyla açılır, soru çıkmaz', async () => {
    mockSignedIn();
    syllabus.table = { 'SE 116': [['MIDTERM', 2, 50], ['FINAL', 1, 50]] };
    render(<App />);
    expect(await screen.findByRole('textbox', { name: 'Vize 2' })).toBeInTheDocument();
    expect(screen.queryByText(/Birden fazla/)).not.toBeInTheDocument();
  });

  it('syllabus verisi olmayan derste boş başlar ve düğme çıkmaz', async () => {
    mockSignedIn();
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Bileşen ekle' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Syllabus’tan yükle' })).not.toBeInTheDocument();
    expect(screen.queryByText(/syllabus’undan geldi/)).not.toBeInTheDocument();
  });
});
