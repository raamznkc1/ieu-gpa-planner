// Ayrıştırılan komutu insan diliyle anlatır ve mevcut API uçlarıyla kaydeder; her kayıt geri alınabilir.
import { api } from './api';
import {
  formatHours,
  KIND_LABELS,
  weekdayOf,
  parseDate,
  type AbsenceKind,
  type AttendanceCourse,
  type AttendanceSettings,
} from './attendance';
import { EXAM_TYPES, formatDay, splitExams, type Exam } from './exams';
import {
  COMPONENT_TYPES,
  component,
  DEFAULT_TABLE,
  emptySetup,
  requirements,
  type GradeSetup,
  type LimitGrade,
} from './gradeCalc';
import { saveSetup, type GradeData } from './gradeStore';
import { t } from './i18n';
import { uniqueCourses, type Command } from './quickCommand';
import type { Route } from './routes';
import { savedTargetText, saveTarget } from './target';
import { DEFAULT_PICK, PICK_GRADES, removePick, savedPick, savePick, type PickGrade } from './termPicks';
import { formatGpa, isGraded, type PlanCourse } from './types';

/** Komutların ihtiyaç duyduğu veriler; null = henüz yüklenmedi. */
export interface QuickData {
  courses: PlanCourse[];
  attendance: AttendanceCourse[] | null;
  exams: Exam[] | null;
  grades: GradeData | null;
  guest: boolean;
}

/** Geri alma işlevi. */
export type Undo = () => Promise<unknown>;

/** Onay bekleyen bir öneri. `run` yoksa kaydedilemez; `route` varsa seçince o sayfaya gidilir. */
export interface Preview {
  key: string;
  title: string;
  note?: string;
  route?: Route;
  run?: () => Promise<Undo>;
  /** Kaydetmeden önce palette içinde sorulacak eksik bilgi. */
  ask?: Ask;
}

export type Ask =
  | { type: 'take'; course: PlanCourse }
  | { type: 'hours'; course: PlanCourse; settings: AttendanceSettings };

/** Haftalık saati hiç girilmemiş dersin öneri değerleri (devam formundakiyle aynı). */
const newSettings = (practice: boolean): AttendanceSettings => ({
  theoryHours: 3,
  practiceHours: practice ? 2 : 0,
  weeks: 14,
  theoryLimit: 70,
  practiceLimit: 80,
  theoryAllowance: null,
  practiceAllowance: null,
  schedule: [],
});

type Saving = Extract<Command, { courses: PlanCourse[] }>;

const day = (date: string) => formatDay(date, { day: 'numeric', month: 'short', weekday: 'short' });
const loading = (key: string, code: string): Preview => ({ key, title: `${code} · ${t('Yükleniyor…')}` });
const notCurrent = (key: string, code: string): Preview => ({
  key,
  title: t('{code} bu dönem aldığın derslerde değil', { code }),
  note: t('Dönemlerim’de “Alıyorum” olarak işaretle.'),
  route: 'semesters',
});

function absence(cmd: Extract<Command, { type: 'absence' }>, course: PlanCourse, data: QuickData, key: string): Preview {
  const code = course.courseCode;
  const pending = `${code} · ${day(cmd.date)} · ${t('Devamsızlık')}`;
  if (course.status !== 'IN_PROGRESS') return { key, title: pending, ask: { type: 'take', course } };
  const entry = data.attendance?.find((c) => c.courseId === course.id);
  if (!entry) return loading(key, code);
  const settings = entry.settings;
  if (!settings) {
    return { key, title: pending, ask: { type: 'hours', course, settings: newSettings(cmd.kind === 'PRACTICE') } };
  }
  const today = settings.schedule.filter((s) => s.day === weekdayOf(parseDate(cmd.date)));
  const onlyPractice = today.length > 0 && today.every((s) => s.kind === 'PRACTICE');
  const kind: AbsenceKind = cmd.kind ?? (onlyPractice || !settings.theoryHours ? 'PRACTICE' : 'THEORY');
  if (!(kind === 'THEORY' ? settings.theoryHours : settings.practiceHours)) {
    // Seçilen türün saati 0: saatler yeniden sorulur
    return { key, title: pending, ask: { type: 'hours', course, settings } };
  }
  const scheduled = today.filter((s) => s.kind === kind).reduce((sum, s) => sum + s.hours, 0);
  const hours = cmd.hours ?? Math.min(12, scheduled || 1);
  return {
    key,
    title: `${code} · ${day(cmd.date)} · ${t('{n} saat devamsızlık', { n: formatHours(hours) })} (${t(KIND_LABELS[kind])})`,
    run: async () => {
      const saved = await api.addAbsence(course.id, { date: cmd.date, hours, kind });
      return () => api.deleteAbsence(saved.id);
    },
  };
}

