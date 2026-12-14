import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { applyCorrections, areaName, buildVariants, ectsProblem, EXCEPTIONS, parseSections, poolOf, semesterOf } from './fetch-curriculum.mjs';

const row = (code, name, ects) => `<tr><td>${code}</td><td></td><td>${name}</td><td></td><td></td><td></td><td>${ects}</td></tr>`;
const table = (title, rows, total) =>
    `<tr><td class="title" colspan="7">${title}</td></tr>${rows.join('')}` +
    (total === undefined ? '' : `<tr><td>Total</td><td>${total}</td></tr>`);

test('reads course codes with Turkish letters', () => {
    const [section] = parseSections(table('1. Year Fall Semester', [row('İNG 101', 'English', 3)], 3));
    assert.deepEqual(section.courses, [{ code: 'İNG 101', name: 'English', ects: 3 }]);
});

test('reads area prefixes of semester and elective tables', () => {
    assert.deepEqual(semesterOf('GRAPHIC SPECIALIZATION - 3. Year Spring Semester'), {
        area: 'GRAPHIC SPECIALIZATION',
        semester: 6,
    });
    assert.deepEqual(poolOf('GRAPHIC SPECIALIZATION - Elective Courses'), {
        key: 'ELECTIVE',
        area: 'GRAPHIC SPECIALIZATION',
    });
    assert.equal(poolOf('Restricted Elective Courses').key, 'RESTRICTED');
    assert.deepEqual(areaName('MULTIMEDIA DESIGN SPECIALIZATION'), { name: 'Multimedia Design', slug: 'md' });
});

test('builds one curriculum per area with its own electives', () => {
    const html = [
        table('1. Year Fall Semester', [row('AA 101', 'Common', 30)], 30),
        table('A AREA - 1. Year Spring Semester', [row('ELEC 001', 'Elective', 30)], 30),
        table('B AREA - 1. Year Spring Semester', [row('BB 102', 'B Summer Training', 30)], 30),
        table('A AREA - Elective Courses', [row('AA 300', 'A choice', 5)]),
    ].join('');
    const [a, b] = buildVariants(parseSections(html));

    assert.deepEqual(a.courses.map((c) => c.code), ['AA 101', 'ELEC 001']);
    assert.deepEqual(a.pools.map((p) => p.courses[0].code), ['AA 300']);
    assert.deepEqual(a.problems, []);
    assert.equal(b.courses[1].graded, false);
    assert.deepEqual(b.pools, []);
});

test('marks internships as S/U', () => {
    const [only] = buildVariants(parseSections(table('1. Year Fall Semester', [row('ST 200', 'Internship I', 4)], 4)));
    assert.equal(only.courses[0].graded, false);
});

test('reports a wrong term total and an empty elective pool', () => {
    const [only] = buildVariants(parseSections(table('1. Year Fall Semester', [row('ELEC 001', 'Elective', 5)], 6)));
    assert.equal(only.problems.length, 2);
});

test('offers every area elective list when the terms are not split by area', () => {
    const html = [
        table('1. Year Fall Semester', [row('ELEC 001', 'Elective', 30)], 30),
        table('FINANCE - Elective Courses', [row('AA 300', 'Shared', 5), row('AA 301', 'Finance', 5)]),
        table('TRADE - Elective Courses', [row('AA 300', 'Shared', 5), row('AA 302', 'Trade', 5)]),
    ].join('');
    const [only] = buildVariants(parseSections(html));

    assert.deepEqual(only.problems, []);
    assert.deepEqual(only.pools.map((p) => p.name), ['Elective Courses']);
    assert.deepEqual(only.pools[0].courses.map((c) => c.code), ['AA 300', 'AA 301', 'AA 302']);
});

test('collapses a repeated course and lowers the term total', () => {
    const sections = parseSections(
        table('1. Year Fall Semester', [row('AA 101', 'Same', 4), row('AA 101', 'Same', 4), row('AA 101', 'Same', 4)], 12),
    );
    const reports = [];
    applyCorrections(sections, [{ code: 'AA 101' }], 'x', (m) => reports.push(m));
    const [only] = buildVariants(sections);

    assert.equal(only.courses.length, 1);
    assert.deepEqual(only.problems, []);
    assert.deepEqual(reports, []);
});

test('leaves differing rows alone and reports their names', () => {
    const sections = parseSections(table('1. Year Fall Semester', [row('AA 101', 'One', 4), row('AA 101', 'Two', 4)], 8));
    const reports = [];
    applyCorrections(sections, [{ code: 'AA 101' }], 'x', (m) => reports.push(m));

    assert.equal(sections[0].courses.length, 2);
    assert.equal(sections[0].total, 8);
    assert.match(reports[0], /"One".*"Two"/);
});

test('keeps one of the alternative rows and offers their lists together', () => {
    const sections = parseSections(table('1. Year Fall Semester', [row('POOL 001', 'Maths', 6), row('POOL 002', 'Science', 6)], 12));
    const pools = [{ key: 'POOL 002', area: null, name: 'Science', courses: [{ code: 'BB 100', name: 'B', ects: 6 }] }];
    const reports = [];
    applyCorrections(sections, [{ alternatives: ['POOL 001', 'POOL 002'], name: 'One of two' }], 'x', (m) => reports.push(m), pools);
    const [only] = buildVariants(sections, pools);

    assert.deepEqual(only.courses.map((c) => [c.code, c.name]), [['POOL 001', 'One of two']]);
    assert.deepEqual(only.pools.map((p) => [p.key, p.courses.length]), [['POOL 001', 1]]);
    assert.deepEqual(only.problems, []);
    assert.deepEqual(reports, []);
});

test('blocks a total that is neither official nor a listed exception', () => {
    assert.equal(ectsProblem('ce', 'LISANS', '2025', 240), null);
    assert.equal(ectsProblem('ce', 'LISANS', '2013', 241), null);
    assert.match(ectsProblem('ce', 'LISANS', '2025', 241), /resmi toplam 240/);
    assert.match(ectsProblem('ce', 'LISANS', '2013', 242), /EXCEPTIONS/);
});

test('publishes no curriculum whose courses miss the official total', () => {
    const dir = new URL('../src/main/resources/curriculum/', import.meta.url);
    const listed = new Set();
    for (const file of readdirSync(dir)) {
        const data = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
        for (const c of data.curricula) {
            const sum = c.courses.reduce((acc, x) => acc + x.ects, 0);
            assert.equal(c.totalEcts, sum, `${data.key}/${c.id}`);
            assert.equal(ectsProblem(data.key, data.level, c.id, sum), null, `${data.key}/${c.id}`);
            const exception = EXCEPTIONS.find((e) => e.program === data.key && e.curriculum === c.id);
            assert.equal(c.statedTotalEcts, exception?.statedTotalEcts, `${data.key}/${c.id}`);
            listed.add(`${data.key}/${c.id}`);
        }
    }
    // Artık yayında olmayan ya da silinmiş müfredatın istisnası listede kalmasın
    assert.deepEqual(EXCEPTIONS.filter((e) => !listed.has(`${e.program}/${e.curriculum}`)), []);
    assert.ok(EXCEPTIONS.every((e) => e.totalEcts <= 250 && e.reason));
});
