/* Screenshot harness. Drives the real app in a real browser and returns pictures plus a report.
   The report matters as much as the pictures: it says which state each frame is in, and what broke.

   Run in CI (see .github/workflows/screens.yml); artifacts are unreachable from this workspace,
   so the runner commits the folder back over git instead. Locally: node scripts/shots.cjs [ids]

   Notes learned the hard way:
   - Artifact upload skips dot directories.
   - The offline worker reloads the page once on a fresh profile, which undoes a click, so
     service workers are blocked here and every step re-asserts the state it means to reach. */
'use strict';
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

/* Playwright is not a dependency of the app: resolve it wherever it happens to live,
   which locally means the copy unpacked next to the browser in .cache/browser. */
let local = null;
try { local = require('./browser.cjs').ensure(); } catch (err) { local = null; }
function loadPlaywright() {
  const tries = ['playwright', 'playwright-core'];
  if (local) tries.push(path.join(local.modules, 'playwright-core'));
  for (const id of tries) { try { return require(id); } catch {} }
  throw new Error('no playwright available: run node scripts/browser.cjs');
}
const { chromium } = loadPlaywright();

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

/* A career has to exist before the save select can be photographed with one in it.
   Build it through the real studio, then come back to the front door. */
const BACK_TO_CENTRE = "history.replaceState({careerMenu:true},'');location.reload();";
const BUILD_A_CAREER = [
  { type: { sel: 'input[name="name"]', text: 'Marco Silvestri' } },
  { click: '.entry-form button[type="submit"]', state: 'circumstances' },
  { click: '.cs2-go', state: 'confirm' },
  { click: '.entry-form button[type="submit"]' },
  { run: BACK_TO_CENTRE, state: 'menu' }
];

/* A flow is a name, the state it should end in, and the presses that get it there.
   Clicks go through element.click() so an overlapping decoration cannot swallow the press
   and silently photograph the same screen again. */
