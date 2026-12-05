import { useEffect, useState } from 'react';
import { api, ApiError, EMAIL_NOT_VERIFIED, loadSession, LOGOUT_EVENT, saveSession, type Session } from './api';
import { AuthForm, type AuthMode } from './components/AuthForm';
import { AdminFeedback, clearAdminLink, readAdminLink } from './components/AdminFeedback';
import { Footer } from './components/Footer';
import { ForgotPassword } from './components/ForgotPassword';
import { Profile } from './components/Profile';
import { Dashboard } from './components/Dashboard';
import { ThemeToggle } from './components/ThemeToggle';
import { VerifyEmail } from './components/VerifyEmail';
import { clearResetLink, readResetLink } from './resetLink';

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

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center rounded-xl bg-linear-to-br from-rose-500 via-fuchsia-500 to-indigo-500 text-sm font-black text-white shadow-md shadow-fuchsia-500/30"
      >
        İEÜ
      </span>
      <h1 className="text-lg font-bold tracking-tight whitespace-nowrap sm:text-xl">GNO Planlayıcı</h1>
    </div>
  );
}

export function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [screen, setScreen] = useState<AuthScreen>(initialScreen);
  const [showProfile, setShowProfile] = useState(false);
  /** Yönetici sayfası; bildirim e-postasındaki `/?yonetim=1` bağlantısıyla da açılır (giriş gerekir). */
  const [showAdmin, setShowAdmin] = useState(() => {
    const open = readAdminLink(window.location.search);
    if (open) clearAdminLink();
    return open;
  });

  // Token süresi dolarsa (401) giriş ekranına dön
  useEffect(() => {
    const onLogout = () => {
      setSession(null);
      setShowProfile(false);
      setShowAdmin(false);
    };
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout);
  }, []);

  function signIn(s: Session) {
    saveSession(s);
    setSession(s);
    setScreen({ kind: 'login' });
  }

  async function authenticate(mode: AuthMode, email: string, password: string) {
    if (mode === 'register') {
      await api.register(email, password);
      setScreen({ kind: 'verify', email, password, justSent: true });
      return;
    }
    try {
      signIn(await api.login(email, password));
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
    saveSession(null);
    setSession(null);
    setShowProfile(false);
    setShowAdmin(false);
  }

  async function logoutEverywhere() {
    try {
      await api.logoutAll();
    } finally {
      logout();
    }
  }

  function signedIn(s: Session) {
    if (screen.kind === 'forgot') return authScreen();
    if (showAdmin) {
      return <AdminFeedback onBack={() => setShowAdmin(false)} />;
    }
    if (showProfile) {
      return (
        <Profile
          email={s.email}
          onChangePassword={async (current, next) => {
            const fresh = await api.changePassword(current, next);
            saveSession(fresh);
            setSession(fresh);
          }}
          onLogout={logout}
          onLogoutAll={logoutEverywhere}
          onBack={() => setShowProfile(false)}
          onOpenAdmin={() => {
            setShowProfile(false);
            setShowAdmin(true);
          }}
        />
      );
    }
    return <Dashboard />;
  }

  function authScreen() {
    if (screen.kind === 'verify') {
      return (
        <VerifyEmail
          key={screen.email}
          email={screen.email}
          justSent={screen.justSent}
          onVerify={async (code) => signIn(await api.verifyEmail(screen.email, code, screen.password))}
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
          onReset={async (email, code, password) => signIn(await api.resetPassword(email, code, password))}
          onBack={() => setScreen({ kind: 'login' })}
        />
      );
    }
    return <AuthForm onSubmit={authenticate} onForgot={(email) => setScreen({ kind: 'forgot', email })} />;
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,var(--color-rose-100),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top,--alpha(var(--color-fuchsia-950)/60%),transparent_55%)]">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/75 backdrop-blur-md dark:border-slate-800/70 dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Logo />
          <div className="ml-auto flex items-center gap-3">
            {session && (
              <>
                <button
                  className="btn flex items-center gap-2"
                  onClick={() => setShowProfile(true)}
                  aria-current={showProfile ? 'page' : undefined}
                  title={session.email}
                >
                  <span
                    aria-hidden="true"
                    className="grid size-6 place-items-center rounded-full bg-linear-to-br from-rose-500 to-indigo-500 text-xs font-bold text-white uppercase"
                  >
                    {session.email.charAt(0)}
                  </span>
                  <span className="hidden max-w-48 truncate sm:inline">{session.email}</span>
                  <span className="sm:hidden">Profil</span>
                  <span className="sr-only"> – profil</span>
                </button>
                {/* Mobilde yer kalsın diye gizli: profil sayfasında "Çıkış yap" var */}
                <button className="btn hidden sm:inline-flex" onClick={logout}>
                  Çıkış
                </button>
              </>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-3 pt-5 pb-16 sm:px-4 sm:pt-8">
        {session ? signedIn(session) : authScreen()}
      </main>
      <Footer userEmail={session?.email} />
    </div>
  );
}
