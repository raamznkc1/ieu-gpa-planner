#!/usr/bin/env node
// İzmir Ekonomi Üniversitesi bölüm öğretim programlarını (müfredatlarını) resmi ECTS
// sayfalarından (https://ects.ieu.edu.tr) çeker ve her bölüm için
// src/main/resources/curriculum/<bölüm>.json dosyasını yazar.
//
// Kullanım (proje kökünden, Node 18+):
//   node scripts/fetch-curriculum.mjs          # tüm bölümler
//   node scripts/fetch-curriculum.mjs ce se    # yalnızca seçilen bölümler
//
// Uygulama bu JSON dosyalarını açılışta veritabanına yükler; çalışırken siteye gitmez.

import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import https from 'node:https';
import { dirname, join } from 'node:path';
import { rootCertificates } from 'node:tls';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = 'https://ects.ieu.edu.tr/new/';
const OUT_DIR = join(HERE, '..', 'src', 'main', 'resources', 'curriculum');
const DELAY_MS = 1000; // siteyi yormamak için istekler arası bekleme

// ects.ieu.edu.tr sertifika zincirindeki ara sertifikayı (GoDaddy G2) göndermiyor; bu yüzden
// doğrulama kapatılmadan, bu ara sertifika standart kök sertifikalara eklenerek bağlanılır.
// Kaynak: https://certs.godaddy.com/repository/gdig2.crt
const CA = [...rootCertificates, readFileSync(join(HERE, 'godaddy-g2-intermediate.pem'), 'utf8')];

/** Bölümler: key = JSON dosya adı ve API'deki kısa ad, section = sitedeki bölüm adresi. */
const DEPARTMENTS = [
    { key: 'ce', section: 'ce.cs.ieu.edu.tr', name: 'Bilgisayar Mühendisliği', nameEn: 'Computer Engineering' },
    { key: 'se', section: 'se.cs.ieu.edu.tr', name: 'Yazılım Mühendisliği', nameEn: 'Software Engineering' },
    { key: 'ie', section: 'is.cs.ieu.edu.tr', name: 'Endüstri Mühendisliği', nameEn: 'Industrial Engineering' },
    { key: 'eee', section: 'ete.cs.ieu.edu.tr', name: 'Elektrik-Elektronik Mühendisliği', nameEn: 'Electrical and Electronics Engineering' },
    { key: 'fe', section: 'dfe.ieu.edu.tr', name: 'Gıda Mühendisliği', nameEn: 'Food Engineering' },
    { key: 'cive', section: 'cie.ieu.edu.tr', name: 'İnşaat Mühendisliği', nameEn: 'Civil Engineering' },
    { key: 'me', section: 'me.ieu.edu.tr', name: 'Makine Mühendisliği', nameEn: 'Mechanical Engineering' },
    { key: 'gbe', section: 'gbe.ieu.edu.tr', name: 'Genetik ve Biyomühendislik', nameEn: 'Genetics and Bioengineering' },
    { key: 'bme', section: 'biomed.ieu.edu.tr', name: 'Biyomedikal Mühendisliği', nameEn: 'Biomedical Engineering' },
    { key: 'mce', section: 'mce.ieu.edu.tr', name: 'Mekatronik Mühendisliği', nameEn: 'Mechatronics Engineering' },
    { key: 'ae', section: 'ae.ieu.edu.tr', name: 'Havacılık ve Uzay Mühendisliği', nameEn: 'Aerospace Engineering' },
];

/** Her bölümün iki öğretim programı: 2025 ve sonrası girişliler, 2025 öncesi (2020–2024) girişliler. */
const CURRICULA = [
    { id: '2025', label: '2025 ve sonrası', firstYear: 2025, lastYear: null, sid: 'curr' },
    { id: '2020', label: '2025 öncesi (2020–2024)', firstYear: 2020, lastYear: 2024, sid: 'curr_before_2025' },
];

const COURSE_CODE = /^[A-Z]{2,6} \d{3,4}[A-Z]?$/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function get(url) {
    return new Promise((resolve, reject) => {
        const req = https.get(url, { ca: CA, headers: { 'User-Agent': 'ieu-gpa-planner curriculum fetcher' } }, (res) => {
            if (res.statusCode !== 200) {
                res.resume();
                reject(new Error(`${url} → HTTP ${res.statusCode}`));
                return;
            }
            res.setEncoding('utf8');
            let body = '';
            res.on('data', (chunk) => (body += chunk));
            res.on('end', () => resolve(body));
        });
        req.setTimeout(30000, () => req.destroy(new Error(`${url} → zaman aşımı`)));
        req.on('error', (err) => reject(new Error(`${url} → ${err.code ?? err.message}`)));
    });
}

