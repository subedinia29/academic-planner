const { test, expect, openBoard, openWithStudent, card, column } = require('./helpers');

test('dragging a class moves it, and the move is still there after a reload', async ({ page }) => {
  await openWithStudent(page);
  const { code, to } = await page.evaluate(() => {
    for (const c of Object.values(state.cards).filter(c => c.kind === 'planned' && c.term)) {
      const to = upcomingTerms().find(t => t !== c.term && checkMove(c.code, t).ok);
      if (to) return { code: c.code, to };
    }
  });
  await card(page, code).dragTo(column(page, to), { sourcePosition: { x: 20, y: 8 }, targetPosition: { x: 100, y: 12 } });
  await expect(column(page, to).locator(`[data-code="${code}"]`)).toBeVisible();
  await page.reload();
  await expect(column(page, to).locator(`[data-code="${code}"]`)).toBeVisible();
});

test('a move that breaks a prerequisite is refused with a reason', async ({ page }) => {
  await openWithStudent(page);
  const before = await page.evaluate(() => state.cards['CS 4561'].term);
  const moved = await page.evaluate(() => moveCard('CS 4561', upcomingTerms()[0]));
  expect(moved).toBeFalsy();
  await expect(page.locator('#toast')).toContainText(/CS 4560|offered/);
  expect(await page.evaluate(() => state.cards['CS 4561'].term)).toBe(before);
});

test('prerequisite arrows stay on their classes when costs are shown and hidden', async ({ page }) => {
  await openWithStudent(page);
  const worstGap = () => page.evaluate(() => {
    const board = $('#board').getBoundingClientRect();
    const middle = code => { const r = document.querySelector(`.card[data-code="${code}"]`).getBoundingClientRect(); return r.top + r.height / 2 - board.top; };
    const arrows = [...document.querySelectorAll('#arrows path[data-from]')];
    if (!arrows.length) return Infinity;
    return Math.max(...arrows.map(a => {
      const n = a.getAttribute('d').match(/-?[\d.]+/g).map(Number);
      return Math.max(Math.abs(n[1] - middle(a.dataset.from)), Math.abs(n[7] - middle(a.dataset.to)));
    }));
  });
  await expect.poll(worstGap).toBeLessThan(1.5);
  for (let i = 0; i < 2; i++) {
    await page.click('#financeVisibilityToggle');
    await expect.poll(worstGap).toBeLessThan(1.5);
  }
});

for (const [width, height] of [[1440, 900], [1280, 680]]) {
  test(`the whole schedule fits a ${width} by ${height} window without scrolling down`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openWithStudent(page);
    const extra = () => page.evaluate(() => Math.max(
      document.documentElement.scrollHeight - innerHeight,
      $('#boardwrap').scrollHeight - $('#boardwrap').clientHeight));
    await expect.poll(extra).toBeLessThanOrEqual(1);
  });
}

test('only real course codes can be added, and only once', async ({ page }) => {
  await openBoard(page);
  const add = text => page.evaluate(async text => { await addAnyClass(upcomingTerms()[0], text); return $('#toast').textContent; }, text);
  for (const text of ['', '<b>', 'CS', '2400', 'CS 99999', '__proto__']) expect(await add(text)).toContain('Enter a course');
  for (const text of ['cs2400', 'CS-2400', ' cs  2400 ']) await add(text);
  expect(await page.evaluate(() => Object.keys(state.cards))).toEqual(['CS 2400']);
});

test('the week view opens and closes from its button', async ({ page }) => {
  await openWithStudent(page);
  await expect(page.locator('#week')).toBeHidden();
  await page.click('#weekShow');
  await expect(page.locator('#week')).toBeInViewport({ ratio: 1 });
  await page.click('#weekShow');
  await expect(page.locator('#week')).toBeHidden();
});

test('erasing takes two clicks and removes everything saved', async ({ page }) => {
  await openWithStudent(page);
  const saved = () => page.evaluate(() => localStorage.getItem(LS));
  await page.click('#more summary');
  await page.click('#erase');
  expect(await saved()).toBeTruthy();
  await page.click('#erase');
  expect(await saved()).toBeNull();
});
