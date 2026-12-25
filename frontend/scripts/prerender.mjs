// `vite build` sonrası: dist/index.html şablonundan hazır HTML sayfaları ve sitemap.xml üretir.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { createServer } from 'vite';

const dist = resolve(import.meta.dirname, '../dist');
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { prerender } = await server.ssrLoadModule('/src/site/prerender.tsx');
  const template = await readFile(resolve(dist, 'index.html'), 'utf8');
  const files = prerender(template);
  // Uygulama sayfaları giriş yapılmış parçayı baştan ister; hizmet çalışanı da buradan görüp önbelleğe alır
  const chunks = (await readdir(resolve(dist, 'assets'))).filter((f) => /^SignedIn-.*\.js$/.test(f));
  if (!chunks.length) throw new Error('SignedIn parçası bulunamadı');
  const preload = chunks.map((f) => `<link rel="modulepreload" crossorigin href="/assets/${f}">`).join('');
  files['app.html'] = files['app.html'].replace('</head>', () => `${preload}</head>`);
  for (const [file, content] of Object.entries(files)) {
    await mkdir(dirname(resolve(dist, file)), { recursive: true });
    await writeFile(resolve(dist, file), content);
  }
} finally {
  await server.close();
}
