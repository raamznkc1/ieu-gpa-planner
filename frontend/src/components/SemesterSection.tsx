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
  return (
    <section className="card" aria-label={`${semester}. Dönem`}>
      <header className="term-header">
        <h3>{semesterTitle(semester)}</h3>
        <span className="muted">{ects} AKTS</span>
        <span className="badge" title="Dönem not ortalaması">
          DNO {formatGpa(gpa?.termGpa)}
        </span>
      </header>
      <table>
        <thead>
          <tr>
            <th>Kod</th>
            <th>Ders</th>
            <th className="num">AKTS</th>
            <th>Durum</th>
            <th>Not</th>
            <th aria-label="İşlemler" />
          </tr>
        </thead>
        <tbody>
          {courses.length === 0 && (
            <tr>
              <td colSpan={6} className="muted">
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
