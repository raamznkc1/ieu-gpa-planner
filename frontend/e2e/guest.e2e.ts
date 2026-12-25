// Misafir akışı: bölüm seç, menüdeki her sayfayı açık ve koyu temada gez, ekran görüntüsü al.
// Yeni bir sayfa eklenince PAGES listesine de eklenmeli.
// İkinci akış 4 dönemlik (ön lisans) planı dener.
import { readFileSync } from 'node:fs';
import { expect, test, type Page, type TestInfo } from '@playwright/test';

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
  'Ayarlar',
];

/** Konsol hatalarını izler; sayfa denetimi ve menü gezintisi yardımcılarını döndürür. */
function helpers(page: Page, viewport: { width: number }, testInfo: TestInfo) {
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
      expect.soft(width, `${name} (${theme}): yatay taşma`).toBeLessThanOrEqual(viewport.width);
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

  return { phone, check, open };
}

/** Misafir olarak girer, programı seçer, turu atlar ve elle not girişine geçer. */
async function startAsGuest(page: Page, level: string, faculty: string, program: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Kayıt olmadan dene' }).click();
  await page.getByRole('button', { name: level, exact: true }).click();
  await page.getByLabel('Fakülte / Yüksekokul').selectOption(faculty);
  await page.getByRole('button', { name: /Program seç/ }).click();
  if (level === 'Ön lisans') {
    const unpublished = page.getByRole('option', { name: /^Elektrik · yakında.*henüz resmi sitede yayımlanmadı/ });
    await expect(unpublished).toHaveAttribute('aria-disabled', 'true');
  }
  await page.getByRole('option', { name: program, exact: true }).click();
  await page.getByRole('button', { name: 'Planımı oluştur' }).click();
  // Bölüm ilk kez seçilince tur kendiliğinden açılır
  await page.getByRole('button', { name: 'Atla' }).click();
  await expect(page.locator('.driver-popover')).toBeHidden();
  await page.getByRole('button', { name: /Notlarımı elle gireceğim/ }).click();
}

