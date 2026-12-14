// Misafir akışı: bölüm seç, menüdeki her sayfayı açık ve koyu temada gez, ekran görüntüsü al.
// Yeni bir sayfa eklenince PAGES listesine de eklenmeli.
import { expect, test, type Page } from '@playwright/test';

/** Menüdeki adıyla sayfalar; menüde olmayan atlanır. */
const PAGES = [
  'Genel Bakış',
  'Dönemlerim',
  'Hedef GNO',
  'Mezuniyet Takibi',
  'Not Simülasyonu',
  'Devamsızlık',
  'Not Hesaplayıcı',
  'Sınav Takvimi',
  'Transkript Yükle',
  'Ayarlar',
];

test('misafir bütün sayfaları gezer', async ({ page, viewport }, testInfo) => {
  const phone = testInfo.project.name === 'telefon';
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(`${new URL(page.url()).pathname}: ${m.text()}`));
  // Konsol iletisi adresi söylemez: başarısız istekleri ayrıca yaz
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${new URL(r.url()).pathname}`));
  page.on('pageerror', (e) => errors.push(`${new URL(page.url()).pathname}: ${e.message}`));

  /** Başlık ve menü görünür, yatay taşma ve konsol hatası yok; iki temada da görüntü alınır. */
  async function check(name: string) {
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await page.waitForLoadState('networkidle');
    if (phone) await expect(page.getByRole('button', { name: 'Menüyü aç' })).toBeVisible();
    else await expect(page.getByRole('navigation', { name: 'Ana menü' })).toBeVisible();
    for (const [theme, button] of [['acik', 'Açık mod'], ['koyu', 'Koyu mod']]) {
      await page.getByRole('button', { name: button }).click();
      // Telefonda taşma görünüm alanını da genişletir: innerWidth değil, ayarlanan genişlikle karşılaştır
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect.soft(width, `${name} (${theme}): yatay taşma`).toBeLessThanOrEqual(viewport!.width);
      await page.screenshot({
        path: `e2e-screens/${testInfo.project.name}-${theme}-${name.replaceAll(' ', '-')}.png`,
        fullPage: true,
        animations: 'disabled',
      });
    }
    expect.soft(errors.splice(0), `${name}: konsol hataları`).toEqual([]);
  }

  /** Menüden sayfaya geçer (telefonda çekmeceyi açarak); menüde yoksa false. */
  async function open(name: string) {
    if (phone) await page.getByRole('button', { name: 'Menüyü aç' }).click();
    const root = phone ? page.getByRole('dialog', { name: 'Menü' }) : page.locator('aside[data-tour-root="sidebar"]');
    await expect(root).toBeVisible();
    const link = root.getByRole('link', { name, exact: true });
    if ((await link.count()) === 0) {
      if (phone) await root.getByRole('button', { name: 'Menüyü kapat' }).click();
      return false;
    }
    await link.click();
    if (phone) await expect(root).toBeHidden();
    return true;
  }

  await test.step('misafir girişi ve bölüm seçimi', async () => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Kayıt olmadan dene' }).click();
    await page.getByRole('button', { name: 'Lisans', exact: true }).click();
    await page.getByLabel('Fakülte / Yüksekokul').selectOption('Mühendislik ve Bilgisayar Bilimleri Fakültesi');
    await page.getByRole('button', { name: /Program seç/ }).click();
    await page.getByRole('option', { name: 'Yazılım Mühendisliği' }).click();
    await page.getByRole('button', { name: 'Planımı oluştur' }).click();
    // Bölüm ilk kez seçilince tur kendiliğinden açılır
    await page.getByRole('button', { name: 'Atla' }).click();
    await expect(page.locator('.driver-popover')).toBeHidden();
    await page.getByRole('button', { name: /Notlarımı elle gireceğim/ }).click();
  });

  if (phone) {
    await test.step('menü çekmecesi açılıp kapanır', async () => {
      const drawer = page.getByRole('dialog', { name: 'Menü' });
      await page.getByRole('button', { name: 'Menüyü aç' }).click();
      await expect(drawer).toBeVisible();
      await expect(drawer.getByRole('navigation', { name: 'Ana menü' })).toBeVisible();
      await drawer.getByRole('button', { name: 'Menüyü kapat' }).click();
      await expect(drawer).toBeHidden();
    });
  }

  for (const name of PAGES) {
    await test.step(name, async () => {
      if (!(await open(name))) return;
      if (name === 'Dönemlerim') {
        await page.getByLabel(/ durumu$/).first().selectOption('TAKEN');
        const grade = page.getByLabel(/ notu$/).first();
        await grade.selectOption('AA');
        await expect(grade).toHaveValue('AA');
      }
      await check(name);
    });
  }
});
