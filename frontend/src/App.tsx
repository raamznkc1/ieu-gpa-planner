import { AttendancePage } from './pages/AttendancePage';
import { t } from './i18n';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError, EMAIL_NOT_VERIFIED, loadSession, LOGOUT_EVENT, saveSession, type Session } from './api';
import { readAdminLink } from './components/AdminFeedback';
import { AdminPage } from './components/AdminPage';
import { AppShell, Decorations, LangSwitch, ThemeSwitch } from './components/AppShell';
import { AuthForm, type AuthMode } from './components/AuthForm';
import { Footer } from './components/Footer';
import { SignUpCall } from './components/GuestBanner';
import { ForgotPassword } from './components/ForgotPassword';
import { Icon } from './components/icons';
import { PasskeySuggestion } from './components/PasskeySuggestion';
import { Profile } from './components/Profile';
import { GuestDataDelete } from './components/GuestDataDelete';
import { SearchPalette } from './components/SearchPalette';
import { useQuickVersion } from './quickEvents';
import { VerifyEmail } from './components/VerifyEmail';
import { ExamsPage } from './pages/ExamsPage';
import { GradeCalcPage } from './pages/GradeCalcPage';
import { GraduationPage } from './pages/GraduationPage';
import { LandingPage } from './pages/LandingPage';
import { OverviewPage } from './pages/OverviewPage';
import { SemestersPage } from './pages/SemestersPage';
import { SettingsPage } from './pages/SettingsPage';
import { forgetPush, syncPush } from './push';
import { ChooseProgram, ChooseStart, LoadingSkeleton } from './pages/shared';
import { SimulationPage } from './pages/SimulationPage';
import { TargetPage } from './pages/TargetPage';
import { TranscriptPage } from './pages/TranscriptPage';
import { passkeysSupported, signInWithPasskey } from './passkey';
import { PlanDataProvider, usePlanData } from './planData';
import { trackView, type StatsPage } from './stats';
import { clearResetLink, readResetLink } from './resetLink';
import {
  leavePublicPath,
  navigate,
  navigatePublic,
  PUBLIC_PATHS,
  ROUTE_PATHS,
  usePathname,
  usePublicPage,
  useRoute,
  type PublicPage,
  type Route,
} from './routes';
import type { Plan } from './types';

/** Giriş yapılmamışken gösterilen ekran. */
type AuthScreen =
  | { kind: 'login' }
  /** password: kayıt/giriş ekranında yazılan şifre; doğrulamada hesabın şifresi olur (yalnızca bellekte). */
  | { kind: 'verify'; email: string; password: string; justSent: boolean }
  | { kind: 'forgot'; email: string; code?: string };

/** E-postadaki sıfırlama bağlantısıyla gelindiyse doğrudan yeni şifre ekranı açılır. */
function initialScreen(): AuthScreen {
  const link = readResetLink(window.location.search);
  if (!link) return { kind: 'login' };
  clearResetLink();
  return { kind: 'forgot', email: link.email, code: link.code };
}

/** Bildirim e-postalarındaki eski `/?yonetim=1` bağlantısı yönetici sayfasının adresine çevrilir. */
function redirectLegacyAdminLink() {
  if (readAdminLink(window.location.search)) {
    window.history.replaceState(null, '', ROUTE_PATHS.admin);
  }
}

/** Herkese açık sayfalar arası bağlantı (sayfayı yeniden yüklemeden). */
function PublicLink({ page, className, children }: { page: PublicPage; className?: string; children: ReactNode }) {
  return (
    <a
      href={PUBLIC_PATHS[page]}
      className={className}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigatePublic(page);
      }}
    >
      {children}
    </a>
  );
}

/** Giriş yapmamışken çerçeve: üstte logo, giriş/kayıt bağlantıları ve tema; altta altbilgi. */
function AuthLayout({ page, children }: { page: PublicPage; children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-screen flex-col bg-cream dark:bg-slate-950">
      <Decorations />
      <header className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-4 sm:gap-3 sm:px-6">
        <PublicLink page="landing" className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-xl bg-slate-900 text-orange-400 shadow-sm dark:bg-slate-800"
          >
            <Icon name="cap" className="size-5.5" />
          </span>
          <div className="leading-tight">
            <div className="font-bold tracking-tight text-slate-900 dark:text-white">{t('GNO Planlayıcı')}</div>
            <div className="muted text-xs">{t('İEÜ öğrencileri için')}</div>
          </div>
        </PublicLink>
        <nav aria-label={t('Hesap')} className="ml-auto flex items-center gap-2">
          {page !== 'login' && (
            <PublicLink page="login" className="btn-link hidden px-2 text-sm font-semibold sm:inline">
              {t('Giriş yap')}
            </PublicLink>
          )}
          {page === 'landing' && (
            <PublicLink page="register" className="btn-primary hidden rounded-xl px-4 py-2 min-[400px]:inline-flex">
              {t('Ücretsiz başla')}
            </PublicLink>
          )}
        </nav>
        <LangSwitch />
        <ThemeSwitch />
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-16 sm:px-6 sm:pt-10">{children}</main>
      <Footer />
    </div>
  );
}

