const { test, expect, openBoard, openWithStudent, taken } = require('./helpers');

test('costs are hidden until asked for', async ({ page }) => {
  await openWithStudent(page);
  const costs = page.locator('[data-financial-content] >> visible=true');
  await expect(costs).toHaveCount(0);
  await page.click('#financeVisibilityToggle');
  await expect(costs).not.toHaveCount(0);
});

// Which class's rate each semester is billed at, by when the student started.
const cases = [
  ['starting in fall', ['Fall 2025'], { 'Fall 2025': 2025, 'Summer 2029': 2025, 'Fall 2029': 2026, 'Fall 2030': 2027 }],
  ['starting in spring', ['Spring 2024'], { 'Spring 2024': 2023, 'Fall 2027': 2023, 'Spring 2028': 2024, 'Spring 2029': 2025 }],
  ['returning after years away', ['Fall 2018'], { 'Fall 2018': 2018, 'Fall 2026': 2023 }],
];
for (const [who, started, expected] of cases) {
  test(`a student ${who} is billed at the right class's rate`, async ({ page }) => {
    await openBoard(page);
    const billed = await page.evaluate(([history, terms]) => {
      audit = cleanAudit({ history, requirements: [] });
      state = buildFromAudit(audit, null);
      return Object.fromEntries(terms.map(t => [t, billedAs(t)]));
    }, [started.flatMap(t => taken(t, ['CS 2400', 4, 'A'])), Object.keys(expected)]);
    expect(billed).toEqual(expected);
  });
}

test('tuition matches the published amounts for the 2025-26 class', async ({ page }) => {
  await openBoard(page);
  const tuition = await page.evaluate(() => [[12, true], [12, false], [21, true]].map(([credits, resident]) => costs(credits, resident, CLASS_RATES[2025]).tuition));
  expect(tuition).toEqual([7183, 12790, 7521]);
});
