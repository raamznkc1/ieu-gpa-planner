import { t } from '../i18n';
import { passwordStrength } from '../password';

const BAR_COLORS = ['', 'bg-red-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500'];
const TEXT_COLORS = [
  '',
  'text-red-600 dark:text-red-400',
  'text-amber-600 dark:text-amber-400',
  'text-lime-700 dark:text-lime-400',
  'text-emerald-600 dark:text-emerald-400',
];

/** Şifre gücü çubuğu ve zorunlu kuralların listesi. */
export function PasswordStrengthMeter({ password }: { password: string }) {
  const s = passwordStrength(password);
  return (
    <div className="-mt-1 flex flex-col gap-1.5" data-testid="password-strength">
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-colors duration-300 ${
                i <= s.score ? BAR_COLORS[s.score] : 'bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
        <span className={`w-14 text-right text-xs font-semibold ${TEXT_COLORS[s.score]}`} aria-live="polite">
          {s.label && <span className="sr-only">{t('Şifre gücü:')} </span>}
          {s.label}
        </span>
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
        {s.rules.map((r) => (
          <li
            key={r.label}
            className={`transition-colors ${r.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <span aria-hidden="true">{r.ok ? '✓' : '○'} </span>
            {r.label}
            <span className="sr-only">{r.ok ? ` (${t('sağlandı')})` : ` (${t('eksik')})`}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
