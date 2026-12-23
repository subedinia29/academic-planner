const { test, expect, pdf, openBoard, openWithStudent } = require('./helpers');

test('the sample student fills the board, is never saved, and can be cleared', async ({ page }) => {
  await openBoard(page);
  await page.click('#sampleOn');
  await expect(page.locator('#sampleNote')).toBeVisible();
  await expect(page.locator('#stats')).toContainText('Total 121 / 120');
  expect(await page.evaluate(() => Object.values(state.cards).filter(c => !c.term).length)).toBe(0);
  expect(await page.evaluate(() => { persist(); return localStorage.getItem(LS) || ''; })).not.toMatch(/CS \d{4}|Sample/);
  await page.click('#sampleOff');
  await expect(page.locator('#sampleNote')).toBeHidden();
  await expect(page.locator('.card')).toHaveCount(0);
});

test('importing a DARS replaces the sample student', async ({ page }) => {
  await openWithStudent(page);
  const real = await page.evaluate(() => Object.keys(state.cards).sort());
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('#sampleOn');
  await page.setInputFiles('#file', pdf.upload(pdf.dars));
  await expect(page.locator('#toast')).toContainText('Starter schedule ready');
  await expect(page.locator('#sampleNote')).toBeHidden();
  expect(await page.evaluate(() => Object.keys(state.cards).sort())).toEqual(real);
});

test('the sample is only offered on an empty board', async ({ page }) => {
  await openWithStudent(page);
  await expect(page.locator('#sampleOn')).toHaveCount(0);
});
