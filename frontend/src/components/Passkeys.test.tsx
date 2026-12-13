import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import * as passkey from '../passkey';
import { Passkeys } from './Passkeys';

const phone = { id: 1, name: 'iPhone', createdAt: '2026-12-01T10:00:00Z', lastUsedAt: null };

afterEach(() => vi.restoreAllMocks());

describe('Passkeys', () => {
  it('ekler, adını değiştirir ve onayla siler', async () => {
    vi.spyOn(passkey, 'passkeysSupported').mockReturnValue(true);
    vi.spyOn(passkey, 'addPasskey').mockResolvedValue(phone);
    vi.spyOn(api, 'listPasskeys').mockResolvedValue([]);
    const rename = vi.spyOn(api, 'renamePasskey').mockResolvedValue({ ...phone, name: 'Telefonum' });
    const remove = vi.spyOn(api, 'deletePasskey').mockResolvedValue(undefined);
    render(<Passkeys />);

    expect(await screen.findByText('Henüz passkey eklemedin.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Passkey ekle' }));
    expect(await screen.findByText('iPhone')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Adını değiştir' }));
    await userEvent.clear(screen.getByLabelText('Passkey adı'));
    await userEvent.type(screen.getByLabelText('Passkey adı'), 'Telefonum');
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(rename).toHaveBeenCalledWith(1, 'Telefonum');

    await userEvent.click(await screen.findByRole('button', { name: 'Sil' }));
    expect(remove).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Evet, sil' }));
    expect(remove).toHaveBeenCalledWith(1);
    expect(await screen.findByText('Henüz passkey eklemedin.')).toBeInTheDocument();
  });
});
