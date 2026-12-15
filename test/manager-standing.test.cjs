/* Who knows the manager before he starts, and how a new save can pick up a manager that
   already exists. The standing is read from the only record the game has: the background. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const W = require('../src/manager-life'), S = require('../src/manager-standing'), A = require('../src/ambitions');

const profile = extra => ({
  name: 'Ama Boateng', age: 34, gender: 'Female', nation: 'England', job: 'Unemployed', marital: 'Single', children: [],
  skin: 'Brown', face: 'Oval', hair: 'Short crop', beard: 'None', height: 174, build: 'Medium', attire: 'Track jacket', accessory: 'None',
  ambition: 'existing', path: 'apply', circumstances: { money: 'steady', home: 'rented' }, ...extra
});
let seq = 0;
const made = extra => W.create(profile(extra), 'stand-' + process.pid + '-' + (++seq));

test('the background decides the band: international, national, local, or nobody at all', () => {
  const band = job => S.of({ job, age: 34 }).band;
  assert.equal(band('Former international'), 'international');
  assert.equal(band('Former footballer'), 'national');
  assert.equal(band('Community coach'), 'local');
  assert.equal(band('Corporate official'), 'unknown');
  assert.equal(band('Unemployed'), 'unknown');
  assert.equal(S.of({ job: 'Not a real background', age: 40 }).band, 'unknown', 'an unknown background is unknown, never a crash');
  for (const job of Object.keys(W.careers)) {
    const st = S.of({ job, age: 45 });
    assert.ok(st.score >= 1 && st.score <= 100, `${job} lands on the 0-100 scale`);
    assert.ok(st.label && st.note, `${job} carries the words for its band`);
  }
  assert.equal(S.BANDS.length, 4, 'four bands, named');
  assert.deepEqual(S.BANDS.map(b => b.label), ['Known internationally', 'Known nationally', 'Known locally', 'Not known in football']);
});

test('age sharpens a footballing background and does nothing for the rest', () => {
  const young = S.of({ job: 'Former footballer', age: 30 }).score;
  const older = S.of({ job: 'Former footballer', age: 46 }).score;
  assert.ok(older > young, 'a longer playing career is worth something');
  assert.ok(older - young <= 8, 'but not much');
  assert.equal(S.of({ job: 'Corporate official', age: 30 }).score, S.of({ job: 'Corporate official', age: 60 }).score, 'an older official is still an official');
});

test('the career starts with the standing its background earned, and no ambition can change it', () => {
  for (const job of ['Unemployed', 'Community coach', 'Former footballer', 'Former international', 'Corporate official']) {
    const s = made({ job });
    const st = S.of(profile({ job }));
    assert.equal(s.media.reputation, st.score, `${job} sets media reputation from the background`);
    assert.equal(s.media.standing, st.band, `${job} stores the band`);
    assert.equal(s.profile.standing, st.band, `${job} keeps it on the profile`);
  }
  const own = made({ job: 'Former footballer', ambition: 'own', path: 'found' });
  const take = made({ job: 'Former footballer', ambition: 'existing', path: 'apply' });
  assert.equal(own.media.reputation, take.media.reputation, 'the door does not decide who knows you');
  for (const card of A.list) assert.equal(card.reputation, undefined, `${card.id} carries no standing of its own`);
});

test('the press on the day of the appointment read the standing, not a fixed line', () => {
  const press = job => {
    const s = W.takeover(made({ job }), 'Chelsea');
    return (s.mail.find(m => m.from === 'Touchline Press') || {}).text || '';
  };
  const unknown = press('Unemployed'), national = press('Former footballer'), top = press('Former international');
  assert.notEqual(unknown, national, 'a name from a playing career is not written as a stranger');
  assert.notEqual(national, top, 'and an international is not written as a playing career');
  assert.match(unknown, /no record to read|does not know/i);
  assert.match(national, /playing career/i);
  assert.match(top, /very top of the game/i);
  for (const text of [unknown, national, top]) {
    assert.ok(!/\b(he|she|his|her|him)\b/i.test(text), 'the copy never assumes a gender');
  }
});

test('the standing words never assume a gender either', () => {
  for (const score of [5, 30, 55, 90]) {
    const known = S.knownAs(score);
    for (const line of [known.label, known.press, known.supporters]) {
      assert.ok(!/\b(he|she|his|her|him)\b/i.test(line), `${score}: ${line}`);
    }
  }
});

test('loading a saved manager brings the identity and nothing else', () => {
  const saved = { ...profile({ name: 'Marco Silvestri', job: 'Former international', age: 51 }), ambition: 'own', path: 'found', circumstances: { money: 'thin', home: 'owned' }, standing: 'international', children: ['Girl'], family: { kids: [{ name: 'Emily' }] }, dob: {d: 10, m: 2, y: 1975} };
  const draft = { name: '', nation: 'Ghana', ambition: 'existing', path: 'apply', circumstances: { money: 'steady', home: 'rented' } };
  const loaded = W.reuseProfile(draft, saved);
  assert.equal(loaded.name, 'Marco Silvestri');
  assert.equal(loaded.job, 'Former international');
  assert.equal(loaded.age, 51);
  assert.deepEqual(loaded.children, ['Girl']);
  assert.equal(loaded.ambition, 'existing', 'the ambition is this career own');
  assert.equal(loaded.path, 'apply', 'and so is the road');
  assert.deepEqual(loaded.circumstances, { money: 'steady', home: 'rented' }, 'and the circumstances');
  loaded.children.push('Boy');
  loaded.family.kids[0].name = 'Maya';
  loaded.dob.y = 1980;
  assert.deepEqual(saved.children, ['Girl']);
  assert.equal(saved.family.kids[0].name, 'Emily');
  assert.equal(saved.dob.y, 1975);
  assert.throws(() => W.reuseProfile(draft, { ...saved, name: '   ' }), /no name/);
  assert.throws(() => W.reuseProfile(draft, null), /no manager file/);
  assert.equal(A.list.length, 3, 'the doors are untouched by loading a file');
});

test('the Create Manager screen offers a manager file without reading out a standing', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'entry.css'), 'utf8');
  assert.ok(!src.includes('data-cv-standing'), 'no standing line is printed on the create desk');
  assert.ok(!src.includes('cvStanding'), 'and the helper that wrote it is gone, not hidden');
  assert.ok(src.includes('data-entry="loadManager"'), 'the screen offers a saved manager');
  assert.ok(src.includes("if(cmd==='loadManager')return managerPicker();"), 'and the command is wired');
  assert.ok(src.includes("button('useManager'"), 'loading is a separate action from selecting');
  assert.ok(src.includes('name="managerSelection"'), 'each saved file can be selected');
  assert.ok(src.includes('Former international'), 'the background that reaches the international band exists');
  assert.ok(css.includes('.entry-managers') && css.includes('.entry-manager{'), 'the loader has its own layout');
  assert.ok(!css.includes('.cv2-standing{'), 'and its style is gone with it');
});
