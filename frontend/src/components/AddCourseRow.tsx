import { t } from '../i18n';
import { useState, type FormEvent } from 'react';
import { STATUS_LABELS, type CatalogCourse, type PlanCourseInput, type PlanStatus } from '../types';
import { CoursePicker } from './CoursePicker';

interface Props {
  semester: number;
  catalog: CatalogCourse[];
  onAdd: (input: PlanCourseInput) => Promise<boolean>;
}

const empty = { courseCode: '', courseName: '', ects: 6, status: 'IN_PROGRESS' as PlanStatus };

/**
 * Dönemin altındaki "Ders ekle" satırı: alttan/üstten alınan dersi müfredattan arayarak seç
 * (kod, ad, AKTS dolar) ya da elle yaz.
 */
export function AddCourseRow({ semester, catalog, onAdd }: Props) {
  const [input, setInput] = useState(empty);
  const [open, setOpen] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (await onAdd({ semester, ...input })) {
      setInput(empty);
      setOpen(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="mt-3 w-full rounded-xl border border-dashed border-slate-300 py-2 text-sm font-medium text-slate-500 transition hover:border-orange-400 hover:bg-orange-50/60 hover:text-orange-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-orange-500/60 dark:hover:bg-orange-500/5 dark:hover:text-orange-400"
        onClick={() => setOpen(true)}
      >
        + {t('Ders ekle')}
      </button>
    );
  }

  return (
    <form
      className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 motion-safe:animate-pop dark:bg-slate-800/50"
      onSubmit={handleSubmit} aria-label={t('{n}. döneme ders ekle', { n: semester })}>
      <CoursePicker
        options={catalog}
        label={t('{n}. dönem için müfredatta ara', { n: semester })}
        placeholder={t('Müfredatta ara (kod ya da ad)')}
        onPick={(c) => setInput({ ...input, courseCode: c.code, courseName: c.name, ects: c.ects })}
      />
      <span className="muted text-xs">{t('ya da elle yaz:')}</span>
      <input
        placeholder={t('Kod (SE 115)')}
        value={input.courseCode}
        onChange={(e) => setInput({ ...input, courseCode: e.target.value })}
        required
        maxLength={20}
        aria-label={t('Ders kodu')}
        className="w-28"
      />
      <input
        placeholder={t('Ders adı')}
        value={input.courseName}
        onChange={(e) => setInput({ ...input, courseName: e.target.value })}
        required
        maxLength={150}
        aria-label={t('Ders adı')}
        className="min-w-40 flex-1"
      />
      <input
        type="number"
        min={1}
        max={30}
        value={input.ects}
        onChange={(e) => setInput({ ...input, ects: Number(e.target.value) })}
        required
        aria-label={t('AKTS')}
        className="w-18"
      />
      <select
        aria-label={t('Durum')}
        value={input.status}
        onChange={(e) => setInput({ ...input, status: e.target.value as PlanStatus })}
      >
        {(['IN_PROGRESS', 'TAKEN', 'NOT_TAKEN'] as PlanStatus[]).map((s) => (
          <option key={s} value={s}>
            {t(STATUS_LABELS[s])}
          </option>
        ))}
      </select>
      <div className="ml-auto flex gap-2">
        <button type="button" className="btn" onClick={() => setOpen(false)}>
          {t('Vazgeç')}
        </button>
        <button type="submit" className="btn-primary">
          {t('Ekle')}
        </button>
      </div>
    </form>
  );
}
