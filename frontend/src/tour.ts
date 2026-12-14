// Ürün turu: adımlar ve driver.js ayarı. Hedefler data-tour niteliğiyle bulunur.
import { driver, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { t } from './i18n';

export interface TourStep {
  /** data-tour niteliğinin değeri. */
  target: string;
  title: string;
  text: string;
}

export type PageTourId = 'semesters' | 'target' | 'simulation' | 'attendance';

/** Ana tur: menüdeki öğeleri sırayla vurgular. */
export const MAIN_TOUR: TourStep[] = [
  { target: 'nav-overview', title: 'Genel Bakış', text: 'GNO’n, AKTS’n ve dönemin özeti burada. İlk bakacağın yer.' },
  { target: 'nav-semesters', title: 'Dönemlerim', text: 'Derslerinin durumunu seç, notlarını gir; ortalaman anında güncellenir.' },
  { target: 'nav-target', title: 'Hedef GNO', text: 'Hedefini yaz, oraya ulaşmak için hangi notlar gerektiğini gör.' },
  { target: 'nav-simulation', title: 'Not Simülasyonu', text: '“Ya şu notları alırsam?” de: birkaç dönem ileriyi dene, senaryoları sakla.' },
  { target: 'nav-gradeCalc', title: 'Not Hesaplayıcı', text: '“Finalden kaç almalıyım?” Ders notunu bileşenlerine göre hesapla.' },
  { target: 'nav-exams', title: 'Sınav Takvimi', text: 'Vize ve final tarihlerini ekle, geri sayımı gör, telefon takvimine aktar.' },
  { target: 'nav-attendance', title: 'Devamsızlık', text: 'Kaçırdığın saatleri işaretle, hangi derste ne kadar hakkın kaldığını gör.' },
  { target: 'nav-transcript', title: 'Transkript Yükle', text: 'Notları tek seferde aktar. PDF cihazından çıkmaz, tarayıcında okunur.' },
  { target: 'nav-graduation', title: 'Mezuniyet Takibi', text: 'Mezuniyete ne kaldı: AKTS, zorunlu ve seçmeli dersler.' },
  { target: 'nav-quick', title: 'Hızlı komut', text: '“ce323 gitmedim” ya da “hedef 3.5” yaz, onayla, kaydedilsin. Ctrl K ile de açılır.' },
  { target: 'nav-feedback', title: 'Öneri / Hata bildir', text: 'Bir şey eksik ya da bozuk mu? Buradan yaz, okuyorum.' },
];

/** Sayfa ipuçları; sayfada o an bulunmayan öğelerin adımı atlanır. */
export const PAGE_TOURS: Record<PageTourId, TourStep[]> = {
  semesters: [
    { target: 'sem-term', title: 'Dönemler', text: 'Her dönemin ortalaması ve AKTS’si başlığında; dokununca açılır.' },
    { target: 'sem-grade', title: 'Durum ve not', text: '“Aldım”, “Alıyorum” ya da “Almadım” seç, aldıysan harf notunu gir.' },
    { target: 'sem-add', title: 'Ders ekle', text: 'Listede olmayan bir ders aldıysan koduyla ya da adıyla ekle.' },
  ],
  target: [
    { target: 'target-input', title: 'Hedefin', text: 'Ulaşmak istediğin GNO’yu buraya yaz.' },
    { target: 'target-need', title: 'Gereken ortalama', text: 'Bu dönem ve mezuniyete kadar kaç tutturman gerektiği.' },
    { target: 'target-road', title: 'Yol haritası', text: 'Mezuniyete kadar her dönem kaç ortalama gerektiğini gösterir.' },
  ],
  simulation: [
    { target: 'sim-result', title: 'Sonuç', text: 'Tahmini notlarla GNO’nun nereye gideceğini buradan izle.' },
    { target: 'sim-scenarios', title: 'Senaryolar', text: 'Beğendiğin ihtimali kaydet, sonra karşılaştır.' },
    { target: 'sim-terms', title: 'Gelecek dönemler', text: 'Derslere tahmini not ver; dönem ve genel ortalaman hesaplanır.' },
  ],
  attendance: [
    { target: 'att-intro', title: 'Saat bazlı takip', text: 'Devam oranı derse göre değişebilir; kesin oran için izlenceye bak.' },
    { target: 'att-tabs', title: 'Tüm kayıtlar', text: 'Bütün kayıtlarını görmek, düzeltmek ya da silmek için.' },
    { target: 'att-table', title: 'Ders ders tablo', text: 'Hangi dersten kaç saat kaçırdın, hakkın ne kadar: tek bakışta.' },
    { target: 'att-card', title: 'Ders kartı', text: 'Haftalık saati gir, gitmediğinde “Gitmedim” de.' },
  ],
};

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Turu başlatır; sayfada hiç hedef yoksa null döner. onClose her kapanışta (Bitir, Atla, Esc) bir kez çağrılır.
 * root: hedeflerin arandığı yer (masaüstünde menü, mobilde çekmece, sayfa ipuçlarında belge).
 */
export function runTour(steps: TourStep[], root: ParentNode, side: 'right' | 'bottom', onClose: () => void): Driver | null {
  const found = steps.flatMap((step) => {
    const element = root.querySelector(`[data-tour="${step.target}"]`);
    return element ? [{ ...step, element }] : [];
  });
  if (!found.length) return null;
  const tour: Driver = driver({
    steps: found.map(({ element, title, text }) => ({
      element,
      popover: { title: t(title), description: t(text), side, align: 'start' },
    })),
    animate: !reducedMotion(),
    smoothScroll: !reducedMotion(),
    allowClose: true,
    allowKeyboardControl: true,
    disableActiveInteraction: true,
    // Yanlışlıkla arkaya dokunmak turu kapatmasın
    overlayClickBehavior: 'none',
    stagePadding: 4,
    stageRadius: 12,
    popoverClass: 'gpa-tour',
    showButtons: ['previous', 'next'],
    showProgress: true,
    progressText: '{{current}}/{{total}}',
    prevBtnText: t('Geri'),
    nextBtnText: t('İleri'),
    doneBtnText: t('Bitir'),
    onPopoverRender: (popover) => {
      const skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'gpa-tour-skip';
      skip.textContent = t('Atla');
      skip.addEventListener('click', () => tour.destroy());
      popover.footerButtons.prepend(skip);
    },
    onDestroyed: onClose,
  });
  tour.drive();
  return tour;
}