interface SignedInProps {
  session: Session;
  onPasswordChanged: (fresh: Session) => void;
  onLogout: () => void;
  onLogoutAll: () => Promise<void>;
  /** Doğrulama sonrası ilk girişte passkey önerisi gösterilsin mi. */
  suggestPasskey: boolean;
  onCloseSuggestion: () => void;
  /** Hesap ya da misafir verisi silindi. */
  onGone: () => void;
}

/** Giriş yapılmışken: menülü çerçeve ve adrese göre sayfa. */
function SignedIn(props: SignedInProps) {
  const { session, onPasswordChanged, onLogout, onLogoutAll, suggestPasskey, onCloseSuggestion } = props;
  const route = useRoute();
  const { plan, error, me, setMe } = usePlanData();
  const [justChose, setJustChose] = useState(false);
  const [newPlan, setNewPlan] = useState(false);
  const quickVersion = useQuickVersion();

  function page(route: Route): ReactNode {
    if (route === 'profile' && session.guest) {
      return (
        <div className="flex max-w-xl flex-col gap-5">
          <SignUpCall text={t('Hesap ayarları için ücretsiz kayıt ol. Şimdiye kadar girdiğin notlar yeni hesabına taşınır.')} />
          <GuestDataDelete onDelete={props.onGone} />
        </div>
      );
    }
    if (route === 'profile') {
      return (
        <Profile
          email={session.email}
          displayName={me?.displayName}
          onSaveName={async (name) => setMe(await api.updateProfile(name))}
          onChangePassword={async (current, next) => onPasswordChanged(await api.changePassword(current, next, session.remember !== false))}
          onLogout={onLogout}
          onLogoutAll={onLogoutAll}
          isAdmin={me?.admin}
          onDeleted={props.onGone}
        />
      );
    }
    if (route === 'admin') return <AdminPage />;
    if (plan === undefined) {
      return error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : (
        <LoadingSkeleton />
      );
    }
    if (plan === null) return (
      <ChooseProgram
        onChosen={() => {
          setJustChose(true);
          setNewPlan(true);
        }}
      />
    );
    if (justChose) {
      return (
        <ChooseStart
          onPick={(next) => {
            setJustChose(false);
            navigate(next);
          }}
        />
      );
    }
    return planPage(route, plan);
  }

  return (
    <AppShell route={route} search={<SearchPalette />} autoTour={newPlan} onAutoTourHandled={() => setNewPlan(false)}>
      <TrackView page={route} />
      {suggestPasskey && <PasskeySuggestion onClose={onCloseSuggestion} />}
      <Fragment key={quickVersion}>{page(route)}</Fragment>
    </AppShell>
  );
}

function planPage(route: Route, plan: Plan): ReactNode {
  switch (route) {
    case 'semesters':
      return <SemestersPage plan={plan} />;
    case 'target':
      return <TargetPage plan={plan} />;
    case 'simulation':
      return <SimulationPage plan={plan} />;
    case 'attendance':
      return <AttendancePage />;
    case 'exams':
      return <ExamsPage plan={plan} />;
    case 'gradeCalc':
      return <GradeCalcPage plan={plan} />;
    case 'graduation':
      return <GraduationPage plan={plan} />;
    case 'transcript':
      return <TranscriptPage plan={plan} />;
    case 'settings':
      return <SettingsPage plan={plan} />;
    default:
      return <OverviewPage plan={plan} />;
  }
}

