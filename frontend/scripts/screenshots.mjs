// Tanıtım sayfasının ekran görüntülerini (frontend/public/screens/*.jpg; İngilizceleri screens/en/) yeniden üretir.
//
// Yalnızca uydurma bir örnek hesap kullanır: her çalıştırmada `ornek-<zaman>@ornek.test` adresiyle yeni bir
// hesap açılır (.test hiçbir zaman gerçek bir adres değildir), "Deniz Yılmaz" adı ve sabit notlar girilir,
// görüntüler bu hesapla alınır. Tarayıcıda kayıtlı oturumlara ya da başka hesaplara dokunmaz.
//
// Gerekenler: yerelde çalışan uygulama ve Mailpit (`docker compose up --build`), Edge ya da Chrome.
// Çalıştırma (frontend/ içinde): npm run screenshots
//
// Ortam değişkenleri:
//   APP_URL             uygulama (varsayılan http://localhost:8080; yalnızca yerel adresler kabul edilir)
//   MAILPIT_URL         doğrulama kodunun okunacağı Mailpit (varsayılan http://localhost:8025)
//   SCREENSHOT_BROWSER  msedge | chrome (varsayılan msedge)
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const APP_URL = (process.env.APP_URL ?? 'http://localhost:8080').replace(/\/+$/, '');
const MAILPIT_URL = (process.env.MAILPIT_URL ?? 'http://localhost:8025').replace(/\/+$/, '');
const CHANNEL = process.env.SCREENSHOT_BROWSER ?? 'msedge';
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../public/screens');

// Örnek hesap yalnızca yerel bir kurulumda açılır; yayındaki siteye karşı çalışmaz.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
for (const url of [APP_URL, MAILPIT_URL]) {
  if (!LOCAL_HOSTS.has(new URL(url).hostname)) {
    console.error(`Yalnızca yerel adresler kullanılabilir: ${url}`);
    process.exit(1);
  }
}

const DEMO = {
  email: `ornek-${Date.now()}@ornek.test`,
  password: `ornek-sifre-${Math.random().toString(36).slice(2, 10)}1`,
  displayName: 'Deniz Yılmaz',
  department: 'ce',
  curriculum: '2020',
  startYear: 2023,
  /** Menüdeki hedef kartı ve selamlamadaki "gereken ortalama" için. */
  target: '3,30',
};
// 1–3. dönem notları sırayla bu listeden; 1 AKTS'lik dersler S; 4. dönem "Alıyorum"
const GRADES = ['AA', 'BA', 'BB', 'CB', 'BA', 'AA', 'BB', 'CC', 'BA'];

async function api(method, path, body, token) {
  const res = await fetch(`${APP_URL}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

async function verificationCode(email) {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    if (!res.ok) throw new Error(`Mailpit'e ulaşılamadı (${MAILPIT_URL}): ${res.status}`);
    const code = (await res.json()).messages?.[0]?.Subject?.match(/\d{6}/)?.[0];
    if (code) return code;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Doğrulama e-postası Mailpit\'e gelmedi');
}

/** Uydurma örnek hesabı açar ve planını doldurur; oturum token'ını döner. */
async function createDemoAccount() {
  await api('POST', '/auth/register', { email: DEMO.email, password: DEMO.password });
  const { token } = await api('POST', '/auth/verify', {
    email: DEMO.email,
    code: await verificationCode(DEMO.email),
    password: DEMO.password,
  });
  await api('PUT', '/auth/profile', { displayName: DEMO.displayName }, token);
  const plan = await api('PUT', '/plan', { department: DEMO.department, curriculum: DEMO.curriculum }, token);
  await api('PUT', '/plan/start-year', { startYear: DEMO.startYear }, token);
  let k = 0;
  for (const c of plan.courses.filter((c) => c.semester <= 3)) {
    const grade = c.ects <= 1 ? 'S' : GRADES[k++ % GRADES.length];
    await api('PUT', `/plan/courses/${c.id}`, { status: 'TAKEN', grade }, token);
  }
  for (const c of plan.courses.filter((c) => c.semester === 4)) {
    await api('PUT', `/plan/courses/${c.id}`, { status: 'IN_PROGRESS' }, token);
  }
  return token;
}

const VIEWS = [
  { file: 'genel-bakis.jpg', path: '/', theme: 'light', width: 1280, height: 800, scale: 1.5 },
  { file: 'genel-bakis-koyu.jpg', path: '/', theme: 'dark', width: 1280, height: 800, scale: 1.5 },
  { file: 'hedef-gno.jpg', path: '/hedef', theme: 'light', width: 1280, height: 800, scale: 1.5 },
  { file: 'mezuniyet.jpg', path: '/mezuniyet', theme: 'light', width: 1280, height: 800, scale: 1.5 },
  { file: 'mobil.jpg', path: '/', theme: 'light', width: 390, height: 844, scale: 2 },
];
// Her görüntü iki dilde: Türkçesi screens/, İngilizcesi screens/en/
const SHOTS = ['tr', 'en'].flatMap((lang) =>
  VIEWS.map((view) => ({ ...view, lang, file: lang === 'tr' ? view.file : `en/${view.file}` })),
);

const token = await createDemoAccount();
console.log(`Örnek hesap açıldı: ${DEMO.email}`);
mkdirSync(resolve(OUT, 'en'), { recursive: true });

const browser = await chromium.launch({ channel: CHANNEL });
try {
  for (const shot of SHOTS) {
    // Her görüntü boş bir tarayıcı bağlamında: yalnızca örnek hesabın oturumu ve seçilen tema
    const context = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      deviceScaleFactor: shot.scale,
      reducedMotion: 'reduce',
    });
    await context.addInitScript(
      ([t, e, theme, lang, target]) => {
        localStorage.setItem('ieu-gpa-token', t);
        localStorage.setItem('ieu-gpa-email', e);
        localStorage.setItem('ieu-gpa-theme', theme);
        localStorage.setItem('ieu-gpa-lang', lang);
        localStorage.setItem('ieu-gpa-target', target);
      },
      [token, DEMO.email, shot.theme, shot.lang, DEMO.target],
    );
    const page = await context.newPage();
    await page.goto(APP_URL + shot.path, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.waitForTimeout(400);
    await page.screenshot({ path: resolve(OUT, shot.file), type: 'jpeg', quality: 78 });
    await context.close();
    console.log(`✓ public/screens/${shot.file}`);
  }
} finally {
  await browser.close();
}
