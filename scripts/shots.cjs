/* Screenshot harness. Drives the real app in a real browser and writes pictures plus a report.
   The report matters as much as the pictures: it says which state each frame is in and what broke.
   Run in CI (see .github/workflows/screens.yml), or locally where a browser exists. */
'use strict';
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, process.env.SHOTS_DIR || 'screens');
const PORT = Number(process.env.SHOT_PORT || 4181);
const BASE = `http://127.0.0.1:${PORT}`;
const want = process.argv.slice(2).filter(Boolean);
const lines = [];
const log = s => { lines.push(s); console.log(s); };

const VIEWPORTS = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
  phone: { width: 390, height: 844, deviceScaleFactor: 2 }
};

/* A flow is a name, the state it should end in, and the buttons that get it there.
   Clicks go through element.click() rather than the mouse, so an overlapping decoration
   cannot swallow the press and silently photograph the same screen again. */
const FLOWS = [
  { id: '00-probe', note: 'diagnostic: what the entry shell really is', steps: [], probe: true },
  { id: '01-splash', state: 'splash', note: 'boot screen, as the app opens', steps: [] },
  { id: '02-career-centre', state: 'menu', note: 'the save select', steps: ['[data-entry="menu"]'] },
  { id: '03-two-roads', state: 'paths', note: 'new game, path choice', steps: ['[data-entry="menu"]', '[data-entry="new"]'] },
  { id: '04-manager-file', state: null, note: 'character creation', steps: ['[data-entry="menu"]', '[data-entry="new"]', '[data-entry="found"]'] },
  { id: '05-world-guide', state: null, note: 'nation dossier', steps: ['[data-entry="menu"]', '[data-entry="new"]', '[data-entry="found"]', '[data-entry="countries"]'] }
];

async function waitForServer(url, ms = 40000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const r = await fetch(url, { cache: 'no-store' }); if (r.ok) return true; } catch {}
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error(`preview did not answer on ${url}`);
}

async function freeze(page) {
  await page.addStyleTag({ content: '*,*::before,*::after{animation-duration:.001s!important;animation-delay:0s!important;transition-duration:.001s!important}' });
  await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
  await page.waitForTimeout(300);
}

