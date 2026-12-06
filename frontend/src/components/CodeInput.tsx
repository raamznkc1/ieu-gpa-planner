import { t } from '../i18n';

interface Props {
  value: string;
  onChange: (code: string) => void;
  label?: string;
  autoFocus?: boolean;
}

/** 6 haneli kod kutusu: telefonda sayı klavyesi açılır, gelen SMS/e-posta kodu önerilebilir. */
export function CodeInput({ value, onChange, label = t('Doğrulama kodu'), autoFocus }: Props) {
  return (
    <label className="field">
      {label}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        required
        autoFocus={autoFocus}
        placeholder="••••••"
        className="py-3 text-center font-mono text-3xl font-bold tracking-[0.5em] placeholder:tracking-[0.5em]"
      />
    </label>
  );
}
