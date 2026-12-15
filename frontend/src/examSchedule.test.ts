import { describe, expect, it } from 'vitest';
import { parseExamSchedule } from './examSchedule';
import type { Line } from './transcript/pdfText';

const line = (...cells: string[]): Line => ({ page: 1, y: 0, items: cells.map((str, i) => ({ x: i * 50, width: 40, str })) });

describe('parseExamSchedule', () => {
  it('her satırda tarih, saat, ders ve yeri okur', () => {
    const rows = parseExamSchedule([
      line('Tarih', 'Saat', 'Ders Kodu', 'Dersin Adı', 'Salon'),
      line('21.12.2026', '10:00', 'SE 115', 'Programlamaya Giriş', 'M 201'),
      line('22/12/2026', '13.30', 'MATH153', 'Calculus', 'A 101'),
    ]);
    expect(rows).toEqual([
      { courseCode: 'SE 115', date: '2026-12-21', time: '10:00', location: 'M 201' },
      { courseCode: 'MATH 153', date: '2026-12-22', time: '13:30', location: 'A 101' },
    ]);
  });

  it('tarihi başlık satırından devralır; ay adıyla yazılan tarihi de okur', () => {
    const rows = parseExamSchedule([
      line('23 Aralık 2026 Çarşamba'),
      line('09:00', 'CE 100', 'Bilgisayar Mühendisliğine Giriş'),
      line('11:00', 'ENG 101', 'Akademik Beceriler'),
    ]);
    expect(rows.map((r) => [r.courseCode, r.date, r.time])).toEqual([
      ['CE 100', '2026-12-23', '09:00'],
      ['ENG 101', '2026-12-23', '11:00'],
    ]);
  });

  it('saati ve yeri olmayan satırı saatsiz alır; tarihsiz dersi, aynı dersi ikinci kez atlar', () => {
    const rows = parseExamSchedule([
      line('PHYS 101', 'Fizik'),
      line('24.12.2026', 'PHYS 101', 'Fizik'),
      line('24.12.2026', 'PHYS 101', 'Fizik'),
    ]);
    expect(rows).toEqual([{ courseCode: 'PHYS 101', date: '2026-12-24', time: null, location: null }]);
  });

  it('geçersiz tarihleri yok sayar', () => {
    expect(parseExamSchedule([line('31.02.2026', 'SE 115')])).toEqual([]);
  });
});
