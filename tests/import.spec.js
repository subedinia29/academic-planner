const { test, expect, pdf, pageUrl, openBoard, openWithStudent, hacked } = require('./helpers');

test('a DARS PDF becomes a starter schedule', async ({ page }) => {
  await openWithStudent(page);
  const s = await page.evaluate(() => ({
    name: audit.student.name,
    done: Object.values(state.cards).filter(c => c.kind === 'done').length,
    inProgress: Object.values(state.cards).filter(c => c.kind === 'ip').length,
    unplaced: Object.values(state.cards).filter(c => !c.term).length,
    hours: Object.values(state.cards).filter(c => c.term).reduce((n, c) => n + c.credits, 0),
  }));
  expect(s).toMatchObject({ name: 'STUDENT, SAMPLE', done: 8, inProgress: 4, unplaced: 0 });
  expect(s.hours).toBeGreaterThanOrEqual(120);
});

test('GPA, advisor and email are not saved', async ({ page }) => {
  await openWithStudent(page);
  const saved = await page.evaluate(() => JSON.stringify(localStorage));
  expect(saved).toContain('CS 2400');
  expect(saved).not.toMatch(/advisor|mentor|gpa|3\.48|example\.edu/i);
});

test('the decoder explains the same audit, and can read it twice', async ({ page }) => {
  await page.goto(pageUrl('dars-decoder.html'));
  for (let i = 0; i < 2; i++) {
    await page.setInputFiles('#file', pdf.upload(pdf.dars));
    await expect(page.locator('#out')).toContainText("What's left");
    await page.evaluate(() => { document.querySelector('#out').innerHTML = ''; });
  }
});

const badFiles = [
  ['a file that is not a PDF', pdf.notPdf, "Couldn't read"],
  ['an empty file', pdf.empty, 'empty'],
  ['a locked PDF', pdf.locked, 'password'],
  ['some other PDF', pdf.otherPdf, "isn't a DARS"],
];
for (const name of ['semester-board.html', 'dars-decoder.html']) {
  for (const [what, file, message] of badFiles) {
    test(`${name} explains the problem with ${what}`, async ({ page }) => {
      await page.goto(pageUrl(name));
      await page.setInputFiles('#file', pdf.upload(file));
      await expect(page.locator('#toast, #status')).toContainText(message);
    });
  }

  test(`${name} never runs code hidden in a PDF`, async ({ page }) => {
    await page.goto(pageUrl(name));
    for (const file of [pdf.hostile, pdf.withScript]) {
      await page.setInputFiles('#file', pdf.upload(file));
      await expect(page.locator('body')).toContainText(/Starter schedule ready|DARS re-imported|What's left/);
      expect(await hacked(page)).toBe(false);
    }
  });
}

test("another student's DARS starts a clean plan", async ({ page }) => {
  await openBoard(page);
  const result = await page.evaluate(async () => {
    const auditFor = name => ({
      student: { name }, summary: {},
      history: [{ code: 'CS 2400', credits: 4, termKind: 'term', termLabel: 'Fall 2026', grade: 'IP', status: 'ip' }],
      requirements: [{ title: 'Major', status: 'needed', subs: [{ num: 1, title: 'x', status: 'needed', needs: '1 COURSE', options: ['CS 2401'] }] }],
    });
    let name = 'ONE, A';
    openDars = async () => auditFor(name);
    await importPdf({});
    await addAnyClass(state.cols.at(-1), 'ZZ 1000');
    await importPdf({});
    const sameStudentKeepsClass = !!state.cards['ZZ 1000'];
    name = 'TWO, B';
    await importPdf({});
    return { sameStudentKeepsClass, newStudentSeesClass: !!state.cards['ZZ 1000'] };
  });
  expect(result).toEqual({ sameStudentKeepsClass: true, newStudentSeesClass: false });
});
