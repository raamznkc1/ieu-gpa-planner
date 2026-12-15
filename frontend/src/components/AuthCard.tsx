import { t } from '../i18n';
import type { ReactNode } from 'react';
import { Icon, type IconName } from './icons';

interface Props {
  icon: IconName;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Giriş akışındaki ekranların (doğrulama, şifremi unuttum, yeni şifre) ortak çerçevesi. */
export function AuthCard({ icon, title, subtitle, children, footer }: Props) {
  return (
    <div className="mx-auto mt-4 flex max-w-md flex-col gap-5 motion-safe:animate-fade-up sm:mt-10">
      <div className="text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-slate-900 text-white shadow-lg shadow-slate-900/20 dark:bg-slate-800"
        >
          <Icon name={icon} className="size-7" />
        </div>
        <h2 className="text-2xl font-black tracking-tight">{title}</h2>
        {subtitle && <p className="muted mt-2 text-sm">{subtitle}</p>}
      </div>
      <div className="card flex flex-col gap-4">{children}</div>
      {footer && <div className="text-center text-sm">{footer}</div>}
    </div>
  );
}

/** Yerelde (geliştirme) çalışırken gönderilen e-postaların görüldüğü Mailpit bağlantısı. */
export function MailpitHint() {
  const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (!local) return null;
  return (
    <p className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:bg-sky-500/10 dark:text-sky-300">
      {t('Geliştirme ortamı: e-postalar gerçekten gönderilmez,')}{' '}
      <a className="font-semibold underline" href="http://localhost:8025" target="_blank" rel="noreferrer">
        {t("Mailpit'te (localhost:8025)")}
      </a>{' '}
      {t('görünür.')}
    </p>
  );
}
