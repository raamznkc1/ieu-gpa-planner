// Sınav takvimi: türler, İstanbul saatine göre geri sayım ve not hesaplayıcıyla eşleştirme.
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';
import type { ComponentType, GradeComponent, GradeSetup } from './gradeCalc';
import { getLang, t } from './i18n';

export const EXAM_TYPES = {
  MIDTERM: 'Vize',
  MIDTERM2: 'Vize 2',
  QUIZ: 'Quiz',
  FINAL: 'Final',
  PROJECT: 'Proje teslimi',
  OTHER: 'Diğer',
} as const;
export type ExamType = keyof typeof EXAM_TYPES;

export interface ExamInput {
  courseId: number;
  type: ExamType;
  /** "2027-01-08" */
  date: string;
  /** "10:00" ya da "10:00:00"; girilmediyse null */
  time: string | null;
  location: string | null;
  note: string | null;
}

export interface Exam extends ExamInput {
  /** Resmî programdan gelenlerde eksi; bunlar düzenlenemez. */
  id: number;
  /** Üniversitenin yayımladığı sınav programından geldi (salt okunur). */
  official?: boolean;
  courseCode: string;
  courseName: string;
}

export interface Moment {
  date: string;
  time: string;
}

/** Şu an, Europe/Istanbul saatine göre. */
export function istanbulNow(now = new Date()): Moment {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** Takvim günü farkı; geçmişte eksi. */
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86_400_000);

/** Günü geçmiş ya da bugün olup saati gelmiş. */
export function isPast(exam: Pick<Exam, 'date' | 'time'>, now: Moment): boolean {
  if (exam.date !== now.date) return exam.date < now.date;
  return exam.time != null && exam.time.slice(0, 5) <= now.time;
}

const sortKey = (e: Exam) => `${e.date} ${e.time ?? '99'}`;

/** Yaklaşanlar en yakın üstte, geçmişler en yeni üstte. */
export function splitExams(exams: Exam[], now = istanbulNow()): { upcoming: Exam[]; past: Exam[] } {
  const sorted = [...exams].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  return {
    upcoming: sorted.filter((e) => !isPast(e, now)),
    past: sorted.filter((e) => isPast(e, now)).reverse(),
  };
}

export function countdownLabel(days: number): string {
  if (days === 0) return t('Bugün');
  if (days === 1) return t('Yarın');
  return days > 0 ? t('{n} gün kaldı', { n: days }) : t('{n} gün önce', { n: -days });
}

const locale = () => (getLang() === 'en' ? 'en-GB' : 'tr-TR');

/** Tarihi yerel biçimde yazar ("2027-01-08" → ör. "8 Oca Cuma"). */
export function formatDay(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale(), { ...options, timeZone: 'UTC' }).format(utc(iso));
}

/** "Cuma 10:00" (bir haftadan uzaksa gün ve ayla). */
export function whenLabel(exam: Pick<Exam, 'date' | 'time'>, now = istanbulNow()): string {
  const near = Math.abs(daysBetween(now.date, exam.date)) < 7;
  const day = formatDay(exam.date, near ? { weekday: 'long' } : { day: 'numeric', month: 'long', weekday: 'long' });
  return exam.time ? `${day} ${exam.time.slice(0, 5)}` : day;
}

/** Sınavın not hesaplayıcıdaki karşılığı: aynı türdeki bileşen ("Vize 2" ikinci vizedir). */
export function matchComponent(type: ExamType, setup: GradeSetup): GradeComponent | null {
  if (type === 'OTHER') return null;
  const kind: ComponentType = type === 'MIDTERM2' ? 'MIDTERM' : type;
  return setup.components.filter((c) => c.type === kind)[type === 'MIDTERM2' ? 1 : 0] ?? null;
}

/** Bileşene henüz hiç not girilmemiş mi. */
export const needsScore = (c: GradeComponent) => (c.items ? c.items.every((s) => s == null) : c.score == null);

/** Takvime göre yaklaşık dönem sonu (sunucudaki CalendarService.Term ile aynı tutulmalı). */
export function termEnd(today = istanbulNow().date): string {
  const [year, month] = today.split('-').map(Number);
  if (month >= 9) return `${year + 1}-01-08`;
  if (month === 1) return `${year}-01-08`;
  return month <= 6 ? `${year}-06-05` : `${year}-08-20`;
}

/** Sınav verisi; `act` bir işlemi yapar, hatayı gösterir ve listeyi yeniler. */
export function useExams() {
  const [exams, setExams] = useState<Exam[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    setExams(await api.exams());
  }, []);

  useEffect(() => {
    reload().catch(() => setError(t('Veriler yüklenemedi')));
  }, [reload]);

  const act = useCallback(
    async (action: () => Promise<unknown>) => {
      setError(null);
      let ok = true;
      try {
        await action();
      } catch (err) {
        ok = false;
        if (err instanceof ApiError) {
          setError(Object.values(err.fieldErrors).join(' · ') || err.message);
        } else {
          setError(t('Sunucuya ulaşılamadı'));
        }
      }
      await reload().catch(() => undefined);
      return ok;
    },
    [reload],
  );

  return { exams, error, act };
}

export type ExamAct = ReturnType<typeof useExams>['act'];
