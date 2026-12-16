import { t } from '../i18n';
import { useState } from 'react';
import {
  MAX_SEMESTER,
  isGraded,
  RETAKE_GRADES,
  STATUS_LABELS,
  type PlanCourse,
  type PlanCourseUpdate,
  type PlanStatus,
  type SlotData,
} from '../types';
import type { Exam } from '../exams';
import { pickGradeCourse } from '../gradeStore';
import { ExamBadge } from './ExamBadge';
import { navigate } from '../routes';
import { useSavedPick } from '../termPicks';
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
  /** Sayfa ipucunun göstereceği satırda data-tour değeri. */
  tourTarget?: string;
  /** Dersin yaklaşan sınavı. */
  exam?: Exam;
}

const STATUSES: PlanStatus[] = ['TAKEN', 'IN_PROGRESS', 'NOT_TAKEN'];

const CELL = 'px-2 py-2.5 align-middle max-md:p-0';

/** Ders adına bakılarak S/U sayılmış olabilecek stajlar. */
const INTERNSHIP = /internship|summer training|staj/i;
/** Ders sayfasında notlandırma türü yazmayan 30 AKTS'lik işletmede mesleki eğitim: harf notlu sayılır. */
const WORK_BASED = /work-?based vocational training/i;

const STATUS_STYLES: Record<PlanStatus, string> = {
  TAKEN:
    'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700/70 dark:bg-emerald-500/10 dark:text-emerald-300',
  IN_PROGRESS: 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-700/70 dark:bg-sky-500/10 dark:text-sky-300',
  NOT_TAKEN: '',
};

