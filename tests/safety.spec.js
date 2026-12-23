const { test, expect, openBoard, pageUrl, hacked } = require('./helpers');

const HOSTILE = '<img src=x onerror="window.HACKED=1">';
const planFile = text => ({ name: 'plan.json', mimeType: 'application/json', buffer: Buffer.from(text) });

const damaged = [
  '{bad', 'null', '[]', '{}', '{"state":null}',
  '{"state":{"cols":[],"current":"Fall 2026","cards":{}}}',
  '{"audit":{"requirements":[null,3,{"subs":[null]}],"history":[null,{"code":5}]},"state":{"cols":[null,{}],"current":"Fall 2026","cards":{"CS 2400":null,"__proto__":{"a":1}},"prefs":7}}',
];
for (const saved of damaged) {
  test(`the board still opens when its saved plan is damaged: ${saved.slice(0, 40)}`, async ({ page }) => {
    await page.addInitScript(v => localStorage.setItem('semester-board-v1', v), saved);
    await openBoard(page);
    await expect(page.locator('#addSem')).toBeVisible();
  });
}

test('a hostile plan file is shown as plain text', async ({ page }) => {
  await openBoard(page);
  await page.setInputFiles('#importPlan', planFile(JSON.stringify({
    app: 'semester-board',
    audit: {
      student: { name: HOSTILE, program: HOSTILE },
      history: [{ code: 'CS 2400', title: HOSTILE, credits: HOSTILE, termKind: 'term', termLabel: 'Fall 2025', grade: HOSTILE, status: 'done' }],
      requirements: [{ title: HOSTILE, status: 'needed', description: HOSTILE, subs: [{ num: 1, title: HOSTILE, status: 'needed', needs: '2 COURSES ' + HOSTILE, options: [HOSTILE, 'CS 4000'] }] }],
    },
    state: {
      cols: ['Fall 2026', 'Spring 2027', HOSTILE], current: 'Fall 2026',
      cards: { 'CS 4000': { term: 'Spring 2027', title: HOSTILE, credits: HOSTILE, req: HOSTILE, slot: HOSTILE }, [HOSTILE]: { term: 'Spring 2027' } },
      scholarships: { [HOSTILE]: 5 }, prefs: { residency: HOSTILE },
    },
  })));
  await expect(page.locator('#toast')).toContainText('restored');
  await page.evaluate(() => openSuggest('Spring 2027', null));
  expect(await hacked(page)).toBe(false);
});

test('files that are not a plan are refused', async ({ page }) => {
  await openBoard(page);
  for (const text of ['x', 'null', '{"app":"semester-board"}']) {
    await page.evaluate(() => { $('#toast').textContent = ''; });
    await page.setInputFiles('#importPlan', planFile(text));
    await expect(page.locator('#toast')).toContainText("isn't a Semester");
  }
});

test.describe('security policy', () => {
  test('blocks scripts that are added to the page', async ({ page, problems }) => {
    await openBoard(page);
    await page.evaluate(() => {
      const script = document.createElement('script');
      script.textContent = 'window.HACKED = 1';
      document.body.append(script);
    });
    expect(await page.evaluate(() => window.HACKED)).toBeUndefined();
    expect(problems.join()).toContain('Content Security Policy');
    problems.length = 0;
  });
});

test("odd answers from OU's course site do no harm", async ({ page }) => {
  await page.route('https://ais.kube.ohio.edu/**', route => route.fulfill({
    json: /terms/.test(route.request().url())
      ? [{ strm: '2275', code: 'SPRING' }, { strm: 'x' }, { strm: '2281', code: HOSTILE }]
      : { results: [{ subject: 'ZZ', catalogNumber: '1000', title: HOSTILE, requisite: HOSTILE, component: HOSTILE, section: HOSTILE, meetings: [{ days: [HOSTILE], startTime: HOSTILE }], primaryInstructor: { displayName: HOSTILE } }, { subject: HOSTILE }] },
  }));
  await openBoard(page);
  await page.evaluate(() => addAnyClass('Spring 2027', 'ZZ 1000'));
  await expect(page.locator('.card[data-code="ZZ 1000"]')).toContainText('<img');
  expect(await hacked(page)).toBe(false);
});

test('the pages only ask OU and Google Fonts for anything', async ({ page }) => {
  const hosts = new Set();
  page.on('request', r => { if (/^https?:/.test(r.url())) hosts.add(new URL(r.url()).host); });
  for (const name of ['semester-board.html', 'dars-decoder.html']) await page.goto(pageUrl(name));
  await page.waitForTimeout(300);
  for (const host of hosts) expect(['ais.kube.ohio.edu', 'fonts.googleapis.com', 'fonts.gstatic.com']).toContain(host);
});
