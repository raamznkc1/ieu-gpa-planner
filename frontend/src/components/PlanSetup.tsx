import { getLang, t } from '../i18n';
import { useState, type FormEvent } from 'react';
import type { DepartmentSummary } from '../types';

interface Props {
  departments: DepartmentSummary[];
  /** Mevcut seçim (plan varsa). */
  current?: { departmentCode: string; curriculumCode: string };
  onChoose: (department: string, curriculum: string) => Promise<void>;
  onCancel?: () => void;
}

/** Bölüm ve müfredat yılı seçimi. Plan varken değiştirmek tüm durumları sıfırlar (onay istenir). */
export function PlanSetup({ departments, current, onChoose, onCancel }: Props) {
  const [department, setDepartment] = useState(current?.departmentCode ?? departments[0]?.code ?? '');
  const programs = departments.find((d) => d.code === department)?.curricula ?? [];
  const [curriculum, setCurriculum] = useState(current?.curriculumCode ?? programs[0]?.code ?? '');
  const [busy, setBusy] = useState(false);

  function changeDepartment(code: string) {
    setDepartment(code);
    const first = departments.find((d) => d.code === code)?.curricula[0]?.code ?? '';
    setCurriculum(first);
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
    <form className="flex w-full flex-wrap items-end gap-3" onSubmit={handleSubmit}>
      <label className="field min-w-56 flex-[2]">
        {t('Bölüm')}
        <select value={department} onChange={(e) => changeDepartment(e.target.value)}>
          {departments.map((d) => (
            <option key={d.code} value={d.code}>
              {getLang() === 'tr' ? d.name : d.nameEn}
            </option>
          ))}
        </select>
      </label>
      <label className="field min-w-40 flex-1">
        {t('Müfredat yılı')}
        <select value={curriculum} onChange={(e) => setCurriculum(e.target.value)}>
          {programs.map((p) => (
            <option key={p.code} value={p.code}>
              {t(p.label)}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-2">
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            {t('Vazgeç')}
          </button>
        )}
        <button type="submit" className="btn-primary" disabled={busy || !department || !curriculum}>
          {current ? t('Değiştir') : t('Planımı oluştur')}
        </button>
      </div>
    </form>
  );
}
