// Uygulama simgelerini (public/icons/*.png) public/favicon.svg ile aynı tasarımdan üretir.
// Lacivert zemin, turuncu kep. Çalıştırma (frontend/ içinde): npm run make:icons
// Bilgisayardaki Edge'i kullanır (Chrome için SCREENSHOT_BROWSER=chrome).
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../public/icons');
const NAVY = '#0f172a';
const ORANGE = '#fb923c';
// icons.tsx'teki "cap" simgesi (24×24 ızgara)
const CAP = ['m2 9 10-5 10 5-10 5L2 9Z', 'M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5', 'M22 9v5'];

/**
 * @param rounded köşeler yuvarlak ve saydam ("any" simgesi); değilse zemin tam kare (maskable / Apple)
 * @param inset kepin kenarlardan boşluğu (simge boyunun oranı); maskable simgede güvenli alan için büyük
 */
function svg({ rounded, inset }) {
  const capSize = 1 - 2 * inset;
  const scale = (512 * capSize) / 24;
  const offset = 512 * inset;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="${NAVY}"/>
  <g transform="translate(${offset} ${offset + scale}) scale(${scale})" fill="none" stroke="${ORANGE}"
     stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    ${CAP.map((d) => `<path d="${d}"/>`).join('\n    ')}
  </g>
</svg>`;
}

const ICONS = [
  { file: 'icon-192.png', size: 192, rounded: true, inset: 0.125 },
  { file: 'icon-512.png', size: 512, rounded: true, inset: 0.125 },
  // Android simgeyi daire/damla gibi keser: kep ortadaki %80'lik güvenli alanın içinde kalmalı
  { file: 'icon-maskable-512.png', size: 512, rounded: false, inset: 0.22 },
  // iOS köşeleri kendisi yuvarlar; saydamlık siyah görünür
  { file: 'apple-touch-icon.png', size: 180, rounded: false, inset: 0.16 },
];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: process.env.SCREENSHOT_BROWSER ?? 'msedge' });
try {
  for (const icon of ICONS) {
    const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size } });
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}svg{display:block;width:100vw;height:100vh}</style>${svg(icon)}`,
    );
    await page.screenshot({ path: resolve(OUT, icon.file), omitBackground: true });
    await page.close();
    console.log(`✓ public/icons/${icon.file}`);
  }
} finally {
  await browser.close();
}
