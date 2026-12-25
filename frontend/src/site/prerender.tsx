// Derleme sonrası çalışır (scripts/prerender.mjs): herkese açık sayfaların hazır HTML'i, app.html ve sitemap.xml.
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { AuthLayout } from '../components/AuthLayout';
import { setLang, type Lang } from '../i18n';
import { LandingPage } from '../pages/LandingPage';
import { CONTENT, FAQ } from './content';
import { GuideLinks } from './GuideLinks';
import { META, PAGE_PATHS, SITE, type PageId } from './seo';

const PAGES = Object.keys(PAGE_PATHS) as PageId[];
const LANGS: Lang[] = ['tr', 'en'];
const SEO_BLOCK = /<!--seo:start-->[\s\S]*<!--seo:end-->/;

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ldJson = (data: object) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

function jsonLd(id: PageId, lang: Lang): string {
  const context = { '@context': 'https://schema.org' };
  if (id === 'home') {
    return ldJson({
      ...context,
      '@type': 'WebApplication',
      name: META.home[lang].title,
      alternateName: ['IEU GPA', 'IUE GPA', 'ieugpa'],
      url: SITE + PAGE_PATHS.home[lang],
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      inLanguage: lang,
      description: META.home[lang].description,
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'TRY' },
    });
  }
  if (id !== 'faq') return '';
  return ldJson({
    ...context,
    '@type': 'FAQPage',
    inLanguage: lang,
    mainEntity: FAQ[lang].map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
  });
}

function head(id: PageId, lang: Lang): string {
  const { title, description } = META[id][lang];
  const url = SITE + PAGE_PATHS[id][lang];
  const alternate = (hreflang: string, l: Lang) => `<link rel="alternate" hreflang="${hreflang}" href="${SITE + PAGE_PATHS[id][l]}" />`;
  const og = (property: string, content: string) => `<meta property="og:${property}" content="${attr(content)}" />`;
  return [
    `<title>${attr(title)}</title>`,
    `<meta name="description" content="${attr(description)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<link rel="canonical" href="${url}" />`,
    alternate('tr', 'tr'),
    alternate('en', 'en'),
    alternate('x-default', 'tr'),
    og('type', 'website'),
    og('site_name', 'IEU GPA'),
    og('url', url),
    og('title', title),
    og('description', description),
    og('locale', lang === 'tr' ? 'tr_TR' : 'en_US'),
    og('image', `${SITE}/screens${lang === 'en' ? '/en' : ''}/genel-bakis.jpg`),
    og('image:width', '1920'),
    og('image:height', '1200'),
    `<meta name="twitter:card" content="summary_large_image" />`,
    jsonLd(id, lang),
  ].join('\n    ');
}

function guide(id: Exclude<PageId, 'home'>, lang: Lang): string {
  const tr = lang === 'tr';
  const other: Lang = tr ? 'en' : 'tr';
  const { h1, body } = CONTENT[id][lang];
  return renderToStaticMarkup(
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <a href={PAGE_PATHS.home[lang]} className="font-bold text-slate-900 dark:text-white">IEU GPA</a>
        <a href={PAGE_PATHS[id][other]} hrefLang={other} lang={other} className="btn-link text-sm">{tr ? 'English' : 'Türkçe'}</a>
      </header>
      <main className="flex flex-col gap-4 leading-relaxed text-slate-700 dark:text-slate-300">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{h1}</h1>
        {body}
        <p>
          <a href={tr ? '/?misafir=1' : '/?misafir=1&lang=en'} rel="nofollow" className="btn-primary rounded-xl px-6 py-3 text-lg">
            {tr ? 'Hemen hesapla' : 'Calculate now'}
          </a>
        </p>
      </main>
      <footer className="flex flex-col gap-3 border-t border-slate-200 pt-4 text-center text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
        <GuideLinks lang={lang} />
        <p>
          {tr
            ? "Bu site İzmir Ekonomi Üniversitesi'nin resmi sitesi değildir; öğrenci tarafından geliştirilmiştir."
            : 'This is not an official website of Izmir University of Economics; it is developed by a student.'}
        </p>
      </footer>
    </div>,
  );
}

