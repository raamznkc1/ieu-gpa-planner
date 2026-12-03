import { useEffect, useState } from 'react';
import { api, loadSession, LOGOUT_EVENT, saveSession, type Session } from './api';
import { AuthForm, type AuthMode } from './components/AuthForm';
import { Dashboard } from './components/Dashboard';

export function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());

  // Token süresi dolarsa (401) giriş ekranına dön
  useEffect(() => {
    const onLogout = () => setSession(null);
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout);
  }, []);

  async function authenticate(mode: AuthMode, email: string, password: string) {
    const s = mode === 'login' ? await api.login(email, password) : await api.register(email, password);
    saveSession(s);
    setSession(s);
  }

  function logout() {
    saveSession(null);
    setSession(null);
  }

  if (!session) {
    return (
      <main className="container">
        <AuthForm onSubmit={authenticate} />
      </main>
    );
  }

  return (
    <main className="container">
      <header className="topbar">
        <h1>İEÜ GNO Planlayıcı</h1>
        <span className="muted">{session.email}</span>
        <button className="link" onClick={logout}>
          Çıkış
        </button>
      </header>
      <Dashboard />
    </main>
  );
}
