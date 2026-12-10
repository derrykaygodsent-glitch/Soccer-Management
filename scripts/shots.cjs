/* Screenshot harness. Drives the real app in a real browser and writes PNGs to ./screens.
   Run locally with a browser present, or in CI (see .github/workflows/screens.yml). */
'use strict';
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, process.env.SHOTS_DIR || 'screens');
const PORT = Number(process.env.SHOT_PORT || 4181);
const LIVE_PORT = PORT + 1;
const BASE = `http://127.0.0.1:${PORT}`;
const want = process.argv.slice(2).filter(Boolean);

const VIEWPORTS = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
  phone: { width: 390, height: 844, deviceScaleFactor: 2 }
};

/* Each flow gets a clean context, clicks its way to a state, and is photographed at both widths. */
const FLOWS = [
  { id: '01-splash', note: 'boot screen, as the app opens', steps: [] },
  { id: '02-career-centre', note: 'the save select', steps: [{ click: '[data-entry="menu"]' }] },
  { id: '03-two-roads', note: 'new game, path choice', steps: [{ click: '[data-entry="menu"]' }, { click: '[data-entry="new"]' }] },
  { id: '04-manager-file', note: 'character creation', steps: [{ click: '[data-entry="menu"]' }, { click: '[data-entry="new"]' }, { click: '[data-entry="found"]' }] },
  { id: '05-world-guide', note: 'nation dossier', steps: [{ click: '[data-entry="menu"]' }, { click: '[data-entry="new"]' }, { click: '[data-entry="found"]' }, { click: '[data-entry="countries"]' }] }
];

async function waitForServer(url, ms = 40000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (r.ok) return true;
    } catch {}
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error(`preview did not answer on ${url}`);
}

async function freeze(page) {
  await page.addStyleTag({
    content: '*,*::before,*::after{animation-duration:.001s!important;animation-delay:0s!important;transition-duration:.001s!important}'
  });
  await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
  await page.waitForTimeout(350);
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  const server = spawn(process.execPath, [path.join(ROOT, 'preview.cjs')], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), LIVE_PORT: String(LIVE_PORT) },
    stdio: 'ignore'
  });
  process.on('exit', () => { try { server.kill(); } catch {} });

  await waitForServer(`${BASE}/`);
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });

  let shot = 0, failed = 0;
  for (const flow of FLOWS) {
    if (want.length && !want.some(w => flow.id.includes(w))) continue;
    for (const [name, vp] of Object.entries(VIEWPORTS)) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor, reducedMotion: 'reduce', colorScheme: 'dark' });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const file = path.join(OUT, `${flow.id}-${name}.png`);
      try {
        await page.goto(`${BASE}/`, { waitUntil: 'load', timeout: 60000 });
        await page.waitForSelector('#careerEntry [data-entry]', { timeout: 30000 });
        for (const step of flow.steps) {
          await page.click(step.click, { timeout: 8000 });
          await page.waitForTimeout(220);
        }
        await freeze(page);
        await page.screenshot({ path: file });
        shot++;
        console.log(`shot  ${flow.id}-${name}  (${flow.note})${errors.length ? `  [js errors: ${errors.slice(0, 2).join(' | ')}]` : ''}`);
      } catch (err) {
        failed++;
        console.log(`FAIL  ${flow.id}-${name}  ${String(err.message).split('\n')[0]}`);
        try { await page.screenshot({ path: file }); } catch {}
      }
      await context.close();
    }
  }

  await browser.close();
  server.kill();
  console.log(`\n${shot} shots, ${failed} failed, in ${OUT}`);
  if (!shot) process.exit(1);
}

main().catch(err => { console.error(err); process.exit(1); });
