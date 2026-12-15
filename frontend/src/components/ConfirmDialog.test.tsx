import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmHost, confirmDialog } from './ConfirmDialog';

describe('confirmDialog', () => {
  it('window.confirm yerine kendi penceresini açar ve seçimi döndürür', async () => {
    const native = vi.spyOn(window, 'confirm');
    render(<ConfirmHost />);

    const first = confirmDialog('GEAR 206 bu dönemden silinsin mi?', { confirmLabel: 'Sil', danger: true });
    expect(await screen.findByText('GEAR 206 bu dönemden silinsin mi?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sil' }));
    await expect(first).resolves.toBe(true);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    const second = confirmDialog('Emin misin?');
    await screen.findByRole('alertdialog');
    await userEvent.click(screen.getByRole('button', { name: 'Vazgeç' }));
    await expect(second).resolves.toBe(false);

    const third = confirmDialog('Emin misin?');
    await screen.findByRole('alertdialog');
    await userEvent.keyboard('{Escape}');
    await expect(third).resolves.toBe(false);
    expect(native).not.toHaveBeenCalled();
  });
});
