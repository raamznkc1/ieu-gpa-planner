import type { Lang } from '../i18n';
import { PAGE_PATHS, type PageId } from './seo';

const LABELS: Record<Exclude<PageId, 'home'>, Record<Lang, string>> = {
  gpa: { tr: 'İEÜ GNO hesaplama', en: 'IEU GPA calculator' },
  final: { tr: 'Finalden kaç almalıyım?', en: 'Final grade calculator' },
  attendance: { tr: 'Devamsızlık hesaplama', en: 'Attendance calculator' },
  faq: { tr: 'Sık sorulan sorular', en: 'FAQ' },
};

/** Anlatım sayfalarına bağlantılar (tam sayfa yüklemesi: bunlar hazır HTML). */
export function GuideLinks({ lang }: { lang: Lang }) {
  return (
    <nav aria-label={lang === 'tr' ? 'Rehberler' : 'Guides'} className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
      {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((id) => (
        <a key={id} href={PAGE_PATHS[id][lang]} className="btn-link">
          {LABELS[id][lang]}
        </a>
      ))}
    </nav>
  );
}
