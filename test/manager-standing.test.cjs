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
  const saved = { ...profile({ name: 'Marco Silvestri', job: 'Former international', age: 51 }), ambition: 'own', path: 'found', circumstances: { money: 'thin', home: 'owned' }, standing: 'international', children: ['Girl'] };
  const draft = { name: '', nation: 'Ghana', ambition: 'existing', path: 'apply', circumstances: { money: 'steady', home: 'rented' } };
  const loaded = W.reuseProfile(draft, saved);
  assert.equal(loaded.name, 'Marco Silvestri');
  assert.equal(loaded.job, 'Former international');
  assert.equal(loaded.age, 51);
  assert.deepEqual(loaded.children, ['Girl']);
  assert.equal(loaded.ambition, 'existing', 'the ambition is this career own');
  assert.equal(loaded.path, 'apply', 'and so is the road');
  assert.deepEqual(loaded.circumstances, { money: 'steady', home: 'rented' }, 'and the circumstances');
  assert.notEqual(loaded.children, saved.children, 'arrays are copied, not shared');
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
  assert.ok(src.includes("if(cmd==='useManager')"), 'picking a file loads it');
  assert.ok(src.includes('W.reuseProfile(p,file)'), 'through the one pure merge');
  assert.ok(src.includes("draftRead().find(r=>draftId(r)===id)"), 'and a manager saved without a career loads the same way');
  assert.ok(src.includes('data-entry="useManager"'), 'each saved file is a card');
  assert.ok(src.includes('Former international'), 'the background that reaches the international band exists');
  assert.ok(css.includes('.entry-managers') && css.includes('.entry-manager{'), 'the loader has its own layout');
  assert.ok(!css.includes('.cv2-standing{'), 'and its style is gone with it');
});

test('a saved profile can be picked, listed in the manager file and deleted', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'entry.css'), 'utf8');
  // One lookup, over the same list the picker drew: a profile saved without a career loads too.
  assert.ok(src.includes('const file=savedManagers().find(x=>x.id===b.dataset.id)?.profile;'), 'picking reads the list the picker rendered');
  assert.ok(!src.includes("slots.find(x=>x.id===b.dataset.id);if(!slot)return managerPicker"), 'a career-only lookup is gone');
  // Deleting is its own command, guarded by a question, and it never touches a career in progress.
  assert.ok(src.includes("if(cmd==='deleteProfile')"), 'profiles can be deleted');
  assert.ok(src.includes('const sure=await g.TLCareerFiles.confirm('), 'and it asks first');
  assert.ok(src.includes('draftDelete(id);'), 'the profile file is written without the record');
  assert.ok(src.includes('function draftDelete(id){const list=draftRead().filter(r=>draftId(r)!==id);'), 'the delete prunes the same key the save writes');
  assert.ok(src.includes('Careers that already started keep their own copy of the manager.'), 'the question says what is kept');
  // The delete is offered where a profile is offered, never on a career card.
  assert.ok(src.includes('entry-manager-del') && src.includes('${x.draft?'), 'the picker deletes saved profiles only');
  assert.ok(src.includes('class="entry-manager-row"'), 'the card and its bin do not nest buttons');
  assert.ok(css.includes('#careerEntry .entry-manager-del{'), 'the bin has its own style');
  // The manager file lists saved profiles and lets them go.
  assert.ok(src.includes('const drafts=draftRead(),any=slots.length+drafts.length;'), 'the manager file counts profiles and careers');
  assert.ok(src.includes("${drafts.map(card).join('')}"), 'saved profiles are listed with the careers');
  assert.ok(src.includes("if(cmd==='blank'||cmd==='reuse'){const src=cmd==='reuse'?(slots.find(x=>x.id===b.dataset.id)?.profile||draftFind(b.dataset.id)||{})"), 'reusing a profile works from either list');
});
