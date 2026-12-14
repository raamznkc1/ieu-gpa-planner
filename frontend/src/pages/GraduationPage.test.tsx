import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import { course, mockSignedIn, samplePlan, sampleSummary } from '../test/fixtures';

beforeEach(() => {
  window.history.replaceState(null, '', '/mezuniyet');
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('Mezuniyet Takibi', () => {
  it('ders sayılarını, ilerlemeyi ve dönem dönem eksik dersleri gösterir', async () => {
    mockSignedIn();
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Mezuniyet Takibi' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Müfredat dersleri' })).toHaveTextContent(
      '3Tamamlanan ders1Devam eden ders1Eksik ders',
    );
    expect(screen.getByRole('region', { name: 'Mezuniyet ilerlemesi' })).toHaveTextContent('Tahmini mezuniyet');

    const second = screen.getByRole('region', { name: '2. dönem' });
    expect(second).toHaveTextContent('SE 116');
    expect(second).toHaveTextContent('Alıyorsun · 2. dönem');
    expect(screen.getByRole('region', { name: '3. dönem' })).toHaveTextContent(/CE 221.*7 AKTSAlınmadı/);
    expect(screen.queryByRole('region', { name: '1. dönem' })).not.toBeInTheDocument();
    expect(screen.getByText('Henüz alınmamış: 7 AKTS')).toBeInTheDocument();

    await userEvent.click(within(second).getByRole('link', { name: 'Döneme git →' }));
    expect(window.location.pathname + window.location.hash).toBe('/donemler#donem-2');
  });

  it('sayfada yazan toplam tabloyla tutmuyorsa iki sayıyı da söyleyip uyarır', async () => {
    mockSignedIn();
    vi.spyOn(api, 'listCurricula').mockResolvedValue([
      {
        code: 'ce',
        name: 'Bilgisayar Mühendisliği',
        nameEn: 'Computer Engineering',
        level: 'LISANS',
        faculty: 'Mühendislik Fakültesi',
        facultyEn: 'Faculty of Engineering',
        curricula: [
          { code: '2020', label: '2025 öncesi (2020–2024)', firstYear: 2020, lastYear: 2024, totalEcts: 239, statedTotalEcts: 240 },
        ],
      },
    ]);
    render(<App />);

    expect(await screen.findByRole('note')).toHaveTextContent(
      'Resmi sayfada toplam 240 AKTS yazıyor; ders tablosu 239 AKTS veriyor. Mezuniyet için bölümünle teyit et.',
    );
  });

  it('her şey tamamsa kutlar', async () => {
    const done = samplePlan.courses.map((c) => ({ ...c, status: 'TAKEN' as const, grade: 'BB' as const }));
    mockSignedIn({ plan: { ...samplePlan, courses: [...done, course({ id: 99, semester: 4, courseCode: 'X 1', curriculumRow: false })] }, summary: { ...sampleSummary, completedEcts: 240 } });
    render(<App />);
    expect(await screen.findByText('🎓 Müfredatındaki bütün dersler tamam!')).toBeInTheDocument();
  });
});
