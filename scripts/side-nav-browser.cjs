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
      localStorage.setItem('touchline.careers.v2', JSON.stringify([save]));
      localStorage.setItem('touchline.recent.v2', save.id);
    }, s);
    await page.goto(url);
    const nav = page.locator('#mofRail'), sheet = page.locator('#mofSheet');
    const menu = page.getByRole('button', {name:'Menu', exact:true});
    const room = page.locator('#clubPage');
    const office = page.locator('#homeScreen');
    const at = id => page.waitForFunction(page => document.getElementById('homeScreen').dataset.mofPage === page, id);
    await room.locator('.mof-home').waitFor();
    assert.equal(await nav.isVisible(), false);

    if (viewport.width > 900) {
      const geometry = () => room.evaluate(el => [el.clientWidth, getComputedStyle(el).paddingLeft]);
      const checkHidden = () => page.waitForFunction(() => document.getElementById('mofRail').inert);
      const checkOpen = () => page.waitForFunction(() => {
        const rail = document.getElementById('mofRail');
        return !rail.inert && getComputedStyle(rail).transform === 'none';
      });
      const initial = await geometry();
      const menuBounds = await menu.boundingBox();
      assert.ok(menuBounds.width >= 44 && menuBounds.height >= 44);
      if (hasTouch) {
        await menu.tap();
        await checkOpen();
        await page.touchscreen.tap(viewport.width - 10, viewport.height / 2);
        await checkHidden();
        await menu.tap();
      } else {
        await page.mouse.move(1, Math.floor(viewport.height / 2));
        await menu.hover();
        assert.equal(await menu.getAttribute('aria-expanded'), 'false');
        await menu.click();
        await checkOpen();
        const bounds = await nav.boundingBox();
        assert.ok(bounds.width >= 260 && bounds.x >= 0 && bounds.y + bounds.height <= menuBounds.y);
        await page.mouse.move(bounds.x + 60, bounds.y + 60);
        await page.mouse.move(viewport.width - 10, viewport.height / 2);
        // Wait longer than the old hover dismiss timer and exit animation.
        await page.waitForTimeout(450);
        assert.equal(await menu.getAttribute('aria-expanded'), 'true');
        await nav.getByRole('button', {name:'Close menu'}).click();
        await checkHidden();
        assert.ok(await menu.evaluate(el => el === document.activeElement));
        await menu.press('Enter');
      }
      await checkOpen();
      assert.deepEqual(await geometry(), initial);
      const squad = nav.getByRole('button', {name:'Squad', exact:true});
      const world = nav.getByRole('button', {name:'World', exact:true});
      const worldPosition = () => world.evaluate(el => {
        const list = el.closest('.mof-rail-list');
        return el.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
      });
      const worldBefore = await worldPosition();
      if (hasTouch) await squad.tap(); else await squad.press('Enter');
      const all = nav.getByRole('button', {name:'All sections', exact:true});
      assert.equal(await world.count(), 0);
      if (hasTouch) await all.tap(); else await all.press('Enter');
      assert.equal(await worldPosition(), worldBefore);
      assert.ok(await squad.evaluate(el => el === document.activeElement));
      if (!hasTouch) {
        await page.keyboard.press('Escape');
        await checkHidden();
        assert.ok(await menu.evaluate(el => el === document.activeElement));
        await menu.press('Space');
      }
      await squad.click();
      await nav.getByRole('button', {name:'Tactics', exact:true}).click();
      await at('tactics');
      await checkHidden();
      assert.ok(parseFloat((await geometry())[1]) <= 32);
      assert.ok(await room.evaluate(el => el === document.activeElement));
      assert.ok(await room.locator('.fm-tactics-workspace').isVisible());
      if (hasTouch) await menu.tap(); else await menu.press('Enter');
      await squad.click();
      assert.equal(await nav.getByRole('button', {name:'Tactics', exact:true}).getAttribute('aria-current'), 'page');
      await nav.getByRole('button', {name:'First team', exact:true}).click();
      await at('squad');
      assert.ok(parseFloat((await geometry())[1]) <= 32);
      if (hasTouch) await menu.tap(); else await menu.press('Enter');
      await nav.getByRole('button', {name:'Finance', exact:true}).click();
      await at('finance');
      assert.ok(parseFloat((await geometry())[1]) <= 32);
    } else {
      assert.ok(await menu.evaluate(el => el.getBoundingClientRect().right < el.nextElementSibling.getBoundingClientRect().left));
      const topBar = await page.locator('.mof-frame .mof-top').evaluate(el => [el.clientWidth, el.scrollWidth]);
      assert.deepEqual(topBar, [viewport.width, viewport.width]);
      await menu.tap();
      assert.equal(await menu.getAttribute('aria-expanded'), 'true');
      assert.ok(await sheet.evaluate(el => el.scrollWidth === el.clientWidth));
      const squad = sheet.getByRole('button', {name:'Squad', exact:true});
      await squad.tap();
      assert.equal(await sheet.getByRole('button', {name:'World', exact:true}).count(), 0);
      await sheet.getByRole('button', {name:'All sections', exact:true}).tap();
      await squad.tap();
      await page.keyboard.press('Escape');
      assert.equal(await sheet.isVisible(), false);
      assert.ok(await menu.evaluate(el => el === document.activeElement));
      await menu.tap();
      await squad.tap();
      await sheet.getByRole('button', {name:'Tactics', exact:true}).tap();
      await at('tactics');
      assert.equal(await sheet.isVisible(), false);
      assert.ok(await menu.isVisible());
    }
    assert.ok(await office.isVisible());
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