async function fetchPage(url) {
    const html = await get(url);
    await sleep(DELAY_MS);
    return html;
}

function decode(s) {
    return s
        .replace(/&nbsp;/g, ' ')
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

const cellText = (html) => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

/**
 * Sayfadaki tabloları başlıklarına göre bölümlere ayırır. Tüm tablolarda (dönem tabloları ve
 * havuz sayfası) sütun sırası aynıdır: 0 = kod, 2 = ders adı, 6 = AKTS.
 */
function parseSections(html) {
    const start = html.indexOf('col-md-9'); // sol menüyü atla
    const main = start >= 0 ? html.slice(start) : html;
    const sections = [];
    let current = null;
    for (const chunk of main.split(/<tr\b/i).slice(1)) {
        const row = chunk.split(/<\/tr>/i)[0];
        const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => cellText(m[1]));
        const isTitle = /^[^>]*class="title"/.test(row) || /^[^>]*>\s*<td[^>]*class="title"/.test(row);
        if (isTitle) {
            current = { title: cells[0] ?? '', courses: [], total: null, skipped: [] };
            sections.push(current);
            continue;
        }
        if (!current || cells.length === 0) continue;
        const code = (cells[0] ?? '').replace(/\s+/g, ' ');
        if (cells.length >= 7 && COURSE_CODE.test(code)) {
            current.courses.push({ code, name: cells[2], ects: Number(cells[6]) });
        } else if (/^(Toplam|Total)\b/i.test(cells[0])) {
            current.total = Number(cells.at(-1));
        } else if (cells.length >= 7 && code !== 'Code' && (code || cells[2])) {
            current.skipped.push(cells.join(' | '));
        }
    }
    return sections;
}

function pageTitle(html) {
    const m = html.match(/<h[1-4][^>]*>([^<]*Course Structure[^<]*)</i);
    return m ? cellText(m[1]) : null;
}

/** "3. Year Spring Semester" → 6 */
function semesterOf(title) {
    const m = title.match(/^(\d)\. Year (Fall|Spring) Semester/i);
    return m ? (Number(m[1]) - 1) * 2 + (m[2].toLowerCase() === 'fall' ? 1 : 2) : null;
}

/** Dönem tablosundaki bir satırın türü ve (yer tutucuysa) dolduran havuz. */
function classify(code) {
    if (/^ELEC \d+$/.test(code)) return { type: 'ELECTIVE', pool: 'ELECTIVE' };
    if (/^TMD \d+$/.test(code)) return { type: 'ELECTIVE', pool: 'COMPLEMENTARY' };
    if (/^POOL \d+$/.test(code)) return { type: 'POOL', pool: code };
    return { type: 'COMPULSORY', pool: null };
}

/** Dönem dışı tablo başlığı → havuz anahtarı. */
function poolKey(title) {
    if (/^Elective Courses$/i.test(title)) return 'ELECTIVE';
    if (/^Complementary Engineering Courses$/i.test(title)) return 'COMPLEMENTARY';
    if (/^(Restricted|Kısıtlı) Elective Courses$/i.test(title)) return 'RESTRICTED';
    const pool = title.match(/^(POOL \d+)\s*-\s*/);
    if (pool) return pool[1];
    return null;
}

const warnings = [];
const warn = (msg) => {
    warnings.push(msg);
    console.warn('  ! ' + msg);
};

function collectPools(sections, where) {
    const pools = [];
    for (const s of sections) {
        if (semesterOf(s.title) !== null) continue;
        const key = poolKey(s.title);
        if (!key) {
            if (s.courses.length > 0) warn(`${where}: tanınmayan tablo "${s.title}" (${s.courses.length} ders) atlandı`);
            continue;
        }
        if (s.courses.length === 0) continue;
        const name = key.startsWith('POOL ') ? s.title.replace(/^POOL \d+\s*-\s*/, '') : s.title;
        pools.push({ key, name, courses: s.courses });
    }
    return pools;
}

