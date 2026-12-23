const path = require('path');
const { pathToFileURL } = require('url');
const base = require('@playwright/test');
const student = require('./student');
const pdf = require('./pdf');

const pageUrl = name => pathToFileURL(path.join(__dirname, '..', name)).href;

// Every test gets the same date, no internet, and fails if the page throws an error or trips its security policy.
const test = base.test.extend({
  problems: async ({}, use) => { await use([]); },
  page: async ({ page, problems }, use) => {
    await page.clock.setFixedTime(new Date('2026-12-22T12:00:00-05:00'));
    await page.route(/^https:/, route => route.abort());
    page.on('pageerror', e => problems.push(e.message));
    page.on('console', m => { if (/Content Security Policy/.test(m.text())) problems.push(m.text()); });
    await use(page);
    base.expect(problems).toEqual([]);
  },
});

async function openBoard(page) {
  await page.goto(pageUrl('semester-board.html'));
  await base.expect(page.locator('.col').first()).toBeVisible();
}

async function openWithStudent(page) {
  await openBoard(page);
  await page.setInputFiles('#file', pdf.upload(pdf.dars));
  await base.expect(page.locator('#toast')).toContainText('Starter schedule ready');
}

// Builds a starter schedule from a short list of classes and requirements.
const plan = (page, history, requirements) => page.evaluate(([history, requirements]) => {
  audit = cleanAudit({ history, requirements });
  state = buildFromAudit(audit, null);
  buildStarter();
  const cards = Object.values(state.cards).map(c => ({ code: c.code, kind: c.kind, term: c.term, spot: !!c.spot }));
  return { cards, current: state.current, cols: state.cols, stats: $('#stats').textContent };
}, [history, requirements]);

const taken = (termLabel, ...rows) => rows.map(([code, credits, grade]) =>
  ({ code, title: '', credits, termKind: 'term', termLabel, grade, status: grade === 'IP' ? 'ip' : 'done' }));

const needs = (...options) => ({
  title: 'Computer Science Major', status: 'needed',
  subs: [{ num: 1, title: 'Complete.', status: 'needed', needs: `${options.length} COURSES`, options }],
});

const card = (page, code) => page.locator(`.card[data-code="${code}"]`);
const column = (page, term) => page.locator(`.col[data-term="${term}"]`);
const hacked = page => page.evaluate(() => !!(window.HACKED || document.querySelector('img[onerror]')));

module.exports = { test, expect: base.expect, student, pdf, pageUrl, openBoard, openWithStudent, plan, taken, needs, card, column, hacked };
