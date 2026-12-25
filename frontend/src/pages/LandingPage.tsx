import { getLang, t } from '../i18n';
import { useEffect, useState, type ReactNode } from 'react';
import { Icon, type IconName } from '../components/icons';
import { GuideLinks } from '../site/GuideLinks';
import { META } from '../site/seo';
import { InstallApp } from '../components/InstallApp';
import { api, type SiteInfo } from '../api';
import { navigatePublic, PUBLIC_PATHS, type PublicPage } from '../routes';

/** Sekme başlığı ve H1. */
export const LANDING_TITLE = META.home.tr.title;

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'upload',
    title: 'Transkriptten tek adımda',
    text: "OBS'den indirdiğin transkript PDF'ini bırak; dersler, notlar ve dönemler planına yerleşsin, GNO'n transkriptle karşılaştırılsın.",
  },
  {
    icon: 'target',
    title: 'Hedef GNO',
    text: "Ulaşmak istediğin ortalamayı yaz; bu dönem ve mezuniyete kadar hangi ortalamayı, yaklaşık hangi harf notunu tutturman gerektiğini gör.",
  },
  {
    icon: 'cap',
    title: 'Mezuniyet takibi',
    text: 'Tamamladığın ve kalan AKTS, tahmini mezuniyet dönemi ve müfredatında henüz tamamlanmamış dersler tek listede.',
  },
  {
    icon: 'lock',
    title: 'Gizlilik önce',
    text: 'Transkript PDF’in tarayıcında okunur, sunucuya hiç gönderilmez. Verilerini yalnızca sen görürsün.',
  },
];

const STEPS: { title: string; text: string }[] = [
  { title: 'Bölümünü seç', text: 'Fakülteni ve programını seç; dönem dersleri resmi müfredattan gelir.' },
  { title: 'Notlarını getir', text: 'Transkriptini yükle ya da her ders için "Aldım / Alıyorum" seçip notunu gir.' },
  { title: 'Planını gör', text: 'DNO, GNO, hedefler ve mezuniyet durumu İEÜ kurallarıyla anında hesaplanır.' },
];

const GUEST_STEPS = [
  'Kayıt olmadan bölümünü seç, notlarını gir',
  'GNO’nu ve hedefini anında gör',
  'Notlarını kalıcı saklamak için ücretsiz kayıt ol',
];

function CtaLink({ page, primary, children }: { page: PublicPage; primary?: boolean; children: ReactNode }) {
  return (
    <a
      href={PUBLIC_PATHS[page]}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigatePublic(page);
      }}
      className={`${primary ? 'btn-primary' : 'btn'} rounded-xl px-5 py-3 text-base`}
    >
      {children}
    </a>
  );
}

/** Tarayıcı penceresi çerçevesinde ekran görüntüsü; koyu modda koyu görüntü gösterilir. */
function Screenshot({
  light,
  dark,
  alt,
  width,
  height,
  eager,
}: {
  light: string;
  dark?: string;
  alt: string;
  width: number;
  height: number;
  eager?: boolean;
}) {
  // Gizli olan (display:none) erişilebilirlik ağacından da çıkar; ikisi de aynı açıklamayı taşır
  const img = (src: string, className: string, loading: 'eager' | 'lazy' = eager ? 'eager' : 'lazy') => (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      className={`block h-auto w-full ${className}`}
    />
  );
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
      <div aria-hidden="true" className="flex gap-1.5 border-b border-slate-200 px-3 py-2.5 dark:border-slate-800">
        <span className="size-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        <span className="size-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        <span className="size-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
      </div>
      {dark ? (
        <>
          {img(light, 'dark:hidden')}
          {img(dark, 'hidden dark:block', 'lazy')}
        </>
      ) : (
        img(light, '')
      )}
    </div>
  );
}

/** Ekran görüntüsünün geçerli dildeki adresi (İngilizceleri screens/en/ altında). */
function screen(file: string): string {
  return getLang() === 'en' ? `/screens/en/${file}` : `/screens/${file}`;
}

