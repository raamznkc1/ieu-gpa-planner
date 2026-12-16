import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseEvaluation } from './fetch-syllabi.mjs';

const row = (label, n, w) => `<tr><td>${label}</td><td class="c">${n}</td><td class="c"><div class="editinput">${w}</div></td></tr>`;
const page = (rows, end = '') =>
    `<table id="evaluation_table1"><tr><td>Semester Activities</td><td>Number</td><td>Weighting</td></tr>${rows.join('')}` +
    `<tr><td>Total</td><td></td><td></td></tr></table>${end}`;
const second = (semester, endOfSemester) =>
    `<table id="evaluation_table2"><tr><td>Weighting of Semester Activities</td><td>1</td><td>${semester}</td></tr>` +
    `<tr><td>Weighting of End-of-Semester Activities</td><td></td><td>${endOfSemester}</td></tr></table>`;

test('reads types, counts and weights, ignoring empty rows and the total row', () => {
    const html = page([row('Midterm', 1, 35), row('Quizzes / Studio Critiques', 3, 15), row('Project', '', ''), row('Final Exam', 1, 50)]);
    assert.deepEqual(parseEvaluation(html).parts, [['MIDTERM', 1, 35], ['QUIZ', 3, 15], ['FINAL', 1, 50]]);
});

test('ignores commented-out rows', () => {
    const html = page([row('Midterm', 1, 40), `<!-- ${row('Project', 1, 99)} -->`, row('Final Exam', 1, 60)]);
    assert.deepEqual(parseEvaluation(html).parts, [['MIDTERM', 1, 40], ['FINAL', 1, 60]]);
});

test('moves the end-of-semester weight into a final and scales the rest', () => {
    const html = page([row('Midterm', 1, 50), row('Homework / Assignments', 2, 50)], second(60, 40));
    assert.deepEqual(parseEvaluation(html).parts, [['MIDTERM', 1, 30], ['HOMEWORK', 2, 30], ['FINAL', 1, 40]]);
});

test('rejects weights that do not add up to 100', () => {
    assert.match(parseEvaluation(page([row('Midterm', 1, 30), row('Final Exam', 1, 50)])).problem, /80/);
});

test('reports missing or empty tables', () => {
    assert.ok(parseEvaluation('<p>nothing</p>').problem);
    assert.ok(parseEvaluation(page([row('Midterm', '', '')])).problem);
});
