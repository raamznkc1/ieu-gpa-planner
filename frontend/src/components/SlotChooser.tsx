import { t } from '../i18n';
import { useState, type FormEvent } from 'react';
import type { CatalogCourse, PlanCourse } from '../types';
import { CoursePicker } from './CoursePicker';

interface Props {
  course: PlanCourse;
  /** Bu yerin havuzundaki dersler (ör. teknik seçmeliler, GEC Ekonomi havuzu). */
  options: CatalogCourse[];
  /** Havuzun adı, ör. "Elective Courses". */
  poolName?: string;
  /** Yerin müfredattaki hâli (seçim kaldırılınca geri dönülür). */
  slot?: CatalogCourse;
  onChoose: (course: CatalogCourse) => void;
}

type Mode = 'closed' | 'search' | 'manual';

/** Seçmeli/GEC yerinde (ELEC 001, TMD 001, POOL 003) asıl alınan dersi seçme. */
export function SlotChooser({ course, options, poolName, slot, onChoose }: Props) {
  const [mode, setMode] = useState<Mode>('closed');
  const [manual, setManual] = useState<CatalogCourse>({ code: '', name: '', ects: course.ects });
  const chosen = course.courseCode !== course.slotCode;
  const label = course.slotCode ?? course.courseCode;

  function choose(c: CatalogCourse) {
    onChoose(c);
    setMode('closed');
  }

  function submitManual(e: FormEvent) {
    e.preventDefault();
    choose({ ...manual, code: manual.code.trim(), name: manual.name.trim() });
  }

  if (mode === 'closed') {
    return (
      <div className="mt-0.5 flex gap-3">
        <button type="button" className="btn-link text-xs" onClick={() => setMode('search')}>
          {chosen ? t('Değiştir') : t('Ders seç')}
        </button>
        {chosen && slot && (
          <button type="button" className="btn-link text-xs" onClick={() => onChoose(slot)}>
            {t('Seçimi kaldır')}
          </button>
        )}
      </div>
    );
  }

  if (mode === 'manual') {
    return (
      <form
        className="mt-1.5 flex flex-wrap items-center gap-2 motion-safe:animate-pop"
        onSubmit={submitManual} aria-label={t('{label} için elle ders yaz', { label })}>
        <input
          placeholder={t('Kod')}
          className="w-24"
          aria-label={t('{label} yerine alınan dersin kodu', { label })}
          value={manual.code}
          onChange={(e) => setManual({ ...manual, code: e.target.value })}
          required
          maxLength={20}
        />
        <input
          placeholder={t('Ders adı')}
          className="min-w-32 flex-1"
          aria-label={t('{label} yerine alınan dersin adı', { label })}
          value={manual.name}
          onChange={(e) => setManual({ ...manual, name: e.target.value })}
          required
          maxLength={150}
        />
        <input
          type="number"
          min={1}
          max={30}
          className="w-16"
          aria-label={t("{label} yerine alınan dersin AKTS'si", { label })}
          value={manual.ects}
          onChange={(e) => setManual({ ...manual, ects: Number(e.target.value) })}
          required
        />
        <button type="submit" className="btn-primary">
          {t('Kaydet')}
        </button>
        <button type="button" className="btn-link" onClick={() => setMode('closed')}>
          {t('Vazgeç')}
        </button>
      </form>
    );
  }

  return (
    <div className="mt-1.5 flex flex-col gap-1 motion-safe:animate-pop">
      <CoursePicker
        options={options}
        label={t('{label} için ders seç', { label })}
        placeholder={poolName ? t('{pool} içinde ara', { pool: poolName }) : t('Alınan dersi ara')}
        onPick={choose}
      />
      <div className="flex gap-3">
        <button type="button" className="btn-link text-xs" onClick={() => setMode('manual')}>
          {t('Listede yok, elle yaz')}
        </button>
        <button type="button" className="btn-link text-xs" onClick={() => setMode('closed')}>
          {t('Vazgeç')}
        </button>
      </div>
    </div>
  );
}