function score(cmd: Extract<Command, { type: 'score' }>, course: PlanCourse, data: QuickData, key: string): Preview {
  const code = course.courseCode;
  if (course.status !== 'IN_PROGRESS' || !isGraded(course)) return notCurrent(key, code);
  if (!data.grades) return loading(key, code);
  const setup = data.grades.setups[course.id] ?? emptySetup(data.grades.defaultTable ?? DEFAULT_TABLE);
  const sameType = setup.components.filter((c) => c.type === cmd.component);
  // "quiz2": ayrı bileşenler varsa ikincisi, tek bir grup varsa grubun ikinci notu
  const group = sameType.length === 1 && sameType[0].items ? sameType[0] : null;
  const target =
    group ?? (cmd.index ? sameType[cmd.index - 1] : (sameType.find((c) => c.score == null) ?? sameType[0]));
  const typeName = t(COMPONENT_TYPES[cmd.component]);
  const name = target?.name ?? (cmd.index ? `${typeName} ${cmd.index}` : typeName);

  let slot = -1;
  if (target?.items) {
    slot = cmd.index ? cmd.index - 1 : target.items.indexOf(null);
    if (slot < 0 || slot >= target.items.length) {
      return { key, title: t('{code}: {name} içinde boş not yeri yok', { code, name }), route: 'gradeCalc' };
    }
  }

  const next: GradeSetup = {
    ...setup,
    components: target
      ? setup.components.map((c) =>
          c.id !== target.id
            ? c
            : c.items
              ? { ...c, items: c.items.map((s, i) => (i === slot ? cmd.score : s)) }
              : { ...c, score: cmd.score },
        )
      : [...setup.components, { ...component(cmd.component, name, 0), score: cmd.score }],
  };
  return {
    key,
    title: `${code} · ${name}${slot >= 0 ? ` #${slot + 1}` : ''}: ${formatHours(cmd.score)}`,
    note: target ? undefined : t('Bu bileşen yok; oluşturulacak (ağırlığını Not Hesaplayıcı’da gir).'),
    run: async () => {
      await saveSetup(data.guest, course.id, next);
      return () => saveSetup(data.guest, course.id, setup);
    },
  };
}

function grade(cmd: Extract<Command, { type: 'grade' }>, course: PlanCourse, key: string): Preview {
  const code = course.courseCode;
  const letter = cmd.grade;
  if (!isGraded(course) && letter !== 'S' && letter !== 'U') {
    return { key, title: t('{code} yalnızca S ya da U ile notlanır', { code }) };
  }
  if (course.status === 'IN_PROGRESS' && isGraded(course) && (PICK_GRADES as readonly string[]).includes(letter)) {
    return {
      key,
      title: `${code} · ${t('Beklenen: {grade}', { grade: letter })}`,
      run: async () => {
        const before = savedPick(code);
        savePick(code, letter as PickGrade);
        return async () => (before ? savePick(code, before) : removePick(code));
      },
    };
  }
  return {
    key,
    title: `${code} · ${t('Aldım')} · ${letter}`,
    run: async () => {
      await api.updatePlanCourse(course.id, { status: 'TAKEN', grade: letter });
      return () => api.updatePlanCourse(course.id, { status: course.status, grade: course.grade });
    },
  };
}

