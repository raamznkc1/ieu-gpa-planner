import { t } from '../i18n';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { api, ApiError } from '../api';
import { loadGradeData, type GradeData } from '../gradeStore';
import type { AttendanceCourse } from '../attendance';
import { istanbulNow, type Exam } from '../exams';
import { getLang } from '../i18n';
import { usePlanData } from '../planData';
import { courseSummary, previews, type Ask, type Preview, type QuickData, type Undo } from '../quickActions';
import { completion, fold, parseCommand, type Command } from '../quickCommand';
import { QUICK_CHANGED, QUICK_OPEN, readHistory, remember } from '../quickEvents';
import { navigate, routeTitle, type Route } from '../routes';
import { trackQuickCommand } from '../stats';
import type { PlanCourse } from '../types';
import { Icon } from './icons';
import { QuickQuestion } from './QuickQuestion';

const PAGES: Route[] = [
  'overview',
  'semesters',
  'target',
  'simulation',
  'graduation',
  'attendance',
  'gradeCalc',
  'exams',
  'transcript',
  'settings',
  'profile',
];
const MAX_COURSES = 8;
const UNDO_MS = 5000;

const examples = () => [t('ce323 gitmedim'), t('hedef 3.5'), t('final 20 ocak 10:00 D101')];
const helpExamples = () => [
  ...examples(),
  t('ce323 2 saat lab gitmedim dün'),
  t('ce323 vize 75'),
  'ce323 BA',
  'ce323',
  t('devamsızlık'),
];

/** Büyük/küçük harf, Türkçe karakter ve boşluk farkını yok sayar: "ce221" → "CE 221" ile eşleşir. */
export const normalize = fold;

type Result =
  { kind: 'page'; key: string; route: Route; label: string } | { kind: 'course'; key: string; course: PlanCourse };

export function searchResults(query: string, courses: PlanCourse[], pages: Route[]): Result[] {
  const q = normalize(query);
  const pageHits = pages
    .filter((r) => !q || normalize(routeTitle(r)).includes(q))
    .map((route): Result => ({
      kind: 'page',
      key: `page-${route}`,
      route,
      label: routeTitle(route),
    }));
  if (!q) return pageHits;
  // Aynı kodun tekrarları ayrı ayrı listelenir (farklı dönemler)
  const courseHits = courses
    .filter((c) => normalize(c.courseCode).includes(q) || normalize(c.courseName).includes(q))
    .sort((a, b) => Number(!normalize(a.courseCode).startsWith(q)) - Number(!normalize(b.courseCode).startsWith(q)))
    .slice(0, MAX_COURSES)
    .map((course): Result => ({
      kind: 'course',
      key: `course-${course.id}`,
      course,
    }));
  return [...courseHits, ...pageHits];
}

/** Listedeki bir satır: komut önerisi, yazılacak örnek/geçmiş komut ya da arama sonucu. */
type Item =
  | { kind: 'command'; key: string; preview: Preview }
  | { kind: 'fill'; key: string; text: string; hint: string }
  | Result;

