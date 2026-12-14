'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Crest = require('../src/club-crest');
const Hub = require('../src/club-hub');
const W = require('../src/manager-life');

global.TLClubUI = { esc: v => String(v), art: () => '', icon: () => '' };

test('the kit is the crest, worn: one pair of colours decides both', () => {
  const name = 'Rushvale Wanderers';
  const k = Crest.kit(name);
  const d = Crest.design(name);
  assert.equal(k.primary, d.primary);
  assert.equal(k.secondary, d.secondary);
  assert.equal(k.shirt === k.shorts, false, 'shirt and shorts are never the same colour');
  assert.ok(k.number === '#12100f' || k.number === '#f8f3e7', 'the number is one of two inks');
  /* stable for a name, different for another name */
  assert.deepEqual(Crest.kit(name), k);
  assert.notDeepEqual({ ...Crest.kit('Northbridge United') }, { ...k });
  /* an explicit colour pair wins over the seeded one */
  const red = Crest.kit(name, { primary: '#7d1b22', secondary: '#f2e3cf' });
  assert.equal(red.primary, '#7d1b22');
  assert.ok(red.shirt === '#7d1b22' || red.shirt === '#f2e3cf');
});

test('the hub reads colours from the club, or from the badge - never the demo catalogue', () => {
  const s = { name: 'Nia Bell', day: 40, club: { name: 'Rushvale Wanderers' }, profile: { nation: 'Ambara' } };
  const auto = Hub.colours(s);
  assert.equal(auto.source, 'seeded');
  assert.equal(auto.primary, Crest.design('Rushvale Wanderers').primary);
  s.club.primary = '#0f4c81'; s.club.secondary = '#eaf3ff';
  const chosen = Hub.colours(s);
  assert.equal(chosen.primary, '#0f4c81');
  assert.equal(chosen.source, 'chosen');
  assert.equal(Hub.kitOf(s).primary, '#0f4c81');
});

test('changing the colours is one command, and everything follows it', () => {
  const before = W.create({
    name: 'Nia Bell', age: 33, gender: 'Female', nation: 'Ambara', job: 'Community coach',
    marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'found',
  }, 'kit-colours');
  W.activate(before);
  before.club = { name: 'Rushvale Wanderers', owner: true, appointed: 0 };
  const pick = 3;
  const after = W.act(before, 'kitColours', pick);
  assert.equal(after.club.primary, Crest.PALETTE[pick][0]);
  assert.equal(after.club.secondary, Crest.PALETTE[pick][1]);
  assert.equal(after.club.kitSet, after.day, 'the change is dated');
  const kit = Hub.kitOf(after);
  assert.equal(kit.primary, after.club.primary);
  assert.ok(after.mail.some((m) => String(m.text).includes('colours')), 'the district hears about it');
  /* and it is written into the markup the button lives in */
  const html = Hub.kitCard(after);
  assert.match(html, /data-life="kitColours"/);
  assert.equal((html.match(/data-life="kitColours"/g) || []).length, Crest.PALETTE.length);
  assert.match(html, new RegExp(after.club.primary));
  assert.match(html, /aria-pressed="true"/);
  /* a career with no club cannot colour one */
  assert.throws(() => W.act({ ...before, club: undefined }, 'kitColours', 1), /no club to colour/);
  /* an out-of-range index clamps rather than throwing */
  const clamped = W.act(before, 'kitColours', 999);
  assert.equal(clamped.club.primary, Crest.PALETTE[Crest.PALETTE.length - 1][0]);
});
