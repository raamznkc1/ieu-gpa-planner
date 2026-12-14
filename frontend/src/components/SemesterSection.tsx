import { t } from '../i18n';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { formatGpa, gpaTone, semesterTermLabel, type PlanCourse, type PlanCourseUpdate, type SemesterGpa, type SlotData } from '../types';
import type { Exam } from '../exams';
import { CourseRow } from './CourseRow';
import { TONE_CLASSES } from './tones';

interface Props {
  semester: number;
  /** Müfredatın dönem sayısı; sonrası ek dönemdir. */
  termCount: number;
  /** Planın başlangıç yılı: varsa başlıkta akademik dönem yazar ("2023-24 Güz"). */
  startYear?: number | null;
  courses: PlanCourse[];
  gpa?: SemesterGpa;
  onUpdate: (course: PlanCourse, update: PlanCourseUpdate) => void;
  onDelete: (course: PlanCourse) => void;
  onRetake: (course: PlanCourse, semester: number) => void;
  /** Satır notları (ör. "3. dönemde alındı"), anahtar: ders id'si. */
  notes?: Map<number, string>;
  slotData?: SlotData;
  /** Ders kimliğine göre en yakın sınav (satırdaki rozet). */
  nextExams?: Map<number, Exam>;
  /** Dönemin altına eklenecek içerik (ör. "Ders ekle" satırı). */
  children?: ReactNode;
}

/** Kartın sol şeridi: her yıl başka renk. */
const YEAR_STRIPES = ['border-l-orange-500', 'border-l-amber-500', 'border-l-sky-600', 'border-l-slate-700'];

function semesterTitle(semester: number, extraTerm: boolean, startYear?: number | null) {
  const term = semesterTermLabel(semester, startYear);
  const name = t('{n}. Dönem', { n: semester });
  const extra = extraTerm ? ` (${t('ek')})` : '';
  if (term) return `${name} · ${term}${extra}`;
  if (extraTerm) return `${name}${extra}`;
  const year = Math.ceil(semester / 2);
  return `${name} · ${semester % 2 === 1 ? t('{n}. yıl Güz', { n: year }) : t('{n}. yıl Bahar', { n: year })}`;
}

/** Bir dönemin dersleri ve DNO'su. */
export function SemesterSection({
  semester,
  termCount,
  startYear,
  courses,
  gpa,
  onUpdate,
  onDelete,
  onRetake,
  notes,
  slotData,
  nextExams,
  children,
}: Props) {
  const ects = courses.reduce((sum, c) => sum + c.ects, 0);
  const taken = courses.filter((c) => c.status === 'TAKEN').length;
  const [open, setOpen] = useState(true);
  /** Açılma animasyonu bitince taşmaya izin ver (arama listesi kartın dışına sarkabilsin). */
  const [settled, setSettled] = useState(true);
  const bodyId = useId();
  const extraTerm = semester > termCount;
  const stripe = extraTerm ? 'border-l-slate-400' : YEAR_STRIPES[Math.ceil(semester / 2) - 1];

  function toggle() {
    setSettled(false);
    setOpen(!open);
  }

  // transitionend gelmezse (azaltılmış hareket, gizli sekme) gövde overflow-hidden'da kalmasın
  useEffect(() => {
    if (settled) return;
    const timer = window.setTimeout(() => setSettled(true), 400);
    return () => window.clearTimeout(timer);
  }, [settled]);

  return (
    <section className={`card border-l-4 ${stripe}`} aria-label={t('{n}. Dönem', { n: semester })}>
      <header data-tour="sem-term" className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-base font-bold tracking-tight">
          <button
            type="button"
            className="flex items-center gap-2 text-left"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={toggle}
          >
            <span
              aria-hidden="true"
              className={`inline-block text-xs text-slate-400 transition-transform duration-300 ${open ? 'rotate-90' : ''}`}
            >
              ▶
            </span>
            {semesterTitle(semester, extraTerm, startYear)}
          </button>
        </h3>
        <span className="muted text-sm">
          {t('{n} AKTS', { n: ects })} · {t('{taken}/{total} ders alındı', { taken, total: courses.length })}
        </span>
        <span
          className={`ml-auto rounded-full border px-3 py-0.5 text-sm font-bold tabular-nums ${TONE_CLASSES[gpaTone(gpa?.termGpa)]}`}
          title={t('Dönem not ortalaması')}
        >
          {t('DNO')} {formatGpa(gpa?.termGpa)}
        </span>
      </header>
      <div
        id={bodyId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        onTransitionEnd={(e) => {
          // İçerideki öğelerin (ör. düğme renkleri) geçişleri de buraya kabarcıklanır
          if (e.target === e.currentTarget) setSettled(true);
        }}
      >
        <div className={open && settled ? 'min-h-0' : 'min-h-0 overflow-hidden'}>
          <div className="pt-3">
            <table className="w-full text-sm max-md:block">
              <thead className="max-md:hidden">
                <tr className="border-b border-slate-200 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase dark:border-slate-700 dark:text-slate-400">
                  <th className="px-2 py-2">{t('Kod')}</th>
                  <th className="px-2 py-2">{t('Ders')}</th>
                  <th className="px-2 py-2 text-right">{t('AKTS')}</th>
                  <th className="px-2 py-2">{t('Durum · Not')}</th>
                  <th className="px-2 py-2" aria-label={t('İşlemler')} />
                </tr>
              </thead>
              <tbody className="max-md:flex max-md:flex-col max-md:gap-2">
                {courses.length === 0 && (
                  <tr className="max-md:block">
                    <td colSpan={5} className="muted px-2 py-3 max-md:block">
                      {t('Bu dönemde ders yok.')}
                    </td>
                  </tr>
                )}
                {courses.map((c, i) => (
                  <CourseRow
                    key={c.id}
                    tourTarget={open && i === 0 ? 'sem-grade' : undefined}
                    course={c}
                    note={notes?.get(c.id)}
                    onUpdate={(update) => onUpdate(c, update)}
                    onDelete={c.curriculumRow ? undefined : () => onDelete(c)}
                    onRetake={(target) => onRetake(c, target)}
                    slotData={slotData}
                    exam={nextExams?.get(c.id)}
                  />
                ))}
              </tbody>
            </table>
            <div data-tour={open ? 'sem-add' : undefined}>{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
