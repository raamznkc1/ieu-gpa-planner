import { describe, expect, it } from 'vitest';
import { passwordStrength } from './password';

describe('passwordStrength', () => {
  it('boş şifre puansız ve geçersiz', () => {
    expect(passwordStrength('')).toMatchObject({ score: 0, label: '', valid: false });
  });

  it('zorunlu kurallardan biri eksikse zayıf ve geçersiz', () => {
    expect(passwordStrength('sadeceharf')).toMatchObject({ score: 1, label: 'Zayıf', valid: false });
    expect(passwordStrength('12345678')).toMatchObject({ score: 1, valid: false });
    expect(passwordStrength('abc1')).toMatchObject({ score: 1, valid: false });
    expect(passwordStrength('abc1').rules.map((r) => r.ok)).toEqual([false, true, true]);
  });

  it('kurallar sağlanınca uzunluk, büyük/küçük harf ve sembol gücü artırır', () => {
    expect(passwordStrength('gizli123')).toMatchObject({ score: 2, label: 'Orta', valid: true });
    expect(passwordStrength('gizlisifre123')).toMatchObject({ score: 3, label: 'İyi' });
    expect(passwordStrength('Gizli-Sifre-123')).toMatchObject({ score: 4, label: 'Güçlü' });
  });

  it('Türkçe harfleri harf sayar', () => {
    expect(passwordStrength('şğüöçı2025').valid).toBe(true);
  });
});
