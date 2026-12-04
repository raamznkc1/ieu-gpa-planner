import { STATUS_LABELS, type PlanCourse, type PlanCourseUpdate, type PlanStatus } from '../types';
import { GradeSelect } from './GradeSelect';

interface Props {
  course: PlanCourse;
  onUpdate: (update: PlanCourseUpdate) => void;
  /** Yalnızca ekstra (elle eklenen) derslerde verilir; müfredat dersleri silinemez. */
  onDelete?: () => void;
  /** Kısa not, ör. "3. dönemde alındı". */
  note?: string;
}

const STATUSES: PlanStatus[] = ['TAKEN', 'IN_PROGRESS', 'NOT_TAKEN'];

/** Plandaki bir ders: durum (Aldım / Alıyorum / Almadım) ve "Aldım" ise harf notu. */
export function CourseRow({ course, onUpdate, onDelete, note }: Props) {
  const label = course.courseCode;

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
      <td>
        {onDelete && (
          <button className="link danger" aria-label={`${label} sil`} onClick={onDelete}>
            Sil
          </button>
        )}
      </td>
    </tr>
  );
}