/** Giriş yapmamış ziyaretçinin ilk gördüğü sayfa. */
export function LandingPage({ onTryAsGuest }: { onTryAsGuest?: () => Promise<void> }) {
  const [starting, setStarting] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  useEffect(() => {
    document.title = META.home[getLang()].title;
  }, []);
  const [site, setSite] = useState<SiteInfo | null>(null);
  useEffect(() => {
    // Alınamazsa sayısız metin kalır
    api.siteInfo().then(setSite, () => {});
  }, []);

  return (
    <div className="flex flex-col gap-20 sm:gap-28">
      {/* Giriş bölümü */}
      <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
        <div className="flex flex-col items-start gap-5">
          <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-800 dark:bg-orange-500/15 dark:text-orange-300">
            {t('İEÜ öğrencileri için · ücretsiz')}
          </span>
          <h1 className="text-3xl leading-[1.15] font-black tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {META.home[getLang()].title}
          </h1>
          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('Transkriptini yükle,')}{' '}
            <span className="text-orange-700 dark:text-orange-400">{t('GNO’nu saniyede gör.')}</span>
          </p>
          <p className="muted text-lg">
            {t(
              'Dönem ortalamaların, hedef GNO’n ve mezuniyete kalan derslerin tek ekranda. İzmir Ekonomi Üniversitesi’nin müfredatı ve not kurallarıyla.',
            )}
          </p>
          <div className="flex flex-wrap gap-3">
            {/* JavaScript yüklenmeden tıklanırsa form /?misafir=1 adresine gider (hazır HTML) */}
            {onTryAsGuest && (
              <form action="/">
                <input type="hidden" name="misafir" value="1" />
                {getLang() === 'en' && <input type="hidden" name="lang" value="en" />}
                <button
                  type="submit"
                  className="btn-primary rounded-xl px-6 py-3 text-lg"
                  disabled={starting}
                  onClick={async (e) => {
                    e.preventDefault();
                    setStarting(true);
                    setGuestError(null);
                    try {
                      await onTryAsGuest();
                    } catch (err) {
                      setGuestError(err instanceof Error ? err.message : String(err));
                      setStarting(false);
                    }
                  }}
                >
                  {t('Kayıt olmadan dene')} <Icon name="arrowRight" className="size-4.5" />
                </button>
              </form>
            )}
            <CtaLink page="register" primary={!onTryAsGuest}>
              {t('Ücretsiz kayıt ol')}
            </CtaLink>
            <CtaLink page="login">{t('Giriş yap')}</CtaLink>
          </div>
          {guestError && (
            <p className="error" role="alert">
              {guestError}
            </p>
          )}
          <ol className="flex flex-col gap-1.5 text-sm text-slate-700 dark:text-slate-300">
            {GUEST_STEPS.map((step, i) => (
              <li key={step} className="flex items-start gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-slate-900 text-xs font-bold text-orange-400 dark:bg-slate-800">
                  {i + 1}
                </span>
                {t(step)}
              </li>
            ))}
          </ol>
          <ul className="muted flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {['Transkript cihazından çıkmaz', 'Kurulum yok', 'Telefonda da çalışır'].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Icon name="check" className="size-4 text-emerald-600 dark:text-emerald-400" />
                {t(item)}
              </li>
            ))}
          </ul>
          <InstallApp className="w-full max-w-xs" />
        </div>
        <Screenshot
          light={screen('genel-bakis.jpg')}
          dark={screen('genel-bakis-koyu.jpg')}
          alt={t(
            "Genel Bakış ekranı: GNO 3,20, son dönemin DNO'su, tamamlanan ve kalan AKTS kartları, ortalama gelişimi grafiği ve mezuniyet ilerlemesi",
          )}
          width={1920}
          height={1200}
          eager
        />
      </section>

      {/* Özellikler */}
      <section aria-labelledby="features-title" className="flex flex-col gap-8">
        <div className="max-w-2xl">
          <h2 id="features-title" className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t('Ortalamanı tahmin etme, hesapla')}
          </h2>
          <p className="muted mt-2 text-lg">{t('Excel tablolarına ve elle hesaba gerek yok.')}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <article key={f.title} className="card flex flex-col gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
                <Icon name={f.icon} className="size-5.5" />
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t(f.title)}</h3>
              <p className="muted text-sm leading-relaxed">{t(f.text)}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Ekranlar */}
      <section aria-labelledby="screens-title" className="flex flex-col gap-8">
        <h2 id="screens-title" className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {t('Uygulamadan görüntüler')}
        </h2>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.42fr)]">
          <figure className="flex flex-col gap-3">
            <Screenshot
              light={screen('hedef-gno.jpg')}
              alt={t('Hedef GNO ekranı: 3,50 hedefi için bu dönem ve mezuniyete kadar gereken ortalama')}
              width={1920}
              height={1200}
            />
            <figcaption className="muted text-sm">
              <strong className="text-slate-900 dark:text-white">{t('Hedef GNO')}:</strong>{' '}
              {t('hedefe ulaşmak için gereken ortalama ve harf notu.')}
            </figcaption>
          </figure>
          <figure className="flex flex-col gap-3">
            <Screenshot
              light={screen('mezuniyet.jpg')}
              alt={t(
                'Mezuniyet Takibi ekranı: mezuniyet ilerlemesi, tamamlanan ve eksik ders sayıları, dönem dönem eksik dersler',
              )}
              width={1920}
              height={1200}
            />
            <figcaption className="muted text-sm">
              <strong className="text-slate-900 dark:text-white">{t('Mezuniyet Takibi')}:</strong>{' '}
              {t('eksik dersler ve tahmini mezuniyet.')}
            </figcaption>
          </figure>
          <figure className="mx-auto flex w-full max-w-[16rem] flex-col gap-3">
            <div className="overflow-hidden rounded-[2rem] border-[6px] border-slate-900 shadow-xl shadow-slate-900/20 dark:border-slate-700">
              <img
                src={screen('mobil.jpg')}
                alt={t('Telefonda Genel Bakış ekranı')}
                width={780}
                height={1688}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full"
              />
            </div>
            <figcaption className="muted text-center text-sm">{t('Telefonda da aynı kolaylık.')}</figcaption>
          </figure>
        </div>
      </section>

      {/* Nasıl çalışır */}
      <section aria-labelledby="steps-title" className="flex flex-col gap-8">
        <h2 id="steps-title" className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {t('Üç adımda hazır')}
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card flex flex-col gap-2">
              <span className="grid size-9 place-items-center rounded-full bg-slate-900 text-sm font-bold text-orange-400 dark:bg-slate-800">
                {i + 1}
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t(s.title)}</h3>
              <p className="muted text-sm leading-relaxed">
                {i === 0 && site
                  ? t('{faculties} fakülte ve yüksekokuldan {programs} lisans ve ön lisans programı; dönem dersleri resmi müfredattan gelir.', {
                      faculties: site.facultyCount,
                      programs: site.programCount,
                    })
                  : t(s.text)}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <GuideLinks lang={getLang()} />

      {/* Son çağrı */}
      <section className="flex flex-col items-center gap-5 rounded-3xl bg-slate-900 px-6 py-12 text-center sm:py-16 dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
        <h2 className="max-w-xl text-3xl font-extrabold tracking-tight text-white">
          {t('Bu dönemin sonunda GNO’n kaç olacak?')}
        </h2>
        <p className="max-w-lg text-slate-300">{t('Hesap aç, transkriptini yükle; bir dakikada öğren.')}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <a
            href={PUBLIC_PATHS.register}
            onClick={(e) => {
              if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              navigatePublic('register');
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-base font-semibold text-slate-950 transition hover:bg-orange-400 focus-visible:ring-2 focus-visible:ring-orange-300 focus-visible:outline-none"
          >
            {t('Ücretsiz başla')} <Icon name="arrowRight" className="size-4.5" />
          </a>
        </div>
      </section>
    </div>
  );
}
