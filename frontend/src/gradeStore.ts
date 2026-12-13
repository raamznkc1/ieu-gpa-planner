// Not hesaplayıcının saklanması: kayıtlı kullanıcıda sunucuda, misafirde sekme oturumunda.
import { api } from './api';
import { parseSetup, parseTable, type GradeSetup, type GradeTable } from './gradeCalc';

const GUEST_KEY = 'ieu-gpa-grade-calc';
const COURSE_KEY = 'ieu-gpa-grade-course';

export interface GradeData {
  setups: Record<number, GradeSetup>;
  defaultTable: GradeTable | null;
}

interface Stored {
  setups: Record<string, string>;
  table: string | null;
}

function readGuest(): Stored {
  try {
    const raw = JSON.parse(sessionStorage.getItem(GUEST_KEY) ?? 'null') as Stored | null;
    return { setups: raw?.setups ?? {}, table: raw?.table ?? null };
  } catch {
    return { setups: {}, table: null };
  }
}

function writeGuest(data: Stored) {
  try {
    sessionStorage.setItem(GUEST_KEY, JSON.stringify(data));
  } catch {
    // depolama kapalıysa kayıt yalnızca bu sayfada kalır
  }
}

function parsed(setups: Record<string, string>): GradeData['setups'] {
  return Object.fromEntries(
    Object.entries(setups).flatMap(([id, text]) => {
      const setup = parseSetup(text);
      return setup ? [[id, setup]] : [];
    }),
  );
}

export async function loadGradeData(guest: boolean): Promise<GradeData> {
  const local = readGuest();
  if (guest) return { setups: parsed(local.setups), defaultTable: parseTable(local.table) };
  const overview = await api.gradeCalc();
  const setups: Record<string, string> = Object.fromEntries(overview.setups.map((s) => [s.courseId, s.data]));
  let table = overview.defaultTable;
  // Misafirken girilenler yeni hesaba taşınır (hesaptaki kayıt ezilmez)
  if (Object.keys(local.setups).length || local.table) {
    for (const [id, data] of Object.entries(local.setups)) {
      if (!setups[id]) {
        setups[id] = data;
        await api.saveGradeSetup(Number(id), data).catch(() => undefined);
      }
    }
    if (!table && local.table) {
      table = local.table;
      await api.saveGradeTable(table).catch(() => undefined);
    }
    sessionStorage.removeItem(GUEST_KEY);
  }
  return { setups: parsed(setups), defaultTable: parseTable(table) };
}

export async function saveSetup(guest: boolean, courseId: number, setup: GradeSetup) {
  const data = JSON.stringify(setup);
  if (!guest) return api.saveGradeSetup(courseId, data);
  const stored = readGuest();
  writeGuest({ ...stored, setups: { ...stored.setups, [courseId]: data } });
}

export async function saveDefaultTable(guest: boolean, table: GradeTable) {
  const text = JSON.stringify(table);
  if (!guest) return api.saveGradeTable(text);
  writeGuest({ ...readGuest(), table: text });
}

/** Dönemlerim'deki "Hesapla" ile gelinen ders. */
export function pickGradeCourse(courseId: number) {
  sessionStorage.setItem(COURSE_KEY, String(courseId));
}

export function pickedGradeCourse(): number | null {
  return Number(sessionStorage.getItem(COURSE_KEY)) || null;
}
