import { describe, expect, it } from 'vitest';
import { completion, parseCommand, type Command } from './quickCommand';
import { course } from './test/fixtures';

const os = course({ id: 1, semester: 5, courseCode: 'CE 323', courseName: 'Operating System Concepts', status: 'IN_PROGRESS' });
const data = course({ id: 2, semester: 3, courseCode: 'CE 221', courseName: 'Data Structures and Algorithms I' });
const data2 = course({ id: 3, semester: 4, courseCode: 'CE 222', courseName: 'Data Structures and Algorithms II' });
const courses = [os, data, data2];
/** 2026-12-15 salı. */
const context = { courses, today: '2026-12-15', pages: ['overview', 'target', 'attendance', 'simulation'] as const };
const parse = (text: string) => parseCommand(text, { ...context, pages: [...context.pages] });
const absence = (over: Partial<Extract<Command, { type: 'absence' }>> = {}) => ({
  type: 'absence',
  courses: [os],
  date: '2026-12-15',
  hours: null,
  kind: null,
  ...over,
});

describe('devamsızlık', () => {
  it('kodu büyük/küçük harf, boşluk ve Türkçe karakterden bağımsız eşler', () => {
    for (const text of ['ce323 gitmedim', 'CE 323 gitmedim', 'ce 323 GİTMEDİM', 'gelmedim Ce323', 'ce323 kaçırdım', 'ce323 missed']) {
      expect(parse(text)).toEqual(absence());
    }
  });

  it('ders adından Türkçe ya da İngilizce kısmi eşleşir; birden çoksa seçenek döner', () => {
    expect(parse('işletim gitmedim')).toEqual(absence());
    expect(parse('operating gitmedim')).toEqual(absence());
    expect(parse('veri yapıları gitmedim')).toEqual(absence({ courses: [data, data2] }));
  });

  it('ders yazılmazsa boş liste; bulunamayan ders anlaşılmaz', () => {
    expect(parse('gitmedim')).toEqual(absence({ courses: [] }));
    expect(parse('xx999 gitmedim')).toEqual({ type: 'unknown' });
    expect(parse('ce323 gitmedim 40 saat')).toEqual({ type: 'unknown' });
  });

  it('saat, tür ve tarih', () => {
    expect(parse('ce323 2 saat lab gitmedim dün')).toEqual(absence({ hours: 2, kind: 'PRACTICE', date: '2026-12-14' }));
    expect(parse('ce323 teorik devamsız 3s')).toEqual(absence({ hours: 3, kind: 'THEORY' }));
    expect(parse('ce323 gitmedim pazartesi')).toEqual(absence({ date: '2026-12-14' }));
    expect(parse('ce323 gitmedim salı')).toEqual(absence());
    expect(parse('ce323 gitmedim cuma')).toEqual(absence({ date: '2026-12-11' }));
    expect(parse('ce323 gitmedim 14 aralık')).toEqual(absence({ date: '2026-12-14' }));
    expect(parse('ce323 missed december 14')).toEqual(absence({ date: '2026-12-14' }));
    expect(parse('ce323 gitmedim 14.12')).toEqual(absence({ date: '2026-12-14' }));
    expect(parse('ce323 gitmedim 14/12')).toEqual(absence({ date: '2026-12-14' }));
    // Gelecekteki tarih devamsızlıkta geçen yıla düşer
    expect(parse('ce323 gitmedim 20.12')).toEqual(absence({ date: '2025-12-20' }));
  });
});

describe('sınav puanı ve sınav', () => {
  it('bileşen puanı', () => {
    expect(parse('ce323 vize 75')).toEqual({ type: 'score', courses: [os], component: 'MIDTERM', index: null, score: 75 });
    expect(parse('ce323 vize2 80,5')).toMatchObject({ component: 'MIDTERM', index: 2, score: 80.5 });
    expect(parse('ce323 quiz 2 90')).toMatchObject({ component: 'QUIZ', index: 2, score: 90 });
    expect(parse('odev 100')).toMatchObject({ component: 'HOMEWORK', courses: [] });
    expect(parse('ce323 lab 60')).toMatchObject({ component: 'LAB' });
    expect(parse('ce323 final 140')).toEqual({ type: 'unknown' });
    expect(parse('ce323 final')).toEqual({ type: 'unknown' });
  });

  it('sınav: tarih, saat ve yer; en yakın gelecek', () => {
    const exam = { type: 'exam', courses: [], examType: 'FINAL', date: '2027-01-20', time: '10:00', location: 'D101' };
    expect(parse('final 20 ocak 10:00 D101')).toEqual(exam);
    expect(parse('final 20.01 10.00 D101')).toEqual(exam);
    expect(parse('final 20/01 10 D101')).toEqual(exam);
    expect(parse('ce323 vize2 yarın')).toMatchObject({ courses: [os], examType: 'MIDTERM2', date: '2026-12-16', time: null, location: null });
    expect(parse('ce 323 quiz pazartesi 14:30')).toMatchObject({ date: '2026-12-21', time: '14:30' });
    expect(parse('işletim final 20 january')).toMatchObject({ courses: [os], date: '2027-01-20' });
  });
});

describe('harf notu, hedef, sorgu, sayfa, yardım', () => {
  it('harf notu', () => {
    expect(parse('ce323 BA')).toEqual({ type: 'grade', courses: [os], grade: 'BA' });
    expect(parse('CE 323 s')).toMatchObject({ grade: 'S' });
    expect(parse('BA')).toBeNull();
  });

  it('hedef', () => {
    expect(parse('hedef 3.5')).toEqual({ type: 'target', value: 3.5 });
    expect(parse('hedef 3,50')).toEqual({ type: 'target', value: 3.5 });
    expect(parse('target 3')).toEqual({ type: 'target', value: 3 });
    expect(parse('hedef 5')).toEqual({ type: 'unknown' });
  });

  it('yalnız ders kodu özet, sayfa adı sayfa, "?" yardım; gerisi düz arama', () => {
    expect(parse('ce323')).toEqual({ type: 'course', courses: [os] });
    expect(parse('devamsızlık')).toEqual({ type: 'page', route: 'attendance' });
    expect(parse('hedef')).toEqual({ type: 'page', route: 'target' });
    expect(parse('Simülasyon')).toEqual({ type: 'page', route: 'simulation' });
    expect(parse('?')).toEqual({ type: 'help' });
    expect(parse('')).toBeNull();
    expect(parse('zzz')).toBeNull();
  });
});

describe('completion', () => {
  it('ders kodu ve komut kelimesi tamamlar', () => {
    expect(completion('ce3', courses, 'tr')).toBe('CE 323 ');
    expect(completion('ce323 git', courses, 'tr')).toBe('ce323 gitmedim ');
    expect(completion('ce323 mis', courses, 'en')).toBe('ce323 missed ');
    expect(completion('c', courses, 'tr')).toBeNull();
    expect(completion('ce323 ', courses, 'tr')).toBeNull();
  });
});
