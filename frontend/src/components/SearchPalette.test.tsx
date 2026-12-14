import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import { mockSignedIn, samplePlan } from '../test/fixtures';
import { normalize, searchResults } from './SearchPalette';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('normalize', () => {
  it('büyük/küçük harf, Türkçe karakter ve boşluğu yok sayar', () => {
    expect(normalize('CE 221')).toBe(normalize('ce221'));
    expect(normalize('Dönemlerim')).toBe('donemlerim');
    expect(normalize('İŞLETME Iğdır')).toBe('isletmeigdir');
  });
});

describe('searchResults', () => {
  it('boş aramada sayfalar; aramada önce kodla başlayan dersler', () => {
    expect(searchResults('', samplePlan.courses, ['overview', 'target']).map((r) => r.key)).toEqual([
      'page-overview',
      'page-target',
    ]);
    const hits = searchResults('math', samplePlan.courses, []).map((r) => r.key);
    expect(hits).toEqual(['course-1', 'course-3']);
    expect(searchResults('programming', samplePlan.courses, []).map((r) => r.key)).toEqual(['course-2', 'course-4']);
    expect(searchResults('hedef', samplePlan.courses, ['target']).map((r) => r.key)).toEqual(['page-target']);
  });
});

describe('SearchPalette', () => {
  it('Ctrl K ile açılır; ders seçilince o döneme gider ve kapanır', async () => {
    mockSignedIn();
    render(<App />);
    await screen.findByRole('button', { name: 'Ders veya sayfa ara (Ctrl K)' });
    await userEvent.keyboard('{Control>}k{/Control}');
    const dialog = screen.getByRole('dialog', { name: 'Ara' });
    const input = within(dialog).getByRole('combobox');
    expect(input).toHaveFocus();

    await userEvent.type(input, 'se116');
    const options = within(dialog).getAllByRole('option');
    expect(options[0]).toHaveTextContent('SE 116');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Enter}');

    expect(screen.queryByRole('dialog', { name: 'Ara' })).not.toBeInTheDocument();
    expect(window.location.pathname + window.location.hash).toBe('/donemler#donem-2');
    expect(await screen.findByRole('heading', { level: 1, name: 'Dönemlerim' })).toBeInTheDocument();
  });

  it('oklarla sayfa seçilir; Esc kapatır ve düğmeye odak döner', async () => {
    mockSignedIn();
    render(<App />);
    const trigger = await screen.findByRole('button', { name: 'Ders veya sayfa ara (Ctrl K)' });
    await userEvent.click(trigger);
    // Genel Bakış'taki not seçicileri de combobox; aramayı pencerenin içinde ara
    const dialog = screen.getByRole('dialog', { name: 'Ara' });
    await userEvent.type(within(dialog).getByRole('combobox'), 'mezuniyet');
    expect(within(dialog).getAllByRole('option')).toHaveLength(1);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(window.location.pathname).toBe('/mezuniyet');

    await userEvent.click(trigger);
    await userEvent.type(within(screen.getByRole('dialog', { name: 'Ara' })).getByRole('combobox'), 'zzzz');
    expect(screen.getByText('Anlayamadım. Örnekler:')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Ara' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});

describe('hızlı komut', () => {
  async function openPalette() {
    render(<App />);
    await screen.findByRole('button', { name: 'Ders veya sayfa ara (Ctrl K)' });
    await userEvent.keyboard('{Control>}k{/Control}');
    return within(screen.getByRole('dialog', { name: 'Ara' })).getByRole('combobox');
  }

  it('devamsızlığı önizler, Enter ile kaydeder ve geri alır', async () => {
    mockSignedIn();
    const settings = { theoryHours: 3, practiceHours: 0, weeks: 14, theoryLimit: 70, practiceLimit: 80, theoryAllowance: null, practiceAllowance: null, schedule: [] };
    vi.spyOn(api, 'attendance').mockResolvedValue({
      courses: [{ courseId: 4, courseCode: 'SE 116', courseName: 'x', ects: 6, settings, theory: null, practice: null, status: null, absences: [] }],
    });
    const add = vi.spyOn(api, 'addAbsence').mockResolvedValue({ id: 9, date: '2026-01-01', hours: 2, kind: 'THEORY' });
    const remove = vi.spyOn(api, 'deleteAbsence').mockResolvedValue(undefined);

    await userEvent.type(await openPalette(), 'se116 2 saat gitmedim');
    expect(await screen.findByText(/SE 116 · .* · 2 saat devamsızlık \(Teorik\)/)).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');

    expect(add).toHaveBeenCalledWith(4, expect.objectContaining({ hours: 2, kind: 'THEORY' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Geri al' }));
    expect(remove).toHaveBeenCalledWith(9);
  });

  it('alınmayan derste önce durumu ve haftalık saati sorar, sonra kaydeder; geri alınca ikisi de döner', async () => {
    mockSignedIn();
    const settings = { theoryHours: 3, practiceHours: 0, weeks: 14, theoryLimit: 70, practiceLimit: 80, theoryAllowance: null, practiceAllowance: null, schedule: [] };
    const entry = { courseId: 5, courseCode: 'CE 221', courseName: 'x', ects: 7, theory: null, practice: null, status: null, absences: [] };
    let status: 'NOT_TAKEN' | 'IN_PROGRESS' = 'NOT_TAKEN';
    let saved = false;
    vi.spyOn(api, 'getPlan').mockImplementation(async () => ({
      ...samplePlan,
      courses: samplePlan.courses.map((c) => (c.id === 5 ? { ...c, status } : c)),
    }));
    vi.spyOn(api, 'attendance').mockImplementation(async () => ({
      courses: status === 'IN_PROGRESS' ? [{ ...entry, settings: saved ? settings : null }] : [],
    }));
    const update = vi.spyOn(api, 'updatePlanCourse').mockImplementation(async (_, body) => {
      status = body.status as typeof status;
      return samplePlan.courses[4];
    });
    const save = vi.spyOn(api, 'saveAttendanceSettings').mockImplementation(async () => {
      saved = true;
      return settings;
    });
    const add = vi.spyOn(api, 'addAbsence').mockResolvedValue({ id: 9, date: '2026-01-01', hours: 1, kind: 'THEORY' });
    vi.spyOn(api, 'deleteAbsence').mockResolvedValue(undefined);

    await userEvent.type(await openPalette(), 'ce221 gitmedim');
    expect(screen.getByText('CE 221 dersini bu dönem alıyor musun?')).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    expect(update).toHaveBeenCalledWith(5, { status: 'IN_PROGRESS', grade: null });

    const form = await screen.findByRole('form', { name: 'CE 221 haftada kaç saat?' });
    expect(within(form).getByLabelText('Teorik')).toHaveValue(3);
    expect(add).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}{Enter}');

    await screen.findByRole('button', { name: 'Geri al' });
    expect(save).toHaveBeenCalledWith(5, expect.objectContaining({ theoryHours: 3, practiceHours: 0 }));
    expect(add).toHaveBeenCalledWith(5, expect.objectContaining({ hours: 1, kind: 'THEORY' }));
    await userEvent.click(screen.getByRole('button', { name: 'Geri al' }));
    expect(update).toHaveBeenLastCalledWith(5, { status: 'NOT_TAKEN', grade: null });
  });

  it('hedefi kaydeder, komutu geçmişe yazar; Tab tamamlar', async () => {
    mockSignedIn();
    const input = await openPalette();
    await userEvent.type(input, 'hed');
    await userEvent.keyboard('{Tab}');
    expect(input).toHaveValue('hedef ');
    await userEvent.type(input, '3.5');
    await userEvent.keyboard('{Enter}');

    expect(await screen.findByRole('status')).toHaveTextContent('Kaydedildi: Hedef GNO: 3,50');
    await userEvent.keyboard('{Control>}k{/Control}');
    expect(within(screen.getByRole('dialog', { name: 'Ara' })).getAllByRole('option')[0]).toHaveTextContent('hedef 3.5');
  });
});