export function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [screen, setScreen] = useState<AuthScreen>(initialScreen);
  /** "Beni hatırla": doğrulama ve sıfırlama sonrası otomatik girişte de kullanılır. */
  const [remember, setRemember] = useState(true);
  const [suggestPasskey, setSuggestPasskey] = useState(false);
  useState(redirectLegacyAdminLink);
  const publicPage = usePublicPage();
  const pathname = usePathname();

  const registeredToken = session && !session.guest ? session.token : null;
  useEffect(() => {
    if (registeredToken) syncPush().catch(() => undefined);
  }, [registeredToken]);

  // Token süresi dolarsa (401) giriş ekranına dön
  useEffect(() => {
    const onLogout = () => setSession(null);
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout);
  }, []);

  function signIn(s: Session) {
    leavePublicPath();
    saveSession(s);
    setSession(s);
    setScreen({ kind: 'login' });
  }

  async function authenticate(mode: AuthMode, email: string, password: string, rememberMe: boolean) {
    setRemember(rememberMe);
    if (mode === 'register') {
      await api.register(email, password);
      setScreen({ kind: 'verify', email, password, justSent: true });
      return;
    }
    try {
      signIn(await api.login(email, password, rememberMe));
    } catch (err) {
      // Şifre doğru ama e-posta doğrulanmamış: doğrulama ekranına geç
      if (err instanceof ApiError && err.reason === EMAIL_NOT_VERIFIED) {
        setScreen({ kind: 'verify', email, password, justSent: false });
        return;
      }
      throw err;
    }
  }

  function logout() {
    void forgetPush().catch(() => undefined);
    setSuggestPasskey(false);
    saveSession(null);
    setSession(null);
    navigatePublic('login', true);
  }

  /** Hesap ya da misafir verisi silindi: oturumu kapatıp ana sayfaya döner. */
  function leaveAfterDeletion() {
    if (session?.guest) api.endGuest(session.token);
    else void forgetPush().catch(() => undefined);
    setSuggestPasskey(false);
    saveSession(null);
    setSession(null);
    navigatePublic('landing', true);
  }

  async function logoutEverywhere() {
    try {
      await api.logoutAll();
    } finally {
      logout();
    }
  }

  function authScreen() {
    if (screen.kind === 'verify') {
      return (
        <VerifyEmail
          key={screen.email}
          email={screen.email}
          justSent={screen.justSent}
          onVerify={async (code) => {
            signIn(await api.verifyEmail(screen.email, code, screen.password, remember));
            setSuggestPasskey(passkeysSupported());
          }}
          onResend={async () => (await api.resendCode(screen.email)).message}
          onBack={() => setScreen({ kind: 'login' })}
        />
      );
    }
    if (screen.kind === 'forgot') {
      return (
        <ForgotPassword
          initialEmail={screen.email}
          initialCode={screen.code}
          onRequest={async (email) => (await api.forgotPassword(email)).message}
          onReset={async (email, code, password) => signIn(await api.resetPassword(email, code, password, remember))}
          onBack={() => setScreen({ kind: 'login' })}
        />
      );
    }
    if (publicPage === 'landing') return <LandingPage onTryAsGuest={async () => signIn(await api.startGuest())} />;
    return (
      <AuthForm
        mode={publicPage === 'register' ? 'register' : 'login'}
        onModeChange={(mode) => navigatePublic(mode, true)}
        onSubmit={authenticate}
        onPasskey={async (rememberMe) => signIn(await signInWithPasskey(rememberMe))}
        onForgot={(email, rememberMe) => {
          setRemember(rememberMe);
          setScreen({ kind: 'forgot', email });
        }}
      />
    );
  }

  // Misafir kayıt/giriş ekranına geçtiyse (oturum sekmede kalır; doğrulanınca plan yeni hesaba taşınır)
  const guestToken = session?.guest ? session.token : null;
  useEffect(() => {
    if (!guestToken) return;
    const end = (e: PageTransitionEvent) => {
      if (!e.persisted) api.endGuest(guestToken);
    };
    window.addEventListener('pagehide', end);
    return () => window.removeEventListener('pagehide', end);
  }, [guestToken]);

  const guestOnAuthPage =
    session?.guest && (screen.kind !== 'login' || ['/giris', '/kayit'].includes(pathname.replace(/\/+$/, '')));
  if (session && screen.kind !== 'forgot' && !guestOnAuthPage) {
    return (
      <PlanDataProvider key={session.email}>
        <SignedIn
          session={session}
          suggestPasskey={suggestPasskey}
          onCloseSuggestion={() => setSuggestPasskey(false)}
          onPasswordChanged={(fresh) => {
            saveSession(fresh);
            setSession(fresh);
          }}
          onLogout={logout}
          onLogoutAll={logoutEverywhere}
          onGone={leaveAfterDeletion}
        />
      </PlanDataProvider>
    );
  }
  return (
    <AuthLayout page={screen.kind === 'login' ? publicPage : 'login'}>
      <AuthTitle page={screen.kind === 'login' ? publicPage : screen.kind} />
      {screen.kind === 'login' && <TrackView page={publicPage} />}
      {authScreen()}
    </AuthLayout>
  );
}

const AUTH_TITLES: Record<string, string> = {
  login: 'Giriş yap',
  register: 'Kayıt ol',
  verify: 'E-postanı doğrula',
  forgot: 'Şifremi unuttum',
};

/** Sayfa görüntülemesini sayaca bildirir (bkz. stats.ts). */
function TrackView({ page }: { page: StatsPage }) {
  useEffect(() => trackView(page), [page]);
  return null;
}

/** Giriş ekranlarında sekme başlığı (tanıtım sayfası kendi başlığını koyar). */
function AuthTitle({ page }: { page: string }) {
  useEffect(() => {
    if (AUTH_TITLES[page]) document.title = `${t(AUTH_TITLES[page])} · ${t('GNO Planlayıcı')}`;
  }, [page]);
  return null;
}
