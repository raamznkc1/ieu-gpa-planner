import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
    expect(screen.getByText('Sonuç yok')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Ara' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
