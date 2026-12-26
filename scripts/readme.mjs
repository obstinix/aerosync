// Makes every picture in the README from the running film, so none of them can show something the site does not do.
// Needs the development server and Chrome: node scripts/readme.mjs http://localhost:5173/ [pictures|loop|banner,close,...]
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const address = process.argv[2] ?? 'http://localhost:5173/', only = process.argv[3], out = 'assets/readme/', browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
mkdirSync(out, { recursive: true });
const EXAMPLE = '#/?day=2026-12-16&close=DEL.90.270', wait = (p, ms) => p.waitForTimeout(ms), nav = (p, name) => p.getByRole('navigation', { name: 'Film' }).getByRole('button', { name }).click();
const open = async (width, height, hash = EXAMPLE, scale = 1) => { const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale }); await p.addInitScript(() => localStorage.setItem('aerosync.picture', 'full')); await p.goto(address + hash); await p.waitForSelector('#film.ready'); return p; };
const at = async (p, minute) => { await p.evaluate(m => { const f = window.__player; f.play(false); f.seek(m); }, minute); await wait(p, 3200); };
const save = async (p, name, quality = 82, size = null) => { const shot = await p.screenshot({ type: 'png' }), q = await browser.newPage(); const data = await q.evaluate(async ({ url, quality, size }) => { const i = new Image(); i.src = url; await i.decode(); const w = size ?? i.width, c = Object.assign(document.createElement('canvas'), { width: w, height: Math.round(i.height * w / i.width) }), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', quality / 100); }, { url: `data:image/png;base64,${shot.toString('base64')}`, quality, size }); writeFileSync(`${out}${name}.webp`, Buffer.from(data.split(',')[1], 'base64')); await q.close(); };

/** A page in the type and colours of the site, for the banner, the chart and the phones. */
const font = w => `@font-face{font-family:Spectral;font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/spectral/files/spectral-latin-${w}-normal.woff2`).toString('base64')})}`, look = `<style>${[200, 300, 400].map(font).join('')}*{margin:0;box-sizing:border-box}body{background:#05070c;color:#fff4e2;font:300 24px/1.3 Spectral;font-feature-settings:"lnum","tnum"}</style>`;
const page = async (width, height, html) => { const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }); await p.setContent(look + html); await p.evaluate(() => document.fonts.ready); await wait(p, 200); return p; };