const FLOWS = [
  { id: '00-probe', note: 'diagnostic: what the entry shell really is', probe: true, steps: [] },
  { id: '01-splash', note: 'boot screen, as the app opens', state: 'splash', steps: [] },
  { id: '02-career-centre', note: 'the save select', state: 'menu', steps: [{ click: '[data-entry="menu"]', state: 'menu' }] },
  { id: '02b-career-centre-with-a-career', note: 'the save select with a real save', state: 'menu',
    steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' }, ...BUILD_A_CAREER] },
  { id: '02c-menu-flat', note: 'the same menu without panels, our flat grammar', state: 'menu',
    steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' }, ...BUILD_A_CAREER,
            { run: "document.getElementById('careerStart').classList.add('is-flat')" }] },
  { id: '03-starting-ambition', note: 'new game, six beginnings', state: 'ambitions', steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }] },
  { id: '03d-choose-a-club', note: 'the takeover door: every league, every club, no ratings', state: 'clubs', steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="pickAmbition"][data-id="existing"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'clubs' }] },
  { id: '03g-takeover-in-the-dugout', note: 'a takeover career, from the club door to the first day in the job',
    steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="pickAmbition"][data-id="existing"]', state: 'ambitions' },
            { click: '[data-entry="chooseAmbition"]', state: 'clubs' }, { click: '[data-entry="pickClub"][data-club="Chelsea"]', state: 'clubs' }, { click: '[data-entry="takeClub"]', state: 'editor' },
            { type: { sel: 'input[name="name"]', text: 'Ama Boateng' } }, { click: '.entry-form button[type="submit"]', state: 'circumstances' }, { click: '.cs2-go', state: 'confirm' },
            { click: '.entry-form button[type="submit"]' }] },
  { id: '04d-manager-loaded', note: 'a saved file fills the form; a fresh career begins', state: 'editor',
    steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' },
            { type: { sel: 'input[name="name"]', text: 'Ama Boateng' } }, { click: '.entry-form button[type="submit"]', state: 'circumstances' },
            { click: '.cs2-go', state: 'confirm' }, { click: '.entry-form button[type="submit"]' },
            { run: "history.replaceState({careerMenu:true},'');location.reload()" }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' },
            { click: '[data-entry="loadManager"]', state: 'managers' }, { click: '[data-entry="useManager"]', state: 'editor' }] },
  { id: '04b-background-standing', note: 'the background chosen decides who already knows the manager', state: 'editor',
    steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' },
            { click: '.cv2-navbtn[data-section="background"]' }, { run: "document.querySelector('[data-entry]')&&document.querySelectorAll('input[name=job]')[2].click()" }, { type: { sel: 'input[name="name"]', text: 'Ama Boateng' } }] },
  { id: '04c-load-a-manager', note: 'a new save picks up a manager that already exists', state: 'managers',
    steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' },
            { type: { sel: 'input[name="name"]', text: 'Ama Boateng' } }, { click: '.entry-form button[type="submit"]', state: 'circumstances' },
            { click: '.cs2-go', state: 'confirm' }, { click: '.entry-form button[type="submit"]' },
            { run: "history.replaceState({careerMenu:true},'');location.reload()" }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' },
            { click: '[data-entry="loadManager"]', state: 'managers' }] },
  { id: '03i-takeover-confirm', note: 'the last look, with the club he is taking over named', state: 'confirm',
    steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="pickAmbition"][data-id="existing"]', state: 'ambitions' },
            { click: '[data-entry="chooseAmbition"]', state: 'clubs' }, { click: '[data-entry="pickClub"][data-club="Chelsea"]', state: 'clubs' }, { click: '[data-entry="takeClub"]', state: 'editor' },
            { type: { sel: 'input[name="name"]', text: 'Ama Boateng' } }, { click: '.entry-form button[type="submit"]', state: 'circumstances' }, { click: '.cs2-go', state: 'confirm' }] },
  { id: '03h-takeover-inbox', note: 'the sacking, the press and the board brief in the inbox',
    steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="pickAmbition"][data-id="existing"]', state: 'ambitions' },
            { click: '[data-entry="chooseAmbition"]', state: 'clubs' }, { click: '[data-entry="pickClub"][data-club="Chelsea"]', state: 'clubs' }, { click: '[data-entry="takeClub"]', state: 'editor' },
            { type: { sel: 'input[name="name"]', text: 'Ama Boateng' } }, { click: '.entry-form button[type="submit"]', state: 'circumstances' }, { click: '.cs2-go', state: 'confirm' },
            { click: '.entry-form button[type="submit"]' }, { run: "document.querySelector('[data-life=\"go\"][data-v=\"inbox\"]')?.click()" }] },
  { id: '03e-club-picked', note: 'a club chosen, the way in held open', state: 'clubs', steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="pickAmbition"][data-id="existing"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'clubs' }, { click: '[data-entry="pickClub"][data-club="Chelsea"]', state: 'clubs' }] },
  { id: '03b-starting-circumstances', note: 'the money and the home you begin with', state: 'circumstances', steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' }, { type: { sel: 'input[name="name"]', text: 'Marco Silvestri' } }, { click: '.entry-form button[type="submit"]', state: 'circumstances' }] },
  { id: '03c-confirm-your-journey', note: 'the last look before the career starts', state: 'confirm', steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' }, { type: { sel: 'input[name="name"]', text: 'Marco Silvestri' } }, { click: '.entry-form button[type="submit"]', state: 'circumstances' }, { click: '.cs2-go', state: 'confirm' }] },
  { id: '04-manager-file', note: 'character creation', state: 'editor', steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' }, { click: '[data-entry="blank"]', state: 'editor' }] },
  { id: '05-world-guide', note: 'nation dossier', state: 'countries', steps: [{ click: '[data-entry="menu"]', state: 'menu' }, { click: '[data-entry="new"]', state: 'ambitions' }, { click: '[data-entry="chooseAmbition"]', state: 'editor' }, { click: '[data-entry="countries"]', state: 'countries' }] }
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

async function press(page, step) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (step.type) {
        await page.fill(step.type.sel, step.type.text, { timeout: 8000 });
      } else if (step.run) {
        await page.evaluate(step.run);
      } else {
        await page.waitForSelector(step.click, { timeout: 8000 });
        await page.$eval(step.click, el => el.click());
      }
    } catch {}
    if (!step.state) { await page.waitForTimeout(450); return; }
    try {
      await page.waitForFunction(s => document.getElementById('careerStart')?.dataset.entry === s, step.state, { timeout: 5000 });
      await page.waitForTimeout(250);
      return;
    } catch {}
  }
  throw new Error(`could not reach state "${step.state}"`);
}



