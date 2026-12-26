// Makes the link preview and the home screen icon. Needs the development server and Chrome, like stills.mjs.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const address = process.argv[2] ?? 'http://localhost:5173/', browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript(() => localStorage.setItem('aerosync.picture', 'full')); await page.goto(address); await page.waitForFunction(() => window.__player?.screen); await page.waitForTimeout(600);
await page.addStyleTag({ content: '#film{grid-template-rows:1fr 0!important}.band,.clock,.labels{display:none!important}h1,h1.gone{opacity:1!important;filter:none!important;font-size:74px!important;bottom:44px!important}.brand{left:44px;top:34px;font-size:32px!important}.mark{width:66px;height:44px}:root{--side:44px}*{transition:none!important}' });
await page.evaluate(() => { const p = window.__player; p.play(false); p.minute = 1500; }); await page.waitForTimeout(3500); await page.screenshot({ path: 'public/preview.jpg', type: 'jpeg', quality: 86 });
await page.setViewportSize({ width: 180, height: 180 }); await page.setContent(`<style>*{margin:0}svg{display:block;width:180px;height:180px}</style>${readFileSync('public/icon.svg', 'utf8')}`); await page.screenshot({ path: 'public/icon-180.png' });
await browser.close();
