import { afterEach, describe, expect, it } from 'vitest';
import { loadSession, saveSession } from './api';

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('oturum saklama', () => {
  it('hatırlanan oturum tarayıcıda, hatırlanmayan yalnızca sekmede durur', () => {
    saveSession({ token: 'uzun', email: 'ali@std.ieu.edu.tr', remember: true });
    expect(localStorage.getItem('ieu-gpa-token')).toBe('uzun');
    expect(sessionStorage.getItem('ieu-gpa-token')).toBeNull();

    saveSession({ token: 'kisa', email: 'ali@std.ieu.edu.tr', remember: false });
    expect(localStorage.getItem('ieu-gpa-token')).toBeNull();
    expect(loadSession()).toEqual({ token: 'kisa', email: 'ali@std.ieu.edu.tr', remember: false });

    saveSession(null);
    expect(loadSession()).toBeNull();
  });
});
