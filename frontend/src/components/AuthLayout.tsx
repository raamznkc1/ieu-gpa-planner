import type { ReactNode } from 'react';
import { t } from '../i18n';
import { navigatePublic, PUBLIC_PATHS, type PublicPage } from '../routes';
import { Decorations, LangSwitch, ThemeSwitch } from './Switches';
import { Footer } from './Footer';
import { Icon } from './icons';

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
export function AuthLayout({ page, children }: { page: PublicPage; children: ReactNode }) {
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