const pictures = {
  async banner() { const p = await open(1600, 860); await p.addStyleTag({ content: '#film{grid-template-rows:1fr 0!important}.band,.clock,.labels,.stage::after{display:none!important}h1,h1.gone{opacity:1!important;filter:none!important;font-size:84px!important;bottom:52px!important;left:60px!important}.brand{left:60px!important;top:44px!important;font-size:38px!important;gap:20px!important}.mark{width:78px;height:52px}*{transition:none!important;animation:none!important}' }); await p.setViewportSize({ width: 1600, height: 640 }); await at(p, 1500); await wait(p, 1500); await save(p, 'banner', 88); },
  async close() { const p = await open(1440, 900); await at(p, 256); await save(p, 'close', 82, 1200); },
  async watch() { const p = await open(1440, 900, EXAMPLE, 2); await at(p, 409); const b = await p.locator('.watch').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await wait(p, 500); await p.evaluate(() => { document.querySelector('.watch title').remove(); }); const q = await p.screenshot({ clip: { x: 620, y: 0, width: 820, height: 240 } }); const r = await page(1200, 351, `<img style="width:1200px;display:block" src="data:image/png;base64,${q.toString('base64')}">`); await save(r, 'watch', 86); },
  async follow() { const p = await open(1440, 900, `${EXAMPLE}&follow=VT-ICB`); await at(p, 566); await save(p, 'follow', 82, 1200); },
  async hold() { const p = await open(1440, 900, '#/?day=2026-12-16&hold=VT-ICB.2.90&follow=VT-ICB'); await at(p, 566); await p.getByRole('button', { name: 'Its flights' }).click(); await wait(p, 900); await save(p, 'hold', 82, 1200); },
  async result() { const p = await open(1440, 900); await wait(p, 600); await nav(p, 'What it did'); await wait(p, 4200); await save(p, 'worst', 82, 1200); await p.locator('.after nav button').nth(1).click(); await wait(p, 3200); await save(p, 'chains', 82, 1200); await p.locator('.after nav button').nth(2).click(); await p.locator('.switch button').nth(1).click({ timeout: 20000 }); await wait(p, 2600); await save(p, 'swaps', 82, 1200); },
  async whole() { const p = await open(1440, 900); await at(p, 1500); await wait(p, 1500); await save(p, 'whole', 82, 1200); },
  async phones() {
    const shots = []; for (const [hash, minute, view] of [[EXAMPLE, 256], [`${EXAMPLE}&follow=VT-ICB`, 566], [EXAMPLE, 1500, true]]) { const p = await open(390, 844, hash, 2); if (view) { await wait(p, 500); await nav(p, 'Result'); await wait(p, 4200); } else await at(p, minute); shots.push((await p.screenshot({ type: 'png' })).toString('base64')); }
    const p = await page(1200, 800, `<style>body{display:flex;justify-content:center;gap:46px;padding:36px 0}img{height:728px;border-radius:30px;outline:1px solid rgb(255 244 226 / .22)}</style>${shots.map(s => `<img src="data:image/png;base64,${s}">`).join('')}`); await save(p, 'phones', 84);
  },
  async accuracy() {
    const { error, lateBefore } = JSON.parse(readFileSync('public/data/backtest.json', 'utf8')), rows = [['AeroSync', error.model, 1], ['Assuming the same delay again', error.sameDelay], ['Assuming it leaves on time', error.onTime]], most = Math.max(...rows.map(r => r[1]));
    const p = await page(1200, 292, `<style>body{padding:34px 48px}p{font-size:25px;margin-bottom:20px}div{display:grid;grid-template-columns:380px 1fr;align-items:center;padding:9px 0}span{display:flex;align-items:center;gap:18px;font-size:34px;font-weight:200}i{height:4px;background:#b9b4ab}.us{color:#ffe2ae}.us i{height:9px;background:#ff9a4a}</style><p>Average error for the next departure of a late aircraft, ${lateBefore} flights</p>${rows.map(([n, v, us]) => `<div class="${us ? 'us' : ''}">${n}<span><i style="width:${v / most * 540}px"></i>${v} min</span></div>`).join('')}`); await save(p, 'accuracy', 90);
  },
  /** Between the sections the sun moves on, from before dawn at the top of the page to the next night at its end. */
  async lines() {
    const { sunHeight } = await import('../src/film/camera.ts'), n = 9, X = m => 40 + m / 1500 * 1120, Y = m => 40 - sunHeight(m) * 30, path = (a, b) => `M${Array.from({ length: 60 }, (_, i) => { const m = a + (b - a) * i / 59; return `${X(m).toFixed(1)} ${Y(m).toFixed(1)}`; }).join('L')}`;
    for (let i = 0; i < n; i++) { const m = 60 + i * 1380 / (n - 1), up = sunHeight(m) > -0.02; writeFileSync(`${out}line-${i + 1}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 80"><rect width="1200" height="80" rx="4" fill="#05070c"/><path d="M40 40H1160" stroke="#fff4e2" stroke-opacity=".22"/><path d="${path(0, 1500)}" fill="none" stroke="#fff4e2" stroke-opacity=".6" stroke-width="1.4"/><path d="${path(90, 270)}" fill="none" stroke="#ff9a4a" stroke-width="5"/>${up ? `<circle cx="${X(m).toFixed(1)}" cy="${Y(m).toFixed(1)}" r="20" fill="#ffe2ae" opacity=".15"/>` : ''}<circle cx="${X(m).toFixed(1)}" cy="${Y(m).toFixed(1)}" r="9" fill="${up ? '#ffe2ae' : '#05070c'}" stroke="#ffe2ae" stroke-width="1.8"/></svg>\n`); }
  },
};
/** The key moment as a loop: Delhi goes dark, the aircraft wait, the delay travels, and the whole day in one exposure. */
async function loop() {
  const p = await browser.newPage({ viewport: { width: 1200, height: 750 } });
  await p.addInitScript(() => { localStorage.setItem('aerosync.picture', 'full'); let t = 0, id = 0; const q = new Map(); window.requestAnimationFrame = f => { q.set(++id, f); return id; }; window.cancelAnimationFrame = i => q.delete(i); performance.now = () => t; window.__tick = ms => { t += ms; const c = [...q.values()]; q.clear(); for (const f of c) f(t); }; });
  await p.goto(address + EXAMPLE); await p.waitForSelector('h1'); await p.addStyleTag({ content: 'h1{display:none!important}*{transition:none!important;animation:none!important}.labels{opacity:1!important}.line{opacity:1!important}' });
  const step = n => p.evaluate(n => { for (let i = 0; i < n; i++) window.__tick(1000 / 60); }, n); for (let i = 0; i < 40; i++) { await step(4); await wait(p, 60); if (await p.locator('#film.ready').count() && i > 25) break; }
  await p.evaluate(() => { window.__player.minute = 80; window.__player.play(true); }); await step(6);
  const fps = 12, seconds = 12.5, width = 820, height = 512, frames = [], q = await browser.newPage();
  for (let i = 0; i < fps * seconds; i++) {
    if (i === Math.round(fps * 9.2)) await p.evaluate(() => { window.__player.minute = 1462; });
    await step(5); const url = `data:image/jpeg;base64,${(await p.screenshot({ type: 'jpeg', quality: 96 })).toString('base64')}`, light = Math.min(1, (fps * seconds - 1 - i) / (fps * 0.6));
    const data = await q.evaluate(async ({ url, width, height, light }) => { const m = new Image(); m.src = url; await m.decode(); const c = Object.assign(document.createElement('canvas'), { width, height }), g = c.getContext('2d', { alpha: false }); g.fillStyle = '#05070c'; g.fillRect(0, 0, width, height); g.globalAlpha = light; g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, width, height); return c.toDataURL('image/webp', 0.55); }, { url, width, height, light }); frames.push(Buffer.from(data.split(',')[1], 'base64'));
  }
  writeFileSync(`${out}loop.webp`, animate(frames, width, height, Math.round(1000 / fps)));
}
/** Puts finished WebP pictures into one endless animation. Every frame is whole, so no block of an old frame can stay behind. */
function animate(frames, width, height, ms) {
  const three = n => Buffer.from([n & 255, (n >> 8) & 255, (n >> 16) & 255]), chunk = (id, body) => { const size = Buffer.alloc(4); size.writeUInt32LE(body.length); return Buffer.concat([Buffer.from(id), size, body, Buffer.alloc(body.length % 2)]); };
  const picture = f => { for (let i = 12; i < f.length;) { const id = f.toString('latin1', i, i + 4), n = f.readUInt32LE(i + 4) + 8, end = i + n + n % 2; if (id === 'VP8 ' || id === 'VP8L') return f.subarray(i, end); i = end; } throw new Error('no picture in this frame'); };
  const body = Buffer.concat([Buffer.from('WEBP'), chunk('VP8X', Buffer.concat([Buffer.from([2, 0, 0, 0]), three(width - 1), three(height - 1)])), chunk('ANIM', Buffer.from([12, 7, 5, 255, 0, 0])), ...frames.map(f => chunk('ANMF', Buffer.concat([three(0), three(0), three(width - 1), three(height - 1), three(ms), Buffer.from([2]), picture(f)])))]), size = Buffer.alloc(4); size.writeUInt32LE(body.length);
  return Buffer.concat([Buffer.from('RIFF'), size, body]);
}
await Promise.all([...(only === 'loop' ? [] : only && only !== 'pictures' ? only.split(',').map(k => pictures[k]()) : Object.values(pictures).map(f => f())), ...(only === 'loop' || !only ? [loop()] : [])]);
await browser.close();
