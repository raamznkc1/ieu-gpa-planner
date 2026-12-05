import { describe, expect, it } from 'vitest';
import { clearResetLink, readResetLink } from './resetLink';

describe('readResetLink', () => {
  it('bağlantıdaki e-postayı ve kodu okur', () => {
    expect(readResetLink('?sifirla=1&email=ali%2Bx%40std.ieu.edu.tr&kod=123456')).toEqual({
      email: 'ali+x@std.ieu.edu.tr',
      code: '123456',
    });
  });

  it('sıfırlama bağlantısı değilse null; bozuk kod yok sayılır', () => {
    expect(readResetLink('')).toBeNull();
    expect(readResetLink('?email=a@b.c')).toBeNull();
    expect(readResetLink('?sifirla=1&email=a@b.c&kod=12')).toEqual({ email: 'a@b.c', code: undefined });
  });

  it('kodu adres çubuğundan siler, diğer parametreleri korur', () => {
    window.history.replaceState(null, '', '/?sifirla=1&email=a%40b.c&kod=123456&tema=koyu');
    clearResetLink();
    expect(window.location.search).toBe('?tema=koyu');
    window.history.replaceState(null, '', '/');
  });
});
