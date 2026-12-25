// Herkese açık sayfalar: hazır HTML, başlık/açıklama, robots.txt, sitemap.xml ve 404 sayfası.
import { expect, test } from '@playwright/test';

const PAGES: [string, RegExp, RegExp][] = [
  ['/', /IEU GPA · İEÜ GNO Hesaplama/, /İzmir Ekonomi GPA/],
  ['/gno-hesaplama', /İEÜ GNO Hesaplama/i, /AKTS ağırlıklı/],
  ['/final-hesaplama', /Finalden kaç/, /finalden kaç/i],
  ['/devamsizlik-hesaplama', /devamsızlık hesaplama/, /devamsızlık hakkını/],
  ['/sss', /Sık sorulan sorular/, /veriler nerede/],
  ['/en', /IUE GPA Calculator and Planner/, /IUE GPA/],
  ['/en/gpa-calculator', /IEU GPA Calculator/, /IUE GPA/],
  ['/en/final-grade-calculator', /Final grade calculator/, /final exam score/],
  ['/en/attendance-calculator', /IUE attendance calculator/, /absence allowance/],
  ['/en/faq', /Frequently asked questions/, /official IUE site/],
];

test('herkese açık sayfalar hazır HTML olarak gelir', async ({ page, request, viewport }) => {
  for (const [path, title, description] of PAGES) {
    // JavaScript'siz de içerik ve başlık sunucudan gelir
    const html = await (await request.get(path)).text();
    expect(html, path).toContain('<h1');
    expect(html, path).toContain(`<link rel="canonical" href="https://ieugpa.app${path}"`);
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect.soft(width, `${path}: yatay taşma`).toBeLessThanOrEqual(viewport!.width);
  }
});

test('"Hemen hesapla" misafir moduna götürür', async ({ page }) => {
  await page.goto('/gno-hesaplama');
  await page.getByRole('link', { name: 'Hemen hesapla' }).click();
  await expect(page.getByLabel('Fakülte / Yüksekokul').or(page.getByRole('button', { name: 'Lisans', exact: true })).first()).toBeVisible();
});

test('robots.txt, sitemap.xml ve noindex', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /api/');
  expect(robots).toContain('Sitemap: https://ieugpa.app/sitemap.xml');
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap.match(/<url>/g)).toHaveLength(PAGES.length);
  expect(sitemap).not.toContain('/profil');
  expect(await (await request.get('/donemler')).text()).toContain('content="noindex"');
});

test('olmayan sayfa 404 döner ve sitenin sayfası görünür', async ({ page, request }) => {
  const response = await page.goto('/olmayan-sayfa');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Sayfa bulunamadı' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Hemen hesapla' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  const api = await request.get('/api/olmayan');
  expect(api.status()).toBe(401);
  expect(api.headers()['content-type']).toContain('json');
});
