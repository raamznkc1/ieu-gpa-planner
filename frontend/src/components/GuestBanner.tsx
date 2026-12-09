import { useState } from 'react';
import { t } from '../i18n';
import { navigatePublic } from '../routes';

const DISMISS_KEY = 'ieu-gpa-guest-banner-closed';

/** Misafirken sayfa üstündeki ince şerit; kapatılınca bu sekmede bir daha çıkmaz. */
export function GuestBanner() {
  const [closed, setClosed] = useState(() => sessionStorage.getItem(DISMISS_KEY) === '1');
  if (closed) return null;
  return (
    <div
      role="status"
      className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-orange-50 px-4 py-2 text-sm text-orange-950 ring-1 ring-orange-200 dark:bg-orange-500/10 dark:text-orange-100 dark:ring-orange-500/30"
    >
      <p className="min-w-0 flex-1">
        {t(
          'Kayıt olmadan kullanıyorsun. Girdiğin notlar bu sekmeyi kapatınca silinir. Bir dahaki girişinde görmek ve transkript yüklemek için ücretsiz kayıt ol, 1 dakika sürer.',
        )}
      </p>
      <button type="button" className="btn-primary px-3 py-1.5 text-sm" onClick={() => navigatePublic('register')}>
        {t('Ücretsiz kayıt ol')}
      </button>
      <button
        type="button"
        aria-label={t('Kapat')}
        className="rounded-md px-2 py-1 text-lg leading-none opacity-70 hover:opacity-100"
        onClick={() => {
          sessionStorage.setItem(DISMISS_KEY, '1');
          setClosed(true);
        }}
      >
        ×
      </button>
    </div>
  );
}

/** Misafirin kullanamadığı sayfalarda (transkript, profil) kayıt çağrısı. */
export function SignUpCall({ text }: { text: string }) {
  return (
    <section className="card flex flex-col items-start gap-3">
      <h2 className="text-lg font-bold">{t('Bunun için ücretsiz kayıt ol')}</h2>
      <p className="muted text-sm">{text}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={() => navigatePublic('register')}>
          {t('Ücretsiz kayıt ol')}
        </button>
        <button type="button" className="btn" onClick={() => navigatePublic('login')}>
          {t('Giriş yap')}
        </button>
      </div>
    </section>
  );
}
