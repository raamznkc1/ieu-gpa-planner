import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import { mockSignedIn, samplePlan } from '../test/fixtures';
import { startYearOptions } from './SettingsPage';

beforeEach(() => {
  window.history.replaceState(null, '', '/ayarlar');
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('startYearOptions', () => {
  it('son 10 akademik yıl; Eylül\'den önce yeni yıl başlamamıştır', () => {
    expect(startYearOptions(null, new Date(2026, 11, 6))).toEqual([
      2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017,
    ]);
    expect(startYearOptions(null, new Date(2026, 5, 1))[0]).toBe(2025);
    expect(startYearOptions(2010, new Date(2026, 11, 6)).at(-1)).toBe(2010);
  });
});

describe('Ayarlar: başlangıç yılı', () => {
  it('kayıtlı yılı gösterir; değiştirince sunucuya gönderir, "Belirtilmedi" siler', async () => {
    mockSignedIn();
    const save = vi.spyOn(api, 'setStartYear').mockResolvedValue({ ...samplePlan, startYear: 2022 });
    render(<App />);
    const select = await screen.findByRole('combobox', { name: '1. dönem' });
    expect(select).toHaveValue('2023');
    expect(screen.getByRole('option', { name: '2023-24 Güz' })).toBeInTheDocument();

    await userEvent.selectOptions(select, '2022');
    expect(save).toHaveBeenCalledWith(2022);
    await userEvent.selectOptions(select, '');
    expect(save).toHaveBeenLastCalledWith(null);
  });
});

describe('Ayarlar: transkripti kaldır / planı sıfırla', () => {
  it('onay alınca sunucuya gönderir; onay yoksa hiçbir şey yapmaz', async () => {
    const withTranscript = {
      ...samplePlan,
      courses: samplePlan.courses.map((c, i) => (i === 0 ? { ...c, source: 'TRANSCRIPT' as const } : c)),
    };
    mockSignedIn({ plan: withTranscript });
    const clear = vi.spyOn(api, 'clearTranscript').mockResolvedValue(samplePlan);
    const reset = vi.spyOn(api, 'resetPlan').mockResolvedValue(samplePlan);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: 'Planı sıfırla' }));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('geri alınamaz'));
    expect(reset).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    await userEvent.click(screen.getByRole('button', { name: 'Transkripti kaldır' }));
    expect(clear).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Planı sıfırla' }));
    expect(reset).toHaveBeenCalled();
  });
});