/* What is on the glass, in words, so a wrong frame cannot pass as a right one. */
async function describe(page) {
  return page.evaluate(() => {
    const root = document.getElementById('careerStart');
    const panel = document.getElementById('careerEntry');
    const text = (panel?.innerText || '').replace(/\s+/g, ' ').trim();
    const controls = [...(panel?.querySelectorAll('button,a,input,select') || [])].filter(el => el.offsetParent !== null).length;
    const entries = [...(panel?.querySelectorAll('[data-entry]') || [])].map(el => `${el.tagName.toLowerCase()}:${el.dataset.entry}`).slice(0, 14);
    return { state: root?.dataset.entry || '', controls, entries, errors: (window.__ltErr || []).slice(0, 3), words: text.slice(0, 200) };
  });
}

async function probe(browser) {
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop, reducedMotion: 'reduce', serviceWorkers: 'block' });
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
      panels.forEach((p, i) => out.push(` panel[${i}] html=${p.innerHTML.length} buttons=${p.querySelectorAll('[data-entry]').length} parent=${p.parentElement?.id || p.parentElement?.tagName}`));
      const btn = document.querySelector('[data-entry="menu"]');
      if (btn) { btn.click(); await sleep(600); }
      out.push(`after press: starts=${starts.map(s => s.dataset.entry).join('/')}`);
      return out;
    });
  } catch (err) { log(`probe stopped: ${String(err.message).split('\n')[0]}`); }
  findings.forEach(f => log(`probe ${f}`));
  await context.close();
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  const server = spawn(process.execPath, [path.join(ROOT, 'preview.cjs')], {
    cwd: ROOT, env: { ...process.env, PORT: String(PORT), LIVE_PORT: String(PORT + 1) }, stdio: 'ignore'
  });
  process.on('exit', () => { try { server.kill(); } catch {} });
  await waitForServer(`${BASE}/`);

  const browser = await chromium.launch({
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
    ...(local ? { executablePath: local.executablePath, env: { ...process.env, ...local.env } } : {})
  });
  let shots = 0, fails = 0;

  for (const flow of FLOWS) {
    if (want.length && !want.some(w => flow.id.includes(w))) continue;
    if (flow.probe) { await probe(browser); continue; }

    for (const [name, vp] of Object.entries(VIEWPORTS)) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor,
        reducedMotion: 'reduce', colorScheme: 'dark', serviceWorkers: 'block'
      });
      const page = await context.newPage();
      const jsErrors = [];
      page.on('pageerror', e => jsErrors.push(String(e.message).slice(0, 160)));
      await page.addInitScript(() => {
        window.__ltErr = [];
        addEventListener('error', e => window.__ltErr.push(String(e.message).slice(0, 200)));
        addEventListener('unhandledrejection', e => window.__ltErr.push('rejection: ' + String((e.reason && e.reason.message) || e.reason).slice(0, 200)));
      });
      const file = path.join(OUT, `${flow.id}-${name}.jpg`);
      try {
        await page.goto(`${BASE}/`, { waitUntil: 'load', timeout: 60000 });
        await page.waitForSelector('#careerEntry [data-entry]', { timeout: 30000 });
        for (const step of flow.steps) await press(page, step);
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
  log(`\n${shots} shots, ${fails} failed, desktop ${VIEWPORTS.desktop.width}x${VIEWPORTS.desktop.height}, phone ${VIEWPORTS.phone.width}x${VIEWPORTS.phone.height}`);
  fs.writeFileSync(path.join(OUT, 'report.txt'), lines.join('\n') + '\n');
  if (!shots) process.exit(1);
}

main().catch(err => {
  console.error(err);
  try { fs.writeFileSync(path.join(OUT, 'report.txt'), lines.join('\n') + `\nHARNESS STOPPED: ${err && err.message}\n`); } catch {}
  process.exit(1);
});
