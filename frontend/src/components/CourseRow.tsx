import { useState } from 'react';
import {
  MAX_SEMESTER,
  RETAKE_GRADES,
  STATUS_LABELS,
  type PlanCourse,
  type PlanCourseUpdate,
  type PlanStatus,
  type SlotData,
} from '../types';
import { GradeSelect } from './GradeSelect';
import { SlotChooser } from './SlotChooser';

interface Props {
  course: PlanCourse;
  onUpdate: (update: PlanCourseUpdate) => void;
  /** Yalnızca ekstra (elle eklenen) derslerde verilir; müfredat dersleri silinemez. */
  onDelete?: () => void;
  /** Kısa not, ör. "3. dönemde alındı". */
  note?: string;
  /** FF/FD/NA/W notlu dersi seçilen sonraki döneme ekler. */
  onRetake?: (semester: number) => void;
  /** Seçmeli/GEC yerlerinde ders seçimi için havuzlar. */
  slotData?: SlotData;
}

const STATUSES: PlanStatus[] = ['TAKEN', 'IN_PROGRESS', 'NOT_TAKEN'];

/** Plandaki bir ders: durum (Aldım / Alıyorum / Almadım) ve "Aldım" ise harf notu. */
export function CourseRow({ course, onUpdate, onDelete, note, onRetake, slotData }: Props) {
  const label = course.courseCode;
  const [retakeTo, setRetakeTo] = useState<number | null>(null);
  const canRetake =
    onRetake != null &&
    course.status === 'TAKEN' &&
    course.grade != null &&
    RETAKE_GRADES.includes(course.grade) &&
    course.semester < MAX_SEMESTER &&
    !note; // zaten tekrar alındıysa düğme çıkmaz
  const laterSemesters = Array.from({ length: MAX_SEMESTER - course.semester }, (_, i) => course.semester + 1 + i);

  function changeStatus(status: PlanStatus) {
    onUpdate({ status, grade: status === 'TAKEN' ? course.grade : null });
  }

  return (
    <tr className={`status-${course.status.toLowerCase()}`}>
      <td className="code">
        {course.courseCode}
        {course.slotCode && course.slotCode !== course.courseCode && (
          <div className="muted small">{course.slotCode}</div>
        )}
        {!course.curriculumRow && <div className="muted small">ekstra</div>}
      </td>
      <td>
        {course.courseName}
        {note && <div className="note small">{note}</div>}
        {course.curriculumRow && course.editable && (
          <SlotChooser
            course={course}
            options={(course.poolKey && slotData?.pools.get(course.poolKey)?.courses) || []}
            poolName={course.poolKey ? slotData?.pools.get(course.poolKey)?.name : undefined}
            slot={course.slotCode ? slotData?.slots.get(course.slotCode) : undefined}
            onChoose={(c) =>
              onUpdate({
                status: course.status,
                grade: course.grade,
                courseCode: c.code,
                courseName: c.name,
                ects: c.ects,
              })
            }
          />
        )}
      </td>
      <td className="num">{course.ects}</td>
      <td>
        <select
          aria-label={`${label} durumu`}
          value={course.status}
          onChange={(e) => changeStatus(e.target.value as PlanStatus)}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </td>
      <td>
        {course.status === 'TAKEN' && (
          <GradeSelect
            value={course.grade}
            label={`${label} notu`}
            onChange={(grade) => onUpdate({ status: 'TAKEN', grade })}
          />
        )}
      </td>
      <td className="row-actions">
        {canRetake && retakeTo == null && (
          <button className="link" onClick={() => setRetakeTo(course.semester + 1)}>
            Tekrar al
          </button>
        )}
        {canRetake && retakeTo != null && (
          <span className="retake">
            <select
              aria-label={`${label} hangi dönemde tekrar alınacak`}
              value={retakeTo}
              onChange={(e) => setRetakeTo(Number(e.target.value))}
            >
              {laterSemesters.map((s) => (
                <option key={s} value={s}>
                  {s}. dönem
                </option>
              ))}
            </select>
            <button
              className="primary"
              onClick={() => {
                onRetake(retakeTo);
                setRetakeTo(null);
              }}
            >
              Ekle
            </button>
            <button className="link" onClick={() => setRetakeTo(null)}>
              Vazgeç
            </button>
          </span>
        )}
        {onDelete && (
          <button className="link danger" aria-label={`${label} sil`} onClick={onDelete}>
            Sil
          </button>
        )}
      </td>
    </tr>
  );
}
