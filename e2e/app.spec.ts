import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
let errors: string[] = [];
test.beforeEach(({ page }) => { errors = []; page.on('pageerror', e => errors.push(e.message)); });
test.afterEach(() => expect(errors).toEqual([]));

/** What the page tells people who cannot see the film. It always states the whole result. */
const result = (page: Page) => page.getByRole('region', { name: 'The day' }).getByRole('status');
const ready = (page: Page) => expect(page.locator('#film')).toHaveClass(/ready/, { timeout: 20_000 });
const address = (page: Page) => decodeURIComponent(new URL(page.url()).hash);

test('the first visit shows a worked example', async ({ page }) => {
  await page.goto('./'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('What does one closed runway do to a whole day of flying?');
  await expect(result(page)).toHaveText('Delhi closed from 05:30 to 08:30. 269 flights leave late: 95 held directly, 174 because their aircraft came in late.');
  await ready(page); expect(address(page)).toBe('#/?day=2026-12-16&close=DEL.90.270');
});

test('changing the hours changes the day, and the address brings it back', async ({ page }) => {
  await page.goto('./'); await ready(page); const end = page.getByRole('slider', { name: 'Delhi opens again' }); await expect(end).toHaveAttribute('aria-valuetext', '08:30');
  await end.focus(); await page.keyboard.press('PageUp'); await expect(end).toHaveAttribute('aria-valuetext', '09:30'); await expect(result(page)).not.toContainText('269'); const said = await result(page).textContent(), link = page.url();
  await page.goto('about:blank'); await page.goto(link); await expect(result(page)).toHaveText(said!); await expect(page.getByRole('slider', { name: 'Delhi opens again' })).toHaveAttribute('aria-valuetext', '09:30');
});

test('the hours can be dragged on the day line', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 }); await page.goto('./'); await ready(page); const line = page.getByRole('slider', { name: 'Delhi opens again' }).locator('line'), b = (await line.boundingBox())!, y = b.y + b.height - 12;
  await page.mouse.move(b.x, y); await page.mouse.down(); await page.mouse.move(b.x + 120, y, { steps: 6 }); await page.mouse.up(); await expect(page.getByRole('slider', { name: 'Delhi opens again' })).not.toHaveAttribute('aria-valuetext', '08:30'); expect(address(page)).not.toContain('DEL.90.270');
});

test('with nothing closed, the real day is shown', async ({ page }) => {
  await page.goto('./'); await page.getByRole('button', { name: /Close an airport|Airports/ }).click(); await page.getByRole('dialog').getByRole('button', { name: /Reopen/ }).click(); await page.getByRole('button', { name: 'Back' }).click();
  await expect(result(page)).toHaveText('Nothing is closed. 2,934 flights, all as they were flown.'); expect(address(page)).toBe('#/?day=2026-12-16');
});

test('an airport can be closed from the picture with the keyboard, and from the list by name', async ({ page }) => {
  await page.goto('./'); await ready(page); const kolkata = page.getByRole('button', { name: 'Close Kolkata' }); await kolkata.focus(); await page.keyboard.press('Enter'); await expect(result(page)).toContainText('Kolkata closed from 05:30 to 08:30');
  await page.getByRole('button', { name: 'Close an airport' }).click(); await page.keyboard.type('pun'); await expect(page.getByRole('list', { name: 'Airports' }).getByRole('listitem')).toHaveCount(1); await page.getByRole('button', { name: 'close Pune too' }).click();
  await expect(result(page)).toContainText('Pune closed'); expect(address(page)).toBe('#/?day=2026-12-16&close=CCU.90.270,PNQ.90.270');
});

test('an airport can be pressed on the land itself', async ({ page }) => {
  await page.goto('./#/?day=2026-12-16'); await ready(page); await page.getByRole('button', { name: 'Pause' }).click(); await page.waitForTimeout(1200);
  const b = (await page.getByRole('button', { name: 'Close Mumbai' }).boundingBox())!; await page.mouse.click(b.x - 4, b.y + b.height / 2); await expect(result(page)).toContainText('Mumbai closed');
});

