import { useState } from 'react';
import { getLang } from '../i18n';

/** Puan: en fazla iki ondalık (79,95 → "80" görünüp harfle çelişmesin). */
export const formatScore = (value: number) =>
  value.toLocaleString(getLang() === 'tr' ? 'tr-TR' : 'en-GB', { maximumFractionDigits: 2 });

const parse = (text: string) => {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() === '' || !Number.isFinite(value) ? null : value;
};

/** Ondalık sayı kutusu (virgül de olur); boş = null, aralık dışı değer sınıra çekilir. */
export function NumberField({
  value,
  onChange,
  max = 100,
  label,
  className = 'w-20',
  placeholder,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  max?: number;
  label: string;
  className?: string;
  placeholder?: string;
}) {
  const [text, setText] = useState(value == null ? '' : String(value));
  // Dışarıdan değişen değer (şablon, örnek) kutuya yansır; "7," gibi yarım yazım korunur
  const shown = parse(text) === value || (parse(text) != null && parse(text)! > max) ? text : value == null ? '' : String(value);
  return (
    <input
      inputMode="decimal"
      aria-label={label}
      placeholder={placeholder}
      className={`tabular-nums ${className}`}
      value={shown}
      onChange={(e) => {
        const next = parse(e.target.value);
        const clamped = next == null ? null : Math.min(max, Math.max(0, next));
        setText(next != null && next !== clamped ? String(clamped) : e.target.value);
        onChange(clamped);
      }}
    />
  );
}