async function fetchCurriculum(dept, curr) {
    const url = `${BASE}akademik.php?section=${dept.section}&sid=${curr.sid}`;
    const where = `${dept.key}/${curr.id}`;
    const html = await fetchPage(url);
    const sections = parseSections(html);

    const courses = [];
    for (const s of sections) {
        const semester = semesterOf(s.title);
        if (semester === null) continue;
        const sum = s.courses.reduce((acc, c) => acc + c.ects, 0);
        if (s.total !== null && s.total !== sum) {
            warn(`${where}: ${semester}. dönem AKTS toplamı ${sum}, sayfada ${s.total}`);
        }
        for (const c of s.courses) courses.push({ ...c, semester, ...classify(c.code) });
    }
    // "Diğer Notlar" gibi serbest metin tablolarındaki satırlar ders değildir
    for (const s of sections.filter((s) => semesterOf(s.title) !== null || poolKey(s.title))) {
        for (const row of s.skipped) warn(`${where}: "${s.title}" tablosunda okunamayan satır: ${row}`);
    }
    if (courses.length === 0) throw new Error(`${where}: hiç ders bulunamadı (${url})`);
    const semesters = new Set(courses.map((c) => c.semester));
    if (semesters.size !== 8) warn(`${where}: ${semesters.size} dönem bulundu (8 bekleniyordu)`);

    const pools = collectPools(sections, where);

    // GEC/GED havuzlarının ders listeleri ayrı bir sayfada
    if (courses.some((c) => c.type === 'POOL')) {
        const link = html.match(/href="(akademik\.php\?section=[^"]*&(?:amp;)?sid=pool[^"]*)"/);
        if (link) {
            const poolHtml = await fetchPage(BASE + decode(link[1]));
            pools.push(...collectPools(parseSections(poolHtml), `${where}/pool`));
        } else {
            warn(`${where}: POOL dersleri var ama havuz sayfası bağlantısı bulunamadı`);
        }
    }
    for (const c of courses.filter((c) => c.pool)) {
        if (!pools.some((p) => p.key === c.pool)) warn(`${where}: ${c.code} için "${c.pool}" havuzunda ders yok`);
    }

    const totalEcts = courses.reduce((acc, c) => acc + c.ects, 0);
    console.log(`  ${where}: ${courses.length} ders, ${totalEcts} AKTS, ${pools.length} havuz`);
    return {
        id: curr.id,
        label: curr.label,
        firstYear: curr.firstYear,
        lastYear: curr.lastYear,
        sourceUrl: url,
        sourceTitle: pageTitle(html),
        totalEcts,
        courses,
        pools,
    };
}

/** Okunabilir ve küçük diff'ler için: her ders tek satırda. */
function format(data) {
    return (
        JSON.stringify(data, null, 2).replace(/\{\n\s+"code"[^{}]*?\n\s+\}/g, (block) =>
            block.replace(/\n\s+/g, ' ').replace(/ \}$/, ' }'),
        ) + '\n'
    );
}

async function main() {
    const wanted = process.argv.slice(2);
    const unknown = wanted.filter((k) => !DEPARTMENTS.some((d) => d.key === k));
    if (unknown.length) {
        console.error(`Bilinmeyen bölüm: ${unknown.join(', ')}. Geçerli: ${DEPARTMENTS.map((d) => d.key).join(', ')}`);
        process.exit(1);
    }
    const departments = wanted.length ? DEPARTMENTS.filter((d) => wanted.includes(d.key)) : DEPARTMENTS;
    await mkdir(OUT_DIR, { recursive: true });

    for (const dept of departments) {
        console.log(`${dept.name} (${dept.key})`);
        const curricula = [];
        for (const curr of CURRICULA) curricula.push(await fetchCurriculum(dept, curr));
        const data = {
            key: dept.key,
            name: dept.name,
            nameEn: dept.nameEn,
            source: `${BASE}akademik.php?section=${dept.section}`,
            curricula,
        };
        await writeFile(join(OUT_DIR, `${dept.key}.json`), format(data), 'utf8');
    }
    console.log(warnings.length ? `\n${warnings.length} uyarı var, yukarıya bakın.` : '\nUyarı yok.');
}

main().catch((err) => {
    console.error(err.message ?? err);
    process.exit(1);
});
