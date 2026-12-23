const { test, expect, openBoard, openWithStudent, plan, taken, needs } = require('./helpers');

test('a starter schedule respects prerequisites, usual semesters and 16 credits', async ({ page }) => {
  await openWithStudent(page);
  const broken = await page.evaluate(() => {
    const planned = Object.values(state.cards).filter(c => c.kind === 'planned' && c.term);
    const load = {};
    planned.forEach(c => { load[c.term] = (load[c.term] || 0) + c.credits; });
    return {
      prerequisites: planned.filter(c => !c.spot && evalReq(parseReq(offer[c.code]?.r || ''), c.term) === 'bad').map(c => c.code),
      semesters: planned.filter(c => !c.spot && !offeredIn(c.code, c.term)).map(c => c.code),
      summers: planned.filter(c => /Summer/.test(c.term)).map(c => c.code),
      overloads: Object.entries(load).filter(([, credits]) => credits > 16),
    };
  });
  expect(broken).toEqual({ prerequisites: [], semesters: [], summers: [], overloads: [] });
});

test('a choose-one requirement holds a spot instead of picking a class', async ({ page }) => {
  await openWithStudent(page);
  const humanities = await page.evaluate(() => Object.values(state.cards).filter(c => /Pillars/.test(c.slot || '')).map(c => !!c.spot));
  expect(humanities).toEqual([true]);
});

test('failed and withdrawn classes are planned again', async ({ page }) => {
  await openBoard(page);
  const { cards } = await plan(page, [
    ...taken('Fall 2025', ['CS 2400', 4, 'A']),
    ...taken('Spring 2026', ['CS 2401', 4, 'F'], ['MATH 2301', 4, 'W']),
    ...taken('Fall 2026', ['EE 1024', 3, 'IP']),
  ], [needs('CS 2401', 'CS 2653', 'MATH 2301')]);
  for (const code of ['CS 2401', 'MATH 2301']) {
    expect(cards.find(c => c.code === code)).toMatchObject({ kind: 'planned', term: expect.any(String) });
  }
});

test('a returning student is planned from today, not from their last semester', async ({ page }) => {
  await openBoard(page);
  const { cards } = await plan(page, taken('Spring 2020', ['CS 2400', 4, 'B']), [needs('CS 2401')]);
  const years = cards.filter(c => c.kind === 'planned').map(c => +c.term.split(' ')[1]);
  expect(years).toHaveLength(1);
  expect(years[0]).toBeGreaterThanOrEqual(2027);
});

test('a brand new student gets a schedule', async ({ page }) => {
  await openBoard(page);
  const { cards } = await plan(page, [], [needs('CS 2400', 'CS 2401')]);
  expect(cards).toHaveLength(2);
  expect(cards.every(c => c.term)).toBe(true);
});

test('a student with nothing left gets no extra classes', async ({ page }) => {
  await openBoard(page);
  const { cards } = await plan(page, taken('Fall 2026', ['CS 2400', 4, 'IP']), []);
  expect(cards.filter(c => c.kind === 'planned')).toEqual([]);
});

test('American Civic Literacy only applies when finishing in Spring 2030 or later', async ({ page }) => {
  await openBoard(page);
  const applies = await page.evaluate(() => ['Fall 2029', 'Spring 2030'].map(term => civicNeeded({ cards: { 'CS 2400': { code: 'CS 2400', term } } })));
  expect(applies).toEqual([false, true]);
});

test('sections are chosen so lectures and labs do not clash', async ({ page }) => {
  await openBoard(page);
  const picked = await page.evaluate(() => {
    const term = upcomingTerms().find(t => posted.has(strm(t)));
    const section = (part, number, days, from, to) => [part, number, [[days, from, to, 'Room']], 'Staff', 'OPEN', 0, 1];
    fetched.add(strm(term) + ':QA');
    offer['QA 1000'] = { t: 'Test', r: '', cr: 3, s: { [strm(term)]: [
      section('Lecture', '1', 'MW', '09:00', '10:00'),
      section('Lecture', '2', 'TuTh', '09:00', '10:00'),
      section('Lab', '1', 'MW', '09:30', '10:30'),
    ] } };
    state.cards['QA 1000'] = { code: 'QA 1000', title: '', credits: 3, term: null, kind: 'planned' };
    moveCard('QA 1000', term);
    return state.sections['QA 1000@' + term];
  });
  expect(picked).toEqual({ Lecture: '2', Lab: '1' });
});