/** Üst bardaki arama ve hızlı komut: Ctrl K (Mac'te ⌘K) ile ya da mobilde yüzen düğmeyle açılır. */
export function SearchPalette() {
  const { plan, me, reload } = usePlanData();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [attendance, setAttendance] = useState<AttendanceCourse[] | null>(null);
  const [exams, setExams] = useState<Exam[] | null>(null);
  const [grades, setGrades] = useState<GradeData | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ title: string; undo?: Undo } | null>(null);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const questionRef = useRef<HTMLInputElement>(null);
  /** Bu komut için "Alıyorum" yapılan dersin önceki hali: geri alınabilsin. */
  const taken = useRef<PlanCourse | null>(null);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(QUICK_OPEN, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(QUICK_OPEN, onOpen);
    };
  }, []);

  const guest = me?.guest === true;
  const hasPlan = plan != null;

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    if (!hasPlan || !me) return;
    // Her açılışta tazelenir: sayfalarda yapılan değişiklikler görünsün
    api.attendance().then((a) => setAttendance(a.courses), () => setFailed(t('Veriler yüklenemedi')));
    api.exams().then(setExams, () => setFailed(t('Veriler yüklenemedi')));
    loadGradeData(guest).then(setGrades, () => setFailed(t('Veriler yüklenemedi')));
  }, [open, hasPlan, me?.id, guest]);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(null), UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [done]);

  const pages = me?.admin ? [...PAGES, 'admin' as const] : PAGES;
  const courses = plan?.courses ?? [];
  const data: QuickData = { courses, attendance, exams, grades, guest };
  const command: Command | null =
    open && plan ? parseCommand(query, { courses, today: istanbulNow().date, pages }) : null;
  const results = open ? searchResults(query, courses, pages) : [];
  const completed = open ? completion(query, courses, getLang()) : null;

  const fill = (text: string, hint: string): Item => ({ kind: 'fill', key: `fill-${hint}-${text}`, text, hint });
  let items: Item[] = results;
  if (open && !query) {
    const past = me ? readHistory(me.id).map((text) => fill(text, t('Son komut'))) : [];
    items = [...past, ...results];
  } else if (command?.type === 'help') {
    items = helpExamples().map((text) => fill(text, t('Örnek')));
  } else if (command?.type === 'page') {
    const page: Item = { kind: 'page', key: `page-${command.route}`, route: command.route, label: routeTitle(command.route) };
    items = [page, ...results.filter((r) => r.key !== page.key)];
  } else if (command?.type === 'course') {
    const summaries = command.courses.map((c): Item => ({
      kind: 'command',
      key: `summary-${c.id}`,
      preview: {
        key: `summary-${c.id}`,
        title: `${c.courseCode} · ${c.courseName}`,
        note: courseSummary(c, data).join(' — ') || undefined,
        route: 'semesters',
      },
    }));
    const links = (['attendance', 'exams', 'gradeCalc'] as const).map(
      (route): Item => ({ kind: 'page', key: `link-${route}`, route, label: routeTitle(route) }),
    );
    items = [...summaries, ...results.filter((r) => r.kind === 'course'), ...links];
  } else if (command && command.type !== 'unknown') {
    items = [...previews(command, data).map((preview): Item => ({ kind: 'command', key: preview.key, preview })), ...results];
  }
  const unclear = command?.type === 'unknown' || (open && !!query && items.length === 0);
  if (unclear) items = [...examples().map((text) => fill(text, t('Örnek'))), ...results];

  const current = items[active];
  const ask = current?.kind === 'command' ? current.preview.ask : undefined;

  const restore = (course: PlanCourse) => api.updatePlanCourse(course.id, { status: course.status, grade: course.grade });

  function close() {
    // Kaydetmeden vazgeçildiyse silinen harf notu geri yazılır
    const before = taken.current;
    taken.current = null;
    if (before?.grade) restore(before).then(refresh, (err) => setDone({ title: message(err) }));
    setOpen(false);
    setQuery('');
    setActive(0);
    setFailed(null);
    triggerRef.current?.focus();
  }

  function type(text: string) {
    setQuery(text);
    setActive(0);
    setFailed(null);
  }

  /** Kayıttan ya da geri almadan sonra: plan ve açık sayfa tazelenir. */
  async function refresh() {
    await reload().catch(() => undefined);
    window.dispatchEvent(new Event(QUICK_CHANGED));
  }

  const message = (err: unknown) =>
    err instanceof ApiError ? Object.values(err.fieldErrors).join(' · ') || err.message : t('Sunucuya ulaşılamadı');

  async function save(preview: Preview) {
    if (!preview.run) return;
    setBusy(true);
    try {
      const saved = await preview.run();
      const before = taken.current;
      taken.current = null;
      const undo = before
        ? async () => {
            await saved();
            await restore(before);
          }
        : saved;
      if (me) remember(me.id, query.trim());
      trackQuickCommand();
      close();
      setDone({ title: preview.title, undo });
      await refresh();
    } catch (err) {
      setFailed(message(err));
    } finally {
      setBusy(false);
    }
  }

  /** "Bu dönem alıyor musun?" → Evet. */
  async function take(course: PlanCourse) {
    setBusy(true);
    try {
      await api.updatePlanCourse(course.id, { status: 'IN_PROGRESS', grade: null });
      taken.current = course;
      await refresh();
      setAttendance((await api.attendance()).courses);
      inputRef.current?.focus();
    } catch (err) {
      setFailed(message(err));
    } finally {
      setBusy(false);
    }
  }

  /** Haftalık saati kaydeder, ardından bekleyen devamsızlığı işler. */
  async function saveHours(question: Extract<Ask, { type: 'hours' }>, theoryHours: number, practiceHours: number) {
    const { course, settings } = question;
    setBusy(true);
    setFailed(null);
    try {
      await api.saveAttendanceSettings(course.id, { ...settings, theoryHours, practiceHours });
      const fresh = (await api.attendance()).courses;
      setAttendance(fresh);
      const next = command && previews(command, { ...data, attendance: fresh }).find((p) => p.key === `command-${course.id}`);
      if (next?.run) await save(next);
    } catch (err) {
      setFailed(message(err));
    } finally {
      setBusy(false);
    }
  }

  async function undo(action: Undo) {
    setDone(null);
    try {
      await action();
      setDone({ title: t('Geri alındı') });
    } catch (err) {
      setDone({ title: message(err) });
    }
    await refresh();
  }

  function choose(item: Item) {
    if (item.kind === 'fill') {
      type(item.text);
      inputRef.current?.focus();
      return;
    }
    if (item.kind === 'command') {
      const { route, run, key, ask } = item.preview;
      if (busy) return;
      if (ask?.type === 'take') void take(ask.course);
      else if (ask) questionRef.current?.focus();
      else if (run) void save(item.preview);
      else if (route) {
        const course = courses.find((c) => key === `summary-${c.id}`);
        navigate(route, course && `donem-${course.semester}`);
        close();
      }
      return;
    }
    if (item.kind === 'page') navigate(item.route);
    else navigate('semesters', `donem-${item.course.semester}`);
    close();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (items.length ? (i + step + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault();
      choose(items[active]);
    } else if (e.key === 'Tab' && !e.shiftKey && completed) {
      e.preventDefault();
      type(completed);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full max-w-md items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-500 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700"
        aria-label={t('Ders veya sayfa ara (Ctrl K)')}
      >
        <Icon name="search" className="size-4.5" />
        <span className="flex-1 truncate">{t('Ara ya da komut yaz')}</span>
        <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-xs text-slate-500 sm:inline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
          Ctrl K
        </kbd>
      </button>

      {createPortal(
        <>
          {!open && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={t('Hızlı komut')}
              className="fixed right-4 bottom-4 z-20 grid size-12 place-items-center rounded-full bg-orange-600 text-white shadow-lg ring-1 ring-orange-700/20 transition hover:bg-orange-700 lg:hidden"
            >
              <Icon name="bolt" className="size-6" />
            </button>
          )}
          {done && (
            <div
              role="status"
              className="fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-2xl motion-safe:animate-pop lg:bottom-6 dark:bg-slate-800"
            >
              <span className="min-w-0 flex-1">
                {done.undo ? `${t('Kaydedildi')}: ${done.title}` : done.title}
              </span>
              {done.undo && (
                <button type="button" className="min-h-9 shrink-0 font-bold text-orange-300" onClick={() => undo(done.undo!)}>
                  {t('Geri al')}
                </button>
              )}
            </div>
          )}
        </>,
        document.body,
      )}

      {/* Gövdeye taşınır: üst bar kendi katman bağlamını kurduğu için içeride kalsa menünün altında kalırdı */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-[12vh]">
            <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={close} />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t('Ara')}
              className="relative flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 motion-safe:animate-pop dark:bg-slate-900 dark:ring-slate-800"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 dark:border-slate-800">
                <Icon name="search" className="size-5 text-slate-400" />
                <input
                  ref={inputRef}
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={listId}
                  aria-activedescendant={items[active] ? `${listId}-${items[active].key}` : undefined}
                  aria-label={t('Ders, sayfa ya da komut')}
                  placeholder={t('Ara ya da komut yaz (? örnekler)')}
                  value={query}
                  onChange={(e) => type(e.target.value)}
                  onKeyDown={onKeyDown}
                  className="w-full border-0 bg-transparent py-4 text-base shadow-none ring-0 outline-none focus:ring-0"
                />
                <kbd className="rounded-md border border-slate-200 px-1.5 py-0.5 text-xs text-slate-500 dark:border-slate-700">
                  Esc
                </kbd>
              </div>
              {ask && (
                <QuickQuestion
                  key={`${ask.type}-${ask.course.id}`}
                  ask={ask}
                  busy={busy}
                  firstField={questionRef}
                  onTake={() => ask.type === 'take' && void take(ask.course)}
                  onHours={(theory, practice) => ask.type === 'hours' && void saveHours(ask, theory, practice)}
                  onCancel={close}
                />
              )}
              {completed && (
                <button
                  type="button"
                  className="muted flex items-center gap-2 px-4 pt-2 text-left text-xs"
                  onClick={() => {
                    type(completed);
                    inputRef.current?.focus();
                  }}
                >
                  <kbd className="rounded-md border border-slate-200 px-1.5 py-0.5 dark:border-slate-700">Tab</kbd>
                  <span className="truncate">{completed}</span>
                </button>
              )}
              {failed && (
                <p className="error px-4 pt-2 text-sm" role="alert">
                  {failed}
                </p>
              )}
              {unclear && <p className="px-4 pt-3 text-sm font-semibold">{t('Anlayamadım. Örnekler:')}</p>}
              <ul id={listId} role="listbox" aria-label={t('Sonuçlar')} className="overflow-y-auto p-2">
                {items.length === 0 && <li className="muted px-3 py-6 text-center text-sm">{t('Sonuç yok')}</li>}
                {items.map((r, i) => (
                  <li
                    key={r.key}
                    id={`${listId}-${r.key}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(r)}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${
                      i === active ? 'bg-orange-50 dark:bg-orange-500/15' : ''
                    }`}
                  >
                    {r.kind === 'command' ? (
                      <>
                        <Icon name={r.preview.run ? 'bolt' : 'arrowRight'} className="size-4 shrink-0 text-orange-600" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">{r.preview.title}</span>
                          {r.preview.note && <span className="muted block text-xs">{r.preview.note}</span>}
                        </span>
                        {r.preview.run && <span className="muted shrink-0 text-xs">{t('Enter: kaydet')}</span>}
                      </>
                    ) : r.kind === 'fill' ? (
                      <>
                        <span className="min-w-0 flex-1 truncate font-mono text-sm">{r.text}</span>
                        <span className="muted shrink-0 text-xs">{r.hint}</span>
                      </>
                    ) : r.kind === 'course' ? (
                      <>
                        <span className="w-20 shrink-0 font-mono text-sm font-semibold">{r.course.courseCode}</span>
                        <span className="min-w-0 flex-1 truncate text-sm">{r.course.courseName}</span>
                        <span className="muted shrink-0 text-xs">{t('{n}. dönem', { n: r.course.semester })}</span>
                      </>
                    ) : (
                      <>
                        <Icon name="arrowRight" className="size-4 text-slate-400" />
                        <span className="flex-1 text-sm font-medium">{r.label}</span>
                        <span className="muted text-xs">{t('Sayfa')}</span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
