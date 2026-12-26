import { expect, test, type Page } from '@playwright/test';
import axeCore from 'axe-core';

let errors: string[];
test.beforeEach(({ page }) => { errors = []; page.on('pageerror', e => errors.push(e.message)); });
test.afterEach(() => expect(errors).toEqual([]));
const late = async (page: Page) => Number((await page.getByRole('heading', { level: 1 }).innerText()).match(/^[\d,]+/)![0].replace(',', ''));

test('the first visit shows a worked example', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('would leave late');
  await expect(page.getByRole('combobox', { name: /^close/ })).toHaveValue('DEL');
});

test('changing the closure changes the day, and the address brings it back', async ({ page }) => {
  await page.goto('/');
  const three = await late(page);
  await page.getByLabel('until').selectOption('390');
  expect(await late(page)).toBeGreaterThan(three);
  await page.getByRole('combobox', { name: /^close/ }).selectOption('BOM');
  await page.getByRole('combobox', { name: /^On/ }).selectOption('2026-12-18');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('late');
  const result = await late(page), address = page.url();
  expect(address).toContain('close=BOM.90.390');
  await page.goto('about:blank');
  await page.goto(address);
  await expect.poll(() => late(page)).toBe(result);
});

test('with nothing closed, the real day is shown', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Remove the closure of Delhi' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('all as they were flown');
  await expect(page.getByRole('button', { name: 'Find aircraft swaps' })).toHaveCount(0);
});

test('an airport can be closed from the map with the keyboard', async ({ page }) => {
  await page.goto('/');
  const kolkata = page.getByRole('button', { name: /^Close Kolkata/ });
  await kolkata.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /^Reopen Kolkata/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('combobox', { name: /^close/ })).toHaveCount(2);
});

test('the busy airports can be clicked although others stand close to them', async ({ page }) => {
  await page.goto('/');
  for (const city of ['Mumbai', 'Bengaluru', 'Chennai']) {
    await page.getByRole('button', { name: new RegExp(`^Close ${city}`) }).click();
    await expect(page.getByRole('button', { name: new RegExp(`^Reopen ${city}`) })).toHaveCount(1);
  }
});

test('swaps are found, and can be switched off', async ({ page }) => {
  await page.goto('/');
  const before = await late(page);
  await page.getByRole('button', { name: 'Find aircraft swaps' }).click();
  await expect(page.getByText(/swaps? would save/)).toBeVisible();
  expect(await late(page)).toBeLessThan(before);
  await page.getByLabel('Show the day with them').uncheck();
  expect(await late(page)).toBe(before);
});

test('a single flight can be held', async ({ page }) => {
  await page.goto('/#/aircraft?day=2026-12-16');
  await page.getByLabel('Search').fill('IndiGo');
  await page.locator('.board button').first().click();
  await page.locator('.strips select').first().selectOption('240');
  await expect(page.locator('.strips li').first()).toContainText('4 h late, held by you');
  await page.getByRole('link', { name: 'See what it does to the day' }).click();
  await expect(page.getByText(/hold \w+ in .* for 4 h/)).toBeVisible();
});

test('the day plays and pauses', async ({ page }) => {
  await page.goto('/');
  const time = page.locator('output');
  await expect(time).toHaveText('09:00');
  await page.getByRole('button', { name: 'Play the day' }).click();
  await expect(time).not.toHaveText('09:00');
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByLabel('Time of day').fill('600');
  await expect(time).toHaveText('14:00');
});

test('a failed download can be retried', async ({ page }) => {
  let fail = true;
  await page.route('**/data/2026-12-16.json', r => fail ? r.abort() : r.continue());
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'The flight data did not load' })).toBeVisible();
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('would leave late');
});

test('nonsense in the address is survived', async ({ page }) => {
  await page.goto('/#/?day=2026-12-16&close=XXX.5.9,DEL.x.y,BOM.300.100&hold=nobody.99.-4');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('all as they were flown');
});

for (const width of [320, 375, 768, 1280]) test(`every page fits and is accessible at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  for (const path of ['/', '/#/aircraft?day=2026-12-16&close=DEL.90.270', '/#/about']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.evaluate(axeCore.source);
    expect(await page.evaluate(async () => (await (window as never as { axe: typeof axeCore }).axe.run()).violations.map(v => `${v.id}: ${v.nodes[0]!.html}`))).toEqual([]);
  }
});
