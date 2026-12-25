import { t } from './i18n';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { api, ApiError, EMAIL_NOT_VERIFIED, loadSession, LOGOUT_EVENT, saveSession, type Session } from './api';
import { readAdminLink } from './components/AdminFeedback';
import { AuthLayout } from './components/AuthLayout';
import { AuthForm, type AuthMode } from './components/AuthForm';
import { ForgotPassword } from './components/ForgotPassword';
import { VerifyEmail } from './components/VerifyEmail';
import { LandingPage } from './pages/LandingPage';
import { forgetPush, syncPush } from './push';
import { passkeysSupported, signInWithPasskey } from './passkey';
import { PlanDataProvider } from './planData';
import { clearResetLink, readResetLink } from './resetLink';
import { leavePublicPath, navigatePublic, ROUTE_PATHS, usePathname, usePublicPage } from './routes';
import { TrackView } from './components/TrackView';
import { LoadingSkeleton } from './pages/shared';

// Giriş yapılmış arayüz ayrı parçada: tanıtım sayfası onu beklemeden açılır
const SignedIn = lazy(() => import('./SignedIn'));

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

  // Anlatım sayfalarındaki "Hemen hesapla" bağlantısı (/?misafir=1): doğrudan misafir moduna girer
  const guestLinkUsed = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (guestLinkUsed.current || !params.has('misafir')) return;
    guestLinkUsed.current = true;
    window.history.replaceState(null, '', window.location.pathname);
    // Açılamazsa tanıtım sayfası kalır; oradaki düğme hatayı gösterir
    if (!session) api.startGuest().then(signIn, () => undefined);
  });

  const guestOnAuthPage =
    session?.guest && (screen.kind !== 'login' || ['/giris', '/kayit'].includes(pathname.replace(/\/+$/, '')));
  if (session && screen.kind !== 'forgot' && !guestOnAuthPage) {
    return (
      <PlanDataProvider key={session.email}>
        <Suspense fallback={<LoadingSkeleton />}>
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
        </Suspense>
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

/** Giriş ekranlarında sekme başlığı (tanıtım sayfası kendi başlığını koyar). */
function AuthTitle({ page }: { page: string }) {
  useEffect(() => {
    if (AUTH_TITLES[page]) document.title = `${t(AUTH_TITLES[page])} · ${t('GNO Planlayıcı')}`;
  }, [page]);
  return null;
}
