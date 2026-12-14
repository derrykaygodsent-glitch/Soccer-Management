'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const C = require('../src/commercial');

global.TLClubUI = { esc: v => String(v), art: () => '' };
const source = file => fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8');

const start = (id = 'local-business') => {
  const s = W.create({
    name: 'Nia Bell', age: 33, gender: 'Female', nation: 'Ambara', job: 'Community coach',
    marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'found',
  }, id);
  W.activate(s);
  s.club = { name: W.nations.Ambara[0], owner: true, appointed: 0 };
  s.fund = 50000;
  s.districtLife = { place: 'market', hour: 10, energy: 100, trust: 12, contacts: [], done: [], history: [] };
  return s;
};

test('the shops on the corner are named businesses at places you already walk past', () => {
  const s = start();
  const shops = C.shops(s);
  assert.equal(shops.length, 3);
  assert.deepEqual(shops.map(x => x.id), ['hardware', 'bakery', 'printers']);
  assert.deepEqual(shops.map(x => x.place), ['market', 'cafe', 'office']);
  for (const shop of shops) assert.match(shop.name, / (Hardware|Bakery|Printers)$/);
  // The standing comes from where you stand in the district, not from a menu.
  assert.equal(C.standing(s, shops[0]), 4, '12 district trust opens the conversation');
  s.districtLife.trust = 0;
  assert.equal(C.standing(s, shops[0]), 0);
  s.districtLife.trust = 12;
  assert.equal(C.standing(s, shops[1]), 4, 'each shop answers to the same street');
});

test('a good relationship is a shirt deal, and the money is real club income', () => {
  const s = start();
  const shop = C.shops(s)[0];
  const before = s.fund;
  const deal = C.pitch(s, shop.id);
  assert.equal(deal.shop, shop.name);
  assert.equal(deal.end, s.day + 28);
  assert.ok(deal.weekly > 0);
  assert.equal(s.fund, before + deal.weekly * 4, 'four weeks paid into the club account');
  assert.ok(C.deal(s), 'the shirts carry a name');
  const letter = s.mail.find(m => m.topic === 'localbusiness' && /On the shirts/.test(String(m.subject)));
  assert.ok(letter, 'the shop writes to say yes');
  assert.equal(letter.from, shop.name);
  assert.match(C.localPanel(s), new RegExp(shop.name));
  // Exclusive: a second shop cannot be pitched over the top.
  assert.throws(() => C.pitch(s, C.shops(s)[1].id), /already carry a name/);

  // Four weeks later, a relationship still good renews itself.
  s.day = deal.end;
  const again = C.morning(s);
  assert.ok(again, 'the deal renews');
  assert.equal(again.end, s.day + 28);
  assert.ok(s.mail.some(m => /Another month on the shirts/.test(String(m.subject))));
});

test('a bad relationship is a story in the district paper, and the paper costs the club', () => {
  const s = start();
  const shops = C.shops(s);
  const deal = C.pitch(s, shops[0].id);
  s.media = { boardTrust: 50, supporterTrust: 50, dressingRoom: 50, journalists: {}, personality: {}, history: [] };
  s.roster = W.pool.filter(p => p.club === s.club.name).slice(0, 16).map(p => p.id);
  // Signing a bigger partner over the top drops the shop, and the paper hears about it.
  C.sign(s, 'regional');
  assert.equal(C.deal(s), null, 'the local shirt deal is gone');
  const story = s.mail.find(m => m.from === 'District Voice' && m.topic === 'localbusiness');
  assert.ok(story, 'the district paper writes it');
  assert.match(story.text, new RegExp(deal.shop));
  assert.match(story.text, /took their name off the shirts/);
  assert.equal(s.media.supporterTrust, 48, 'the only audience that lives on the street is unimpressed');
  // And the shop itself is colder: the grudge is felt in the standing, and it fades.
  s.districtLife.trust = 12;
  assert.equal(C.standing(s, shops[0]), 1);
  s.day += 60;
  assert.equal(C.standing(s, shops[0]), 4, 'the grudge is not permanent');
});

test('the street is a screen, a command and a daily clock, not a paragraph', () => {
  const s = start();
  const panel = C.render(s);
  assert.match(panel, /The shops on the corner/);
  for (const shop of C.shops(s)) assert.ok(panel.includes(shop.name), shop.name + ' is on the page');
  assert.match(panel, /data-life="shopPitch"/);
  // A shop that said no is a date, not a dead end.
  s.districtLife.trust = 0;
  assert.throws(() => C.pitch(s, C.shops(s)[0].id), /relationship of 4/);
  assert.match(C.localPanel(s), /Ask again after/);
  // Wired: the button is a command, the clock runs on every advance, the paper files under the district.
  assert.ok(source('manager-life.js').includes("case 'shopPitch':Commercial.pitch(s,String(v))"));
  assert.ok(source('manager-life.js').includes('Commercial.morning(s)'));
  assert.ok(source('office-organiser.js').includes("m.topic==='localbusiness'"));
});
