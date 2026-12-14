'use strict';

/* Screen captures for the inbox.

   A career's post bag fills slowly (a fresh founder has one letter), so the
   review bag below is a fixture: the shapes are the ones the game writes, and
   the numbers it can know (fund, stadium, district clubs, the manager's name)
   come from the save. Everything else is a fixed caption for the screenshot.

   node scripts/inbox-shots.cjs            → screens/inbox-v2/*.jpg
   node scripts/inbox-shots.cjs --fresh    → no fixture: the real first letter
*/

const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.INBOX_SHOTS_PORT || 4479);
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join(ROOT, 'screens/inbox-v2');
const FRESH = process.argv.includes('--fresh');

const local = require(path.join(ROOT, 'scripts/browser.cjs')).ensure();
const { chromium } = require(path.join(local.modules, 'playwright-core'));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* The match letter is not a caption: it is a real match, played by the engine
   in this process, reported by the same office code the game uses at full
   time. Only the two club names are taken from the save. */
function realReport(team, host, venue) {
  const { Match } = require(path.join(ROOT, 'src/engine.js'));
  const D = require(path.join(ROOT, 'src/data.js'));
  const Reports = require(path.join(ROOT, 'src/office-reports.js'));
  const m = new Match(D.CLUBS[0], D.CLUBS[1], { seed: 31 });
  m.begin();
  let i = 0;
  while (m.phase !== 'fulltime' && i < 40 * 60 * 110) {
    m.step(1 / 40);
    if (m.phase === 'halftime') m.continueSecondHalf();
    i++;
  }
  return Reports.match({ team, host, key: 'shots-matchday', day: 12, own: 0, competition: 'District league' }, m, null, { manager: 'Marco Silvestri', venue });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn(process.execPath, [path.join(ROOT, 'preview.cjs')], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), LIVE_PORT: String(PORT + 1) },
    stdio: 'ignore'
  });
  process.on('exit', () => { try { server.kill(); } catch {} });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + '/')).ok) break; } catch {} await sleep(400); }

  const browser = await chromium.launch({
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    executablePath: local.executablePath,
    env: { ...process.env, ...local.env }
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', String(e).slice(0, 200)));

  const click = async sel => {
    await page.waitForSelector(sel, { timeout: 10000 });
    await page.$eval(sel, el => el.click());
    await sleep(400);
  };
  /* Programmatic clicks leave focus on the row; drop it so the shot shows the
     resting state rather than the keyboard ring. */
  const shot = async (name, o = {}) => {
    await page.evaluate(() => document.activeElement?.blur());
    await sleep(150);
    return page.screenshot({ path: path.join(OUT, name + '.jpg'), quality: 92, type: 'jpeg', ...o });
  };
  const choose = async value => {
    await page.selectOption('[data-post="filter"]', value);
    await page.evaluate(() => document.activeElement?.blur());
    await sleep(700);
  };
  const press = async sel => {
    await page.evaluate(s => { const el = document.querySelector(s); el?.click(); el?.blur(); }, sel);
    await sleep(600);
  };

  /* The app shell clips the reader to one screen, so a whole letter is only
     visible if the clamp is lifted for the one capture. */
  const tallShot = async (name) => {
    await page.addStyleTag({ content: `
      html, body, .hc-shell, .hc-main, main.hc-content, .life-desk, .inbox, .mail-layout, .nws-reader {
        height: auto !important; max-height: none !important; overflow: visible !important;
      }
      .hc-shell, .hc-main { display: block !important; }
      .hc-content { scrollbar-width: none; }
      /* One column for the capture: the letter, whole and unwrapped. */
      .nws-room .mail-layout { display: block !important; }
      .nws-room .nws-context, .nws-room .nws-feed { display: none !important; }
      .nws-room .nws-reader { max-width: 760px !important; margin: 0 auto !important; }` });
    await sleep(500);
    await shot(name, { fullPage: true });
    await page.reload({ waitUntil: 'load' });
    await sleep(2200);
    await page.evaluate(() => document.querySelector('[data-life="go"][data-v="inbox"]')?.click());
    await sleep(700);
    await page.selectOption('[data-post="filter"]', 'All mail');
    await sleep(500);
    await page.$eval('.nws-row[data-kind="match"]', el => el.click());
    await sleep(500);
  };

  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForSelector('#careerEntry [data-entry]');
  await click('[data-entry="menu"]');
  await click('[data-entry="new"]');
  await click('[data-entry="pickAmbition"][data-id="own"]');
  await click('[data-entry="chooseAmbition"]');
  await page.waitForSelector('input[name="name"]', { timeout: 20000 });
  await page.fill('input[name="name"]', 'Marco Silvestri');
  await click('.entry-form button[type="submit"]');
  await click('.cs2-go');
  await click('.entry-form button[type="submit"]');
  await page.waitForSelector('#homeScreen:not([hidden])', { timeout: 30000 });
  await sleep(900);

  if (!FRESH) {
    const who = await page.evaluate(() => {
      const arr = JSON.parse(localStorage.getItem('touchline.careers.v2') || '[]');
      const s = arr[arr.length - 1];
      let table = [];
      try { table = (Object.values((window.W && W.district) || {})[0] || []).map(r => r.name || r.club).filter(Boolean).slice(0, 4); } catch {}
      return { club: s.club?.name || '', stadium: s.club?.stadium || '', table };
    });
    const names = ['London', 'England', 'Bournemouth', 'Birmingham'];
    const table = (who.table.length ? who.table : names).concat(names).slice(0, 4);
    const report = realReport(who.club || table[1], table[0], who.stadium || '');
    console.log('match letter:', report.title, '|', report.story?.paragraphs?.length, 'paragraphs');
    const bag = await page.evaluate(({ report }) => {
      const K = 'touchline.careers.v2';
      const arr = JSON.parse(localStorage.getItem(K) || '[]');
      const s = arr[arr.length - 1];
      const day = s.day, club = s.club?.name || '';
      let table = ['London', 'England', 'Bournemouth', 'Birmingham'];
      try {
        const found = Object.values((window.W && W.district) || {})[0] || [];
        table = found.map(r => r.name || r.club).filter(Boolean).slice(0, 4).concat(table).slice(0, 4);
      } catch {}
      const [A, B] = table;
      s.mail = [
        { from: 'Terrace · Trial requests', day: day - 1, opened: false, topic: 'terraceTrial', applicantId: 'app1',
          text: 'Luca Marina replied to your trial post. Check the applicant before the weekend.' },
        { from: 'Scouting notebook', day: day - 2, opened: false,
          text: `District trial: ${table[2]} · winger at ${B}; ${table[3]} · forward at ${A}. Open the player file for the report.` },
        { from: 'Meridian Wire', day: day - 3, opened: true,
          text: `${A} sit top of the district table with ${B} two points behind. The wire reports a quiet week in the market.` },
        { from: 'League office', day: day - 4, opened: true, subject: `Full time: ${report.score.home} ${report.score.line} ${report.score.away}`,
          text: `Full time: ${report.score.home} ${report.score.line} ${report.score.away}. Result entered in the district table.`,
          report },
        { from: 'Vale United', day: day - 5, opened: false, offerClub: 'Vale',
          text: 'Vale want you as their next manager. The board has approved a two-year plan and a transfer budget for the coming window.',
          report: { facts: [['Offered by', 'Vale United'], ['Length', 'Two seasons'], ['Wage', 'L2,400 / week'], ['Budget', 'L120,000']] } },
        { from: 'Board secretary', day: day - 6, opened: true, reference: 'BR-14',
          text: 'The board has reviewed the quarterly accounts. Reserves are healthy and the household is up to date.',
          report: { facts: [['Club fund', 'L' + Number(s.fund || 0).toLocaleString('en-GB')], ['Reference', 'BR-14']] } },
        { from: 'Registration office', day: day - 7, opened: true, kit: 'League', club, start: day - 12, end: day - 2,
          text: 'League: the amendment window closes today. Review your list and shirt numbers.' },
        { from: 'League office', day: day - 80, opened: true,
          text: 'Sweep test A: this read letter is eighty days old and should be cleared.' },
        { from: 'League office', day: day - 80, opened: false,
          text: 'Sweep test B: this unread letter is eighty days old and must be kept.' }
      ];
      localStorage.setItem(K, JSON.stringify(arr));
      return `${s.mail.length} letters`;
    }, { report });
    console.log('fixture bag:', bag);
    await page.evaluate(() => location.reload());
    await sleep(2600);
  }

  await page.evaluate(() => document.querySelector('[data-life="go"][data-v="inbox"]')?.click());
  await sleep(900);
  console.log('queues:', await page.evaluate(() => [...document.querySelectorAll('[data-post="filter"] option')].map(t => t.textContent.trim()).join(' | ')));
  console.log('sweep:', await page.evaluate(() => {
    const text = [...document.querySelectorAll('.nws-row')].map(r => r.textContent).join(' ');
    return `read 80d ${/Sweep test A/.test(text) ? 'KEPT (wrong)' : 'cleared'} · unread 80d ${/Sweep test B/.test(text) ? 'kept' : 'CLEARED (wrong)'}`;
  }));
  /* the two sweep letters have done their job: take them out of the fixture so
     the screenshots show a real post bag */
  await page.evaluate(() => {
    const arr = JSON.parse(localStorage.getItem('touchline.careers.v2') || '[]');
    for (const c of arr) if (Array.isArray(c.mail)) c.mail = c.mail.filter(m => !/^Sweep test/.test(String(m.text || '')));
    localStorage.setItem('touchline.careers.v2', JSON.stringify(arr));
    location.reload();
  });
  await sleep(2600);
  await page.evaluate(() => document.querySelector('[data-life="go"][data-v="inbox"]')?.click());
  await sleep(900);

  if (FRESH) {
    await shot('fresh-inbox');
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(800);
    await shot('fresh-phone');
    await browser.close(); server.kill();
    return;
  }

  await shot('desktop-inbox');
  await choose('Needs response');
  await shot('desktop-needs-reply');
  await press('.nws-row[data-kind="career"]');
  await shot('desktop-offer');
  await choose('All mail');
  await press('.nws-row[data-kind="match"]');
  await shot('desktop-match');
  await tallShot('desktop-match-full');

  await press('.st-back');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('#clubPage, .st-page, .nws-feed, body').forEach(el => { el.scrollTop = 0; }); });
  await sleep(900);
  await shot('phone-list');
  await press('.nws-row[data-kind="match"]');
  await page.evaluate(() => document.querySelectorAll('#clubPage, .st-page, .st-right, body').forEach(el => { el.scrollTop = 0; }));
  await sleep(300);
  await shot('phone-reader');

  console.log('shots written to screens/inbox-v2');
  await browser.close();
  server.kill();
})();
