'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const W = require('../src/manager-life');

/* The face bank is inlined by build.cjs, so the tests hand the module a two face bank of their
   own: one man, one woman, each a tiny data URI. Everything else runs the real files. */
const BANK = [
  { id: 'm1', gender: 'Male', label: 'Face 1', src: 'data:image/jpeg;base64,AAAA' },
  { id: 'm2', gender: 'Male', label: 'Face 2', src: 'data:image/jpeg;base64,BBBB' },
  { id: 'f1', gender: 'Female', label: 'Face 3', src: 'data:image/jpeg;base64,CCCC' },
];

function entry(bank = BANK) {
  const win = {
    TLManagerLife: W,
    TLClubUI: { esc: v => String(v), art: () => '', icon: () => '' },
    TLAmbitions: () => ({}),
  };
  const context = { window: win, console, setTimeout, clearTimeout, document: {} };
  const faces = fs.readFileSync(path.join(__dirname, '..', 'src', 'manager-faces.js'), 'utf8')
    .replace('/* @MANAGER_FACES@ */ []', () => JSON.stringify(bank));
  vm.runInNewContext(faces, context);
  const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
  vm.runInNewContext(code, context);
  return win;
}
const win = entry();
const CE = win.TLCareerEntry;
const F = win.TLManagerFaces;
const profile = (extra = {}) => ({ name: 'Nia Bell', age: 34, gender: 'Female', nation: 'Ghana', job: 'Manager',
  skin: 'Brown', face: 'Oval', hair: 'Short crop', beard: 'None', build: 'Average', attire: 'Track jacket',
  accessory: 'None', ...extra });

test('age is still read off the form, not printed on the card', () => {
  assert.equal(CE.ageLook({ age: 28 }).lines, 0);
  assert.equal(CE.ageLook({ age: 28 }).temple, false);
  assert.equal(CE.ageLook({ age: 34 }).lines, 1);
  assert.equal(CE.ageLook({ age: 46 }).lines, 2);
  assert.equal(CE.ageLook({ age: 62 }).lines, 3);
  assert.equal(CE.ageLook({ age: 62 }).temple, true);
  assert.ok(CE.ageLook({ age: 62 }).grey > CE.ageLook({ age: 36 }).grey, 'grey grows with age');
  assert.equal(CE.ageLook({ age: 12 }).age, 18, 'clamped at the bottom');
});

test('expression still defaults to steady and reads the four moods', () => {
  assert.equal(CE.expressionOf({}), 'Steady');
  for (const [given, key] of [['warm', 'Warm'], ['Focused', 'Focused'], ['stern', 'Focused'], ['wry', 'Dry'], ['shrug', 'Steady']]) {
    assert.equal(CE.expressionOf({ expression: given }), key, given);
  }
});

test('the portrait is a photographed face from the bank, not a drawing', () => {
  const svg = CE.portrait(profile({ faceId: 'f1' }), 'head');
  assert.match(svg, /^<svg class="tl-face"/, 'the portrait is an svg frame');
  assert.ok(svg.includes(`href="${BANK[2].src}"`), 'carrying the face itself as an image');
  assert.ok(svg.includes('<image'), 'the face is a photograph');
  assert.ok(!/eyeArt|hairArt|mouthArt|<path/.test(svg), 'nothing is vector drawn over it');
  assert.equal(F.of(profile({ faceId: 'f1' })).id, 'f1', 'an explicit face wins');
});

test('a profile without a face id still wears the same face every time', () => {
  const old = { name: 'Ari Kofi', nation: 'Ghana', gender: 'Male', skin: 'Brown', face: 'Oval', hair: 'Short crop', beard: 'Beard' };
  const a = F.of(old), b = F.of({ ...old });
  assert.equal(a.id, b.id, 'same record, same face');
  assert.equal(a.gender, 'Male', 'and the face matches the gender on the form');
  const other = F.of({ ...old, name: 'Someone Else' });
  assert.ok(['m1', 'm2'].includes(other.id));
});

test('the bank files the faces by gender, and an empty bank is survivable', () => {
  assert.equal(F.list('Male').map(f => f.id).join(','), 'm1,m2');
  assert.equal(F.list('Female').map(f => f.id).join(','), 'f1');
  const empty = entry([]);
  assert.equal(empty.TLCareerEntry.portrait(profile(), 'head'), '', 'no bank, no broken image tag');
});

test('the desk shows the manager own face, and the club desk passes the kit through', () => {
  const office = fs.readFileSync(path.join(__dirname, '..', 'src', 'managers-office.js'), 'utf8');
  const desk = fs.readFileSync(path.join(__dirname, '..', 'src', 'manager-desk.js'), 'utf8');
  const profileSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'manager-profile.js'), 'utf8');
  assert.ok(office.includes('${avatar(p, s)}'), 'the office header hands the career to the avatar');
  assert.ok(office.includes("portrait(p, 'head', cl)"), 'and the avatar still takes the club kit');
  assert.ok(desk.includes('kitOf(s)'), 'the desk avatar still asks for the kit');
  assert.ok(profileSrc.includes('kitOf(s)'), 'the dossier portrait still asks for the kit');
});

test('the build inlines the bank and the create page reads it', () => {
  const build = fs.readFileSync(path.join(__dirname, '..', 'build.cjs'), 'utf8');
  const entrySrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
  const faces = fs.readFileSync(path.join(__dirname, '..', 'src', 'manager-faces.js'), 'utf8');
  assert.ok(build.includes('@MANAGER_FACES@'), 'the build owns the bank injection');
  assert.ok(build.includes("readdirSync(join(src,'media','faces'))"), 'and reads every face on disk');
  assert.ok(build.includes("'manager-faces.js', 'career-entry.js'"), 'the bank loads before the desk');
  assert.ok(faces.includes('/* @MANAGER_FACES@ */ []'), 'the module ships an empty placeholder');
  assert.ok(entrySrc.includes('TLManagerFaces'), 'the create page draws from the bank');
  const dir = path.join(__dirname, '..', 'src', 'media', 'faces');
  const files = fs.readdirSync(dir).filter(f => /\.jpg$/.test(f));
  assert.ok(files.length >= 10, 'at least ten faces travel with the game');
});