function exam(cmd: Extract<Command, { type: 'exam' }>, course: PlanCourse, key: string): Preview {
  const code = course.courseCode;
  if (course.status !== 'IN_PROGRESS') return notCurrent(key, code);
  const parts = [code, t(EXAM_TYPES[cmd.examType]), day(cmd.date), cmd.time, cmd.location];
  return {
    key,
    title: parts.filter(Boolean).join(' · '),
    run: async () => {
      const saved = await api.addExam({
        courseId: course.id,
        type: cmd.examType,
        date: cmd.date,
        time: cmd.time,
        location: cmd.location,
        note: null,
      });
      return () => api.deleteExam(saved.id);
    },
  };
}

function target(value: number, guest: boolean): Preview {
  return {
    key: 'target',
    title: t('Hedef GNO: {value}', { value: formatGpa(value) }),
    run: async () => {
      const before = savedTargetText();
      saveTarget(formatGpa(value));
      return async () => {
        saveTarget(before ?? '');
        // Boş hedef kendiliğinden gönderilmez
        if (before == null && !guest) await api.updateTarget(null);
      };
    },
  };
}

/** Komutun önerileri: ders belirsizse her aday için bir satır. */
export function previews(cmd: Command, data: QuickData): Preview[] {
  if (cmd.type === 'target') return [target(cmd.value, data.guest)];
  if (cmd.type !== 'absence' && cmd.type !== 'score' && cmd.type !== 'exam' && cmd.type !== 'grade') return [];
  const saving: Saving = cmd;
  const candidates = saving.courses.length
    ? saving.courses
    : uniqueCourses(data.courses.filter((c) => c.status === 'IN_PROGRESS'));
  if (!candidates.length) {
    return [{ key: 'none', title: t('Bu dönem aldığın ders yok'), note: t('Dönemlerim’de “Alıyorum” olarak işaretle.'), route: 'semesters' }];
  }
  return candidates.map((course) => {
    const key = `command-${course.id}`;
    if (cmd.type === 'absence') return absence(cmd, course, data, key);
    if (cmd.type === 'score') return score(cmd, course, data, key);
    if (cmd.type === 'exam') return exam(cmd, course, key);
    return grade(cmd, course, key);
  });
}

/** Ders sorgusu: kalan devamsızlık hakkı, yaklaşan sınav ve hedef harf için finalde gereken puan. */
export function courseSummary(course: PlanCourse, data: QuickData): string[] {
  const lines: string[] = [];
  const entry = data.attendance?.find((c) => c.courseId === course.id);
  for (const [kind, allowance] of [['THEORY', entry?.theory], ['PRACTICE', entry?.practice]] as const) {
    if (allowance) {
      lines.push(t('Kalan devamsızlık ({kind}): {n} saat', { kind: t(KIND_LABELS[kind]), n: formatHours(allowance.remainingHours) }));
    }
  }
  const next = splitExams((data.exams ?? []).filter((e) => e.courseId === course.id)).upcoming[0];
  if (next) lines.push(t('Yaklaşan sınav: {exam}', { exam: `${t(EXAM_TYPES[next.type])} · ${day(next.date)}` }));

  const setup = data.grades?.setups[course.id];
  const letter = savedPick(course.courseCode) ?? DEFAULT_PICK;
  const need = setup && letter !== 'FF' ? requirements(setup)?.[letter as LimitGrade] : undefined;
  if (need) {
    lines.push(
      need.kind === 'atLeast'
        ? t('{grade} için finalde (kalan notlarda) en az {score} gerekiyor', { grade: letter, score: formatHours(need.score) })
        : need.kind === 'guaranteed'
          ? t('{grade} garanti', { grade: letter })
          : t('{grade} artık mümkün değil', { grade: letter }),
    );
  }
  return lines;
}
