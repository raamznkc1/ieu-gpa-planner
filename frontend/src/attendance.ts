// Devamsızlık takibinin türleri ve saf yardımcıları. Hak hesabı sunucudadır (GET /api/attendance).
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';
import { getLang, t } from './i18n';
import type { Tone } from './types';

export type AbsenceKind = 'THEORY' | 'PRACTICE';
export type AttendanceStatus = 'RAHAT' | 'YAKLASIYOR' | 'SON_HAK' | 'NA_RISKI';
export const WEEKDAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface ClassSession {
  day: Weekday;
  /** "09:30" ya da "09:30:00" */
  start: string;
  hours: number;
  kind: AbsenceKind;
}

export interface AttendanceSettings {
  theoryHours: number;
  practiceHours: number;
  weeks: number;
  /** Zorunlu devam yüzdesi. */
  theoryLimit: number;
  practiceLimit: number;
  /** Elle girilen hak (saat); null ise yüzdeden hesaplanır. */
  theoryAllowance: number | null;
  practiceAllowance: number | null;
  schedule: ClassSession[];
}

export interface Allowance {
  totalHours: number;
  allowedHours: number;
  usedHours: number;
  remainingHours: number;
  status: AttendanceStatus;
}

export interface AbsenceEntry {
  id: number;
  /** "2026-10-05" */
  date: string;
  hours: number;
  kind: AbsenceKind;
}

export interface AttendanceCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  ects: number;
  settings: AttendanceSettings | null;
  theory: Allowance | null;
  practice: Allowance | null;
  status: AttendanceStatus | null;
  absences: AbsenceEntry[];
}

export interface AttendanceOverview {
  courses: AttendanceCourse[];
}

export const KIND_LABELS: Record<AbsenceKind, string> = { THEORY: 'Teorik', PRACTICE: 'Uygulama' };

export const STATUS: Record<AttendanceStatus, { label: string; tone: Tone; ring: string }> = {
  RAHAT: { label: 'Rahat', tone: 'green', ring: 'stroke-emerald-500' },
  YAKLASIYOR: { label: 'Sınıra yaklaşıyor', tone: 'yellow', ring: 'stroke-amber-400' },
  SON_HAK: { label: 'Son hak', tone: 'orange', ring: 'stroke-orange-500' },
  NA_RISKI: { label: 'NA riski', tone: 'red', ring: 'stroke-red-500' },
};

/** Yerel tarih "YYYY-AA-GG". */
export function isoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const weekdayOf = (date: Date): Weekday => WEEKDAYS[(date.getDay() + 6) % 7];

/** Saat: en fazla bir ondalık, Türkçede virgülle. */
export const formatHours = (hours: number) =>
  hours.toLocaleString(getLang() === 'tr' ? 'tr-TR' : 'en-GB', { maximumFractionDigits: 1 });

/** O günkü ders satırının süresi: programda varsa o, yoksa o türün en uzun satırı, o da yoksa haftalık saat. */
export function lessonHours(course: AttendanceCourse, kind: AbsenceKind, date: Date): number {
  const rows = (course.settings?.schedule ?? []).filter((s) => s.kind === kind);
  const today = rows.filter((s) => s.day === weekdayOf(date)).reduce((sum, s) => sum + s.hours, 0);
  const weekly = kind === 'THEORY' ? course.settings?.theoryHours : course.settings?.practiceHours;
  return Math.min(12, today || Math.max(0, ...rows.map((s) => s.hours)) || weekly || 1);
}

/** Devamsızlık verisi; `act` bir işlemi yapar, hatayı gösterir ve listeyi yeniler. */
export function useAttendance(enabled = true) {
  const [courses, setCourses] = useState<AttendanceCourse[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    setCourses((await api.attendance()).courses);
  }, []);

  useEffect(() => {
    if (enabled) reload().catch(() => setError(t('Veriler yüklenemedi')));
  }, [enabled, reload]);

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

  return { courses, error, act };
}

export type Act = ReturnType<typeof useAttendance>['act'];
