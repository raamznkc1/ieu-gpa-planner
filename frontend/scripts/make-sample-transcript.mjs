// Testler için UYDURMA bir İEÜ OBS transkripti üretir (gerçek kişi bilgisi içermez).
// Düzen gerçek transkripti taklit eder: kimlik bloğu, dönem tabloları, DNO/GNO satırları, sayfa sonunda hazırlık notu.
//
//   npm run make:sample-transcript
//
// Çıktı: src/transcript/__fixtures__/ornek-transkript.pdf
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fontDir = resolve(root, 'node_modules/pdfjs-dist/standard_fonts');
const out = resolve(root, 'src/transcript/__fixtures__/ornek-transkript.pdf');

const POINTS = { AA: 4, BA: 3.5, BB: 3, CB: 2.5, CC: 2, DC: 1.5, DD: 1, FD: 0.5, FF: 0, NA: 0 };

// [kod, ad, AKTS, not ('' = alıyor), tekrar işareti ('' | 'sonra' | 'önce'), Y. Ders Kod]
// "sonra": "FF *" (sonra tekrar alındı), "önce": "* CC" (tekrar alınış)
const TERMS = [
  {
    title: '2023 - 2024 Akademik Yılı Güz Dönemi',
    page: 1,
    courses: [
      ['ENG 101', 'İngilizce de Akademik Beceriler I', 3, 'BB'],
      ['FENG 101', 'Mühendislik Kültürünün Temelleri', 4, 'BA'],
      ['GER 101', 'Almanca I', 3, 'AA'],
      ['IUE 100', 'Oryantasyon ve Kariyer Planlama', 2, 'AA'],
      ['MATH 153', 'Genel Matematik I', 6, 'CB'],
      ['PHYS 100', 'Genel Fizik I', 6, 'BB'],
      ['SE 115', 'Programlamaya Giriş I', 6, 'FF', 'sonra'],
    ],
  },
  {
    title: '2023 - 2024 Akademik Yılı Bahar Dönemi',
    page: 1,
    courses: [
      ['ENG 102', "İngilizce'de Akademik Beceriler II", 4, 'BA'],
      ['FENG 102', 'Mühendisliğe Giriş', 4, 'CC'],
      ['GER 102', 'Almanca II', 4, 'BA'],
      ['MATH 154', 'Genel Matematik II', 6, 'BB'],
      ['PHYS 102', 'Genel Fizik II', 6, 'CB'],
      ['SE 116', 'Programlamaya Giriş II', 6, 'BB'],
      ['TURK 100', 'Türk Dili', 4, 'AA'],
    ],
  },
  {
    title: '2023 - 2024 Akademik Yılı Yaz Dönemi',
    page: 1,
    courses: [['SE 115', 'Programlamaya Giriş I', 6, 'CC', 'önce']],
  },
  {
    title: '2024 - 2025 Akademik Yılı Güz Dönemi',
    page: 2,
    courses: [
      ['CE 215', 'Bilgisayar Bilimleri için Ayrık Matematik', 6, 'BB'],
      ['CE 221', 'Veri Yapıları ve Algoritmalar I', 7, 'BA'],
      ['EEE 215', 'Blgsyr. Müh. için Elktrk. Devre & Elektroniğe Giriş', 7, 'CC'],
      ['GEEC 201', 'İşletmeye Giriş', 4, 'AA'],
      ['GER 201', 'Almanca III', 4, 'BB'],
      ['MATH 240', 'Mühendisler için Olasılık', 6, 'AA'],
    ],
  },
  {
    title: '2024 - 2025 Akademik Yılı Bahar Dönemi',
    page: 2,
    courses: [
      ['CE 223', 'Veri Tabanı Sistemleri', 7, 'BB'],
      ['CE 345', 'Makine Öğrenmesine Giriş', 5, 'BA'],
      ['GER 202', 'Almanca IV', 4, 'AA'],
      ['MATH 207', 'Diferansiyel Denklemlere Giriş I', 5, 'DC'],
      ['PSYC 110', 'Psikolojiye Giriş', 5, 'BB'],
      ['SE 216', 'Programlamada Temel Konular', 6, 'CB', '', 'CE 216'],
    ],
  },
  {
    title: '2025 - 2026 Akademik Yılı Güz Dönemi',
    page: 2,
    courses: [
      ['CE 315', 'Otomata Kuramı ve Biçimsel Diller', 7, ''],
      ['CE 323', 'İşletim Sistemi Kavramları', 7, ''],
      ['EEE 242', 'Sayısal Tasarım', 5, ''],
      ['HIST 100', 'Atatürk İlkeleri ve İnkılap Tarihi', 4, ''],
      ['SE 302', 'Yazılım Mühendisliğinin İlkeleri', 5, ''],
    ],
  },
];

const fmt = (n, digits) => n.toFixed(digits).replace('.', ',');
const num = (n) => (Number.isInteger(n) ? String(n) : fmt(n, 1));

// GNO: AKTS ağırlıklı, her dersin yalnızca son alınışı
const latest = new Map();
for (const term of TERMS) {
  const termCourses = term.courses.filter(([, , , g]) => g in POINTS);
  const ects = termCourses.reduce((s, c) => s + c[2], 0);
  const points = termCourses.reduce((s, c) => s + c[2] * POINTS[c[3]], 0);
  term.dno = ects ? points / ects : 0;
  term.ects = term.courses.reduce((s, c) => s + c[2], 0);
  term.points = points;
  for (const c of termCourses) latest.set(c[0], c);
  const all = [...latest.values()];
  const totalEcts = all.reduce((s, c) => s + c[2], 0);
  const totalPoints = all.reduce((s, c) => s + c[2] * POINTS[c[3]], 0);
  term.gno = totalPoints / totalEcts;
  term.totalEcts = totalEcts;
  term.totalPoints = totalPoints;
}

