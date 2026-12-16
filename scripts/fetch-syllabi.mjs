// Müfredattaki her dersin syllabus sayfasındaki "Evaluation System" tablosunu (vize, quiz, final... ağırlıkları)
// okuyup frontend/src/data/syllabus.json olarak saklar. Not hesaplayıcı bu veriyle bileşenleri kendiliğinden doldurur.
// Kullanım: node scripts/fetch-syllabi.mjs [--refresh] [ders kodu ...]
// Varsayılan olarak dosyada zaten olan dersler atlanır (--refresh hepsini yeniden çeker).

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { get } from './fetch-curriculum.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const CURRICULUM_DIR = join(HERE, '..', 'src', 'main', 'resources', 'curriculum');
const OUT_FILE = join(HERE, '..', 'frontend', 'src', 'data', 'syllabus.json');
const BASE = 'https://ects.ieu.edu.tr/new/';
const DELAY_MS = 500;
const SAVE_EVERY = 50;

/** Sitedeki satır adı → not hesaplayıcıdaki bileşen türü. */
const TYPES = [
    [/^participation/i, 'PARTICIPATION'],
    [/^laboratory/i, 'LAB'],
    [/^quizzes/i, 'QUIZ'],
    [/^homework/i, 'HOMEWORK'],
    [/^project/i, 'PROJECT'],
    [/^midterm/i, 'MIDTERM'],
    [/^final/i, 'FINAL'],
    [/^(field work|portfolio|presentation|seminar|oral exam)/i, 'OTHER'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function decode(s) {
    return s
        .replace(/&nbsp;/g, ' ')
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&amp;/g, '&');
}
const cellText = (html) => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const number = (text) => {
    const n = parseFloat(text.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
};

/** Bir tablonun satırları, her satır hücre metinleri olarak. */
function rowsOf(tableHtml) {
    return [...tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => cellText(c[1])));
}

function tableById(html, id) {
    const start = html.indexOf(`id="${id}"`);
    if (start < 0) return null;
    const end = html.indexOf('</table>', start);
    return html.slice(start, end < 0 ? undefined : end);
}

const round = (n) => Math.round(n * 100) / 100;

/**
 * Syllabus sayfasından değerlendirme bileşenleri: {@code {parts: [[tür, adet, ağırlık]...]}}; okunamazsa
 * ya da ağırlıkların toplamı %100 etmezse {@code {problem}}.
 * Eski sayfalarda final tablonun altındaki "yarıyıl sonu" satırında olabilir; o zaman diğer ağırlıklar ona göre küçültülür.
 */
export function parseEvaluation(rawHtml) {
    const html = rawHtml.replace(/<!--[\s\S]*?-->/g, '');
    const first = tableById(html, 'evaluation_table1');
    if (!first) return { problem: 'değerlendirme tablosu yok' };

    const parts = [];
    for (const cells of rowsOf(first)) {
        const type = TYPES.find(([re]) => re.test(cells[0] ?? ''))?.[1];
        const weight = number(cells[2] ?? '');
        if (!type || !weight || weight <= 0) continue;
        parts.push([type, Math.max(1, Math.round(number(cells[1] ?? '') ?? 1)), weight]);
    }
    if (!parts.length) return { problem: 'ağırlık girilmemiş' };

    const second = tableById(html, 'evaluation_table2');
    const endWeight = second ? number(rowsOf(second)[1]?.[2] ?? '') : null;
    if (endWeight && endWeight > 0 && !parts.some(([type]) => type === 'FINAL')) {
        const sum = parts.reduce((acc, p) => acc + p[2], 0);
        const factor = (100 - endWeight) / sum;
        for (const p of parts) p[2] = round(p[2] * factor);
        parts.push(['FINAL', 1, endWeight]);
    }

    const total = round(parts.reduce((acc, p) => acc + p[2], 0));
    if (Math.abs(total - 100) > 0.01) return { problem: `ağırlıklar toplamı ${total}` };
    return { parts };
}

/** Müfredat JSON'larındaki bütün dersler: kod → ilk bulunduğu bölümün adresi. */
function listCourses() {
    const sections = new Map();
    for (const file of readdirSync(CURRICULUM_DIR).filter((f) => f.endsWith('.json')).sort()) {
        const data = JSON.parse(readFileSync(join(CURRICULUM_DIR, file), 'utf8'));
        const section = new URL(data.source).searchParams.get('section');
        for (const curriculum of data.curricula) {
            for (const course of [...curriculum.courses, ...curriculum.pools.flatMap((p) => p.courses)]) {
                if (!sections.has(course.code)) sections.set(course.code, section);
            }
        }
    }
    return sections;
}

async function fetchEvaluation(code, section) {
    let last = { problem: 'sayfa okunamadı' };
    for (const page of ['syllabus_v2.php', 'syllabus.php']) {
        const url = `${BASE}${page}?section=${section}&course_code=${encodeURIComponent(code)}`;
        try {
            const result = parseEvaluation(await get(url));
            await sleep(DELAY_MS);
            if (result.parts) return result;
            last = result;
        } catch (err) {
            last = { problem: err.message };
            await sleep(DELAY_MS);
        }
    }
    return last;
}

const format = (data) => `{\n${Object.entries(data).map(([code, parts]) => `  ${JSON.stringify(code)}: ${JSON.stringify(parts)}`).join(',\n')}\n}\n`;

async function main() {
    const args = process.argv.slice(2);
    const refresh = args.includes('--refresh');
    const only = args.filter((a) => !a.startsWith('--'));
    const all = listCourses();
    const data = existsSync(OUT_FILE) ? JSON.parse(readFileSync(OUT_FILE, 'utf8')) : {};
    const todo = [...all].filter(([code]) => (only.length ? only.includes(code) : refresh || !(code in data)));
    await mkdir(dirname(OUT_FILE), { recursive: true });
    const save = () => writeFile(OUT_FILE, format(Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b)))), 'utf8');

    const problems = [];
    let done = 0;
    for (const [code, section] of todo) {
        const result = await fetchEvaluation(code, section);
        if (result.parts) data[code] = result.parts;
        else {
            delete data[code];
            problems.push(`${code}: ${result.problem}`);
        }
        if (++done % SAVE_EVERY === 0) {
            await save();
            console.log(`${done}/${todo.length}`);
        }
    }
    await save();
    console.log(`${todo.length} ders tarandı, ${Object.keys(data).length} dersin yüzdeleri kayıtlı, ${problems.length} ders atlandı.`);
    for (const p of problems) console.log(`  atlandı: ${p}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((err) => {
        console.error(err.message ?? err);
        process.exit(1);
    });
}