/** Bilinmeyen adresler: sunucu bu dosyayı 404 koduyla gösterir (static/error/404.html). İki dil bir arada. */
function notFound(): string {
  const blocks = [
    { lang: 'tr', title: 'Sayfa bulunamadı', text: 'Aradığın adreste bir sayfa yok.', home: 'Ana sayfa', calc: 'Hemen hesapla', query: '' },
    { lang: 'en', title: 'Page not found', text: 'There is no page at this address.', home: 'Home page', calc: 'Calculate now', query: '&lang=en' },
  ] as const;
  return renderToStaticMarkup(
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center gap-10 px-4 py-10 text-center">
      {blocks.map((b) => (
        <section key={b.lang} lang={b.lang} className="flex flex-col items-center gap-3">
          {b.lang === 'tr' ? (
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{b.title}</h1>
          ) : (
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{b.title}</h2>
          )}
          <p className="muted">{b.text}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href={PAGE_PATHS.home[b.lang]} className="btn rounded-xl px-5 py-3">
              {b.home}
            </a>
            <a href={`/?misafir=1${b.query}`} rel="nofollow" className="btn-primary rounded-xl px-5 py-3">
              {b.calc}
            </a>
          </div>
        </section>
      ))}
    </main>,
  );
}

/** Adres → dosya: "/" → index.html, "/en/faq" → en/faq.html (sunucudaki SpaRoutesController ile aynı). */
const fileOf = (path: string) => (path === '/' ? 'index.html' : `${path.slice(1)}.html`);

export function prerender(template: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const lang of LANGS) {
    setLang(lang, false);
    for (const id of PAGES) {
      let html = template.replace(SEO_BLOCK, () => head(id, lang)).replace('<html lang="tr">', `<html lang="${lang}">`);
      if (id === 'home') {
        const landing = renderToString(
          <AuthLayout page="landing">
            <LandingPage onTryAsGuest={async () => {}} />
          </AuthLayout>,
        );
        html = html.replace('<div id="root"></div>', () => `<div id="root">${landing}</div>`);
      } else {
        // Anlatım sayfaları uygulamanın JavaScript'ini yüklemez
        html = html
          .replace(/<script type="module"[^>]*><\/script>/g, '')
          .replace(/<link rel="modulepreload"[^>]*>/g, '')
          .replace('<div id="root"></div>', () => `<div class="bg-cream dark:bg-slate-950">${guide(id, lang)}</div>`);
      }
      files[fileOf(PAGE_PATHS[id][lang])] = html;
    }
  }
  files['app.html'] = template.replace(
    SEO_BLOCK,
    () => `<title>IEU GPA · GNO Planlayıcı</title>\n    <meta name="robots" content="noindex" />`,
  );
  files['error/404.html'] = template
    .replace(SEO_BLOCK, () => `<title>Sayfa bulunamadı · Page not found · IEU GPA</title>\n    <meta name="robots" content="noindex" />`)
    .replace(/<script type="module"[^>]*><\/script>/g, '')
    .replace(/<link rel="modulepreload"[^>]*>/g, '')
    .replace('<div id="root"></div>', () => `<div class="bg-cream dark:bg-slate-950">${notFound()}</div>`);
  const urls = PAGES.flatMap((id) =>
    LANGS.map((lang) => {
      const links = LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE + PAGE_PATHS[id][l]}"/>`).join('');
      return `  <url><loc>${SITE + PAGE_PATHS[id][lang]}</loc>${links}</url>`;
    }),
  );
  files['sitemap.xml'] =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    `${urls.join('\n')}\n</urlset>\n`;
  return files;
}
