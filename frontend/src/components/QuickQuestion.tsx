import { useState, type KeyboardEvent, type Ref } from 'react';
import { t } from '../i18n';
import type { Ask } from '../quickActions';

interface Props {
  ask: Ask;
  busy: boolean;
  /** İlk alan: komut kutusunda Enter buraya odaklanır. */
  firstField: Ref<HTMLInputElement>;
  onTake: () => void;
  onHours: (theory: number, practice: number) => void;
  onCancel: () => void;
}

/** Komutu kaydetmek için eksik olan bilgiyi palette içinde tek satırda sorar. */
export function QuickQuestion({ ask, busy, firstField, onTake, onHours, onCancel }: Props) {
  const code = ask.course.courseCode;
  const [theory, setTheory] = useState(ask.type === 'hours' ? String(ask.settings.theoryHours) : '');
  const [practice, setPractice] = useState(ask.type === 'hours' ? String(ask.settings.practiceHours) : '');
  const escape = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    }
  };
  const row = 'flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 px-4 py-3 text-sm dark:border-slate-800';

  if (ask.type === 'take') {
    return (
      <div className={row} onKeyDown={escape}>
        <span className="font-semibold">{t('{code} dersini bu dönem alıyor musun?', { code })}</span>
        {ask.course.grade && (
          <span className="muted text-xs">{t('Kayıtlı {grade} notu kaldırılır.', { grade: ask.course.grade })}</span>
        )}
        <button type="button" className="btn-primary ml-auto min-h-11" disabled={busy} onClick={onTake}>
          {t('Evet')}
        </button>
      </div>
    );
  }

  const field = (label: string, value: string, set: (v: string) => void, ref?: Ref<HTMLInputElement>) => (
    <label className="flex items-center gap-1.5">
      {label}
      <input
        ref={ref}
        type="number"
        inputMode="numeric"
        min={0}
        max={20}
        required
        className="w-16"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
  return (
    <form
      className={row}
      aria-label={t('{code} haftada kaç saat?', { code })}
      onKeyDown={escape}
      onSubmit={(e) => {
        e.preventDefault();
        onHours(Number(theory), Number(practice));
      }}
    >
      <span className="font-semibold">{t('{code} haftada kaç saat?', { code })}</span>
      {field(t('Teorik'), theory, setTheory, firstField)}
      {field(t('Lab'), practice, setPractice)}
      <button type="submit" className="btn-primary ml-auto min-h-11" disabled={busy}>
        {t('Kaydet')}
      </button>
    </form>
  );
}
