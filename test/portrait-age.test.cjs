'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const W = require('../src/manager-life');
const Crest = require('../src/club-crest');

/* career-entry draws on `window` and is loaded as a page script, so it is exercised the way the
   browser gets it: the real file, run against a window carrying the modules it expects. */
function entry() {
  const win = {
    TLManagerLife: W,
    TLClubUI: { esc: v => String(v), art: () => '', icon: () => '' },
    TLAmbitions: () => ({}),
  };
  const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
  vm.runInNewContext(code, { window: win, console, setTimeout, clearTimeout, document: {} });
  return win.TLCareerEntry;
}
const CE = entry();
const norm = (svg) => svg.replace(/(jk|lap|hair|neck|face)\d+/g, '$1N');
const profile = (extra = {}) => ({ name: 'Nia Bell', age: 34, gender: 'Female', nation: 'Ambara', job: 'Manager',
  skin: 'Brown', face: 'Oval', hair: 'Short crop', beard: 'None', build: 'Average', attire: 'Track jacket',
  accessory: 'None', ...extra });

test('age is drawn, not printed: grey at the temple and lines that appear by decade', () => {
  assert.equal(CE.ageLook({ age: 28 }).lines, 0);
  assert.equal(CE.ageLook({ age: 28 }).temple, false);
  assert.equal(CE.ageLook({ age: 34 }).lines, 1);
  assert.equal(CE.ageLook({ age: 46 }).lines, 2);
  assert.equal(CE.ageLook({ age: 62 }).lines, 3);
  assert.equal(CE.ageLook({ age: 62 }).temple, true);
  assert.ok(CE.ageLook({ age: 62 }).grey > CE.ageLook({ age: 36 }).grey, 'grey grows with age');
  assert.equal(CE.ageLook({ age: 12 }).age, 18, 'clamped at the bottom');
  const young = CE.portrait(profile({ age: 27 }), 'head');
  const old = CE.portrait(profile({ age: 62 }), 'head');
  assert.equal((young.match(/stroke="#cfcac2"/g) || []).length, 0, 'no temple grey at 27');
  assert.ok((old.match(/stroke="#cfcac2"/g) || []).length >= 1, 'temple grey at 62');
  assert.ok(old.length > young.length, 'the older face carries more lines');
});

test('expression is four mouths and four brows, and it defaults to steady', () => {
  assert.equal(CE.expressionOf({}), 'Steady');
  for (const [given, key] of [['warm', 'Warm'], ['Focused', 'Focused'], ['stern', 'Focused'], ['wry', 'Dry'], ['shrug', 'Steady']]) {
    assert.equal(CE.expressionOf({ expression: given }), key, given);
  }
  const mouths = ['Steady', 'Warm', 'Focused', 'Dry'].map((e) => norm(CE.portrait(profile({ expression: e }), 'head')));
  assert.equal(new Set(mouths).size, 4, 'each expression draws differently');
  assert.equal(norm(CE.portrait(profile(), 'head')), norm(CE.portrait(profile({ expression: 'Steady' }), 'head')), 'default is steady');
});

test('the collar is the club: the two badge colours reach the portrait', () => {
  const kit = Crest.kit('Rushvale Wanderers');
  const plain = CE.portrait(profile(), 'head');
  const dressed = CE.portrait(profile(), 'head', { club: kit });
  assert.equal(plain.includes(kit.shirt), false, 'unclubbed portrait is the neutral shirt');
  assert.ok(dressed.includes(kit.shirt), 'the shirt is the club shirt');
  assert.ok(dressed.includes(kit.trim), 'the collar carries the trim');
  /* and the same pair comes through the hub, which is what the call sites pass */
  const Hub = require('../src/club-hub');
  const s = { name: 'Nia Bell', day: 12, club: { name: 'Rushvale Wanderers' }, profile: { nation: 'Ambara' } };
  const viaHub = CE.portrait(profile(), 'head', { club: Hub.kitOf(s) });
  assert.ok(viaHub.includes(Hub.kitOf(s).shirt));
});

test('the desk that shows the manager passes the club in', () => {
  const office = fs.readFileSync(path.join(__dirname, '..', 'src', 'managers-office.js'), 'utf8');
  const desk = fs.readFileSync(path.join(__dirname, '..', 'src', 'manager-desk.js'), 'utf8');
  const profileSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'manager-profile.js'), 'utf8');
  assert.ok(office.includes('${avatar(p, s)}'), 'the office header hands the career to the avatar');
  assert.ok(office.includes("portrait(p, 'head', cl)"), 'and the avatar reads the club kit');
  assert.ok(desk.includes('kitOf(s)'), 'the desk avatar reads the club kit');
  assert.ok(profileSrc.includes('kitOf(s)'), 'the dossier portrait reads the club kit');
});