const doc = await PDFDocument.create();
doc.registerFontkit(fontkit);
doc.setTitle('Transkript (uydurma örnek)');
const font = await doc.embedFont(readFileSync(resolve(fontDir, 'LiberationSans-Regular.ttf')), { subset: true });
const bold = await doc.embedFont(readFileSync(resolve(fontDir, 'LiberationSans-Bold.ttf')), { subset: true });

const COL = { code: 42, name: 92, repl: 330, ects: 392, grade: 428, credit: 488, puan: 520 };
const LEFT = 38;
const RIGHT = 558;
const ROW = 13;

function header(page, pageNo) {
  const t = (s, x, y, f = font, size = 8) => page.drawText(s, { x, y, size, font: f });
  t('İZMİR EKONOMİ ÜNİVERSİTESİ', 220, 790, bold, 12);
  t('TRANSKRİPT', 270, 775, font, 9);
  const left = [
    ['Adı', ': DENEME'],
    ['Soyadı', ': ÖĞRENCİ'],
    ['Öğrenci No', ': 00000000000'],
    ['T.C. Kimlik No', ': 00000000000'],
    ['Kayıt Tarihi', ': 01.09.2022'],
    ['Eğitim Dili', ': İngilizce'],
    ['Sınıfı', ': 3'],
  ];
  left.forEach(([k, v], i) => {
    t(k, LEFT, 750 - i * 12, bold);
    t(v, 120, 750 - i * 12);
  });
  t('Fakülte/Yüksekokul', 300, 750, bold);
  t(': Mühendislik Fakültesi', 380, 750);
  t('Program', 300, 738, bold);
  t(': Bilgisayar Mühendisliği', 380, 738);
  t('Basım Tarihi - Sayı', 300, 666, bold);
  t(': -', 380, 666);
  t('Transkript Açıklamalarına; https://example.invalid/aciklamalar.pdf adresinden ulaşabilirsiniz', LEFT, 60, font, 7);
  t(String(pageNo), 295, 40, font, 8);
}

function table(page, term, top) {
  const t = (s, x, y, f = font) => page.drawText(s, { x, y, size: 8, font: f });
  const line = (y) =>
    page.drawLine({ start: { x: LEFT, y }, end: { x: RIGHT, y }, thickness: 0.5, color: rgb(0.3, 0.3, 0.3) });
  let y = top;
  line(y + 10);
  t(term.title, 230, y);
  y -= ROW;
  t('Kodu', COL.code, y);
  t('Dersin Adı', COL.name, y);
  t('Y. Ders Kod', COL.repl, y);
  t('AKTS', COL.ects, y);
  t('Başarı Notu', COL.grade, y);
  t('Kredisi', COL.credit, y);
  t('Puan', COL.puan + 4, y);
  for (const [code, name, ects, grade, mark = '', repl = ''] of term.courses) {
    y -= ROW;
    line(y + 9);
    t(code, COL.code, y);
    t(name, COL.name, y);
    if (repl) t(repl, COL.repl, y);
    t(String(ects), COL.ects + 6, y);
    if (grade) {
      if (mark === 'önce') t('*', COL.grade + 6, y + 2);
      t(grade, COL.grade + 14, y);
      if (mark === 'sonra') t('*', COL.grade + 30, y + 2);
      t(num(ects * POINTS[grade]), COL.puan + 6, y);
    }
    t(String(Math.max(1, Math.round(ects / 2))), COL.credit + 10, y);
  }
  y -= ROW;
  line(y + 9);
  t('DNO', COL.code, y);
  t(fmt(term.dno, 2), COL.name, y);
  t('Toplam', 345, y);
  t(String(term.ects), COL.ects + 6, y, bold);
  t(num(term.points), COL.puan + 6, y);
  y -= ROW + 4;
  t('GNO', COL.code, y);
  t(fmt(term.gno, 2), COL.name, y);
  t('Genel Toplam', 325, y);
  t(String(term.totalEcts), COL.ects + 6, y, bold);
  t(num(term.totalPoints), COL.puan + 6, y);
  line(y - 5);
  return y - 30;
}

for (const pageNo of [1, 2]) {
  const page = doc.addPage([595, 842]);
  header(page, pageNo);
  let y = 640;
  for (const term of TERMS.filter((tm) => tm.page === pageNo)) y = table(page, term, y);
  if (pageNo === 2) {
    const t = (s, yy, f = font) => page.drawText(s, { x: LEFT, y: yy, size: 8, font: f });
    t('İngilizce Hazırlık Dönemi: 2022 - 2023 Akademik Yılı Güz Dönemi, 2022 - 2023 Akademik', y - 10, bold);
    t('Yılı Bahar Dönemi', y - 20);
    t('İngilizce Hazırlık Notu: 75,0', y - 30, bold);
    t('İngilizce Hazırlık Durumu: Başarılı', y - 40, bold);
  }
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, await doc.save({ useObjectStreams: false }));
const last = TERMS.at(-1);
console.log(`yazıldı: ${out}\nGNO: ${fmt(last.gno, 2)} (${last.totalEcts} AKTS)`);
