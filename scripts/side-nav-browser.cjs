/* npm run build && node scripts/side-nav-browser.cjs */
'use strict';
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const runtime = require('./browser.cjs').ensure();
const { chromium } = require(path.join(runtime.modules, 'playwright-core'));
const html = readFileSync(path.join(__dirname, '..', 'index.html'));
const server = createServer((req, res) => {
  if (req.url === '/') res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}).end(html);
  else res.writeHead(404).end();
});
const s = W.create({name:'Ama Mensah', age:30, gender:'Female', nation:'Ghana', job:'Community coach', marital:'Single', children:[], face:'Oval', skin:'Brown', path:'found'}, 'side-nav-browser');

async function check(browser, url, viewport, hasTouch) {
  const context = await browser.newContext({viewport, hasTouch, serviceWorkers:'block', reducedMotion:viewport.height < 450 ? 'reduce' : 'no-preference'});
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error));
    page.setDefaultTimeout(8000);
    await page.addInitScript(save => {
      if (sessionStorage.getItem('side-nav-seeded')) return;
      sessionStorage.setItem('side-nav-seeded', 'true');
      localStorage.setItem('touchline.careers.v2', JSON.stringify([save]));
      localStorage.setItem('touchline.recent.v2', save.id);
    }, s);
    await page.goto(url);
    const football = page.locator('#mofRail-football'), life = page.locator('#mofRail-life');
    const footballTab = page.getByRole('button', {name:'Football', exact:true});
    const lifeTab = page.getByRole('button', {name:'Social & Life', exact:true});
    const room = page.locator('#clubPage');
    const quick = page.getByRole('navigation', {name:'Quick links', exact:true});
    const at = id => page.waitForFunction(page => document.getElementById('homeScreen').dataset.mofPage === page, id);
    const open = nav => page.waitForFunction(id => {
      const rail = document.getElementById(id);
      return !rail.inert && getComputedStyle(rail).transform === 'none';
    }, nav === football ? 'mofRail-football' : 'mofRail-life');
    const closed = tab => tab.evaluate(el => el.getAttribute('aria-expanded') === 'false');
    const geometry = () => room.evaluate(el => {
      const css = getComputedStyle(el);
      return [el.clientWidth, parseFloat(css.paddingLeft), parseFloat(css.paddingRight)];
    });
    await room.locator('.mof-home').waitFor();
    assert.ok(await closed(footballTab) && await closed(lifeTab));
    assert.ok((await footballTab.boundingBox()).x < (await lifeTab.boundingBox()).x);
    assert.ok(await quick.isVisible());
    assert.equal(await quick.getByRole('button', {name:'Overview', exact:true}).getAttribute('aria-current'), 'page');

    if (!hasTouch) {
      const initial = await geometry();
      await page.mouse.move(1, viewport.height / 2);
      await open(football);
      assert.ok(await closed(lifeTab));
      const left = await football.boundingBox();
      assert.ok(left.x >= 0 && left.x < 30 && left.height <= viewport.height * .69);
      assert.ok(left.y + left.height < (await footballTab.boundingBox()).y);
      await page.mouse.move(left.x + 60, left.y + 30);
      assert.ok(await football.getByRole('button', {name:'Tactics', exact:true}).isVisible());
      assert.ok(await football.getByRole('button', {name:'Matches', exact:true}).isVisible());
      assert.deepEqual(await geometry(), initial);
      await page.mouse.move(viewport.width / 2, viewport.height / 2);
      await page.waitForFunction(() => document.getElementById('mofRail-football').inert);
      // Hover peeks; clicking the actual corner button keeps the menu open off-hover.
      await footballTab.click();
      await open(football);
      await page.mouse.move(viewport.width / 2, viewport.height / 2);
      await page.waitForTimeout(400);
      assert.ok(!(await closed(footballTab)));
      await footballTab.click();
      assert.ok(await closed(footballTab));
      const tab = await footballTab.boundingBox();
      await page.mouse.move(tab.x + 5, tab.y + 5);
      assert.ok(await closed(footballTab));
      await page.mouse.move(viewport.width / 2, viewport.height / 2);
      await footballTab.hover();
      await open(football);
      await page.mouse.move(viewport.width / 2, viewport.height / 2);
      await page.waitForFunction(() => document.getElementById('mofRail-football').inert);
      await page.mouse.move(viewport.width - 1, viewport.height / 2);
      await open(life);
      const right = await life.boundingBox();
      assert.ok(right.x + right.width <= viewport.width && right.x + right.width >= viewport.width - 30);
      assert.ok(await life.getByRole('button', {name:'Household', exact:true}).isVisible());
      assert.ok(await life.getByRole('button', {name:'News & social', exact:true}).isVisible());
      await life.getByRole('button', {name:'Lock Social & Life panel'}).click();
      await page.mouse.move(viewport.width / 2, viewport.height / 2);
      await page.mouse.move(1, viewport.height / 2);
      await open(football);
      await football.getByRole('button', {name:'Lock Football panel'}).click();
      await quick.getByRole('button', {name:'Tactics', exact:true}).click();
      await at('tactics');
      await open(football);
      await open(life);
      assert.equal(await football.getByRole('button', {name:'Tactics', exact:true}).getAttribute('aria-current'), 'page');
      assert.ok(await room.locator('.fm-tactics-workspace').isVisible());
      const [, pinnedLeft, pinnedRight] = await geometry();
      assert.ok(pinnedLeft <= 32 && pinnedRight <= 32);
      assert.equal(await quick.getByRole('button', {name:'Tactics', exact:true}).getAttribute('aria-current'), 'page');
      const quickBounds = await quick.boundingBox();
      const roomBounds = await room.boundingBox();
      const roomTopPadding = await room.evaluate(el => parseFloat(getComputedStyle(el).paddingTop));
      assert.ok(roomBounds.y + roomTopPadding >= quickBounds.y + quickBounds.height);
      await page.reload();
      await open(football);
      await open(life);
      await football.getByRole('button', {name:'Unlock Football panel'}).click();
      await page.mouse.move(viewport.width / 2, viewport.height / 2);
      await page.waitForFunction(() => document.getElementById('mofRail-football').inert);
      assert.ok(!(await closed(lifeTab)));
      await life.getByRole('button', {name:'Close Social & Life panel'}).click();
      assert.ok(await closed(lifeTab));
      await footballTab.press('Enter');
      await open(football);
      await page.keyboard.press('Escape');
      assert.ok(await closed(footballTab));
      assert.ok(await footballTab.evaluate(el => el === document.activeElement));
      await footballTab.press('Space');
      await football.getByRole('button', {name:'Tactics', exact:true}).click();
      await at('tactics');
      assert.ok(await closed(footballTab) && await closed(lifeTab));
      assert.ok((await geometry())[1] <= 32);
    } else {
      await footballTab.tap();
      await open(football);
      await footballTab.tap();
      assert.ok(await closed(footballTab));
      await footballTab.tap();
      await open(football);
      assert.ok(await closed(lifeTab));
      await lifeTab.tap();
      await open(life);
      assert.equal(await closed(footballTab), viewport.width <= 900);
      if (viewport.width <= 900) {
        assert.equal(await life.getByRole('button', {name:'Lock Social & Life panel'}).count(), 0);
        const topBar = await page.locator('.mof-frame .mof-top').evaluate(el => [el.clientWidth, el.scrollWidth]);
        assert.deepEqual(topBar, [viewport.width, viewport.width]);
      }
      await life.getByRole('button', {name:'Household', exact:true}).tap();
      await at('household');
      assert.ok(await closed(lifeTab));
      await quick.getByRole('button', {name:'Matches', exact:true}).tap();
      await at('fixtures');
      assert.equal(await quick.getByRole('button', {name:'Matches', exact:true}).getAttribute('aria-current'), 'page');
      if (viewport.width <= 720) assert.ok(await quick.evaluate(el => el.scrollWidth === el.clientWidth && el.scrollHeight === el.clientHeight));
      await footballTab.tap();
      await football.getByRole('button', {name:'Tactics', exact:true}).tap();
      await at('tactics');
      assert.ok(await closed(footballTab));
    }
    const mainMenu = quick.getByRole('button', {name:'Main Menu', exact:true});
    if (hasTouch) await mainMenu.tap(); else await mainMenu.click();
    await page.waitForFunction(() => history.state?.careerMenu && document.getElementById('homeScreen')?.hidden);
    await quick.waitFor({state:'hidden'});
    assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('touchline.careers.v2')).some(c => c.id === 'side-nav-browser')));
    assert.deepEqual(errors, []);
    console.log(`${viewport.width}×${viewport.height}${hasTouch ? ' touch' : ''}: side navigation passed`);
  } finally { await context.close(); }
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({executablePath:runtime.executablePath, env:{...process.env, ...runtime.env}});
  try {
    const url = `http://127.0.0.1:${server.address().port}/`;
    await check(browser, url, {width:1440, height:900}, false);
    await check(browser, url, {width:1343, height:422}, false);
    await check(browser, url, {width:1024, height:768}, true);
    await check(browser, url, {width:390, height:660}, true);
    await check(browser, url, {width:320, height:568}, true);
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
