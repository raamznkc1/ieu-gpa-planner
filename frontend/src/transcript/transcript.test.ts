// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { extractLines, groupIntoLines, type PdfJs } from './pdfText';
import { parseTranscript } from './parseTranscript';
import { mapTerms } from './termMapping';
import fixtureDataUrl from './__fixtures__/ornek-transkript.pdf?inline';
// Sunucu testi (TranscriptImportTest) aynı listeyi kullanır
import expectedImport from './__fixtures__/ornek-transkript-import.json';

const fixtureBytes = () => Uint8Array.from(atob(fixtureDataUrl.split(',')[1]), (c) => c.charCodeAt(0));


async function nodePdfJs(): Promise<PdfJs> {
  return (await import('pdfjs-dist/legacy/build/pdf.mjs')) as unknown as PdfJs;
}

async function readFixture() {
  const lines = await extractLines(fixtureBytes(), await nodePdfJs());
  return parseTranscript(lines);
}

describe('uydurma örnek transkript', () => {
  it('programı, dönemleri, dersleri ve son GNO\'yu okur; kimlik bilgilerini okumaz', async () => {
    const t = await readFixture();
    expect(t.program).toBe('Bilgisayar Mühendisliği');
    expect(t.gpa).toBe(3.01);
    expect(t.warnings).toEqual([]);
    expect(t.terms.map((x) => x.label)).toEqual([
      '2023 - 2024 Güz',
      '2023 - 2024 Bahar',
      '2023 - 2024 Yaz',
      '2024 - 2025 Güz',
      '2024 - 2025 Bahar',
      '2025 - 2026 Güz',
    ]);
    expect(t.terms.map((x) => x.courses.length)).toEqual([7, 7, 1, 6, 6, 5]);
    expect(JSON.stringify(t)).not.toMatch(/DENEME|ÖĞRENCİ|00000000000|01\.09\.2022/);
  });

  it('notları, tekrar işaretlerini, Y. Ders Kod\'u ve notsuz dersleri doğru okur', async () => {
    const [guz, bahar, yaz, , bahar2, son] = (await readFixture()).terms;
    expect(guz.courses[0]).toEqual({ code: 'ENG 101', name: 'İngilizce de Akademik Beceriler I', ects: 3, grade: 'BB' });
    expect(guz.courses.find((c) => c.code === 'SE 115')?.grade).toBe('FF'); // "FF *"
    expect(yaz.courses[0]).toMatchObject({ code: 'SE 115', grade: 'CC' }); // "* CC"
    expect(bahar.courses.find((c) => c.code === 'TURK 100')?.name).toBe('Türk Dili');
    expect(bahar2.courses.find((c) => c.code === 'SE 216')).toEqual({
      code: 'SE 216',
      name: 'Programlamada Temel Konular',
      replacesCode: 'CE 216',
      ects: 6,
      grade: 'CB',
    });
    expect(son.courses.every((c) => c.grade === null)).toBe(true);
  });

  it('dönemleri plan dönemlerine eşler: yaz okulu önceki döneme eklenir', async () => {
    const { courses, labels, startYear } = mapTerms((await readFixture()).terms);
    expect(startYear).toBe(2023); // ilk (hazırlık dışı) dönem 2023 - 2024 Güz
    const semesterOf = (code: string) => courses.filter((c) => c.courseCode === code).map((c) => c.semester);
    expect(semesterOf('SE 115')).toEqual([1, 2]); // FF 1. dönem, yaz tekrarı 2. dönem
    expect(semesterOf('GER 201')).toEqual([3]);
    expect(semesterOf('GER 202')).toEqual([4]);
    expect(semesterOf('CE 315')).toEqual([5]);
    expect(labels[2]).toEqual(['2023 - 2024 Bahar', '2023 - 2024 Yaz']);
    expect(courses).toEqual(expectedImport.courses);
    expect(Object.keys(courses[0]).sort()).toEqual(['courseCode', 'courseName', 'ects', 'grade', 'replacesCode', 'semester']);
  });
});

