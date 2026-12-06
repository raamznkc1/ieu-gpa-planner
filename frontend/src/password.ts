import { t } from './i18n';

/** Şifre kuralları (backend'deki @ValidPassword ile aynı) ve güç tahmini. */

export interface PasswordRule {
  label: string;
  ok: boolean;
}

export interface PasswordStrength {
  /** 0 (boş) … 4 (güçlü) */
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  /** Zorunlu kurallar: hepsi sağlanmadan şifre kabul edilmez. */
  rules: PasswordRule[];
  valid: boolean;
}

const LABELS = ['', 'Zayıf', 'Orta', 'İyi', 'Güçlü'] as const;

export function passwordStrength(password: string): PasswordStrength {
  const rules: PasswordRule[] = [
    { label: t('En az 8 karakter'), ok: password.length >= 8 && password.length <= 72 },
    { label: t('En az bir harf'), ok: /\p{L}/u.test(password) },
    { label: t('En az bir rakam'), ok: /\p{Nd}/u.test(password) },
  ];
  const valid = rules.every((r) => r.ok);
  if (password.length === 0) return { score: 0, label: '', rules, valid };

  // Zorunlu kurallar sağlanmadıkça en fazla "Zayıf"
  if (!valid) return { score: 1, label: t(LABELS[1]), rules, valid };

  let bonus = 0;
  if (password.length >= 12) bonus++;
  if (/\p{Lu}/u.test(password) && /\p{Ll}/u.test(password)) bonus++;
  if (/[^\p{L}\p{Nd}]/u.test(password)) bonus++;
  const score = Math.min(4, 2 + bonus) as 2 | 3 | 4;
  return { score, label: t(LABELS[score]), rules, valid };
}