test('the day plays, pauses and can be moved', async ({ page }) => {
  await page.goto('./'); await ready(page); const time = page.locator('.clock time'), first = await time.textContent(); await expect(time).not.toHaveText(first!, { timeout: 8000 });
  await page.getByRole('button', { name: 'Pause' }).click(); const still = await time.textContent(); await page.waitForTimeout(700); expect(await time.textContent()).toBe(still);
  const sun = page.getByRole('slider', { name: 'Time of day' }); await sun.focus(); await page.keyboard.press('End'); await expect(time).toHaveText('05:00'); await expect(page.locator('.line')).toHaveText('269 flights left late. 174 of them only because their own aircraft came in late.');
  await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();
});

test('another day can be chosen, and the closed airports stay closed', async ({ page }) => {
  await page.goto('./'); await page.getByRole('button', { name: 'Wednesday, 16 December 2026' }).click(); await page.getByRole('button', { name: /18.*Friday/ }).click();
  await expect(page.getByRole('button', { name: 'Friday, 18 December 2026' })).toBeVisible(); await expect(result(page)).toContainText('Delhi closed'); expect(address(page)).toBe('#/?day=2026-12-18&close=DEL.90.270');
});

test('old links to every page still open the same scenario', async ({ page }) => {
  for (const path of ['#/', '#/aircraft', '#/about']) { await page.goto('about:blank'); await page.goto(`./${path}?day=2026-12-16&close=DEL.90.270,BOM.300.420&hold=VT-ICB.1.60`); await expect(result(page)).toContainText('Delhi closed from 05:30 to 08:30, Mumbai closed from 09:00 to 11:00 and 1 flight held'); }
});

test('a failed download can be retried', async ({ page }) => {
  let broken = true; await page.route('**/data/index.json', r => broken ? r.abort() : r.continue()); await page.goto('./'); await expect(page.getByRole('heading', { name: 'The flight data did not load.' })).toBeVisible();
  broken = false; await page.getByRole('button', { name: 'Try again' }).click(); await expect(result(page)).toContainText('269');
});

test('nonsense in the address is survived', async ({ page }) => {
  await page.goto('./#/?day=1999-01-01&close=XXX.5.9,DEL.abc.99999,BOM&hold=nobody.7.3'); await expect(result(page)).toContainText('Delhi closed from 04:00 to 04:00'); await ready(page);
});

test('without WebGL the still picture tells the same story', async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith('webgl') ? null : (get as Function).call(this, kind, ...rest); } as typeof get; });
  await page.goto('./'); await ready(page); await expect(result(page)).toContainText('269'); await page.getByRole('button', { name: 'About' }).click(); await expect(page.getByRole('radio', { name: /Still/ })).toBeChecked();
});

test('with reduced motion the film waits to be started', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./'); await ready(page); await expect(page.getByRole('button', { name: 'Play' })).toBeVisible(); await expect(page.locator('.clock time')).toHaveText('08:22'); await page.waitForTimeout(700); await expect(page.locator('.clock time')).toHaveText('08:22');
});

for (const [width, height] of [[320, 640], [390, 844], [844, 390], [768, 1024], [1280, 800]] as const) test(`everything fits and is accessible at ${width} by ${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await page.goto('./'); await ready(page); await page.getByRole('button', { name: 'Pause' }).click(); await page.waitForTimeout(1300);
  const check = async (where: string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBeLessThanOrEqual(width);
    await page.evaluate(axe); const bad = await page.evaluate(async () => (await (window as unknown as { axe: { run: (o: object) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe.run({ rules: { 'color-contrast': { enabled: true } } })).violations.map(v => `${v.id}: ${v.nodes[0]!.html.slice(0, 120)}`)); expect(bad, where).toEqual([]);
  };
  await check('film'); const nav = page.getByRole('navigation', { name: 'Film' }).getByRole('button'); for (const b of await nav.all()) { const r = (await b.boundingBox())!; expect([r.x >= 0, r.x + r.width <= width, r.y >= 0, r.y + r.height <= height], await b.innerText()).toEqual([true, true, true, true]); }
  await nav.nth(1).click(); await page.waitForTimeout(600); await check('airports'); await page.keyboard.press('Escape'); await nav.last().click(); await page.waitForTimeout(600); await check('about');
});

// These two features come back in the next step of the redesign, as parts of the film.
test.fixme('swaps are found, and can be switched off', () => {});
test.fixme('a single flight can be held', () => {});
