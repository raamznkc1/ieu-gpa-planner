/**
 * PDF'teki metni, konumlarıyla birlikte satırlara ayırır. PDF yalnızca tarayıcıda (pdf.js) okunur;
 * hiçbir yere gönderilmez ve saklanmaz.
 */

export interface LineItem {
  x: number;
  width: number;
  str: string;
}

export interface Line {
  page: number;
  /** Sayfadaki dikey konum (büyük = yukarıda). */
  y: number;
  /** Soldan sağa sıralı parçalar. */
  items: LineItem[];
}

interface RawItem extends LineItem {
  y: number;
}

/** Aynı satır sayılacak en büyük dikey fark (OBS transkriptinde not hücresi ~1 pt aşağıda durur). */
const ROW_TOLERANCE = 3;

/** Bir sayfanın metin parçalarını satırlara gruplar (yukarıdan aşağıya). */
export function groupIntoLines(page: number, raw: RawItem[]): Line[] {
  const items = raw.filter((i) => i.str.trim() !== '').sort((a, b) => b.y - a.y);
  const lines: (Line & { ySum: number; n: number })[] = [];
  for (const it of items) {
    const line = lines.find((l) => Math.abs(l.y - it.y) <= ROW_TOLERANCE);
    const item = { x: it.x, width: it.width, str: it.str.trim() };
    if (line) {
      line.items.push(item);
      line.ySum += it.y;
      line.n++;
      line.y = line.ySum / line.n;
    } else {
      lines.push({ page, y: it.y, items: [item], ySum: it.y, n: 1 });
    }
  }
  return lines
    .sort((a, b) => b.y - a.y)
    .map(({ page: p, y, items: its }) => ({
      page: p,
      y,
      // Kalın yazı için üst üste basılmış aynı parçaları tekilleştir
      items: its
        .sort((a, b) => a.x - b.x)
        .filter((i, k, arr) => k === 0 || !(Math.abs(arr[k - 1].x - i.x) < 0.5 && arr[k - 1].str === i.str)),
    }));
}

/** pdf.js modülünün kullandığımız kısmı (testte Node sürümü verilir). */
export interface PdfJs {
  getDocument(src: { data: Uint8Array; isEvalSupported?: boolean; disableFontFace?: boolean }): {
    promise: Promise<{
      numPages: number;
      getPage(n: number): Promise<{
        getTextContent(): Promise<{ items: unknown[] }>;
      }>;
    }>;
    destroy(): Promise<void>;
  };
}

/** Bütün sayfaların satırları. PDF değilse ya da okunamazsa hata fırlatır. */
export async function extractLines(data: Uint8Array, pdfjs: PdfJs): Promise<Line[]> {
  const task = pdfjs.getDocument({ data, isEvalSupported: false, disableFontFace: true });
  try {
    const doc = await task.promise;
    const lines: Line[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const content = await (await doc.getPage(p)).getTextContent();
      const raw: RawItem[] = [];
      for (const item of content.items) {
        const it = item as { str?: string; transform?: number[]; width?: number };
        if (typeof it.str !== 'string' || !it.transform) continue;
        raw.push({ x: it.transform[4], y: it.transform[5], width: it.width ?? 0, str: it.str });
      }
      lines.push(...groupIntoLines(p, raw));
    }
    return lines;
  } finally {
    await task.destroy();
  }
}

/** Tarayıcıda pdf.js'i yalnızca gerektiğinde yükler (ana pakete girmez). */
export async function loadBrowserPdfJs(): Promise<PdfJs> {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs as unknown as PdfJs;
}
