import { useEffect, useId, useState, type MouseEvent, type ReactNode } from 'react';
import { getLang, setLang, t, type Lang } from '../i18n';
import { usePlanData, useDepartmentName } from '../planData';
import { currentAcademicTerm, navigate, navigatePublic, ROUTE_PATHS, routeTitle, type Route } from '../routes';
import { entryYearOf } from './PlanSetup';
import { GuestBanner } from './GuestBanner';
import { applyTheme, initialTheme, type Theme } from '../theme';
import { FeedbackDialog } from './FeedbackDialog';
import { Footer } from './Footer';
import { Icon, type IconName } from './icons';
import { InstallApp } from './InstallApp';
import { TargetProgressCard } from './TargetProgressCard';
import { TourBanner, TourContext, useProductTour, useTour } from './Tour';
import type { PageTourId } from '../tour';
import { QUICK_OPEN } from '../quickEvents';

type NavItem = { route: Route; icon: IconName; label?: string; highlight?: boolean };

/** Menü grupları. "Ders ekle" Dönemlerim'e gider; orada etkin görünmesin diye highlight: false. */
const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Ana menü',
    items: [
      { route: 'overview', icon: 'home' },
      { route: 'semesters', icon: 'layers' },
      { route: 'target', icon: 'target' },
      { route: 'graduation', icon: 'cap' },
    ],
  },
  {
    title: 'Araçlar',
    items: [
      { route: 'simulation', icon: 'chart' },
      { route: 'gradeCalc', icon: 'calculator' },
      { route: 'exams', icon: 'clock' },
      { route: 'attendance', icon: 'calendar' },
      { route: 'transcript', icon: 'upload' },
      { route: 'semesters', icon: 'plus', label: 'Ders ekle', highlight: false },
    ],
  },
];

/** Ad ya da e-postadan baş harfler: "Ayşe Nur Kaya" → "AK", "ali@..." → "A". */
export function initials(name: string | null | undefined, email: string): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return email.charAt(0).toLocaleUpperCase('tr');
  const letters = parts.length === 1 ? parts[0].charAt(0) : parts[0].charAt(0) + parts[parts.length - 1].charAt(0);
  return letters.toLocaleUpperCase('tr');
}

/** Sol tıkta sayfayı yeniden yüklemeden geçer; orta ya da Ctrl ile tıklamayı tarayıcıya bırakır. */
function followRoute(e: MouseEvent<HTMLAnchorElement>, route: Route, onNavigate: () => void) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  navigate(route);
  onNavigate();
}

/** Bağlantı gibi davranan menü öğesi: sol tıkta sayfayı yeniden yüklemeden geçer, orta tıkta yeni sekme açılır. */
function NavLink({
  route,
  icon,
  current,
  onNavigate,
  label,
  highlight = true,
}: NavItem & { current: Route; onNavigate: () => void }) {
  const active = highlight && route === current;
  return (
    <a
      href={ROUTE_PATHS[route]}
      onClick={(e) => followRoute(e, route, onNavigate)}
      aria-current={active ? 'page' : undefined}
      data-tour={label ? undefined : `nav-${route}`}
      className={`${NAV_ITEM} ${
        active
          ? 'bg-orange-600 font-semibold text-white shadow-md shadow-orange-900/30'
          : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
      }`}
    >
      <Icon name={icon} className="size-[1.1875rem]" />
      {label ? t(label) : routeTitle(route)}
    </a>
  );
}

const NAV_ITEM = 'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[0.9375rem] font-medium transition';

function NavGroup({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-0.5">
      <p id={id} className="px-3 pb-1 text-[0.6875rem] font-semibold tracking-[0.08em] text-slate-500 uppercase">
        {title}
      </p>
      {children}
    </div>
  );
}

/** Menünün başındaki logo ve ad; Genel Bakış'a götürür. */
function Brand({ onNavigate }: { onNavigate: () => void }) {
  return (
    <a
      href={ROUTE_PATHS.overview}
      onClick={(e) => followRoute(e, 'overview', onNavigate)}
      className="flex w-fit items-center gap-3 rounded-xl px-2 transition hover:opacity-80"
    >
      <span
        aria-hidden="true"
        className="grid size-10 place-items-center rounded-xl bg-orange-500 text-white shadow-md shadow-orange-900/30"
      >
        <Icon name="cap" className="size-5.5" />
      </span>
      <div className="leading-tight">
        <div className="font-bold tracking-tight text-white">{t('GNO Planlayıcı')}</div>
        <div className="text-xs text-slate-400">{t('İEÜ öğrencileri için')}</div>
      </div>
    </a>
  );
}

