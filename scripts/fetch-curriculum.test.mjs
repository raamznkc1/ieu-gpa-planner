import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaName, buildVariants, parseSections, poolOf, semesterOf } from './fetch-curriculum.mjs';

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
