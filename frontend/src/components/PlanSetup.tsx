import { areaLabel, getLang, t } from '../i18n';
import { useState, type FormEvent } from 'react';
import type { DepartmentSummary, ProgramSummary, SwitchPreview } from '../types';
import { facultyOf, openCurricula, ProgramPicker } from './ProgramPicker';
import { confirmDialog } from './ConfirmDialog';

interface Props {
  departments: DepartmentSummary[];
  /** Mevcut seçim (plan varsa). */
  current?: { departmentCode: string; curriculumCode: string };
  onChoose: (department: string, curriculum: string) => Promise<void>;
  /** Aynı bölümde değişiklik yapılmadan önce ne olacağını sorar; alınamazsa null. */
  onPreview?: (department: string, curriculum: string) => Promise<SwitchPreview | null>;
  onCancel?: () => void;
}

type Level = DepartmentSummary['level'];

const LEVELS: { level: Level; label: string }[] = [
  { level: 'LISANS', label: 'Lisans' },
  { level: 'ON_LISANS', label: 'Ön lisans' },
];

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

const unpublished = (
  code: string,
  name: string,
  nameEn: string,
  faculty = 'Meslek Yüksekokulu',
  facultyEn = 'Vocational School',
): DepartmentSummary => ({ code, name, nameEn, level: 'ON_LISANS', faculty, facultyEn, curricula: [] });

/** Resmi sitede müfredatı olmayan ön lisans programları (bkz. scripts/fetch-curriculum.mjs): devre dışı durur. */
const UNPUBLISHED = [
  unpublished('alyet', 'Alternatif Enerji Kaynakları Teknolojisi', 'Alternative Energy Sources Technology'),
  unpublished('ftdesign', 'Ayakkabı Tasarım ve Üretimi', 'Footwear Design and Production'),
  unpublished('ist', 'Bilgi Güvenliği Teknolojisi', 'Information Security Technology'),
  unpublished('ften', 'Dış Ticaret (İngilizce)', 'Foreign Trade (English)'),
  unpublished('electric', 'Elektrik', 'Electricity'),
  unpublished('hvac', 'İklimlendirme ve Soğutma Teknolojisi', 'Air Conditioning and Refrigeration Technology'),
  unpublished('labtec', 'Laboratuvar Teknolojisi', 'Laboratory Technology'),
  unpublished('logen', 'Lojistik (İngilizce)', 'Logistics (English)'),
  unpublished('adl', 'Adalet', 'Justice', 'Adalet Meslek Yüksekokulu', 'Vocational School of Justice'),
];

/** Devre dışı programların altında yazan açıklama. */
const soonNote = (code: string) => {
  if (code === MEDICINE.code) return t("Tıp'ın kurul sistemi farklı olduğu için üzerinde çalışıyoruz.");
  return UNPUBLISHED.some((d) => d.code === code) ? t('Bu programın müfredatı henüz resmi sitede yayımlanmadı.') : undefined;
};

/** Müfredat kodu "giriş yılı" ya da "giriş yılı-alan"dır (ör. "2025-pd"). */
export const entryYearOf = (code: string) => code.split('-')[0];

const isOpen = (c: ProgramSummary) => c.available !== false;

/** Onay penceresinin metni. */
function switchSummary({ carried, extra }: SwitchPreview) {
  return [
    t('{n} dersin durumu ve notu yeni seçimdeki yerine taşınacak.', { n: carried }),
    extra.length > 0
      ? t('Yeni seçimde yeri olmayan {n} ders "ek ders" olarak kalacak: {codes}', { n: extra.length, codes: extra.join(', ') })
      : t('Ek derse dönecek ders yok.'),
    t('Hiçbir not silinmez. Devam edilsin mi?'),
  ].join('\n\n');
}

/**
 * Düzey → fakülte → program → giriş yılı (ve alanlı programlarda alan) seçimi. Üstteki alan değişince
 * alttakiler sıfırlanır. Plan varken bölüm değiştirmek her şeyi siler; aynı bölümde notlar taşınır.
 */
