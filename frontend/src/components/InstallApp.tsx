import { t } from '../i18n';
import { useState } from 'react';
import { promptInstall, useInstallState, type InstallState } from '../install';
import { Icon } from './icons';

/** Tarayıcı yükleme penceresi açamıyorsa gösterilen adımlar. */
const HELP: Partial<Record<InstallState, string>> = {
  'ios-safari': "Alttaki Paylaş düğmesine dokun, sonra Ana Ekrana Ekle'yi seç.",
  'ios-other': "Adres çubuğundaki Paylaş düğmesine dokun, sonra Ana Ekrana Ekle'yi seç.",
  'mac-safari': "Menüden Dosya → Dock'a Ekle'yi seç.",
  'android-firefox': "Menüden (⋮) Yükle / Ana ekrana ekle'yi seç.",
};

/** "Uygulamayı yükle": telefonda/bilgisayarda ana ekrana ekler. Desteklenmiyorsa ya da zaten yüklüyse görünmez. */
export function InstallApp({ className = '' }: { className?: string }) {
  const state = useInstallState();
  const [showHelp, setShowHelp] = useState(false);
  if (state === 'unavailable') return null;
  const help = HELP[state];

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <button
        type="button"
        className="btn w-full rounded-xl py-2"
        aria-expanded={help ? showHelp : undefined}
        onClick={() => (state === 'prompt' ? void promptInstall() : setShowHelp((v) => !v))}
      >
        <Icon name="download" className="size-4.5" /> {t('Uygulamayı yükle')}
      </button>
      {help && showHelp && (
        <p className="muted rounded-xl bg-slate-100 p-3 text-xs leading-relaxed dark:bg-slate-800" role="note">
          {t(help)}
        </p>
      )}
    </div>
  );
}
