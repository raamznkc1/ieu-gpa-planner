import { GPA_GRADES, NON_GPA_GRADES, type LetterGrade } from '../types';

interface Props {
  value: LetterGrade | null;
  onChange: (grade: LetterGrade | null) => void;
  allowEmpty?: boolean;
  label?: string;
}

/** Harf notu seçici. Boş seçenek = "henüz not yok". */
export function GradeSelect({ value, onChange, allowEmpty = true, label = 'Not' }: Props) {
  return (
    <select
      aria-label={label}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? null : (e.target.value as LetterGrade))}
    >
      {allowEmpty && <option value="">—</option>}
      <optgroup label="Ortalamaya girer">
        {GPA_GRADES.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </optgroup>
      <optgroup label="Ortalamaya girmez">
        {NON_GPA_GRADES.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </optgroup>
    </select>
  );
}