/** Lacivert menü: gruplar, hedef kartı, uygulamayı yükle ve profil. */
function SidebarContent({ current, onNavigate }: { current: Route; onNavigate: () => void }) {
  const { me } = usePlanData();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const email = me?.email ?? '';
  const { startTour } = useTour();
  return (
    <div className="flex min-h-full flex-col gap-5 p-4">
      <Brand onNavigate={onNavigate} />
      <nav aria-label={t('Ana menü')} className="flex flex-col gap-4">
        {NAV_GROUPS.map((group) => (
          <NavGroup key={group.title} title={t(group.title)}>
            {group.items.map((item) => (
              <NavLink key={item.label ?? item.route} {...item} current={current} onNavigate={onNavigate} />
            ))}
          </NavGroup>
        ))}
        <NavGroup title={t('Diğer')}>
          <NavLink route="settings" icon="settings" current={current} onNavigate={onNavigate} />
          {me?.admin && <NavLink route="admin" icon="inbox" current={current} onNavigate={onNavigate} />}
          <button
            type="button"
            onClick={() => {
              onNavigate();
              window.dispatchEvent(new Event(QUICK_OPEN));
            }}
            data-tour="nav-quick"
            className={`${NAV_ITEM} text-slate-300 hover:bg-white/[0.07] hover:text-white`}
          >
            <Icon name="bolt" className="size-[1.1875rem]" />
            {t('Hızlı komut')}
          </button>
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            data-tour="nav-feedback"
            className={`${NAV_ITEM} text-slate-300 hover:bg-white/[0.07] hover:text-white`}
          >
            <Icon name="help" className="size-[1.1875rem]" />
            {t('Öneri / Hata bildir')}
          </button>
        </NavGroup>
      </nav>
      <div className="mt-auto flex flex-col gap-3">
        <TargetProgressCard onNavigate={onNavigate} />
        <InstallApp />
        <button
          type="button"
          className="self-start px-3 text-xs font-semibold text-slate-400 hover:text-white hover:underline"
          onClick={() => {
            onNavigate();
            startTour();
          }}
        >
          {t('Turu tekrar başlat')}
        </button>
        {me?.guest ? (
          <div className="-mx-4 flex flex-col gap-2 border-t border-white/10 px-6 pt-4 pb-1">
            <button
              type="button"
              className="btn-primary w-full"
              onClick={() => {
                navigatePublic('register');
                onNavigate();
              }}
            >
              {t('Kayıt ol')}
            </button>
            <button
              type="button"
              className="w-full rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-white/[0.07] hover:text-white"
              onClick={() => {
                navigatePublic('login');
                onNavigate();
              }}
            >
              {t('Giriş yap')}
            </button>
          </div>
        ) : (
        <a
          href={ROUTE_PATHS.profile}
          onClick={(e) => {
            e.preventDefault();
            navigate('profile');
            onNavigate();
          }}
          aria-current={current === 'profile' ? 'page' : undefined}
          className="-mx-4 flex items-center gap-3 border-t border-white/10 px-6 pt-4 pb-1 transition hover:bg-white/[0.04] aria-[current=page]:bg-white/[0.06]"
        >
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-orange-500 text-sm font-bold text-white"
          >
            {initials(me?.displayName, email || '?')}
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold text-white">{me?.displayName || email}</span>
            <span className="block text-xs text-slate-400">{t('Profil ve çıkış')}</span>
          </span>
        </a>
        )}
      </div>
      {feedbackOpen && <FeedbackDialog defaultEmail={me?.email} onClose={() => setFeedbackOpen(false)} />}
    </div>
  );
}

/** Açık/koyu mod: iki düğmeli anahtar. Tercih tarayıcıda saklanır. */
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : initialTheme(),
  );
  function choose(next: Theme) {
    applyTheme(next, true);
    setTheme(next);
  }
  const button = (value: Theme, icon: IconName, label: string) => (
    <button
      type="button"
      aria-pressed={theme === value}
      aria-label={label}
      title={label}
      onClick={() => choose(value)}
      className={`grid size-9 place-items-center rounded-lg transition ${
        theme === value
          ? 'bg-slate-900 text-white shadow-sm dark:bg-orange-500 dark:text-slate-950'
          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
      }`}
    >
      <Icon name={icon} className="size-4.5" />
    </button>
  );
  return (
    <div
      role="group"
      aria-label={t('Tema')}
      className="flex shrink-0 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
    >
      {button('light', 'sun', t('Açık mod'))}
      {button('dark', 'moon', t('Koyu mod'))}
    </div>
  );
}

/** Dil: tek düğme, diğer dile geçer (TR ↔ EN). Tercih tarayıcıda saklanır. */
export function LangSwitch() {
  const next: Lang = getLang() === 'tr' ? 'en' : 'tr';
  const label = next === 'en' ? 'Switch to English' : 'Türkçeye geç';
  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      aria-label={label}
      title={label}
      lang={next}
      className="grid h-[2.875rem] shrink-0 place-items-center rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold tracking-wide text-slate-700 transition hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
    >
      {next.toUpperCase()}
    </button>
  );
}

/** Üst bardaki bölüm/müfredat kutusu; tıklanınca Ayarlar açılır. */
function ProgramChip() {
  const { plan } = usePlanData();
  const departmentName = useDepartmentName();
  if (!plan) return null;
  return (
    <a
      href={ROUTE_PATHS.settings}
      onClick={(e) => {
        e.preventDefault();
        navigate('settings');
      }}
      title={t('Bölümü / müfredatı değiştir')}
      className="hidden min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 transition hover:border-slate-300 md:flex dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
    >
      <Icon name="building" className="size-4.5 text-slate-500" />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{departmentName}</span>
        <span className="muted block truncate text-xs">
          {t('{code} müfredatı', { code: entryYearOf(plan.curriculumCode) })} · {currentAcademicTerm()}
        </span>
      </span>
    </a>
  );
}