/* What is on the glass, in words, so a wrong frame cannot pass as a right one. */
async function describe(page) {
  return page.evaluate(() => {
    const root = document.getElementById('careerStart');
    const panel = document.getElementById('careerEntry');
    const text = (panel?.innerText || '').replace(/\s+/g, ' ').trim();
    const boxes = [...(panel?.querySelectorAll('button,a,input,select') || [])].filter(el => el.offsetParent !== null).length;
    const entries = [...(panel?.querySelectorAll('[data-entry]') || [])].map(el => `${el.tagName.toLowerCase()}:${el.dataset.entry}`).slice(0, 14);
    return { state: root?.dataset.entry || '', controls: boxes, entries, errors: (window.__ltErr || []).slice(0, 3), words: text.slice(0, 220) };
  });
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  const server = spawn(process.execPath, [path.join(ROOT, 'preview.cjs')], {
    cwd: ROOT, env: { ...process.env, PORT: String(PORT), LIVE_PORT: String(PORT + 1) }, stdio: 'ignore'
  });
  process.on('exit', () => { try { server.kill(); } catch {} });
  await waitForServer(`${BASE}/`);

  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  let shots = 0, fails = 0;

  for (const flow of FLOWS) {
    if (want.length && !want.some(w => flow.id.includes(w))) continue;
    if (flow.probe) {
      const context = await browser.newContext({ viewport: VIEWPORTS.desktop, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await page.goto(`${BASE}/`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('#careerEntry [data-entry]', { timeout: 30000 });
      let findings = [];
      try {
      findings = await page.evaluate(async () => {
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        const out = [];
        const starts = [...document.querySelectorAll('[id="careerStart"]')];
        const panels = [...document.querySelectorAll('[id="careerEntry"]')];
        out.push(`careerStart nodes=${starts.length} careerEntry nodes=${panels.length}`);
        starts.forEach((st, i) => out.push(` start[${i}] entry=${st.dataset.entry} html=${st.innerHTML.length} visible=${st.offsetParent !== null}`));
        panels.forEach((p, i) => out.push(` panel[${i}] html=${p.innerHTML.length} entryButtons=${p.querySelectorAll('[data-entry]').length} parent=${p.parentElement?.id || p.parentElement?.tagName}`));
        const btns = [...document.querySelectorAll('[data-entry="menu"]')];
        out.push(`menu buttons=${btns.length}`);
        for (const b of btns) {
          b.click();
          await sleep(500);
          out.push(` after .click(): starts=${starts.map(s => s.dataset.entry).join('/')}`);
        }
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await sleep(500);
        out.push(` after Enter: starts=${starts.map(s => s.dataset.entry).join('/')}`);
        return out;
      });
      } catch (err) { log(`probe FAILED: ${String(err.message).split('\n')[0]}`); }
      findings.forEach(f => log(`probe ${f}`));
      await context.close();
      continue;
    }
    for (const [name, vp] of Object.entries(VIEWPORTS)) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor,
        reducedMotion: 'reduce', colorScheme: 'dark'
      });
      const page = await context.newPage();
      await page.addInitScript(() => {
        window.__ltErr = [];
        addEventListener('error', e => window.__ltErr.push(String(e.message).slice(0, 200)));
        addEventListener('unhandledrejection', e => window.__ltErr.push('rejection: ' + String((e.reason && e.reason.message) || e.reason).slice(0, 200)));
      });
      const jsErrors = [];
      page.on('pageerror', e => jsErrors.push(String(e.message).slice(0, 160)));
      const file = path.join(OUT, `${flow.id}-${name}.jpg`);
      try {
        await page.goto(`${BASE}/`, { waitUntil: 'load', timeout: 60000 });
        await page.waitForSelector('#careerEntry [data-entry]', { timeout: 30000 });
        for (const sel of flow.steps) {
          await page.waitForSelector(sel, { timeout: 8000 });
          await page.$eval(sel, el => el.click());
          await page.waitForTimeout(320);
        }
        if (flow.state) await page.waitForFunction(s => document.getElementById('careerStart')?.dataset.entry === s, flow.state, { timeout: 8000 });
        await freeze(page);
        const info = await describe(page);
        await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
        shots++;
        log(`shot  ${flow.id}-${name}  state=${info.state}  controls=${info.controls}  entries=${info.entries.join(',')}`);
        if (info.errors.length || jsErrors.length) log(`      errors: ${[...info.errors, ...jsErrors].slice(0, 3).join(' | ')}`);
        log(`      words: ${info.words}`);
      } catch (err) {
        fails++;
        log(`FAIL  ${flow.id}-${name}  ${String(err.message).split('\n')[0]}`);
        try {
          const info = await describe(page);
          log(`      state=${info.state}  controls=${info.controls}  entries=${info.entries.join(',')}`);
          if (info.errors.length || jsErrors.length) log(`      errors: ${[...info.errors, ...jsErrors].slice(0, 3).join(' | ')}`);
          log(`      words: ${info.words}`);
        } catch {}
        try { await page.screenshot({ path: file, type: 'jpeg', quality: 88 }); } catch {}
      }
      await context.close();
    }
  }

  await browser.close();
  server.kill();
  log(`\n${shots} shots, ${fails} failed, ${VIEWPORTS.desktop.width}x${VIEWPORTS.desktop.height} and ${VIEWPORTS.phone.width}x${VIEWPORTS.phone.height}`);
  fs.writeFileSync(path.join(OUT, 'report.txt'), lines.join('\n') + '\n');
  if (!shots) process.exit(1);
}

main().catch(err => {
  console.error(err);
  try { fs.writeFileSync(path.join(OUT, 'report.txt'), lines.join('\n') + `\nHARNESS STOPPED: ${err && err.message}\n`); } catch {}
  process.exit(1);
});
