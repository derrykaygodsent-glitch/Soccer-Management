/* npm run build && node scripts/competition-browser.cjs */
'use strict';

const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');

const demo = W.create({
  name: 'Ama Mensah', age: 30, gender: 'Female', nation: 'Ghana', job: 'Community coach',
  marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'competition-workspace-demo'
}, 'competition-workspace-demo');
demo.club = { name: 'Asante Kotoko', owner: false, appointed: 0 };
demo.day = 140;
W.activate(demo);
demo.roster = W.pool.filter(player => player.club === demo.club.name).map(player => player.id);

function seed(career) {
  if (history.state?.careerId || history.state?.careerMenu) return;
  const key = 'touchline.careers.v2';
  const careers = JSON.parse(localStorage.getItem(key) || '[]');
  if (!careers.some(item => item.id === career.id)) localStorage.setItem(key, JSON.stringify([...careers, career]));
  localStorage.setItem('touchline.recent.v2', career.id);
  history.replaceState({ careerId: career.id, view: { page: 'league' } }, '');
}

const server = createServer((req, res) => {
  if (new URL(req.url, 'http://localhost').pathname !== '/') return res.writeHead(404).end();
  const bootstrap = `<script>(${seed})(${JSON.stringify(demo).replace(/</g, '\\u003c')});</script>`;
  const html = readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace('<head>', `<head>${bootstrap}`);
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(html);
});

const views = [
  ['Table', 'Standings', '.comp-standings', '.comp-panel-dek', 'Premier League'],
  ['Diary', 'Fixtures', '.comp-fixtures', '.comp-panel-dek', 'Premier League'],
  ['Players', 'Player stats', '.comp-board', '.comp-panel-dek', 'Premier League'],
  ['Cups', 'Cup competitions', '.cup-circuit', '.cup-hero p', 'Cup competitions'],
  ['Bench', 'Manager directory', '.dugouts', '.cup-hero p', 'Association records'],
  ['Honours', 'Honours', '.org', '.org-cover p', 'Association records'],
  ['Book', 'Season archive', '.org', '.org-cover p', 'Association records']
];

async function check(browser, url, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(url);
    const room = page.locator('.comp-room');
    await room.waitFor();
    for (const [tab, label, panel, description, context] of views) {
      const button = room.locator(`[data-comp-tab="${tab}"]`);
      await button.evaluate(element => element.click());
      await room.locator(panel).waitFor();
      assert.equal((await button.textContent()).trim(), label, `${tab} should use a clear label`);
      assert.equal((await room.locator('.comp-band h2 span').textContent()).trim(), context,
        `${label} should have the right competition context`);
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      assert.ok((await room.locator(description).first().textContent()).trim(), `${label} needs an explanatory description`);
      const metrics = await room.evaluate(element => ({
        width: element.clientWidth,
        scrollWidth: element.scrollWidth,
        navWidth: element.querySelector('.comp-tabs').clientWidth,
        navScroll: element.querySelector('.comp-tabs').scrollWidth
      }));
      assert.ok(metrics.width > 0 && metrics.scrollWidth <= metrics.width + 1,
        `${label} overflows at ${width}px: ${JSON.stringify(metrics)}`);
      assert.ok(metrics.navScroll <= metrics.navWidth + 1,
        `${label} navigation overflows at ${width}px`);
      if (process.env.COMPETITION_SCREENSHOTS) {
        await page.screenshot({
          path: path.join(process.env.COMPETITION_SCREENSHOTS, `competition-${width}-${tab.toLowerCase()}.png`),
          fullPage: true
        });
      }
    }
    assert.deepEqual(errors, []);
    console.log(`${width}×${height}: seven labelled views, descriptions, tab states and responsive surfaces passed`);
  } finally {
    await page.close();
  }
}

const runtime = require('./browser.cjs').ensure();
const { chromium } = require(path.join(runtime.modules, 'playwright-core'));
server.listen(0, '127.0.0.1', async () => {
  let browser;
  try {
    browser = await chromium.launch({ executablePath: runtime.executablePath, env: { ...process.env, ...runtime.env } });
    const url = `http://127.0.0.1:${server.address().port}/`;
    for (const [width, height] of [[1440, 900], [768, 840], [390, 660], [320, 568]]) {
      await check(browser, url, width, height);
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.close();
  }
});
