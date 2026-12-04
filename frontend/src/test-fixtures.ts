import type { PlanCourse } from './types';

/** Testler için plan dersi; varsayılan: 1. dönem, müfredattan SE 115, "Almadım". */
export const planCourse = (patch: Partial<PlanCourse> = {}): PlanCourse => ({
  id: 1,
  semester: 1,
  slotCode: 'SE 115',
  slotType: 'COMPULSORY',
  poolKey: null,
  courseCode: 'SE 115',
  courseName: 'Introduction to Programming I',
  ects: 6,
  status: 'NOT_TAKEN',
  grade: null,
  curriculumRow: true,
  editable: false,
  ...patch,
});
