import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/browser';
import type { AbsenceEntry, AttendanceOverview, AttendanceSettings } from './attendance';
import type { Exam, ExamInput } from './exams';
import type { ScheduleRow } from './examSchedule';
import type { PushOverview, PushPreferences, PushSubscriptionInput } from './push';
import { getLang, t, translateServerMessage } from './i18n';
import type { Me } from './planData';
import type { ImportCourse } from './transcript/termMapping';
import type { SwitchPreview,
  CurriculumDetail,
  DepartmentSummary,
  GpaSummary,
  ImportPreview,
  Plan,
  PlanCourse,
  PlanCourseInput,
  PlanCourseUpdate,
  SavedScenario,
  SimulatedCourse,
  SimulatedTermInput,
  SimulationResult,
} from './types';

const TOKEN_KEY = 'ieu-gpa-token';
const EMAIL_KEY = 'ieu-gpa-email';
/** Misafir token'ı sekmeye özeldir (sessionStorage): sekme kapanınca biter. */
const GUEST_TOKEN_KEY = 'ieu-gpa-guest-token';

/** Sunucudan gelen hata: mesaj, (varsa) alan bazlı hatalar ve makine için neden kodu. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fieldErrors: Record<string, string> = {},
    /** Ör. "EMAIL_NOT_VERIFIED" */
    public reason?: string,
  ) {
    super(message);
  }
}

/** Bilgi mesajı (ör. "Kod gönderildi"). */
export interface MessageResponse {
  message: string;
}

export const EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED';

