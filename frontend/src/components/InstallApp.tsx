import { t, tn } from '../i18n';
import { useState } from 'react';
import { promptInstall, useInstallState } from '../install';
import { Icon } from './icons';

/** "Uygulamayı yükle": telefonda/bilgisayarda ana ekrana ekler. Desteklenmiyorsa ya da zaten yüklüyse görünmez. */
export function InstallApp({ className = '' }: { className?: string }) {
  const state = useInstallState();
  const [showIosHelp, setShowIosHelp] = useState(false);
  if (state === 'unavailable') return null;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <button
        type="button"
        className="btn w-full rounded-xl py-2"
        aria-expanded={state === 'ios' ? showIosHelp : undefined}
        onClick={() => (state === 'prompt' ? void promptInstall() : setShowIosHelp((v) => !v))}
      >
        <Icon name="download" className="size-4.5" /> {t('Uygulamayı yükle')}
      </button>
      {state === 'ios' && showIosHelp && (
        <p className="muted rounded-xl bg-slate-100 p-3 text-xs leading-relaxed dark:bg-slate-800" role="note">
          {tn("Safari'de alttaki {share} düğmesine dokun, sonra {add}'yi seç. Simge ana ekranına gelir, uygulama gibi açılır.", {
            share: <strong>{t('Paylaş')}</strong>,
            add: <strong>{t('Ana Ekrana Ekle')}</strong>,
          })}
        </p>
      )}
    </div>
  );
}
