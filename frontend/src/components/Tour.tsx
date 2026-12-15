import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Driver } from 'driver.js';
import { api } from '../api';
import { t } from '../i18n';
import { usePlanData } from '../planData';
import { MAIN_TOUR, PAGE_TOURS, runTour, type PageTourId } from '../tour';
import { Icon } from './icons';

/** Misafirin "turu gördüm" bilgisi tarayıcıda kalıcı durur; kayıt olunca hesabına yazılır. */
const SEEN_KEY = 'ieu-gpa-tour-seen';

export const TourContext = createContext<{ startTour: () => void; startPageTour: (page: PageTourId) => void }>({
  startTour: () => undefined,
  startPageTour: () => undefined,
});
export const useTour = () => useContext(TourContext);

const isMobile = () => window.matchMedia?.('(max-width: 1023px)').matches ?? false;

/**
 * Turun durumu. auto: bölüm az önce ilk kez seçildi. setDrawerOpen: mobilde tur menü çekmecesini kendi açar.
 * showBanner: bu özellikten önce planı olan kullanıcıya bir kez gösterilen duyuru.
 */
export function useProductTour(auto: boolean, onAutoHandled: () => void, setDrawerOpen: (open: boolean) => void) {
  const { plan, me, setMe } = usePlanData();
  const [running, setRunning] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const active = useRef<Driver | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const latestMe = useRef(me);
  latestMe.current = me;

  const seenHere = localStorage.getItem(SEEN_KEY) === '1';
  // Kayıtlı kullanıcıda yalnızca sunucu açıkça "görmedi" derse gösterilir
  const seen = dismissed || seenHere || (!!me && !me.guest && me.tourSeen !== false);

  const markSeen = useCallback(() => {
    const user = latestMe.current;
    setDismissed(true);
    if (!user) return;
    if (user.guest) {
      localStorage.setItem(SEEN_KEY, '1');
    } else if (user.tourSeen === false) {
      setMe({ ...user, tourSeen: true });
      api.markTourSeen().catch(() => undefined);
    }
  }, [setMe]);

  // Misafirken görülen tur yeni hesaba taşınır
  useEffect(() => {
    if (!me || me.guest || localStorage.getItem(SEEN_KEY) !== '1') return;
    localStorage.removeItem(SEEN_KEY);
    markSeen();
  }, [me, markSeen]);

  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    active.current?.destroy();
    active.current = null;
  }, []);

  const startTour = useCallback(() => {
    stop();
    const mobile = isMobile();
    if (mobile) setDrawerOpen(true);
    setRunning(true);
    // Menü (mobilde çekmecenin açılış hareketi) yerine otursun
    timer.current = window.setTimeout(
      () => {
        const root = document.querySelector(`[data-tour-root="${mobile ? 'drawer' : 'sidebar'}"]`) ?? document;
        active.current = runTour(MAIN_TOUR, root, mobile ? 'bottom' : 'right', () => {
          active.current = null;
          setRunning(false);
          if (mobile) setDrawerOpen(false);
          markSeen();
        });
      },
      mobile ? 300 : 0,
    );
  }, [stop, setDrawerOpen, markSeen]);

  const startPageTour = useCallback(
    (page: PageTourId) => {
      stop();
      active.current = runTour(PAGE_TOURS[page], document, 'bottom', () => (active.current = null));
    },
    [stop],
  );

  useEffect(() => {
    if (!auto || !me) return;
    onAutoHandled();
    if (!seen) startTour();
  }, [auto, me, seen, startTour, onAutoHandled]);

  // Çıkışta açık kalan tur kapanır; bu "görüldü" sayılmaz
  useEffect(
    () => () => {
      latestMe.current = null;
      stop();
    },
    [stop],
  );

  return {
    startTour,
    startPageTour,
    showBanner: !!plan && !!me && !seen && !auto && !running,
    closeBanner: markSeen,
  };
}

/** Yenilikleri duyuran ince şerit: tıklayınca ana tur başlar, kapatmak da "görüldü" sayılır. */
export function TourBanner({ onStart, onClose }: { onStart: () => void; onClose: () => void }) {
  return (
    <div className="mb-4 flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 py-1.5 pr-1.5 pl-3 text-sm text-orange-950 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-100">
      <button type="button" className="min-w-0 flex-1 py-1 text-left font-medium hover:underline" onClick={onStart}>
        {t('Yeni: Devamsızlık takibi ve çok dönemli simülasyon. Kısa tura göz at →')}
      </button>
      <button
        type="button"
        className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-orange-500/15"
        onClick={onClose}
        aria-label={t('Duyuruyu kapat')}
      >
        <Icon name="close" className="size-4" />
      </button>
    </div>
  );
}
