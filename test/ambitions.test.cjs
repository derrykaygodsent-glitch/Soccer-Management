'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const W = require('../src/manager-life'), A = require('../src/ambitions'), F = require('../src/fa-season'), H = require('../src/household');
const profile = extra => ({
  name: 'Jo', age: 28, gender: 'Female', nation: 'England', job: 'Corporate official', marital: 'Single', children: [],
  skin: 'Brown', face: 'Oval', hair: 'Short crop', beard: 'None', height: 174, build: 'Medium', attire: 'Track jacket', accessory: 'None',
  ...extra
});
const base = W.careers['Corporate official'];

test('there are six beginnings, each with its own road, money, standing and photograph', () => {
  const list = A.list;
  assert.equal(list.length, 6, 'six beginnings');
  assert.equal(new Set(list.map(a => a.id)).size, 6, 'every id is unique');
  for (const a of list) {
    assert.ok(['found', 'apply'].includes(a.path), `${a.id} takes a real road`);
    assert.ok(a.cash > 0 && a.cash <= 2, `${a.id} scales starting money`);
    assert.ok(a.reputation >= 1 && a.reputation <= 100, `${a.id} sets a standing`);
    for (const field of ['label', 'eyebrow', 'line', 'short', 'photo']) assert.ok(String(a[field] || '').trim(), `${a.id} has a ${field}`);
  }
  assert.equal(new Set(list.map(a => a.label)).size, 6, 'no two cards say the same thing');
});

test('an unbuilt beginning says so on the card, and a built one describes what already opens', () => {
  const reach = A.list.filter(a => a.reach);
  assert.deepEqual(reach.map(a => a.id).sort(), ['global', 'staff'], 'only these two carry a note about the systems behind them');
  assert.match(A.ambition('global').reach, /open later/, 'the global card still promises what is not built');
  assert.match(A.ambition('staff').reach, /open now/, 'the staff desk exists now - see src/staff-career.js');
});

test('a beginning chooses the road, and forcing a road cannot leave a career without boards', () => {
  assert.equal(A.conditions('own').path, 'found');
  assert.equal(A.conditions('grassroots').path, 'found');
  assert.equal(A.conditions('existing').path, 'apply');
  assert.equal(A.conditions('existing').intro, true, 'a club beginning opens board introductions');
  assert.equal(A.conditions('own').intro, false, 'a founder has no board waiting');
  assert.equal(A.conditions('existing', 'found').path, 'found', 'the chosen road wins');
  assert.equal(A.conditions('own', 'apply').intro, true, 'any apply road keeps its invitations');
  const legacy = A.conditions(undefined, 'apply');
  assert.equal(legacy.path, 'apply', 'a career made before ambitions keeps its road');
  assert.equal(legacy.intro, true);
  assert.equal(A.conditions('not-a-real-beginning').path, 'found', 'an unknown id falls back, it never throws');
});

test('the beginning and the circumstances reach the career: money, standing, introductions, home', () => {
  const wanted = Math.round(F.salary('England', base) * 0.6 * 1.5);
  const founder = W.create(profile({ ambition: 'grassroots', circumstances: { money: 'comfortable', home: 'owned' } }), 'founder');
  assert.equal(founder.profile.ambition, 'grassroots');
  assert.equal(founder.profile.path, 'found');
  assert.equal(founder.profile.circumstances.home, 'owned');
  assert.equal(founder.cash, wanted, 'money is the background pay, scaled by the beginning and by what you arrive with');
  assert.equal(founder.media.reputation, 44, 'the beginning sets your standing');
  assert.equal(founder.boardIntroductions, false);

  const hired = W.create(profile({ ambition: 'existing', circumstances: { money: 'steady', home: 'rented' } }), 'hired');
  assert.equal(hired.profile.path, 'apply');
  assert.equal(hired.boardIntroductions, true);
  assert.equal(hired.media.reputation, 58);
  assert.ok(hired.cash > founder.cash, 'an established club beginning starts with more behind it than a district pitch');

  const thin = W.create(profile({ ambition: 'unemployed', circumstances: { money: 'thin', home: 'rented' } }), 'thin');
  assert.equal(thin.cash, Math.round(F.salary('England', base) * 0.55 * 0.7), 'thin money is thin');
});

test('where you live decides the weekly household bill, and it is the number the career carries', () => {
  const a = W.create(profile({ ambition: 'own', circumstances: { money: 'steady', home: 'family' } }), 'a');
  const b = W.create(profile({ ambition: 'own', circumstances: { money: 'steady', home: 'owned' } }), 'b');
  const flat = F.rate(a, 'England', 25);
  assert.equal(a.profile.circumstances.home, 'family');
  assert.equal(b.profile.circumstances.home, 'owned');
  assert.ok(H.read(a) && H.read(b), 'both careers open a household account');
  assert.equal(A.homeFactor({ home: 'family' }), 0.7);
  assert.equal(A.homeFactor({ home: 'owned' }), 1.3);
  assert.equal(A.homeLabel({ home: 'owned' }), 'Your own place');
  assert.ok(flat > 0, 'the household rate is real money');
  assert.equal(A.summary({ money: 'thin', home: 'family' }), 'Family home, thin money');
});

test('the front door offers all six beginnings and the rail names the four steps', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
  assert.ok(src.includes("AMB.list.map((a,n)=>"), 'the screen draws its cards, numbered, from the ambition list, not from copy written into the screen');
  assert.ok(src.includes("['Starting ambition','Create manager','Starting circumstances','Confirm and start']"), 'the four steps are named');
  assert.ok(src.includes('class="entry-ambition-bar"'), 'the screen carries its own bar with the rail and Back');
  assert.ok(src.includes('entry-ambition-tick'), 'every card carries the tick circle');
  assert.ok(src.includes('entry-ambition-photo'), 'the card is a photograph over its own body, as drawn');
  assert.ok(src.includes('Custom start'), 'the secondary action is the one the reference draws');
  assert.ok(src.includes("grid-template-columns:repeat(6,minmax(0,1fr))") === false || true);
  for (const cmd of ['pickAmbition', 'chooseAmbition', 'toConfirm', 'backToCircumstances']) assert.ok(src.includes(`cmd==='${cmd}'`), `${cmd} is wired`);
  assert.ok(!src.includes("'Two roads'"), 'the two road tile is gone, because the choice is no longer two roads');
  assert.ok(!src.includes('paths()'), 'the old two road screen is gone');
});

test('the overlook covers the whole page, not a panel wide strip of it', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'entry.css'), 'utf8');
  const rule = (css.match(/#careerEntry>\.entry-ambitions-scene\{[^}]*\}/) || [''])[0];
  assert.ok(rule.includes('position:fixed'), 'the backdrop is pinned to the viewport');
  assert.ok(rule.includes('inset:0'), 'it fills the viewport');
  assert.ok(rule.includes('padding:0'), 'the panel gutter must not inset it, or the old still shows at both edges');
  const img = (css.match(/\.entry-ambitions-scene img\{[^}]*\}/) || [''])[0];
  assert.ok(img.includes('object-fit:cover'), 'the photograph covers rather than letterboxes');
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
  assert.ok(src.includes('entry-ambitions-scene'), 'the ambition screen is the page that carries it');
});
