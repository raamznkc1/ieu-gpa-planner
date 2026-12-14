// Hızlı komut ayrıştırıcısı (kural tabanlı, saf fonksiyonlar): "ce323 gitmedim", "hedef 3.5", "final 20 ocak 10:00 D101".
// Kaydetme burada yapılmaz (bkz. quickActions.ts).
import type { AbsenceKind } from './attendance';
import type { ExamType } from './exams';
import type { ComponentType } from './gradeCalc';
import { EN } from './i18n.en';
import { ROUTE_TITLES, type Route } from './routes';
import { parseTarget } from './target';
import type { LetterGrade, PlanCourse } from './types';

export type Command =
  /** courses boşsa ders yazılmamış: bu dönemin derslerinden seçtirilir. */
  | { type: 'absence'; courses: PlanCourse[]; date: string; hours: number | null; kind: AbsenceKind | null }
  | { type: 'score'; courses: PlanCourse[]; component: ComponentType; index: number | null; score: number }
  | { type: 'exam'; courses: PlanCourse[]; examType: ExamType; date: string; time: string | null; location: string | null }
  | { type: 'grade'; courses: PlanCourse[]; grade: LetterGrade }
  | { type: 'target'; value: number }
  | { type: 'course'; courses: PlanCourse[] }
  | { type: 'page'; route: Route }
  | { type: 'help' }
  /** Komuta benziyor ama eksik ya da anlaşılamadı. */
  | { type: 'unknown' };

