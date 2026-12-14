import { getLang, t } from '../i18n';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import type { DepartmentSummary } from '../types';
import { normalize } from './SearchPalette';

interface Props {
  departments: DepartmentSummary[];
  /** Mevcut seçim (plan varsa). */
  current?: { departmentCode: string; curriculumCode: string };
  onChoose: (department: string, curriculum: string) => Promise<void>;
  onCancel?: () => void;
}

type Level = DepartmentSummary['level'];

const LEVELS: { level: Level; label: string }[] = [
  { level: 'LISANS', label: 'Lisans' },
  { level: 'ON_LISANS', label: 'Ön lisans' },
];

const nameOf = (d: DepartmentSummary) => (getLang() === 'tr' ? d.name : d.nameEn);
const facultyOf = (d: DepartmentSummary) => (getLang() === 'tr' ? d.faculty : d.facultyEn);

/** Tıp kurul sistemiyle işlediği için müfredatı yoktur: listede açıklamasıyla devre dışı durur. */
const MEDICINE: DepartmentSummary = {
  code: 'tip',
  name: 'Tıp',
  nameEn: 'Medicine',
  level: 'LISANS',
  faculty: 'Tıp Fakültesi',
  facultyEn: 'Faculty of Medicine',
  curricula: [],
};

/** Seçilebilen (verisi doğrulanmış) müfredatlar. */
const openCurricula = (d?: DepartmentSummary) => d?.curricula.filter((c) => c.available !== false) ?? [];

/**
 * Düzey → fakülte → program → müfredat seçimi. Plan varken değiştirmek tüm durumları sıfırlar (onay istenir).
 */
export function PlanSetup({ departments, current, onChoose, onCancel }: Props) {
  const initial = departments.find((d) => d.code === current?.departmentCode);
  const [level, setLevel] = useState<Level>(initial?.level ?? 'LISANS');
  const [faculty, setFaculty] = useState(initial?.faculty ?? '');
  const [department, setDepartment] = useState(initial?.code ?? '');
  const [curriculum, setCurriculum] = useState(initial ? (current?.curriculumCode ?? '') : '');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);

  const inLevel = [...departments, MEDICINE].filter((d) => d.level === level);
  const faculties = [...new Map(inLevel.map((d) => [d.faculty, facultyOf(d)]))].sort((a, b) =>
    a[1].localeCompare(b[1], getLang()),
  );
  // Aramada fakülte sınırı yok; iki dildeki ad da eşleşir
  const needle = normalize(query);
  const programs = needle
    ? inLevel.filter((d) => normalize(d.name).includes(needle) || normalize(d.nameEn).includes(needle))
    : inLevel.filter((d) => !faculty || d.faculty === faculty);
  const selected = inLevel.find((d) => d.code === department);
  const curricula = selected?.curricula ?? [];

  const valid = selected?.faculty === faculty && openCurricula(selected).some((c) => c.code === curriculum);

  function reset(nextFaculty: string) {
    setFaculty(nextFaculty);
    setDepartment('');
    setCurriculum('');
  }

  function choose(d: DepartmentSummary) {
    setFaculty(d.faculty);
    // Aynı program yeniden seçilirse müfredat seçimi korunur
    if (d.code === department) return;
    setDepartment(d.code);
    setCurriculum(openCurricula(d)[0]?.code ?? '');
  }

  function changeLevel(next: Level) {
    if (next === level) return;
    setLevel(next);
    setQuery('');
    reset('');
  }

  /** Aramada Enter formu göndermesin; ilk eşleşen programı seçsin. */
  function searchKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const match = programs.find((d) => openCurricula(d).length > 0);
    if (match) choose(match);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const changed = current && (current.departmentCode !== department || current.curriculumCode !== curriculum);
    if (
      changed &&
      !window.confirm(t('Bölüm ya da müfredat değişirse plandaki tüm ders durumları ve notlar silinir. Devam edilsin mi?'))
    ) {
      return;
    }
    setBusy(true);
    try {
      await onChoose(department, curriculum);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex w-full flex-col gap-4" onSubmit={handleSubmit}>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('Düzey')}>
        {LEVELS.map((l) => {
          const empty = !departments.some((d) => d.level === l.level);
          return (
            <button
              key={l.level}
              type="button"
              className="btn min-h-11 aria-pressed:border-orange-600 aria-pressed:bg-orange-50 aria-pressed:text-orange-900 disabled:cursor-not-allowed disabled:opacity-50 dark:aria-pressed:border-orange-400 dark:aria-pressed:bg-orange-500/15 dark:aria-pressed:text-orange-200"
              aria-pressed={level === l.level}
              disabled={empty}
              onClick={() => changeLevel(l.level)}
            >
              {t(l.label)}
              {empty && <span className="text-xs font-normal">· {t('yakında')}</span>}
            </button>
          );
        })}
      </div>

      <label className="field">
        {t('Fakülte / Yüksekokul')}
        <select
          value={faculty}
          onChange={(e) => {
            setQuery('');
            reset(e.target.value);
          }}
        >
          <option value="" disabled>
            {t('Fakülte seç')}
          </option>
          {faculties.map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>

      <div className="field">
        <span id="program-label">{t('Program')}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={searchKey}
          placeholder={t('Tüm programlarda ara')}
          aria-label={t('Program ara')}
        />
        <ul
          className="flex max-h-64 flex-col gap-1 overflow-y-auto rounded-lg border border-slate-200 p-1 dark:border-slate-700"
          aria-labelledby="program-label"
        >
          {programs.map((d) => {
            const soon = openCurricula(d).length === 0;
            return (
              <li key={d.code}>
                <button
                  type="button"
                  className="flex min-h-11 w-full flex-col justify-center rounded-md px-3 py-1.5 text-left transition hover:bg-slate-100 aria-pressed:bg-orange-100 aria-pressed:font-semibold aria-pressed:text-orange-900 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 dark:aria-pressed:bg-orange-500/20 dark:aria-pressed:text-orange-200"
                  aria-pressed={department === d.code}
                  disabled={soon}
                  onClick={() => choose(d)}
                >
                  <span>
                    {nameOf(d)}
                    {soon && ` · ${t('yakında')}`}
                  </span>
                  {needle && <span className="muted text-xs font-normal">{facultyOf(d)}</span>}
                  {d === MEDICINE && (
                    <span className="text-xs font-normal">
                      {t('Tıp\'ın kurul sistemi farklı olduğu için üzerinde çalışıyoruz.')}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          {programs.length === 0 && <li className="muted px-3 py-2 font-normal">{t('Program bulunamadı')}</li>}
        </ul>
      </div>

      <label className="field">
        {t('Müfredat (giriş yılı)')}
        <select value={curriculum} disabled={curricula.length === 0} onChange={(e) => setCurriculum(e.target.value)}>
          {curricula.length === 0 && <option value="">{t('Önce program seç')}</option>}
          {curricula.map((p) => (
            <option key={p.code} value={p.code} disabled={p.available === false}>
              {t(p.label)}
              {p.available === false && ` · ${t('yakında')}`}
            </option>
          ))}
        </select>
      </label>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" className="btn min-h-11" onClick={onCancel}>
            {t('Vazgeç')}
          </button>
        )}
        <button type="submit" className="btn-primary min-h-11" disabled={busy || !valid}>
          {current ? t('Değiştir') : t('Planımı oluştur')}
        </button>
      </div>
    </form>
  );
}
