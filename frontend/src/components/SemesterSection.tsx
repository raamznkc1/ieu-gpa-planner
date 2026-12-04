import type { ReactNode } from 'react';
import { formatGpa, type PlanCourse, type PlanCourseUpdate, type SemesterGpa, type SlotData } from '../types';
import { CourseRow } from './CourseRow';

interface Props {
  semester: number;
  courses: PlanCourse[];
  gpa?: SemesterGpa;
  onUpdate: (course: PlanCourse, update: PlanCourseUpdate) => void;
  onDelete: (course: PlanCourse) => void;
  onRetake: (course: PlanCourse, semester: number) => void;
  /** Satır notları (ör. "3. dönemde alındı"), anahtar: ders id'si. */
  notes?: Map<number, string>;
  slotData?: SlotData;
  /** Dönemin altına eklenecek içerik (ör. "Ders ekle" satırı). */
  children?: ReactNode;
}

function semesterTitle(semester: number) {
  if (semester > 8) return `${semester}. Dönem (ek)`;
  const year = Math.ceil(semester / 2);
  return `${semester}. Dönem · ${year}. yıl ${semester % 2 === 1 ? 'Güz' : 'Bahar'}`;
}

/** Bir dönemin dersleri ve DNO'su. */
export function SemesterSection({
  semester,
  courses,
  gpa,
  onUpdate,
  onDelete,
  onRetake,
  notes,
  slotData,
  children,
}: Props) {
  const ects = courses.reduce((sum, c) => sum + c.ects, 0);
  const taken = courses.filter((c) => c.status === 'TAKEN').length;
  return (
    <section className="card" aria-label={`${semester}. Dönem`}>
      <header className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-base font-bold tracking-tight">{semesterTitle(semester)}</h3>
        <span className="muted text-sm">
          {ects} AKTS · {taken}/{courses.length} ders alındı
        </span>
        <span
          className="ml-auto rounded-full bg-slate-100 px-2.5 py-0.5 text-sm font-semibold tabular-nums dark:bg-slate-800"
          title="Dönem not ortalaması"
        >
          DNO {formatGpa(gpa?.termGpa)}
        </span>
      </header>
      <table className="w-full text-sm max-md:block">
        <thead className="max-md:hidden">
          <tr className="border-b border-slate-200 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase dark:border-slate-700 dark:text-slate-400">
            <th className="px-2 py-2">Kod</th>
            <th className="px-2 py-2">Ders</th>
            <th className="px-2 py-2 text-right">AKTS</th>
            <th className="px-2 py-2">Durum · Not</th>
            <th className="px-2 py-2" aria-label="İşlemler" />
          </tr>
        </thead>
        <tbody className="max-md:flex max-md:flex-col max-md:gap-2">
          {courses.length === 0 && (
            <tr className="max-md:block">
              <td colSpan={5} className="muted px-2 py-3 max-md:block">
                Bu dönemde ders yok.
              </td>
            </tr>
          )}
          {courses.map((c) => (
            <CourseRow
              key={c.id}
              course={c}
              note={notes?.get(c.id)}
              onUpdate={(update) => onUpdate(c, update)}
              onDelete={c.curriculumRow ? undefined : () => onDelete(c)}
              onRetake={(target) => onRetake(c, target)}
              slotData={slotData}
            />
          ))}
        </tbody>
      </table>
      {children}
    </section>
  );
}