/** Küçük harf, Türkçe karaktersiz, boşluksuz. */
export function fold(text: string): string {
  return text.toLocaleLowerCase('tr').replace(/[ıi̇]/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
}

const words = (list: string) => new Set(list.split(' '));

const ABSENCE = words('gitmedim gelmedim kacirdim devamsiz devamsizlik missed skipped absent');
const TARGET = words('hedef target');
const HOURS = words('saat saatlik hour hours hr hrs');
const PRACTICE = words('lab laboratuvar uygulama practice');
const THEORY = words('teorik teori theory');
const COMPONENTS: Record<string, ComponentType> = {
  vize: 'MIDTERM',
  midterm: 'MIDTERM',
  quiz: 'QUIZ',
  odev: 'HOMEWORK',
  homework: 'HOMEWORK',
  hw: 'HOMEWORK',
  proje: 'PROJECT',
  project: 'PROJECT',
  lab: 'LAB',
  final: 'FINAL',
};
const EXAM_OF: Partial<Record<ComponentType, ExamType>> = { MIDTERM: 'MIDTERM', QUIZ: 'QUIZ', PROJECT: 'PROJECT', FINAL: 'FINAL' };
const GRADES = words('aa ba bb cb cc dc dd fd ff na w s u ex i');

const DAY_NAMES = [
  ['pazartesi', 'monday'],
  ['sali', 'tuesday'],
  ['carsamba', 'wednesday'],
  ['persembe', 'thursday'],
  ['cuma', 'friday'],
  ['cumartesi', 'saturday'],
  ['pazar', 'sunday'],
];
const MONTHS = [
  'ocak january jan',
  'subat february feb',
  'mart march mar',
  'nisan april apr',
  'mayis may',
  'haziran june jun',
  'temmuz july jul',
  'agustos august aug',
  'eylul september sep',
  'ekim october oct',
  'kasim november nov',
  'aralik december dec',
].map(words);
const monthOf = (word: string) => MONTHS.findIndex((m) => m.has(word)) + 1;

/** Ders adları İngilizce olduğu için sık kullanılan Türkçe kelimelerin karşılığı (önek eşleşmesi). */
const SYNONYMS: [string, string][] = [
  ['isletim', 'operating'],
  ['sistem', 'system'],
  ['veritaban', 'database'],
  ['veri', 'data'],
  ['yapi', 'structure'],
  ['algoritma', 'algorithm'],
  ['ag', 'network'],
  ['bilgisayar', 'computer'],
  ['yazilim', 'software'],
  ['programlama', 'programming'],
  ['matematik', 'math'],
  ['kalkulus', 'calculus'],
  ['lineer', 'linear'],
  ['cebir', 'algebra'],
  ['fizik', 'physics'],
  ['olasilik', 'probability'],
  ['istatistik', 'statistic'],
  ['mikroislemci', 'microprocessor'],
  ['otomata', 'automata'],
  ['sayisal', 'digital'],
  ['devre', 'circuit'],
  ['ingilizce', 'english'],
  ['turkce', 'turkish'],
  ['tarih', 'history'],
];

const PAGE_ALIASES: Partial<Record<Route, string>> = {
  semesters: 'donem donemler semesters',
  target: 'hedef target',
  simulation: 'simulasyon simulation',
  graduation: 'mezuniyet graduation',
  attendance: 'devamsizlik yoklama attendance',
  gradeCalc: 'hesaplayici hesapla calculator',
  exams: 'sinav sinavlar takvim exams',
  transcript: 'transkript transcript',
  settings: 'ayarlar settings',
  profile: 'profil profile',
};

// --- Tarih ---

const pad = (n: number) => String(n).padStart(2, '0');
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (date: Date) => date.toISOString().slice(0, 10);
export const addDays = (iso: string, days: number) => toIso(new Date(toDate(iso).getTime() + days * 86_400_000));

function validDate(year: number, month: number, day: number): string | null {
  const iso = `${year}-${pad(month)}-${pad(day)}`;
  const date = toDate(iso);
  return !Number.isNaN(date.getTime()) && toIso(date) === iso ? iso : null;
}

/** Yılsız tarih: geçmişe bakan komutta en yakın geçmiş, ileriye bakanda en yakın gelecek. */
function withYear(month: number, day: number, today: string, past: boolean): string | null {
  const year = Number(today.slice(0, 4));
  const same = validDate(year, month, day);
  if (same && (past ? same <= today : same >= today)) return same;
  return validDate(year + (past ? -1 : 1), month, day) ?? same;
}

function weekday(index: number, today: string, past: boolean): string {
  const current = (toDate(today).getUTCDay() + 6) % 7;
  return addDays(today, past ? -((current - index + 7) % 7) : (index - current + 7) % 7);
}

interface Token {
  raw: string;
  key: string;
  used: boolean;
}

function tokenize(text: string): Token[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => ({ raw, key: fold(raw.replace(/['’].*$/, '')), used: false }));
}

interface When {
  date: string | null;
  time: string | null;
  /** Tarih ya da saatin bittiği yer: sonrası sınav yeri sayılır. */
  end: number;
}

function takeWhen(tokens: Token[], today: string, past: boolean): When {
  let date: string | null = null;
  let time: string | null = null;
  let end = 0;
  const take = (i: number, count = 1) => {
    for (let n = i; n < i + count; n++) tokens[n].used = true;
    end = Math.max(end, i + count);
  };
  tokens.forEach((t, i) => {
    if (t.used) return;
    const next = tokens[i + 1];
    const numeric = /^(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?$/.exec(t.key);
    if (!date && (t.key === 'bugun' || t.key === 'today')) date = today;
    else if (!date && (t.key === 'dun' || t.key === 'yesterday')) date = addDays(today, -1);
    else if (!date && (t.key === 'yarin' || t.key === 'tomorrow')) date = addDays(today, 1);
    else if (!date && DAY_NAMES.some((d) => d.includes(t.key))) {
      date = weekday(DAY_NAMES.findIndex((d) => d.includes(t.key)), today, past);
    } else if (!date && next && /^\d{1,2}$/.test(t.key) && monthOf(next.key)) {
      date = withYear(monthOf(next.key), Number(t.key), today, past);
      if (date) take(i + 1);
    } else if (!date && next && monthOf(t.key) && /^\d{1,2}$/.test(next.key)) {
      date = withYear(monthOf(t.key), Number(next.key), today, past);
      if (date) take(i + 1);
    } else if (!date && numeric && Number(numeric[2]) >= 1 && Number(numeric[2]) <= 12) {
      const [, day, month, year] = numeric;
      date = year ? validDate(Number(year), Number(month), Number(day)) : withYear(Number(month), Number(day), today, past);
      if (!date) return;
    } else {
      const clock = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(t.key);
      // Tek başına "10" yalnızca tarihin hemen ardından saat sayılır
      const hour = date && end === i && /^([01]?\d|2[0-3])$/.test(t.key);
      if (!time && clock) time = `${pad(Number(clock[1]))}:${clock[2]}`;
      else if (!time && hour) time = `${pad(Number(t.key))}:00`;
      else return;
    }
    if (date || time) take(i);
  });
  return { date, time, end };
}

// --- Dersler ---

/** Aynı kodlu satırlardan biri: "Alıyorum" olan, yoksa en son dönemdeki. */
export function uniqueCourses(courses: PlanCourse[]): PlanCourse[] {
  const rank = (c: PlanCourse) => (c.status === 'IN_PROGRESS' ? 1000 : 0) + c.semester;
  const best = new Map<string, PlanCourse>();
  for (const c of courses) {
    const known = best.get(c.courseCode);
    if (!known || rank(c) > rank(known)) best.set(c.courseCode, c);
  }
  return [...best.values()];
}

/** "ce323", "CE 323": kodu bulunan dersler; kullanılan kelimeler işaretlenir. */
function takeCodes(tokens: Token[], courses: PlanCourse[]): PlanCourse[] {
  const byCode = new Map(courses.map((c) => [fold(c.courseCode), c]));
  const found: PlanCourse[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].used) continue;
    const joined = i + 1 < tokens.length && !tokens[i + 1].used ? tokens[i].key + tokens[i + 1].key : '';
    const course = byCode.get(tokens[i].key) ?? byCode.get(joined);
    if (!course) continue;
    tokens[i].used = true;
    if (!byCode.has(tokens[i].key)) tokens[++i].used = true;
    if (!found.includes(course)) found.push(course);
  }
  return found;
}

/** Ders adından kısmi eşleşme; bütün kelimeler adda geçmeli. */
function byName(tokens: Token[], courses: PlanCourse[]): PlanCourse[] {
  const wanted = tokens.filter((t) => !t.used).map((t) => t.key);
  if (!wanted.length || wanted.join('').length < 3) return [];
  return courses.filter((c) => {
    const name = fold(c.courseName);
    return wanted.every(
      (w) => (w.length >= 3 && name.includes(w)) || SYNONYMS.some(([tr, en]) => w.startsWith(tr) && name.includes(en)),
    );
  });
}

function findPage(query: string, pages: Route[]): Route | null {
  if (query.length < 3) return null;
  const names = (r: Route) => [ROUTE_TITLES[r], EN[ROUTE_TITLES[r] as keyof typeof EN] ?? ''].map(fold);
  return (
    pages.find((r) => names(r).includes(query) || PAGE_ALIASES[r]?.split(' ').includes(query)) ?? null
  );
}

// --- Ayrıştırma ---

export interface Context {
  courses: PlanCourse[];
  /** "2026-12-15" */
  today: string;
  pages: Route[];
}

/** Metin komut değilse (düz arama) null. */
export function parseCommand(text: string, { courses: all, today, pages }: Context): Command | null {
  const query = text.trim();
  if (!query) return null;
  if (query === '?') return { type: 'help' };
  const page = findPage(fold(query), pages);
  if (page) return { type: 'page', route: page };

  const courses = uniqueCourses(all);
  const tokens = tokenize(query);

  if (TARGET.has(tokens[0].key)) {
    const value = tokens.length === 2 ? parseTarget(tokens[1].raw) : null;
    return value == null ? { type: 'unknown' } : { type: 'target', value };
  }

  const coded = takeCodes(tokens, courses);
  const named = () => (coded.length ? coded : byName(tokens, courses));
  /** Ders yazılmadıysa seçtirilir; yazılıp bulunamadıysa komut anlaşılmamıştır. */
  const need = (make: (found: PlanCourse[]) => Command): Command => {
    const found = named();
    return !found.length && tokens.some((t) => !t.used) ? { type: 'unknown' } : make(found);
  };

  if (tokens.some((t) => !t.used && ABSENCE.has(t.key))) {
    let kind: AbsenceKind | null = null;
    let hours: number | null = null;
    tokens.forEach((t, i) => {
      if (t.used) return;
      const attached = /^(\d{1,2})(saat|s|h)$/.exec(t.key);
      if (ABSENCE.has(t.key)) t.used = true;
      else if (PRACTICE.has(t.key) || THEORY.has(t.key)) {
        kind = PRACTICE.has(t.key) ? 'PRACTICE' : 'THEORY';
        t.used = true;
      } else if (attached) {
        hours = Number(attached[1]);
        t.used = true;
      } else if (/^\d{1,2}$/.test(t.key) && HOURS.has(tokens[i + 1]?.key ?? '')) {
        hours = Number(t.key);
        t.used = tokens[i + 1].used = true;
      }
    });
    const { date } = takeWhen(tokens, today, true);
    if (hours != null && (hours < 1 || hours > 12)) return { type: 'unknown' };
    return need((found) => ({ type: 'absence', courses: found, date: date ?? today, hours, kind }));
  }

  // Bileşen: "vize", "vize2", "quiz 2"
  const at = tokens.findIndex((t) => !t.used && COMPONENTS[t.key.replace(/\d$/, '')]);
  if (at >= 0) {
    const word = tokens[at];
    const component = COMPONENTS[word.key.replace(/\d$/, '')];
    word.used = true;
    let index = /\d$/.test(word.key) ? Number(word.key.slice(-1)) : null;
    const [first, second] = [tokens[at + 1], tokens[at + 2]];
    if (index == null && first && /^[1-5]$/.test(first.key) && second && /^\d{1,3}([.,]\d+)?$/.test(second.key)) {
      index = Number(first.key);
      first.used = true;
    }
    const when = takeWhen(tokens, today, false);
    if (when.date) {
      const examType = component === 'MIDTERM' && index === 2 ? 'MIDTERM2' : (EXAM_OF[component] ?? 'OTHER');
      const after = tokens.filter((t, i) => i >= when.end && !t.used);
      after.forEach((t) => (t.used = true));
      const location = after.map((t) => t.raw).join(' ') || null;
      return need((found) => ({ type: 'exam', courses: found, examType, date: when.date!, time: when.time, location }));
    }
    const scoreToken = tokens.find((t, i) => i > at && !t.used && /^\d{1,3}([.,]\d+)?$/.test(t.key));
    const score = scoreToken ? Number(scoreToken.key.replace(',', '.')) : null;
    if (score == null || score > 100) return { type: 'unknown' };
    scoreToken!.used = true;
    return need((found) => ({ type: 'score', courses: found, component, index, score }));
  }

  const last = tokens[tokens.length - 1];
  if (tokens.length > 1 && !last.used && GRADES.has(last.key)) {
    last.used = true;
    const found = named();
    if (found.length && (coded.length === 0 || tokens.every((t) => t.used))) {
      return { type: 'grade', courses: found, grade: last.key.toUpperCase() as LetterGrade };
    }
    last.used = false;
  }

  const found = named();
  if (found.length && (coded.length === 0 || tokens.every((t) => t.used))) return { type: 'course', courses: found };
  return null;
}

// --- Otomatik tamamlama ---

const KEYWORDS = {
  tr: ['gitmedim', 'hedef', 'vize', 'quiz', 'ödev', 'proje', 'final', 'lab', 'saat', 'uygulama', 'teorik', 'bugün', 'dün', 'yarın', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma'],
  en: ['missed', 'target', 'midterm', 'quiz', 'homework', 'project', 'final', 'lab', 'hours', 'practice', 'theory', 'today', 'yesterday', 'tomorrow', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
};

/** Yazılan son kelimeyi ders kodu ya da komut kelimesiyle tamamlar; öneri yoksa null. */
export function completion(text: string, courses: PlanCourse[], lang: 'tr' | 'en'): string | null {
  const match = /^(.*?)(\S+)$/.exec(text);
  if (!match) return null;
  const [, head, last] = match;
  const key = fold(last);
  if (key.length < 2) return null;
  const extends_ = (option: string) => fold(option).startsWith(key) && fold(option) !== key;
  const code = courses.map((c) => c.courseCode).find(extends_);
  const word = code ?? KEYWORDS[lang].find(extends_);
  return word ? `${head}${word} ` : null;
}