/** Plandaki bir ders: durum (Aldım / Alıyorum / Almadım) ve "Aldım" ise harf notu. */
export function CourseRow({ course, onUpdate, onDelete, note, onRetake, slotData, tourTarget, exam }: Props) {
  const label = course.courseCode;
  const expected = useSavedPick(course.courseCode);
  const [retakeTo, setRetakeTo] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const canRetake =
    onRetake != null &&
    course.status === 'TAKEN' &&
    course.grade != null &&
    RETAKE_GRADES.includes(course.grade) &&
    course.semester < MAX_SEMESTER &&
    !note; // zaten tekrar alındıysa düğme çıkmaz
  const laterSemesters = Array.from({ length: MAX_SEMESTER - course.semester }, (_, i) => course.semester + 1 + i);

  function changeStatus(status: PlanStatus) {
    const fallback = isGraded(course) ? null : 'S';
    onUpdate({ status, grade: status === 'TAKEN' ? (course.grade ?? fallback) : null });
  }

  const dim = course.status === 'NOT_TAKEN' ? 'opacity-55' : '';
  return (
    <tr
      data-tour={tourTarget}
      className={`status-${course.status.toLowerCase()} border-b border-slate-100 transition-colors hover:bg-slate-50/80 md:last:border-0 dark:border-slate-800 dark:hover:bg-slate-800/40 max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-3 max-md:gap-y-2 max-md:rounded-xl max-md:border max-md:border-slate-200 max-md:p-3 max-md:[grid-template-areas:'code_ects'_'name_name'_'status_status'_'act_act'] dark:max-md:border-slate-800`}
    >
      <td className={`${CELL} whitespace-nowrap font-semibold max-md:[grid-area:code] ${dim}`}>
        {course.courseCode}
        {course.slotCode && course.slotCode !== course.courseCode && (
          <div className="muted text-xs font-normal">{course.slotCode}</div>
        )}
        {!course.curriculumRow && (
          <span className="mt-0.5 block w-fit rounded-full bg-slate-100 px-1.5 text-[0.7rem] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {t('ekstra')}
          </span>
        )}
      </td>
      <td className={`${CELL} max-md:[grid-area:name]`}>
        <span className={dim}>{course.courseName}</span>
        {course.status === 'IN_PROGRESS' && exam && <ExamBadge exam={exam} />}
        {!isGraded(course) && INTERNSHIP.test(course.courseName) && (
          <div className="muted text-xs">{t('S/U sayılıyor; harf notluysa ⋯ menüsünden değiştir.')}</div>
        )}
        {isGraded(course) && WORK_BASED.test(course.courseName) && (
          <div className="muted text-xs">{t('Bu ders S/U ile notlanıyorsa menüden değiştirebilirsin.')}</div>
        )}
        {note && <div className="text-xs font-medium text-amber-600 dark:text-amber-400">{note}</div>}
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
      <td className={`${CELL} text-right tabular-nums max-md:[grid-area:ects] ${dim}`}>
        {course.ects}
        <span className="muted md:hidden"> {t('AKTS')}</span>
      </td>
      <td className={`${CELL} max-md:[grid-area:status]`}>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t('{code} durumu', { code: label })}
            className={STATUS_STYLES[course.status]}
            value={course.status}
            onChange={(e) => changeStatus(e.target.value as PlanStatus)}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(STATUS_LABELS[s])}
              </option>
            ))}
          </select>
          {course.status === 'TAKEN' && (
            <GradeSelect
              value={course.grade}
              passFailOnly={!isGraded(course)}
              allowEmpty={isGraded(course)}
              label={t('{code} notu', { code: label })}
              onChange={(grade) => onUpdate({ status: 'TAKEN', grade })}
            />
          )}
        </div>
      </td>
      <td className={`${CELL} whitespace-nowrap text-right empty:hidden max-md:[grid-area:act] max-md:text-left`}>
        {course.status === 'IN_PROGRESS' && isGraded(course) && (
          <button
            type="button"
            className="btn px-2.5 py-1 text-xs"
            aria-label={t('{code} için notları gir', { code: label })}
            onClick={() => {
              pickGradeCourse(course.id);
              navigate('gradeCalc');
            }}
          >
            {t('Notları gir')}
          </button>
        )}
        {course.status === 'IN_PROGRESS' && expected && (
          <span className="muted ml-2 text-xs">{t('Beklenen: {grade}', { grade: expected })}</span>
        )}
        {canRetake && retakeTo == null && (
          <button className="btn-link" onClick={() => setRetakeTo(course.semester + 1)}>
            <span aria-hidden="true">↻ </span>
            {t('Tekrar al')}
          </button>
        )}
        {canRetake && retakeTo != null && (
          <span className="inline-flex items-center gap-2 motion-safe:animate-pop">
            <select
              aria-label={t('{code} hangi dönemde tekrar alınacak', { code: label })}
              value={retakeTo}
              onChange={(e) => setRetakeTo(Number(e.target.value))}
            >
              {laterSemesters.map((s) => (
                <option key={s} value={s}>
                  {t('{n}. dönem', { n: s })}
                </option>
              ))}
            </select>
            <button
              className="btn-primary"
              onClick={() => {
                onRetake(retakeTo);
                setRetakeTo(null);
              }}
            >
              {t('Ekle')}
            </button>
            <button className="btn-link" onClick={() => setRetakeTo(null)}>
              {t('Vazgeç')}
            </button>
          </span>
        )}
        <button
          type="button"
          className="btn ml-2 px-2.5 py-1 text-xs max-md:ml-0"
          aria-label={t('{code} ders seçenekleri', { code: label })}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span aria-hidden="true">⋯</span>
        </button>
        {menuOpen && (
          <label className="ml-auto mt-2 flex w-max max-w-44 items-start gap-2 whitespace-normal text-left text-xs font-medium motion-safe:animate-pop max-md:ml-0">
            <input
              type="checkbox"
              checked={!isGraded(course)}
              onChange={(e) => onUpdate({ status: course.status, grade: course.grade, passFail: e.target.checked })}
            />
            {t('Bu ders S/U ile notlanıyor')}
          </label>
        )}
        {onDelete && (
          <button className="btn-danger ml-3" aria-label={t('{code} sil', { code: label })} onClick={onDelete}>
            {t('Sil')}
          </button>
        )}
      </td>
    </tr>
  );
}