describe('parseTranscript (birim)', () => {
  const header = (y: number) => ({
    page: 1,
    y,
    items: [
      { x: 40, width: 18, str: 'Kodu' },
      { x: 92, width: 37, str: 'Dersin Adı' },
      { x: 330, width: 43, str: 'Y. Ders Kod' },
      { x: 392, width: 20, str: 'AKTS' },
      { x: 428, width: 42, str: 'Başarı Notu' },
      { x: 488, width: 24, str: 'Kredisi' },
      { x: 520, width: 18, str: 'Puan' },
    ],
  });
  const title = (y: number, s: string) => ({ page: 1, y, items: [{ x: 230, width: 140, str: s }] });
  const row = (y: number, code: string, ects: string, grade = '') => ({
    page: 1,
    y,
    items: [
      { x: 40, width: 30, str: code },
      { x: 92, width: 80, str: 'Bir Ders' },
      { x: 398, width: 5, str: ects },
      ...(grade ? [{ x: 440, width: 12, str: grade }] : []),
    ],
  });

  it('altı harfli ders kodlarını da okur (MATHST, PSIRST)', () => {
    const t = parseTranscript([
      title(700, '2024 - 2025 Akademik Yılı Güz Dönemi'),
      header(690),
      row(680, 'MATHST 400', '5', 'S'),
      row(670, 'PSIRST 405', '5'),
    ]);
    expect(t.terms[0].courses.map((c) => c.code)).toEqual(['MATHST 400', 'PSIRST 405']);
    expect(t.warnings).toEqual([]);
  });

  it('tanınmayan notu ve bozuk AKTS\'yi uyarı olarak bildirir, dersi almaz', () => {
    const t = parseTranscript([
      title(700, '2024 - 2025 Akademik Yılı Güz Dönemi'),
      header(690),
      row(680, 'CE 101', '6', 'ZZ'),
      row(670, 'CE 102', 'x', 'AA'),
      row(660, 'CE 103', '5', 'AA'),
    ]);
    expect(t.terms[0].courses.map((c) => c.code)).toEqual(['CE 103']);
    expect(t.warnings).toHaveLength(2);
    expect(t.warnings[0]).toContain('CE 101');
  });

  it('hazırlık dönemini işaretler; sayfa sonundaki hazırlık metnini dönem saymaz', () => {
    const t = parseTranscript([
      title(700, '2022 - 2023 Akademik Yılı Güz Dönemi'),
      header(690),
      row(680, 'ENG 001', '0'),
      row(679, 'ENG 002', '5'),
      title(600, '2023 - 2024 Akademik Yılı Güz Dönemi'),
      header(590),
      row(580, 'MATH 153', '6', 'AA'),
      { page: 1, y: 300, items: [{ x: 40, width: 300, str: 'İngilizce Hazırlık Dönemi: 2022 - 2023 Akademik Yılı Güz Dönemi' }] },
    ]);
    expect(t.terms).toHaveLength(2);
    expect(t.terms[0].prep).toBe(true);
    expect(mapTerms(t.terms).courses.map((c) => [c.semester, c.courseCode])).toEqual([[1, 'MATH 153']]);
  });

  it('PDF olmayan veri için hata verir', async () => {
    await expect(extractLines(new TextEncoder().encode('merhaba'), await nodePdfJs())).rejects.toThrow();
  });
});

describe('mapTerms', () => {
  const term = (year: number, season: 'Güz' | 'Bahar' | 'Yaz', codes: string[]) => ({
    label: `${year} ${season}`,
    year,
    season,
    prep: false,
    courses: codes.map((code) => ({ code, name: code, ects: 5, grade: 'AA' as const })),
  });

  it('yaz okulunda aynı ders o dönemde varsa bir sonraki döneme yazılır', () => {
    const { courses } = mapTerms([
      term(2024, 'Bahar', ['MATH 154']),
      term(2023, 'Güz', ['MATH 153']),
      term(2024, 'Yaz', ['MATH 154', 'PHYS 102']),
    ]);
    expect(courses.map((c) => [c.courseCode, c.semester])).toEqual([
      ['MATH 153', 1],
      ['MATH 154', 2],
      ['MATH 154', 3],
      ['PHYS 102', 2],
    ]);
  });

  it('başlangıç yılı yalnızca 1. dönem Güz ise bilinir', () => {
    expect(mapTerms([term(2022, 'Bahar', ['A 1']), term(2022, 'Güz', ['B 1'])]).startYear).toBe(2022);
    expect(mapTerms([term(2023, 'Bahar', ['A 1']), term(2023, 'Yaz', ['B 1'])]).startYear).toBeNull();
    expect(mapTerms([]).startYear).toBeNull();
  });

  it('12 dönemden uzun transkripti reddeder', () => {
    const many = Array.from({ length: 13 }, (_, i) => term(2010 + i, 'Güz', [`CE ${100 + i}`]));
    expect(() => mapTerms(many)).toThrow(/12 dönem/);
  });
});

describe('groupIntoLines', () => {
  it('1 pt aşağıdaki not hücresini aynı satıra alır, üst üste basılmış parçaları tekilleştirir', () => {
    const lines = groupIntoLines(1, [
      { x: 40, y: 549, width: 20, str: 'CE 101' },
      { x: 447, y: 548, width: 9, str: 'BB' },
      { x: 407, y: 549, width: 5, str: '6' },
      { x: 407, y: 549, width: 5, str: '6' },
      { x: 40, y: 535, width: 20, str: 'CE 102' },
      { x: 60, y: 535, width: 5, str: ' ' },
    ]);
    expect(lines.map((l) => l.items.map((i) => i.str))).toEqual([['CE 101', '6', 'BB'], ['CE 102']]);
  });
});
