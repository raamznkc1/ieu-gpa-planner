import type {
  CurriculumDetail,
  DepartmentSummary,
  GpaSummary,
  Grade,
  GradeInput,
  Plan,
  PlanCourse,
  PlanCourseInput,
  PlanCourseUpdate,
  Season,
  SimulatedCourse,
  SimulationResult,
  Term,
} from './types';

const TOKEN_KEY = 'ieu-gpa-token';
const EMAIL_KEY = 'ieu-gpa-email';

/** Sunucudan gelen hata: mesaj ve (varsa) alan bazlı hatalar. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

export interface Session {
  token: string;
  email: string;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSession(): Session | null {
  const token = storage()?.getItem(TOKEN_KEY);
  const email = storage()?.getItem(EMAIL_KEY);
  return token && email ? { token, email } : null;
}

export function saveSession(session: Session | null) {
  const s = storage();
  if (!s) return;
  if (session) {
    s.setItem(TOKEN_KEY, session.token);
    s.setItem(EMAIL_KEY, session.email);
  } else {
    s.removeItem(TOKEN_KEY);
    s.removeItem(EMAIL_KEY);
  }
}

/** Oturum süresi dolunca (401) uygulamaya haber vermek için olay adı. */
export const LOGOUT_EVENT = 'ieu-gpa:logout';

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = loadSession();
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (session) headers.set('Authorization', `Bearer ${session.token}`);

  const res = await fetch(`/api${path}`, { ...init, headers });

  if (res.status === 401 && session) {
    saveSession(null);
    window.dispatchEvent(new Event(LOGOUT_EVENT));
  }
  if (!res.ok) {
    let message = `İstek başarısız (${res.status})`;
    let fieldErrors: Record<string, string> = {};
    try {
      const problem = await res.json();
      message = problem.detail ?? message;
      fieldErrors = problem.errors ?? {};
    } catch {
      // gövde JSON değil
    }
    throw new ApiError(message, res.status, fieldErrors);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

const json = (body: unknown) => JSON.stringify(body);

export const api = {
  register: (email: string, password: string) =>
    request<Session>('/auth/register', { method: 'POST', body: json({ email, password }) }),
  login: (email: string, password: string) =>
    request<Session>('/auth/login', { method: 'POST', body: json({ email, password }) }),

  listTerms: () => request<Term[]>('/terms'),
  createTerm: (academicYear: number, season: Season) =>
    request<Term>('/terms', { method: 'POST', body: json({ academicYear, season }) }),
  deleteTerm: (id: number) => request<void>(`/terms/${id}`, { method: 'DELETE' }),

  addGrade: (termId: number, input: GradeInput) =>
    request<Grade>(`/terms/${termId}/grades`, { method: 'POST', body: json(input) }),
  updateGrade: (termId: number, gradeId: number, input: GradeInput) =>
    request<Grade>(`/terms/${termId}/grades/${gradeId}`, { method: 'PUT', body: json(input) }),
  deleteGrade: (termId: number, gradeId: number) =>
    request<void>(`/terms/${termId}/grades/${gradeId}`, { method: 'DELETE' }),

  listCurricula: () => request<DepartmentSummary[]>('/curricula'),
  getCurriculum: (department: string, curriculum: string) =>
    request<CurriculumDetail>(`/curricula/${encodeURIComponent(department)}/${encodeURIComponent(curriculum)}`),

  /** Planı getirir; henüz bölüm seçilmediyse null. */
  getPlan: async () => {
    try {
      return await request<Plan>('/plan');
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  },
  choosePlan: (department: string, curriculum: string) =>
    request<Plan>('/plan', { method: 'PUT', body: json({ department, curriculum }) }),
  addPlanCourse: (input: PlanCourseInput) =>
    request<PlanCourse>('/plan/courses', { method: 'POST', body: json(input) }),
  updatePlanCourse: (id: number, update: PlanCourseUpdate) =>
    request<PlanCourse>(`/plan/courses/${id}`, { method: 'PUT', body: json(update) }),
  retakePlanCourse: (id: number, semester: number) =>
    request<PlanCourse>(`/plan/courses/${id}/retake`, { method: 'POST', body: json({ semester }) }),
  deletePlanCourse: (id: number) => request<void>(`/plan/courses/${id}`, { method: 'DELETE' }),

  gpa: () => request<GpaSummary>('/gpa'),
  simulate: (courses: SimulatedCourse[]) =>
    request<SimulationResult>('/gpa/simulate', { method: 'POST', body: json({ courses }) }),
};