export function PlanSetup({ departments, current, onChoose, onPreview, onCancel }: Props) {
  const initial = departments.find((d) => d.code === current?.departmentCode);
  const [level, setLevel] = useState<Level>(initial?.level ?? 'LISANS');
  const [faculty, setFaculty] = useState(initial?.faculty ?? '');
  const [department, setDepartment] = useState(initial?.code ?? '');
  const [curriculum, setCurriculum] = useState(initial ? (current?.curriculumCode ?? '') : '');
  const [busy, setBusy] = useState(false);

  const inLevel = [...departments, MEDICINE, ...UNPUBLISHED].filter((d) => d.level === level);
  const faculties = [...new Map(inLevel.map((d) => [d.faculty, facultyOf(d)]))].sort((a, b) =>
    a[1].localeCompare(b[1], getLang()),
  );
  const selected = inLevel.find((d) => d.code === department);
  const curricula = selected?.curricula ?? [];
  const valid = selected?.faculty === faculty && openCurricula(selected).some((c) => c.code === curriculum);
  const year = curriculum ? entryYearOf(curriculum) : '';
  // Giriş yılı başına bir seçenek; alanlarından biri açıksa yıl da açıktır
  const years = [...new Set(curricula.map((c) => entryYearOf(c.code)))].map((value) => {
    const group = curricula.filter((c) => entryYearOf(c.code) === value);
    return { value, label: group[0].label, open: group.some(isOpen) };
  });
  const areas = curricula.filter((c) => entryYearOf(c.code) === year && c.areaEn);

  /** Yıl değişince aynı alan varsa korunur. */
  function changeYear(next: string) {
    const area = curricula.find((c) => c.code === curriculum)?.areaEn;
    const group = curricula.filter((c) => entryYearOf(c.code) === next && isOpen(c));
    setCurriculum((group.find((c) => c.areaEn === area) ?? group[0])?.code ?? '');
  }

  function reset(nextFaculty: string) {
    setFaculty(nextFaculty);
    setDepartment('');
    setCurriculum('');
  }

  function changeLevel(next: Level) {
    if (next === level) return;
    setLevel(next);
    reset('');
  }

  function pickProgram(d: DepartmentSummary) {
    setFaculty(d.faculty);
    // Aynı program yeniden seçilirse müfredat seçimi korunur
    if (d.code === department) return;
    setDepartment(d.code);
    setCurriculum(openCurricula(d)[0]?.code ?? '');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const changed = current && (current.departmentCode !== department || current.curriculumCode !== curriculum);
    setBusy(true);
    try {
      if (changed) {
        let message = t('Bölüm değişirse plandaki tüm ders durumları ve notlar silinir. Devam edilsin mi?');
        if (current.departmentCode === department && onPreview) {
          const preview = await onPreview(department, curriculum);
          if (!preview) return;
          message = switchSummary(preview);
        }
        if (!(await confirmDialog(message, { danger: true }))) return;
      }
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
        <select className="min-h-11 w-full" value={faculty} onChange={(e) => reset(e.target.value)}>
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

      <ProgramPicker programs={inLevel} faculty={faculty} value={department} onPick={pickProgram} noteOf={soonNote} />

      <label className="field">
        {t('Giriş yılı')}
        <select
          className="min-h-11 w-full"
          value={year}
          disabled={curricula.length === 0}
          onChange={(e) => changeYear(e.target.value)}
        >
          {curricula.length === 0 && <option value="">{t('Önce program seç')}</option>}
          {years.map((y) => (
            <option key={y.value} value={y.value} disabled={!y.open}>
              {t(y.label)}
              {!y.open && ` · ${t('yakında')}`}
            </option>
          ))}
        </select>
      </label>

      {areas.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <label className="field">
            {t('Alan')}
            <select
              className="min-h-11 w-full"
              aria-describedby="area-note"
              value={curriculum}
              onChange={(e) => setCurriculum(e.target.value)}
            >
              {areas.map((c) => (
                <option key={c.code} value={c.code} disabled={!isOpen(c)}>
                  {areaLabel(c.area, c.areaEn)}
                  {!isOpen(c) && ` · ${t('yakında')}`}
                </option>
              ))}
            </select>
          </label>
          <p id="area-note" className="muted text-xs">
            {t(
              'Alan seçimi 3. sınıfta yapılır. Henüz seçmediysen birini seç; sonra Ayarlar’dan değiştirebilirsin, ortak derslerdeki notların korunur.',
            )}
          </p>
        </div>
      )}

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