test('misafir bütün sayfaları gezer', async ({ page, viewport }, testInfo) => {
  const { phone, check, open } = helpers(page, viewport!, testInfo);

  await test.step('misafir girişi ve bölüm seçimi', () =>
    startAsGuest(page, 'Lisans', 'Mühendislik ve Bilgisayar Bilimleri Fakültesi', 'Yazılım Mühendisliği'));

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

test('misafir ön lisans planı açar', async ({ page, viewport }, testInfo) => {
  const { check, open } = helpers(page, viewport!, testInfo);
  await test.step('ön lisans programı seçimi', () =>
    startAsGuest(page, 'Ön lisans', 'Meslek Yüksekokulu', 'Bilgisayar Programcılığı'));

  await test.step('Dönemlerim: 4 dönem', async () => {
    expect(await open('Dönemlerim')).toBe(true);
    await expect(page.getByRole('region', { name: /^\d+\. Dönem$/ })).toHaveCount(4);
    await page.getByLabel(/ durumu$/).first().selectOption('TAKEN');
    await page.getByLabel(/ notu$/).first().selectOption('AA');
    // 4. dönemdeki 30 AKTS'lik işletmede mesleki eğitim
    await expect(page.getByText('Bu ders S/U ile notlanıyorsa menüden değiştirebilirsin.')).toBeVisible();
    await check('önlisans Dönemlerim');
  });

  await test.step('Hedef GNO', async () => {
    expect(await open('Hedef GNO')).toBe(true);
    await expect(page.getByRole('region', { name: 'Mezuniyete kadar' })).toBeVisible();
    await check('önlisans Hedef GNO');
  });

  await test.step('Not Simülasyonu', async () => {
    expect(await open('Not Simülasyonu')).toBe(true);
    await expect(page.getByRole('region', { name: '4. dönem' })).toBeVisible();
    await expect(page.getByRole('region', { name: '5. dönem' })).toHaveCount(0);
    await check('önlisans Not Simülasyonu');
  });

  await test.step('Mezuniyet Takibi: 120 AKTS', async () => {
    expect(await open('Mezuniyet Takibi')).toBe(true);
    await expect(page.getByRole('img', { name: /\/ 120 AKTS tamamlandı/ })).toBeVisible();
    await check('önlisans Mezuniyet Takibi');
  });
});

test('misafir hızlı komutla devamsızlık ve hedef kaydeder', async ({ page, viewport }, testInfo) => {
  const { phone, check, open } = helpers(page, viewport!, testInfo);
  await test.step('mühendislik programı seçimi', () =>
    startAsGuest(page, 'Lisans', 'Mühendislik ve Bilgisayar Bilimleri Fakültesi', 'Bilgisayar Mühendisliği'));

  /** Komut çubuğunu açar (telefonda yüzen düğme), komutu yazar, önizlemeyi görüp Enter ile kaydeder. */
  async function command(text: string, preview: RegExp) {
    if (phone) await page.getByRole('button', { name: 'Hızlı komut' }).click();
    else await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Ara' });
    await dialog.getByRole('combobox').fill(text);
    await expect(dialog.getByRole('option', { name: preview })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('status').filter({ hasText: 'Kaydedildi' })).toBeVisible();
  }

  await test.step('ce323 gitmedim: ders durumu ve haftalık saat çubukta sorulur', async () => {
    if (phone) await page.getByRole('button', { name: 'Hızlı komut' }).click();
    else await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Ara' });
    await dialog.getByRole('combobox').fill('ce323 gitmedim');
    await dialog.getByRole('button', { name: 'Evet' }).click();
    const form = dialog.getByRole('form', { name: 'CE 323 haftada kaç saat?' });
    await expect(form.getByLabel('Teorik')).toHaveValue('3');
    await form.getByRole('button', { name: 'Kaydet' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('status').filter({ hasText: 'Kaydedildi' })).toContainText('1 saat devamsızlık');
    expect(await open('Devamsızlık')).toBe(true);
    await check('hızlı komut Devamsızlık');
  });

  await test.step('hedef 3.5', async () => {
    await command('hedef 3.5', /Hedef GNO: 3,50/);
    expect(await open('Hedef GNO')).toBe(true);
    await expect(page.locator('[data-tour="target-input"]').getByRole('textbox').first()).toHaveValue(/3[,.]50?/);
  });
});

test('misafir not hesaplayıcıda birden çok quiz girer', async ({ page, viewport }, testInfo) => {
  const { check, open } = helpers(page, viewport!, testInfo);
  await startAsGuest(page, 'Lisans', 'Mühendislik ve Bilgisayar Bilimleri Fakültesi', 'Yazılım Mühendisliği');
  expect(await open('Dönemlerim')).toBe(true);
  await page.getByLabel(/ durumu$/).first().selectOption('IN_PROGRESS');
  expect(await open('Not Hesaplayıcı')).toBe(true);

  await page.getByRole('button', { name: 'Vize %30 + Quiz %10 + Ödev %10 + Final %50' }).click();
  await expect(page.getByRole('listitem', { name: 'Vize', exact: true }).getByText(/Birden fazla/)).toHaveCount(0);
  const quiz = page.getByRole('listitem', { name: 'Quiz', exact: true });
  await quiz.getByRole('button', { name: 'Birden fazla quiz var mı? Evet' }).click();
  await quiz.getByLabel('Kaç tane?').selectOption('20');
  await quiz.getByRole('textbox', { name: 'Quiz 1', exact: true }).fill('60');
  await quiz.getByRole('textbox', { name: 'Quiz 20', exact: true }).fill('85');
  await expect(quiz.getByText('Quiz ortalaman: 72,5 (bu, notunun %10’u)')).toBeVisible();
  await quiz.getByRole('radio', { name: 'En düşük 1 tanesi sayılmaz' }).check();
  await expect(quiz.getByText(/Quiz ortalaman: 85 /)).toBeVisible();

  await expect(page.getByRole('radio', { name: 'Hocanın sınırları' })).toHaveCount(0);
  await expect(page.getByText('Hocan harf sınırlarını açıkladıysa buradaki sayıları değiştir.')).toBeVisible();
  await check('Not Hesaplayıcı çoklu quiz');
});

/** Sahte posta sunucusuna düşen son doğrulama kodu (bkz. mail-sink.mjs). */
async function emailedCode(page: Page, email: string) {
  let code = '';
  await expect
    .poll(async () => {
      const mails: { raw: string }[] = await (await page.request.get(`http://localhost:2580/?to=${email}`)).json();
      code = /kodun[:_ ]+(\d{6})/.exec(mails.at(-1)?.raw ?? '')?.[1] ?? '';
      return code;
    })
    .not.toBe('');
  return code;
}

test('kayıtlı kullanıcı verilerini indirir ve hesabını siler', async ({ page, viewport }, testInfo) => {
  const { check } = helpers(page, viewport!, testInfo);
  const email = `sil-${testInfo.project.name}-${Date.now()}@std.ieu.edu.tr`;
  const password = 'E2e-deneme-sifresi-42';

  await test.step('kayıt ve e-posta doğrulama', async () => {
    await page.goto('/kayit');
    await page.getByLabel('E-posta').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Hesap oluştur' }).click();
    await page.getByLabel('Doğrulama kodu').fill(await emailedCode(page, email));
    await page.getByRole('button', { name: 'Doğrula ve giriş yap' }).click();
    await expect.poll(() => page.evaluate(() => Object.values(localStorage).join())).toContain(email);
  });

  await test.step('verileri indirme', async () => {
    await page.goto('/profil');
    await check('kayıtlı Profil');
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Verilerimi indir' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^ieugpa-verilerim-\d{4}-\d{2}-\d{2}\.json$/);
    const data = JSON.parse(readFileSync(await file.path(), 'utf8'));
    expect(data.hesap.eposta).toBe(email);
  });

  await test.step('hesabı silme', async () => {
    const zone = page.getByRole('region', { name: 'Tehlikeli bölge' });
    await zone.getByRole('button', { name: 'Hesabımı sil' }).click();
    const erase = zone.getByRole('button', { name: 'Hesabımı kalıcı olarak sil' });
    await zone.getByLabel('Şifren', { exact: true }).fill(password);
    await expect(erase).toBeDisabled();
    await zone.getByLabel('Onaylamak için SİL yaz').fill('SİL');
    await check('hesap silme onayı');
    await erase.click();
    await expect(page.getByRole('button', { name: 'Kayıt olmadan dene' })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');
  });
});

// Sunucu bir IP'den saatte en fazla 10 misafir açar ve bu paket (telefon + masaüstü) 10 tane açar:
// yeni bir akış ayrı misafir testi eklemeden mevcut birine bağlanmalı.
test('misafir verilerini hemen siler', async ({ page }) => {
  // Anlatım sayfasındaki "Hemen hesapla" da misafir moduna götürür
  await page.goto('/gno-hesaplama');
  await page.getByRole('link', { name: 'Hemen hesapla' }).click();
  await expect(page.getByRole('button', { name: 'Lisans', exact: true })).toBeVisible();
  await page.goto('/profil');
  await page.getByRole('button', { name: 'Misafir verilerimi şimdi sil' }).click();
  await page.getByRole('button', { name: 'Evet, sil' }).click();
  await expect(page.getByRole('button', { name: 'Kayıt olmadan dene' })).toBeVisible();
});
