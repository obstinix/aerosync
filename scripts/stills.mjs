// Takes the four pictures that the still version draws on, from the film itself. Needs `npm run dev` on port 5173, or another address as the first argument, and Chrome.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const address = process.argv[2] ?? 'http://localhost:5173/', out = 'src/film/stills', taken = { night: 1300, dawn: 200, noon: 480, dusk: 800 };
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
await Promise.all([['wide', 2.4, 900, 1440], ['tall', 1, 1200, 500]].map(async ([name, ratio, height, w]) => {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.addInitScript(() => localStorage.setItem('aerosync.picture', 'full')); await page.goto(address); await page.waitForFunction(() => window.__player?.screen);
  for (const [when, minute] of Object.entries(taken)) {
    const data = await page.evaluate(async ({ minute, ratio, height, tall }) => {
      const { poseAt } = await import('/src/film/camera.ts'), p = window.__player, t = p.tale, s = p.screen; p.play(false); p.dispose = () => {}; p.tick = () => {}; p.screen = null;
      s.tell({ ...t, waits: [], hurts: [], hero: null, day: { planes: [] }, change: { closures: [], holds: [], swaps: [] } }); s.size(height * ratio, height);
      const canvas = document.querySelector('.picture canvas'), pose = poseAt(540, 0, { x: 0, z: 0, spread: 0 }, tall); for (let i = 0; i < 4; i++) s.draw({ minute, pose, dark: [], hero: 0, whole: 0, rise: 0, lit: [-1, -1] });
      const url = canvas.toDataURL('image/webp', 0.8); p.screen = s; return url;
    }, { minute, ratio, height, tall: name === 'tall' });
    writeFileSync(`${out}/${name}-${when}.webp`, Buffer.from(data.split(',')[1], 'base64'));
  }
}));
await browser.close();
