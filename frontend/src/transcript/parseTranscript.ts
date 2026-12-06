import { t as tr } from '../i18n';
import { GPA_GRADES, NON_GPA_GRADES, type LetterGrade } from '../types';
import type { Line, LineItem } from './pdfText';

/**
 * İEÜ OBS transkriptinin satırlarından dönemleri, dersleri, notları ve son GNO'yu çıkarır.
 * Kimlik bilgileri (ad, numara vb.) okunmaz; yalnızca "Program" satırı (bölüm kontrolü için) okunur.
 */

export type Season = 'Güz' | 'Bahar' | 'Yaz';

export interface TranscriptCourse {
  code: string;
  name: string;
  /** "Y. Ders Kod": bu dersin yerine geçtiği ders kodu. */
  replacesCode?: string;
  ects: number;
  /** Boşsa ders o dönem alınıyor. */
  grade: LetterGrade | null;
}

export interface TranscriptTerm {
  label: string;
  /** Akademik yılın ilk yılı (2024 - 2025 → 2024). */
  year: number;
  season: Season;
  /** İngilizce hazırlık dönemi: plana işlenmez. */
  prep: boolean;
  courses: TranscriptCourse[];
}

export interface Transcript {
  program?: string;
  terms: TranscriptTerm[];
  /** Belgedeki son GNO. */
  gpa?: number;
  /** Okunamayan satırlar (kullanıcıya gösterilir, plana işlenmez). */
  warnings: string[];
}

const GRADES = new Set<string>([...GPA_GRADES, ...NON_GPA_GRADES]);
const TERM_RE = /^(\d{4})\s*-\s*(\d{4})\s+Akademik Yılı\s+(Güz|Bahar|Yaz)\s+Dönemi(.*)$/;
const CODE_RE = /^[A-ZÇĞİÖŞÜ]{2,5}\s?\d{3,4}[A-Z]?$/;

type Column = 'code' | 'name' | 'repl' | 'ects' | 'grade' | 'credit' | 'points';
const HEADERS: [string, Column][] = [
  ['Kodu', 'code'],
  ['Dersin Adı', 'name'],
  ['Y. Ders Kod', 'repl'],
  ['AKTS', 'ects'],
  ['Başarı Notu', 'grade'],
  ['Kredisi', 'credit'],
  ['Puan', 'points'],
];

const text = (line: Line) => line.items.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim();

/** "3,40" → 3.4 */
function parseDecimal(s: string): number | undefined {
  const m = /^\d+(?:,\d+)?$/.exec(s.trim());
  return m ? Number(s.trim().replace(',', '.')) : undefined;
}

/** Başlık satırındaki sütun başlangıçları (soldan sağa). */
function readHeader(line: Line): { col: Column; x: number }[] | null {
  const cols: { col: Column; x: number }[] = [];
  for (const [label, col] of HEADERS) {
    const item = line.items.find((i) => i.str === label);
    if (item) cols.push({ col, x: item.x });
  }
  return cols.length >= 5 && cols[0]?.col === 'code' ? cols.sort((a, b) => a.x - b.x) : null;
}

/** Parçaları sütunlara dağıtır: parçanın ortası hangi sütun başlığının (biraz solundan) sağındaysa. */
function splitColumns(items: LineItem[], cols: { col: Column; x: number }[]) {
  const out: Partial<Record<Column, string[]>> = {};
  for (const it of items) {
    const center = it.x + it.width / 2;
    let col = cols[0].col;
    for (const c of cols) if (center >= c.x - 8) col = c.col;
    (out[col] ??= []).push(it.str);
  }
  const get = (c: Column) => (out[c] ?? []).join(' ').replace(/\s+/g, ' ').trim();
  return get;
}

export function parseTranscript(lines: Line[]): Transcript {
  const result: Transcript = { terms: [], warnings: [] };
  let term: TranscriptTerm | null = null;
  let cols: { col: Column; x: number }[] | null = null;

  for (const line of lines) {
    const t = text(line);
    const first = line.items[0]?.str ?? '';

    // "Program" kimlik bloğunun sağ sütununda, soldaki bir kimlik alanıyla aynı satırda durur:
    // yalnızca "Program"ın sağındaki parçalar okunur.
    const programItem = result.program === undefined ? line.items.find((i) => i.str === 'Program') : undefined;
    if (programItem) {
      const value = line.items
        .filter((i) => i.x > programItem.x)
        .map((i) => i.str)
        .join(' ')
        .replace(/^:\s*/, '')
        .trim();
      if (value) result.program = value;
      continue;
    }

    const termMatch = TERM_RE.exec(t);
    if (termMatch) {
      const [, y1, , season, rest] = termMatch;
      term = {
        label: `${termMatch[1]} - ${termMatch[2]} ${season}`,
        year: Number(y1),
        season: season as Season,
        prep: /hazırlık|preparatory/i.test(rest),
        courses: [],
      };
      result.terms.push(term);
      cols = null;
      continue;
    }

    const header = readHeader(line);
    if (header) {
      cols = header;
      continue;
    }

    if (first === 'GNO') {
      const value = line.items.slice(1).map((i) => parseDecimal(i.str)).find((v) => v !== undefined);
      if (value !== undefined) result.gpa = value;
      continue;
    }

    if (!term || !cols || !CODE_RE.test(first)) continue;

    const get = splitColumns(line.items, cols);
    const code = get('code').replace(/\s+/g, ' ');
    const name = get('name');
    const ectsText = get('ects');
    const gradeText = get('grade').replace(/[*\s]/g, '').toUpperCase();
    const replacesCode = get('repl') || undefined;
    const ects = /^\d+$/.test(ectsText) ? Number(ectsText) : NaN;

    if (!CODE_RE.test(code) || !Number.isInteger(ects) || ects < 1 || ects > 30) {
      result.warnings.push(`${term.label}: ${tr('"{code}" satırı okunamadı', { code })}`);
      continue;
    }
    if (gradeText && !GRADES.has(gradeText)) {
      result.warnings.push(`${term.label}: ${tr('{code} dersinin notu tanınmadı ("{grade}")', { code, grade: gradeText })}`);
      continue;
    }
    term.courses.push({
      code,
      name: name || code,
      ...(replacesCode && CODE_RE.test(replacesCode) ? { replacesCode } : {}),
      ects,
      grade: gradeText ? (gradeText as LetterGrade) : null,
    });
  }

  // Hazırlık dönemi: başlıkta "Hazırlık" ya da bütün dersler 0'la başlayan numaralı (ENG 001 gibi)
  for (const tm of result.terms) {
    if (
      !tm.prep &&
      tm.courses.length > 0 &&
      tm.courses.every((c) => /\s0\d+/.test(c.code) || /hazırlık|preparatory/i.test(c.name))
    ) {
      tm.prep = true;
    }
  }
  return result;
}