/** Sağ üst köşede hafif bulanık turuncu ve mavi şekiller (yalnızca süs). */
export function Decorations() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-40 -right-24 size-[28rem] rounded-full bg-orange-300/35 blur-3xl dark:bg-orange-500/10" />
      <div className="absolute -top-24 right-[22rem] size-72 rounded-full bg-sky-300/25 blur-3xl dark:bg-sky-500/10" />
      <div className="absolute top-40 -right-10 size-56 rounded-full bg-amber-200/30 blur-3xl dark:bg-amber-400/5" />
    </div>
  );
}

interface Props {
  route: Route;
  /** Üst bardaki arama (Ctrl K) düğmesi; yoksa gösterilmez. */
  search?: ReactNode;
  children: ReactNode;
  /** Bölüm az önce ilk kez seçildi: ana tur kendiliğinden açılır. */
  autoTour?: boolean;
  onAutoTourHandled?: () => void;
}

/** Giriş yapılmışken sayfa çerçevesi: solda menü (mobilde açılır çekmece), üstte arama, bölüm ve tema. */
export function AppShell({ route, search, children, autoTour = false, onAutoTourHandled = () => undefined }: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { me } = usePlanData();
  const tour = useProductTour(autoTour, onAutoTourHandled, setDrawerOpen);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  useEffect(() => {
    document.title = `${routeTitle(route)} · ${t('GNO Planlayıcı')}`;
  }, [route]);

  return (
    <TourContext.Provider value={tour}>
    <div className="relative isolate min-h-screen bg-cream lg:pl-64 dark:bg-slate-950">
      <Decorations />
      <aside data-tour-root="sidebar" className="fixed inset-y-0 left-0 z-30 hidden w-64 overflow-y-auto bg-slate-900 lg:block dark:border-r dark:border-slate-800">
        <SidebarContent current={route} onNavigate={() => undefined} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside
            role="dialog"
            data-tour-root="drawer"
            aria-modal="true"
            aria-label={t('Menü')}
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto bg-slate-900 shadow-xl motion-safe:animate-fade-up"
          >
            <button
              type="button"
              className="absolute top-4 right-3 grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              onClick={() => setDrawerOpen(false)}
              aria-label={t('Menüyü kapat')}
            >
              <Icon name="close" />
            </button>
            <SidebarContent current={route} onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}

      <div
        className={`mx-auto flex min-h-screen flex-col px-3 sm:px-6 lg:px-8 ${
          // Genel Bakış geniş ekranda sağ sütunla 1960 px'e kadar genişler; formlu sayfalar dar kalır
          route === 'overview' ? 'max-w-[1960px]' : 'max-w-6xl'
        }`}
      >
        <header className="sticky top-0 z-20 -mx-3 flex items-center gap-2 bg-cream/85 px-3 py-3 backdrop-blur-md sm:-mx-6 sm:gap-3 sm:px-6 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:pt-5 lg:backdrop-blur-none dark:bg-slate-950/85 lg:dark:bg-transparent">
          <button
            type="button"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            onClick={() => setDrawerOpen(true)}
            aria-label={t('Menüyü aç')}
            aria-expanded={drawerOpen}
          >
            <Icon name="menu" />
          </button>
          <div className="min-w-0 flex-1">{search}</div>
          <ProgramChip />
          <LangSwitch />
          <ThemeSwitch />
        </header>
        <main className="flex-1 pt-2 pb-10 lg:pt-4" aria-label={routeTitle(route)}>
          {me?.guest && <GuestBanner />}
          {tour.showBanner && <TourBanner onStart={tour.startTour} onClose={tour.closeBanner} />}
          {children}
        </main>
        <Footer userEmail={me?.email} />
      </div>
    </div>
    </TourContext.Provider>
  );
}

/** Sayfa başlığı. */
export function PageHeader({
  title,
  subtitle,
  actions,
  tour,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** Verilirse başlığın yanında o sayfanın mini turunu açan (?) düğmesi çıkar. */
  tour?: PageTourId;
}) {
  const { startPageTour } = useTour();
  const heading = <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">{title}</h1>;
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-[1_1_18rem]">
        {tour ? (
          <div className="flex items-center gap-2">
            {heading}
            <button
              type="button"
              className="grid size-7 shrink-0 place-items-center rounded-full border border-slate-300 text-sm font-bold text-slate-500 transition hover:border-orange-500 hover:text-orange-600 dark:border-slate-700 dark:text-slate-400"
              onClick={() => startPageTour(tour)}
              aria-label={t('Bu sayfayı tanıt')}
              title={t('Bu sayfayı tanıt')}
            >
              ?
            </button>
          </div>
        ) : (
          heading
        )}
        {subtitle && <p className="muted mt-1 text-sm sm:text-base">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}
