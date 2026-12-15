import type { Line } from './transcript/pdfText';

/**
 * Üniversitenin sınav programı PDF'inden (vize ya da final) ders, gün, saat ve yer çıkarır. Tablo biçimine
 * bağlı kalmamak için her satırda ders kodu, tarih ve saat desenlerini arar; tarihi (ve saati) kendi
 * satırında olmayan dersler, üstteki başlık satırından devralır.
 */

export interface ScheduleRow {
  /** "SE 115" */
  courseCode: string;
  /** "2026-12-21" */
  date: string;
  /** "10:00"; programda yoksa null */
  time: string | null;
  location: string | null;
}

const MONTHS: Record<string, number> = {
  ocak: 1, şubat: 2, mart: 3, nisan: 4, mayıs: 5, haziran: 6, temmuz: 7, ağustos: 8, eylül: 9, ekim: 10, kasım: 11, aralık: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

const NUMERIC_DATE = /\b(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4})\b/;
const ISO_DATE = /\b(\d{4})-(\d{2})-(\d{2})\b/;
const WORD_DATE = new RegExp(`\\b(\\d{1,2})\\s+(${Object.keys(MONTHS).join('|')})\\s+(\\d{4})\\b`, 'iu');
const TIME = /(?<![\d.:])([01]?\d|2[0-3])\s*[:.]\s*([0-5]\d)(?![\d.:])/;
const CODE = /(?<![A-ZÇĞİÖŞÜa-zçğıöşü])([A-ZÇĞİÖŞÜ]{2,6})\s?(\d{3,4}[A-Z]?)(?!\d)/g;
const ROOM = /^[A-ZÇĞİÖŞÜ]{1,4}[ -]?\d{1,4}[A-Z]?$/;

const pad = (n: string | number) => String(n).padStart(2, '0');

function validDate(y: number, m: number, d: number): string | null {
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 ? `${y}-${pad(m)}-${pad(d)}` : null;
}

/** Metindeki ilk tarih ve metnin tarihsiz hâli. */
function takeDate(text: string): { date: string | null; rest: string } {
  const patterns: [RegExp, (m: RegExpMatchArray) => string | null][] = [
    [ISO_DATE, (m) => validDate(+m[1], +m[2], +m[3])],
    [NUMERIC_DATE, (m) => validDate(+m[3], +m[2], +m[1])],
    [WORD_DATE, (m) => validDate(+m[3], MONTHS[m[2].toLocaleLowerCase('tr')] ?? MONTHS[m[2].toLowerCase()], +m[1])],
  ];
  for (const [re, toDate] of patterns) {
    const m = text.match(re);
    const date = m ? toDate(m) : null;
    if (m && date) return { date, rest: text.replace(re, ' ') };
  }
  return { date: null, rest: text };
}

function takeTime(text: string): { time: string | null; rest: string } {
  const m = text.match(TIME);
  if (!m) return { time: null, rest: text };
  return { time: `${pad(m[1])}:${m[2]}`, rest: text.replace(TIME, ' ') };
}

const codesOf = (text: string) => [...text.matchAll(CODE)].map((m) => `${m[1]} ${m[2]}`);

export function parseExamSchedule(lines: Line[]): ScheduleRow[] {
  const rows: ScheduleRow[] = [];
  const seen = new Set<string>();
  let day: string | null = null;
  let headerTime: string | null = null;
  for (const line of lines) {
    const text = line.items.map((i) => i.str).join(' ');
    const dated = takeDate(text);
    const timed = takeTime(dated.rest);
    const codes = codesOf(timed.rest);
    if (dated.date) {
      day = dated.date;
      headerTime = null;
    }
    if (!codes.length) {
      if (timed.time) headerTime = timed.time;
      continue;
    }
    if (!day) continue;
    const time = timed.time ?? (dated.date ? null : headerTime);
    const rooms = line.items
      .map((i) => i.str.trim())
      .filter((s) => ROOM.test(s) && !codesOf(s).length && !takeTime(s).time)
      .join(', ');
    // Aynı satırda iki ders kodu varsa (ör. çapraz kayıtlı dersler) ikisi de aynı sınavı paylaşır
    for (const courseCode of codes) {
      const key = `${courseCode}|${day}|${time}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ courseCode, date: day, time, location: rooms || null });
    }
  }
  return rows;
}

/** PDF'i yalnızca tarayıcıda okur; yönetici onaylayana kadar hiçbir yere gönderilmez. */
export async function readScheduleFile(file: File): Promise<ScheduleRow[]> {
  const { extractLines, loadBrowserPdfJs } = await import('./transcript/pdfText');
  return parseExamSchedule(await extractLines(new Uint8Array(await file.arrayBuffer()), await loadBrowserPdfJs()));
}
