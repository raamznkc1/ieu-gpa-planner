import { t } from '../i18n';
import { GPA_GRADES, gradeTone, NON_GPA_GRADES, type LetterGrade } from '../types';
import { TONE_CLASSES } from './tones';

interface Props {
  value: LetterGrade | null;
  onChange: (grade: LetterGrade | null) => void;
  allowEmpty?: boolean;
  label?: string;
}

/** Harf notu seçici; seçili not renkli bir rozet gibi görünür. Boş seçenek = "henüz not yok". */
export function GradeSelect({ value, onChange, allowEmpty = true, label = t('Not') }: Props) {
  return (
    <select
      aria-label={label}
      data-tone={value ? gradeTone(value) : undefined}
      className={`w-[4.75rem] rounded-full font-bold tabular-nums transition-colors ${value ? TONE_CLASSES[gradeTone(value)] : ''}`}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? null : (e.target.value as LetterGrade))}
    >
      {allowEmpty && <option value="">—</option>}
      <optgroup label={t('Ortalamaya girer')}>
        {GPA_GRADES.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </optgroup>
      <optgroup label={t('Ortalamaya girmez')}>
        {NON_GPA_GRADES.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </optgroup>
    </select>
  );
}
