import { vi } from 'vitest';
import { api } from '../api';
import type { Me } from '../planData';
import type { GpaSummary, Plan, PlanCourse } from '../types';

/** Testlerde kullanılan küçük bir plan (CE 2020'den birkaç satır). */
export function course(p: Partial<PlanCourse> & Pick<PlanCourse, 'id' | 'semester' | 'courseCode'>): PlanCourse {
  return {
    slotCode: p.courseCode,
    slotType: 'COMPULSORY',
    poolKey: null,
    courseName: `${p.courseCode} dersi`,
    ects: 6,
    status: 'NOT_TAKEN',
    grade: null,
    curriculumRow: true,
    editable: false,
    ...p,
  };
}

export const samplePlan: Plan = {
  departmentCode: 'ce',
  departmentName: 'Bilgisayar Mühendisliği',
  curriculumCode: '2020',
  curriculumLabel: '2025 öncesi (2020–2024)',
  startYear: 2023,
  courses: [
    course({ id: 1, semester: 1, courseCode: 'MATH 153', courseName: 'Calculus I', status: 'TAKEN', grade: 'BB' }),
    course({ id: 2, semester: 1, courseCode: 'SE 115', courseName: 'Introduction to Programming I', status: 'TAKEN', grade: 'AA' }),
    course({ id: 3, semester: 2, courseCode: 'MATH 154', courseName: 'Calculus II', status: 'TAKEN', grade: 'CB' }),
    course({ id: 4, semester: 2, courseCode: 'SE 116', courseName: 'Introduction to Programming II', status: 'IN_PROGRESS' }),
    course({ id: 5, semester: 3, courseCode: 'CE 221', courseName: 'Data Structures and Algorithms I', ects: 7 }),
  ],
};

export const sampleSummary: GpaSummary = {
  cumulativeGpa: 3.17,
  countedEcts: 18,
  completedEcts: 18,
  requiredEcts: 240,
  termCount: 8,
  terms: [
    { semester: 1, label: '1. Dönem', termGpa: 3.5, termEcts: 12, cumulativeGpa: 3.5 },
    { semester: 2, label: '2. Dönem', termGpa: 2.5, termEcts: 6, cumulativeGpa: 3.17 },
    { semester: 3, label: '3. Dönem', termGpa: null, termEcts: 0, cumulativeGpa: null },
  ],
};

export const sampleMe: Me = { id: 1, email: 'ayse@std.ieu.edu.tr', displayName: 'Ayşe Kaya', admin: false };

/** Giriş yapılmış bir oturum ve sunucu cevapları. */
export function mockSignedIn(overrides: { plan?: Plan | null; summary?: GpaSummary; me?: Me } = {}) {
  localStorage.setItem('ieu-gpa-token', 't');
  localStorage.setItem('ieu-gpa-email', (overrides.me ?? sampleMe).email);
  vi.spyOn(api, 'getPlan').mockResolvedValue(overrides.plan === undefined ? samplePlan : overrides.plan);
  vi.spyOn(api, 'gpa').mockResolvedValue(overrides.summary ?? sampleSummary);
  vi.spyOn(api, 'listCurricula').mockResolvedValue([]);
  vi.spyOn(api, 'me').mockResolvedValue(overrides.me ?? sampleMe);
  vi.spyOn(api, 'getCurriculum').mockRejectedValue(new Error('gerek yok'));
  vi.spyOn(api, 'updateTarget').mockResolvedValue(overrides.me ?? sampleMe);
  vi.spyOn(api, 'attendance').mockResolvedValue({ courses: [] });
  vi.spyOn(api, 'exams').mockResolvedValue([]);
  vi.spyOn(api, 'gradeCalc').mockResolvedValue({ setups: [], defaultTable: null });
  vi.spyOn(api, 'siteInfo').mockResolvedValue({ linkedinUrl: null, programCount: 35, facultyCount: 8 });
  vi.spyOn(api, 'push').mockResolvedValue({
    publicKey: 'BAAA',
    preferences: {
      classReminder: true,
      attendanceWarning: true,
      examReminder: true,
      gradeReminder: true,
      leadMinutes: 15,
      quietStart: '23:00:00',
      quietEnd: '07:30:00',
    },
    devices: [],
  });
}
