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

test('the picture is drawn at least as finely as the screen shows it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 }); await page.goto('./');
  await ready(page); const drawn = () => page.locator('.picture canvas').evaluateAll(list => list.map(c => [(c as HTMLCanvasElement).width, c.clientWidth])); await expect.poll(drawn).toEqual([[1280, 1280]]);
  // Machines without a graphics chip begin with the still picture, and are far too slow for the others.
  await page.getByRole('button', { name: 'How it works' }).click(); const still = await page.getByRole('radio', { name: /Still/ }).isChecked(); await page.keyboard.press('Escape');
  for (const quality of still ? [] : ['Full', 'Light', 'Still']) { await page.getByRole('button', { name: 'How it works' }).click(); await page.getByRole('radio', { name: new RegExp(quality) }).click(); await page.keyboard.press('Escape'); await page.waitForTimeout(400); await expect.poll(drawn).toEqual([[1280, 1280]]); }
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

test('spinning the hand of the watch winds the day, and a flick runs on', async ({ page }) => {
  await page.goto('./'); await ready(page); await page.getByRole('button', { name: 'Pause' }).click(); await page.waitForTimeout(700); const watch = page.getByRole('slider', { name: /^Watch/ }), now = async () => Number(await watch.getAttribute('aria-valuenow'));
  await watch.focus(); const first = await now(); await page.keyboard.press('PageUp'); await expect.poll(now).toBe(first + 60); await page.keyboard.press('ArrowLeft'); await expect.poll(now).toBe(first + 55);
  const b = (await watch.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2, r = b.width * 0.36, angle = ((first + 55 + 240) % 60) / 60 * Math.PI * 2, to = (a: number) => page.mouse.move(x + Math.sin(a) * r, y - Math.cos(a) * r);
  await to(angle); await page.mouse.down(); for (let i = 1; i <= 24; i++) await to(angle + i / 24 * Math.PI * 2); await expect.poll(now).toBeGreaterThan(first + 112); expect(await now()).toBeLessThan(first + 118); await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(400); const rest = await now(); expect(rest).toBeLessThan(first + 118);
  await to(angle); await page.mouse.down(); for (let i = 1; i <= 6; i++) { await to(angle - i * 0.4); await page.waitForTimeout(12); } await page.mouse.up(); const loose = await now(); await expect.poll(now).toBeLessThan(loose - 5); await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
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
  await page.goto('./'); await ready(page); await expect(result(page)).toContainText('269'); await page.getByRole('button', { name: 'How it works' }).click(); await expect(page.getByRole('radio', { name: /Still/ })).toBeChecked();
});

test('with reduced motion the film waits to be started', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./'); await ready(page); await expect(page.getByRole('button', { name: 'Play' })).toBeVisible(); await expect(page.locator('.clock time')).toHaveText('08:22'); await page.waitForTimeout(700); await expect(page.locator('.clock time')).toHaveText('08:22');
});

for (const [width, height] of [[320, 640], [390, 844], [844, 390], [820, 1180], [1280, 800]] as const) test(`everything fits and is accessible at ${width} by ${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await page.goto('./'); await ready(page); await page.getByRole('button', { name: 'Pause' }).click(); await page.waitForTimeout(1300);
  const check = async (where: string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBeLessThanOrEqual(width);
    await page.evaluate(axe); const bad = await page.evaluate(async () => (await (window as unknown as { axe: { run: (o: object) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe.run({ rules: { 'color-contrast': { enabled: true } } })).violations.map(v => `${v.id}: ${v.nodes[0]!.html.slice(0, 120)}`)); expect(bad, where).toEqual([]);
  };
  await check('film'); const nav = page.getByRole('navigation', { name: 'Film' }).getByRole('button'); for (const b of await nav.all()) { if (!await b.isVisible()) continue; const r = (await b.boundingBox())!; expect([r.x >= 0, r.x + r.width <= width, r.y >= 0, r.y + r.height <= height], await b.innerText()).toEqual([true, true, true, true]); }
  const press = async (name: RegExp) => { await page.getByRole('navigation', { name: 'Film' }).getByRole('button', { name }).click(); await page.waitForTimeout(700); };
  await press(/Close an airport|Airports/); await check('airports'); await page.keyboard.press('Escape'); await press(/^Aircraft$/); await check('aircraft'); await page.getByRole('list', { name: 'Aircraft' }).getByRole('button').first().click(); await check('flights'); await page.getByRole('button', { name: 'Follow it in the film' }).click(); await page.waitForTimeout(500); await check('following');
  await press(/What it did|Result/); for (const name of ['Worst hit', 'Longest chains', 'Swaps that help']) { await chapter(page, name); await page.waitForTimeout(500); await check(name); } await press(/What it did|Result/);
  if (await page.getByRole('button', { name: 'More' }).isVisible()) { await press(/More/); await check('more'); await page.getByRole('button', { name: 'How it works' }).click(); } else await press(/How it works/); await page.waitForTimeout(600); await check('how');
});

const chapter = (page: Page, name: string) => page.getByRole('navigation', { name: 'What it did' }).getByRole('button', { name }).click();

test('swaps are found, and can be switched on and off', async ({ page }) => {
  await page.goto('./'); await ready(page); await page.getByRole('button', { name: 'What it did' }).click(); await chapter(page, 'Swaps that help');
  const without = page.getByRole('button', { name: /late without swaps/ }), swapped = page.getByRole('button', { name: /late with \d+ swap/ }); await expect(without).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 }); await expect(without).toContainText('269');
  const fewer = Number((await swapped.innerText()).match(/\d+/)![0]); expect(fewer).toBeLessThan(269); await swapped.click(); await expect(result(page)).toContainText(`${fewer} flights leave late`);
  await without.click(); await expect(result(page)).toContainText('269 flights leave late');
});

test('a single flight can be held in the list, and released', async ({ page }) => {
  await page.goto('./#/?day=2026-12-16'); await ready(page); await page.getByRole('button', { name: 'Aircraft', exact: true }).click(); await page.keyboard.type('VT-ICB'); await page.getByRole('list', { name: 'Aircraft' }).getByRole('button').click();
  const more = page.getByRole('button', { name: 'Hold IGO2164 15 minutes longer' }); for (let i = 0; i < 4; i++) await more.click(); await expect(result(page)).toContainText('1 flight held. 6 flights leave late: 1 held directly, 5 because their aircraft came in late.'); expect(address(page)).toBe('#/?day=2026-12-16&hold=VT-ICB.0.60');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Hold IGO2164 15 minutes less' }).click(); await expect(result(page)).toContainText('Nothing is closed'); expect(address(page)).toBe('#/?day=2026-12-16');
});

test('an aircraft can be followed, its flights dragged on the day line, and the link keeps both', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 }); await page.goto('./#/?day=2026-12-16'); await ready(page); await page.getByRole('button', { name: 'Aircraft', exact: true }).click(); await page.keyboard.type('VT-ICB'); await page.getByRole('list', { name: 'Aircraft' }).getByRole('button').click(); await page.getByRole('button', { name: 'Follow it in the film' }).click();
  await expect(page.locator('.line')).toContainText('VT-ICB'); const flight = page.getByRole('slider', { name: 'Hold IGO2164, Delhi to Jaipur' }), b = (await flight.locator('line').last().boundingBox())!; await page.mouse.move(b.x + b.width / 2, b.y); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 + 60, b.y, { steps: 6 }); await page.mouse.up();
  await expect(flight).toHaveAttribute('aria-valuetext', /^held /); await expect(result(page)).toContainText('1 flight held'); const link = page.url(), said = await result(page).textContent(); expect(address(page)).toMatch(/hold=VT-ICB\.0\.\d+&follow=VT-ICB$/);
  await page.goto('about:blank'); await page.goto(link); await expect(result(page)).toHaveText(said!); await expect(page.locator('.tracked')).toContainText('VT-ICB'); await page.getByRole('button', { name: 'Stop following' }).click(); await expect(page.locator('.tracked')).toHaveCount(0);
});

test('the result shows the worst hit airports and the longest chains, then the film goes on', async ({ page }) => {
  await page.goto('./'); await ready(page); await page.getByRole('button', { name: 'Pause' }).click(); const before = await page.locator('.clock time').textContent(); await page.getByRole('button', { name: 'What it did' }).click(); const told = page.getByRole('complementary', { name: 'What it did' });
  await expect(told.getByRole('listitem').first()).toContainText('Delhi'); await expect(told.getByRole('listitem').first()).toContainText('129 of 445 departures late, 58 because of their aircraft');
  await chapter(page, 'Longest chains'); await expect(told.getByRole('listitem').first()).toContainText('8 late'); await expect(told).toContainText('Begins with IGO2164 in Delhi, 1 h 51 min late.'); await page.keyboard.press('Escape'); await expect(told).toHaveCount(0); await expect(page.locator('.clock time')).toHaveText(before!);
  await page.getByRole('button', { name: 'What it did' }).click(); await expect(page.locator('.clock time')).toHaveText('05:00'); await page.getByRole('button', { name: 'Play', exact: true }).click(); await expect(told).toHaveCount(0); await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
});

test('How it works lets you delay a real aircraft, and names its sources', async ({ page }) => {
  await page.goto('./#/about?day=2026-12-16'); const how = page.getByRole('dialog', { name: 'How it works' }); await expect(how).toContainText('Held for 1 h, 6 of its 8 flights leave late'); await how.getByRole('slider').first().focus(); for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft'); await expect(how).toContainText('Nothing is held, so it flies as it did.');
  await expect(how).toContainText('13.8 min'); await expect(how.getByRole('link', { name: 'adsb.lol' })).toBeVisible(); await expect(how.getByRole('link', { name: 'Open Database License' })).toBeVisible(); await expect(how).toContainText('is not for planning real flights');
});