export interface Session {
  token: string;
  email: string;
  /** Kayıt olmadan deneyen misafir (e-postası boş). */
  guest?: boolean;
  /** false ise token yalnızca bu sekmede durur ("Beni hatırla" işaretsiz). */
  remember?: boolean;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function tabStorage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function loadSession(): Session | null {
  // Sekmeye özel oturum, tarayıcıda hatırlanandan önce gelir
  const tabToken = tabStorage()?.getItem(TOKEN_KEY);
  const tabEmail = tabStorage()?.getItem(EMAIL_KEY);
  if (tabToken && tabEmail) return { token: tabToken, email: tabEmail, remember: false };
  const token = storage()?.getItem(TOKEN_KEY);
  const email = storage()?.getItem(EMAIL_KEY);
  if (token && email) return { token, email };
  const guestToken = tabStorage()?.getItem(GUEST_TOKEN_KEY);
  return guestToken ? { token: guestToken, email: '', guest: true } : null;
}

export function saveSession(session: Session | null) {
  if (session?.guest) {
    tabStorage()?.setItem(GUEST_TOKEN_KEY, session.token);
    return;
  }
  tabStorage()?.removeItem(GUEST_TOKEN_KEY);
  for (const s of [storage(), tabStorage()]) {
    s?.removeItem(TOKEN_KEY);
    s?.removeItem(EMAIL_KEY);
  }
  if (!session) return;
  const s = session.remember === false ? tabStorage() : storage();
  s?.setItem(TOKEN_KEY, session.token);
  s?.setItem(EMAIL_KEY, session.email);
}

/** Oturum süresi dolunca (401) uygulamaya haber vermek için olay adı. */
export const LOGOUT_EVENT = 'ieu-gpa:logout';

/**
 * @param anonymous true ise token gönderilmez (herkese açık uçlar: süresi dolmuş bir token
 *   isteği bozmasın ve oturumu kapatmasın diye)
 */
async function request<T>(path: string, init: RequestInit = {}, anonymous = false): Promise<T> {
  const session = anonymous ? null : loadSession();
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (session) headers.set('Authorization', `Bearer ${session.token}`);

  const res = await fetch(`/api${path}`, { ...init, headers });

  if (res.status === 401 && session) {
    saveSession(null);
    window.dispatchEvent(new Event(LOGOUT_EVENT));
  }
  if (!res.ok) {
    let message = t('İstek başarısız ({status})', { status: res.status });
    let fieldErrors: Record<string, string> = {};
    let reason: string | undefined;
    try {
      const problem = await res.json();
      // Sunucu mesajları Türkçedir; seçili dile burada çevrilir
      if (problem.detail) message = translateServerMessage(problem.detail);
      fieldErrors = Object.fromEntries(
        Object.entries((problem.errors ?? {}) as Record<string, string>).map(([k, v]) => [k, translateServerMessage(v)]),
      );
      reason = problem.reason;
    } catch {
      // gövde JSON değil
    }
    throw new ApiError(message, res.status, fieldErrors, reason);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

const json = (body: unknown) => JSON.stringify(body);

/** Token döndüren uçlar: "beni hatırla" seçimi sunucuya gider ve oturumla birlikte saklanır. */
async function sessionRequest(path: string, body: object, rememberMe: boolean, anonymous = false): Promise<Session> {
  const session = await request<Session>(path, { method: 'POST', body: json({ ...body, rememberMe }) }, anonymous);
  return { ...session, remember: rememberMe };
}

/** Altbilgideki bağlantılar; sunucunun ortam değişkenlerinden gelir. */
export interface SiteInfo {
  /** Ayarlı değilse null: simge gösterilmez. */
  linkedinUrl: string | null;
  programCount: number;
  facultyCount: number;
}

export type FeedbackType = 'SUGGESTION' | 'BUG' | 'OTHER';

export interface FeedbackInput {
  type: FeedbackType;
  message: string;
  contactEmail: string | null;
  /** Bal küpü: formda görünmez, insanlar boş bırakır. */
  website: string;
}

/** Yönetici sayfasında bir geri bildirim. */
/** Yöneticinin yüklediği resmî sınav programındaki bir satır. */
export interface OfficialExamRow extends ScheduleRow {
  id: number;
  type: 'MIDTERM' | 'FINAL';
}

export interface FeedbackItem {
  id: number;
  type: FeedbackType;
  message: string;
  contactEmail: string | null;
  /** ISO zaman */
  createdAt: string;
}

export interface Passkey {
  id: number;
  name: string;
  /** ISO zaman */
  createdAt: string;
  lastUsedAt: string | null;
}

/** Bir günün kullanım sayıları. */
export interface StatsCounts {
  /** Günlük tekil ziyaretçi */
  visitors: number;
  pageViews: number;
  signups: number;
  transcriptImports: number;
  targetsSet: number;
  /** Kayıt olmadan denemeye başlayan misafir. */
  guestStarts: number;
  /** Passkey ile başarılı giriş. */
  passkeyLogins: number;
  attendanceLogs: number;
  gradeCalcs: number;
  examAdds: number;
  /** Bildirim için kaydedilen yeni cihazlar. */
  pushSubscribes: number;
  pushSends: number;
  quickCommands: number;
  accountDeletes: number;
  dataExports: number;
}

export interface StatsDay extends StatsCounts {
  /** YYYY-MM-DD (İstanbul saatine göre) */
  day: string;
}

/** Son 30 günün özeti (yönetici). */
export interface StatsSummary {
  from: string;
  to: string;
  days: StatsDay[];
  /** Dönem toplamları; visitors günlük tekil ziyaretçilerin toplamıdır. */
  totals: StatsCounts;
  pages: { page: string; views: number }[];
}

/** Hesap silerken kimlik kanıtı: biri yeter. */
export type DeleteProof = { password: string } | { code: string } | { credential: AuthenticationResponseJSON };

export const api = {
  siteInfo: () => request<SiteInfo>('/site', {}, true),
  /** Giriş gerekmez; token gönderilmez. */
  sendFeedback: (input: FeedbackInput) =>
    request<MessageResponse>('/feedback', { method: 'POST', body: json(input) }, true),
  /** Hesap doğrulanmamış oluşur; e-postaya kod gider. Cevap her durumda aynıdır. */
  register: (email: string, password: string) =>
    request<MessageResponse>('/auth/register', { method: 'POST', body: json({ email, password }) }),
  /** Kod doğruysa hesabın şifresi bu şifre olur (kayıtta/girişte yazılan). */
  verifyEmail: (email: string, code: string, password: string, rememberMe = true) =>
    sessionRequest('/auth/verify', { email, code, password }, rememberMe),
  resendCode: (email: string) =>
    request<MessageResponse>('/auth/resend-code', { method: 'POST', body: json({ email }) }),
  /** E-posta kayıtlıysa sıfırlama kodu gider; cevap her durumda aynıdır. */
  forgotPassword: (email: string) =>
    request<MessageResponse>('/auth/forgot-password', { method: 'POST', body: json({ email }) }),
  resetPassword: (email: string, code: string, newPassword: string, rememberMe = true) =>
    sessionRequest('/auth/reset-password', { email, code, newPassword }, rememberMe),
  /** Yeni token döner; diğer cihazlardaki oturumlar kapanır. */
  changePassword: (currentPassword: string, newPassword: string, rememberMe = true) =>
    sessionRequest('/auth/change-password', { currentPassword, newPassword }, rememberMe),
  logoutAll: () => request<void>('/auth/logout-all', { method: 'POST' }),
  /** admin: yönetici sayfasına girebilir mi (yönetici listesi sunucuda kalır). */
  me: () => request<Me>('/auth/me'),
  /** Boş ad, adı siler. */
  updateProfile: (displayName: string | null) =>
    request<Me>('/auth/profile', { method: 'PUT', body: json({ displayName }) }),
  /** null, başlangıç yılını siler. */
  setStartYear: (startYear: number | null) =>
    request<Plan>('/plan/start-year', { method: 'PUT', body: json({ startYear }) }),
  /** Hedef GNO'yu hesaba kaydeder (misafirde kullanılmaz). */
  updateTarget: (targetGpa: number | null) =>
    request<Me>('/auth/target', { method: 'PUT', body: json({ targetGpa }) }),
  adminFeedback: () => request<FeedbackItem[]>('/admin/feedback'),
  adminStats: () => request<StatsSummary>('/admin/stats'),
  /** Sayfa görüntüleme sayacı: kimliksiz, sayfa kapanırken bile gider (keepalive). */
  trackView: (page: string) =>
    request<void>('/stats/view', { method: 'POST', body: json({ page }), keepalive: true }, true),
  /** Hedef belirlendi (kullanıcı başına günde bir sayılır). */
  trackTarget: () => request<void>('/stats/target', { method: 'POST', keepalive: true }),
  gradeCalc: () =>
    request<{ setups: { courseId: number; data: string }[]; defaultTable: string | null }>('/grade-calc'),
  saveGradeSetup: (courseId: number, data: string) =>
    request<void>(`/grade-calc/courses/${courseId}`, { method: 'PUT', body: json({ data }), keepalive: true }),
  saveGradeTable: (table: string) => request<void>('/grade-calc/default-table', { method: 'PUT', body: json({ table }) }),
  trackQuickCommand: () => request<void>('/stats/quick-command', { method: 'POST', keepalive: true }),
  trackGradeCalc: () => request<void>('/stats/grade-calc', { method: 'POST', keepalive: true }),
  exams: () => request<Exam[]>('/exams'),
  addExam: (input: ExamInput) => request<Exam>('/exams', { method: 'POST', body: json(input) }),
  updateExam: (id: number, input: ExamInput) => request<Exam>(`/exams/${id}`, { method: 'PUT', body: json(input) }),
  deleteExam: (id: number) => request<void>(`/exams/${id}`, { method: 'DELETE' }),
  /** İndirilecek .ics dosyası (kimlik başlığı gerektiği için bağlantı yerine fetch). */
  examCalendar: async (query: URLSearchParams) => {
    const res = await fetch(`/api/exams/calendar.ics?${query}`, {
      headers: { Authorization: `Bearer ${loadSession()?.token}` },
    });
    if (!res.ok) throw new ApiError(t('İstek başarısız ({status})', { status: res.status }), res.status);
    return res.blob();
  },
  /** "Verilerimi indir": dosya adı sunucudan gelir. */
  exportData: async (format: 'json' | 'csv') => {
    const res = await fetch(`/api/account/export${format === 'csv' ? '.csv' : ''}?lang=${getLang()}`, {
      headers: { Authorization: `Bearer ${loadSession()?.token}` },
    });
    if (!res.ok) {
      const problem = await res.json().catch(() => null);
      const message = problem?.detail
        ? translateServerMessage(problem.detail)
        : t('İstek başarısız ({status})', { status: res.status });
      throw new ApiError(message, res.status);
    }
    const name = /filename="?([^";]+)/.exec(res.headers.get('Content-Disposition') ?? '')?.[1];
    return { blob: await res.blob(), name: name ?? `ieugpa-verilerim.${format}` };
  },
  deletePasskeyOptions: () =>
    request<PublicKeyCredentialRequestOptionsJSON>('/account/delete/passkey-options', { method: 'POST' }),
  sendDeleteCode: () => request<void>('/account/delete/code', { method: 'POST' }),
  deleteAccount: (proof: DeleteProof) => request<void>('/account', { method: 'DELETE', body: json(proof) }),
  /** Takvim aboneliğinin gizli anahtarı; açılmadıysa null. */
  calendarSubscription: () => request<{ token: string | null }>('/exams/subscription'),
  /** Aboneliği açar ya da bağlantıyı yeniler. */
  renewCalendarSubscription: () => request<{ token: string }>('/exams/subscription', { method: 'POST' }),
  push: () => request<PushOverview>('/push'),
  savePushPreferences: (preferences: PushPreferences) =>
    request<PushPreferences>('/push/preferences', { method: 'PUT', body: json(preferences) }),
  /** refresh: yalnızca zaten kayıtlı cihazı günceller. */
  pushSubscribe: (subscription: PushSubscriptionInput, refresh = false) =>
    request<void>(`/push/subscriptions${refresh ? '?refresh=true' : ''}`, { method: 'POST', body: json(subscription) }),
  removePushDevice: (id: number) => request<void>(`/push/subscriptions/${id}`, { method: 'DELETE' }),
  testPush: () => request<{ sent: number }>('/push/test', { method: 'POST' }),
  markTourSeen: () => request<void>('/auth/tour-seen', { method: 'PUT' }),
  adminOfficialExams: () => request<OfficialExamRow[]>('/admin/exams'),
  /** Aynı türdeki (vize ya da final) önceki programın yerine geçer. */
  adminReplaceOfficialExams: (type: 'MIDTERM' | 'FINAL', rows: ScheduleRow[]) =>
    request<OfficialExamRow[]>('/admin/exams', { method: 'PUT', body: json({ type, rows }) }),
  adminDeleteOfficialExams: (type: 'MIDTERM' | 'FINAL') => request<void>(`/admin/exams/${type}`, { method: 'DELETE' }),
  deleteFeedback: (id: number) => request<void>(`/admin/feedback/${id}`, { method: 'DELETE' }),
  /** Kayıt olmadan dene: geçici misafir oturumu. */
  /** Sekme kapanırken: sunucu misafiri siler (sayfa yenilenirse yeni istekler silmeyi iptal eder). */
  endGuest: (token: string) => navigator.sendBeacon?.('/api/auth/guest/end', token),

  startGuest: async (): Promise<Session> => {
    const { token } = await request<{ token: string }>('/auth/guest', { method: 'POST' }, true);
    return { token, email: '', guest: true };
  },
  login: (email: string, password: string, rememberMe = true) =>
    sessionRequest('/auth/login', { email, password }, rememberMe),

  passkeyLoginOptions: () =>
    request<PublicKeyCredentialRequestOptionsJSON>('/auth/passkey/login/options', { method: 'POST' }, true),
  passkeyLogin: (credential: AuthenticationResponseJSON, rememberMe: boolean) =>
    sessionRequest('/auth/passkey/login/verify', { credential }, rememberMe, true),

  passkeyRegisterOptions: () =>
    request<PublicKeyCredentialCreationOptionsJSON>('/auth/passkey/register/options', { method: 'POST' }),
  passkeyRegister: (credential: RegistrationResponseJSON, name: string) =>
    request<Passkey>('/auth/passkey/register/verify', { method: 'POST', body: json({ credential, name }) }),
  listPasskeys: () => request<Passkey[]>('/auth/passkeys'),
  renamePasskey: (id: number, name: string) =>
    request<Passkey>(`/auth/passkeys/${id}`, { method: 'PATCH', body: json({ name }) }),
  deletePasskey: (id: number) => request<void>(`/auth/passkeys/${id}`, { method: 'DELETE' }),

  listCurricula: () => request<DepartmentSummary[]>('/curricula'),
  getCurriculum: (department: string, curriculum: string) =>
    request<CurriculumDetail>(`/curricula/${encodeURIComponent(department)}/${encodeURIComponent(curriculum)}`),

  /** Planı getirir; henüz bölüm seçilmediyse null. */
  getPlan: async () => (await request<Plan | undefined>('/plan')) ?? null,
  choosePlan: (department: string, curriculum: string) =>
    request<Plan>('/plan', { method: 'PUT', body: json({ department, curriculum }) }),
  previewPlan: (department: string, curriculum: string) =>
    request<SwitchPreview>('/plan/preview', { method: 'POST', body: json({ department, curriculum }) }),
  addPlanCourse: (input: PlanCourseInput) =>
    request<PlanCourse>('/plan/courses', { method: 'POST', body: json(input) }),
  updatePlanCourse: (id: number, update: PlanCourseUpdate) =>
    request<PlanCourse>(`/plan/courses/${id}`, { method: 'PUT', body: json(update) }),
  retakePlanCourse: (id: number, semester: number) =>
    request<PlanCourse>(`/plan/courses/${id}/retake`, { method: 'POST', body: json({ semester }) }),
  deletePlanCourse: (id: number) => request<void>(`/plan/courses/${id}`, { method: 'DELETE' }),

  gpa: () => request<GpaSummary>('/gpa'),
  /** Transkriptten gelen derslerin plana nasıl işleneceği (hiçbir şey kaydedilmez). */
  previewImport: (courses: ImportCourse[]) =>
    request<ImportPreview>('/plan/import/preview', { method: 'POST', body: json({ courses }) }),
  /** Transkripti plana işler. PDF değil, yalnızca ders kodu/adı/AKTS/dönem/not gider. */
  importTranscript: (courses: ImportCourse[], startYear: number | null = null) =>
    request<Plan>('/plan/import', { method: 'POST', body: json({ courses, startYear }) }),
  /** Transkriptten gelen verileri plandan kaldırır; elle girilenler kalır. */
  clearTranscript: () => request<Plan>('/plan/import', { method: 'DELETE' }),
  /** Planı müfredatın boş haline döndürür. */
  resetPlan: () => request<Plan>('/plan/reset', { method: 'POST' }),
  /** Çok dönemli simülasyon: her dönem için DNO ve dönem sonu GNO döner. */
  simulateTerms: (terms: SimulatedTermInput[]) =>
    request<SimulationResult>('/gpa/simulate', { method: 'POST', body: json({ terms }) }),
  listScenarios: () => request<SavedScenario[]>('/gpa/scenarios'),
  saveScenario: (name: string, data: string) =>
    request<SavedScenario>('/gpa/scenarios', { method: 'PUT', body: json({ name, data }) }),
  deleteScenario: (id: number | string) => request<void>(`/gpa/scenarios/${id}`, { method: 'DELETE' }),
  attendance: () => request<AttendanceOverview>('/attendance'),
  saveAttendanceSettings: (courseId: number, settings: AttendanceSettings) =>
    request<AttendanceSettings>(`/attendance/courses/${courseId}/settings`, { method: 'PUT', body: json(settings) }),
  addAbsence: (courseId: number, absence: Omit<AbsenceEntry, 'id'>) =>
    request<AbsenceEntry>(`/attendance/courses/${courseId}/absences`, { method: 'POST', body: json(absence) }),
  updateAbsence: (id: number, absence: Omit<AbsenceEntry, 'id'>) =>
    request<AbsenceEntry>(`/attendance/absences/${id}`, { method: 'PUT', body: json(absence) }),
  deleteAbsence: (id: number) => request<void>(`/attendance/absences/${id}`, { method: 'DELETE' }),
  simulate: (courses: SimulatedCourse[]) =>
    request<SimulationResult>('/gpa/simulate', { method: 'POST', body: json({ courses }) }),
};
