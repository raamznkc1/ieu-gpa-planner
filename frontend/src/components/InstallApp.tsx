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
        <Icon name="download" className="size-4.5" /> Uygulamayı yükle
      </button>
      {state === 'ios' && showIosHelp && (
        <p className="muted rounded-xl bg-slate-100 p-3 text-xs leading-relaxed dark:bg-slate-800" role="note">
          Safari'de alttaki <strong>Paylaş</strong> düğmesine dokun, sonra <strong>Ana Ekrana Ekle</strong>'yi seç.
          Simge ana ekranına gelir, uygulama gibi açılır.
        </p>
      )}
    </div>
  );
}
