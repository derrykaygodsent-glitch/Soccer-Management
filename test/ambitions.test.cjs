'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const W = require('../src/manager-life'), A = require('../src/ambitions'), F = require('../src/fa-season'), H = require('../src/household');
const profile = extra => ({
  name: 'Jo', age: 28, gender: 'Female', nation: 'England', job: 'Corporate official', marital: 'Single', children: [],
  skin: 'Brown', face: 'Oval', hair: 'Short crop', beard: 'None', height: 174, build: 'Medium', attire: 'Track jacket', accessory: 'None',
  ...extra
});
const base = W.careers['Corporate official'];

test('three doors, and only three: a club to take over, a club to build, and a trade still being built', () => {
  const list = A.list;
  assert.equal(list.length, 3, 'three beginnings, not six');
  assert.deepEqual(list.map(a => a.id), ['existing', 'own', 'staff'], 'the takeover, the own club, then the door that is shut');
  assert.equal(new Set(list.map(a => a.id)).size, 3, 'every id is unique');
  assert.equal(new Set(list.map(a => a.label)).size, 3, 'no two cards say the same thing');
  for (const a of list) {
    assert.ok(['found', 'apply'].includes(a.path), `${a.id} takes a real road`);
    assert.ok(a.cash > 0 && a.cash <= 2, `${a.id} scales starting money`);
    assert.equal(a.reputation, undefined, `${a.id} carries no standing: the background decides that`);
    for (const field of ['label', 'line', 'short', 'photo']) assert.ok(String(a[field] || '').trim(), `${a.id} has a ${field}`);
    assert.ok(!/beginning (one|two|three|four|five|six)/i.test(a.eyebrow || ''), `${a.id} carries no numbered eyebrow`);
    assert.ok(!a.label.match(/^\d/), `${a.id} carries no numeral in its name`);
  }
  /* Grassroots, Unemployed and the Global Journey are gone rather than hidden: a card that
     cannot be played is worse than no card at all. */
  for (const gone of ['grassroots', 'unemployed', 'global']) assert.equal(A.ambition(gone), undefined, `${gone} is deleted, not deferred`);
});

test('the staff door is shut on purpose, and it says why rather than inventing a manager job', () => {
  const staff = A.ambition('staff'), open = A.list.filter(a => !a.locked);
  assert.equal(staff.locked, true, 'Find a Job in Football is the one door that is not open');
  assert.deepEqual(open.map(a => a.id), ['existing', 'own'], 'the two live doors');
  assert.match(staff.note, /later/i, 'the card says it comes later');
  assert.match(staff.note, /budget|director|desk/i, 'and what it is waiting for');
  assert.match(staff.line, /analyst|scout|coach/i, 'the closed door still describes the trade it will open');
  assert.equal(A.conditions('staff').path, 'apply', 'the road underneath is the apply road, for when it opens');
  for (const a of open) assert.equal(a.note, undefined, `${a.id} is not described as unfinished`);
});

test('a beginning chooses the road, and forcing a road cannot leave a career without boards', () => {
  assert.equal(A.conditions('own').path, 'found');
  assert.equal(A.conditions('existing').path, 'apply');
  assert.equal(A.conditions('existing').intro, false, 'a takeover is an appointment, not a round of board introductions');
  assert.equal(A.conditions('own').intro, false, 'a founder has no board waiting');
  assert.equal(A.conditions('staff').intro, true, 'the staff road keeps its introductions for when it opens');
  assert.equal(A.conditions('existing', 'found').path, 'found', 'the chosen road wins');
  assert.equal(A.conditions('own', 'apply').intro, true, 'any apply road keeps its invitations');
  const legacy = A.conditions(undefined, 'apply');
  assert.equal(legacy.path, 'apply', 'a career made before ambitions keeps its road');
  assert.equal(legacy.intro, true);
  assert.equal(A.conditions('grassroots', 'found').path, 'found', 'a save from the old six now reads as the own club, on the same road');
  assert.equal(A.conditions('global', 'apply').path, 'apply', 'and the old travelling save reads as the apply road');
  assert.equal(A.conditions('not-a-real-beginning').path, 'found', 'an unknown id falls back, it never throws');
});

test('the beginning and the circumstances reach the career: money, standing, introductions, home', () => {
  const founder = W.create(profile({ ambition: 'own', circumstances: { money: 'comfortable', home: 'owned' } }), 'founder');
  assert.equal(founder.profile.ambition, 'own');
  assert.equal(founder.profile.path, 'found');
  assert.equal(founder.profile.circumstances.home, 'owned');
  assert.equal(founder.cash, Math.round(F.salary('England', base) * 1 * 1.5), 'money is the background pay, scaled by the beginning and by what you arrive with');
  assert.equal(founder.media.reputation, 12, 'a corporate official begins unknown, whatever the door');
  assert.equal(founder.boardIntroductions, false);

  const hired = W.create(profile({ ambition: 'existing', circumstances: { money: 'steady', home: 'rented' } }), 'hired');
  assert.equal(hired.profile.path, 'apply');
  assert.equal(hired.profile.ambition, 'existing');
  assert.equal(hired.boardIntroductions, false, 'no board has invited him in: the takeover is his way in');
  assert.equal(hired.media.reputation, 12, 'and the takeover door cannot invent a reputation for him');
  const plain = W.create(profile({ ambition: 'own', circumstances: { money: 'steady', home: 'rented' } }), 'plain');
  assert.ok(hired.cash > plain.cash, 'a club job starts with more behind it than a club of your own');
  assert.equal(hired.club, null, 'the club is assigned when the takeover is made, not by the profile');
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

test('the front door draws three doors from the list, with no numerals and one of them shut', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
  assert.ok(src.includes('AMB.list.map(a=>`'), 'the screen draws its cards from the ambition list, not from copy written into the screen');
  assert.ok(!src.includes('entry-ambition-num'), 'the numbered corner is gone');
  assert.ok(!/\$\{n\+1\}/.test(src.slice(src.indexOf('entry-ambitions'), src.indexOf('entry-ambitions') + 2600)), 'no ascending numeral is printed on a card');
  assert.ok(src.includes('entry-ambition-later'), 'a shut door carries the Later chip');
  assert.ok(src.includes('a.locked?'), 'the card reads its state from the list');
  assert.ok(src.includes('aria-disabled="true"'), 'a shut door is announced as such, not silently dead');
  assert.ok(src.includes("if(cmd==='pickAmbition'){const a=AMB.ambition(b.dataset.id);if(!a||a.locked)return;"), 'a shut door cannot be chosen');
  assert.ok(src.includes("['Starting ambition','Create manager','Starting circumstances','Confirm and start']"), 'the four steps are named');
  assert.ok(src.includes('class="entry-ambition-bar"'), 'the screen carries its own bar with the rail and Back');
  assert.ok(src.includes('entry-ambition-tick'), 'every card carries the tick circle');
  assert.ok(src.includes('entry-ambition-photo'), 'the card is a photograph over its own body, as drawn');
  assert.ok(src.includes('Custom start'), 'the secondary action is the one the reference draws');
  for (const cmd of ['pickAmbition', 'chooseAmbition', 'toConfirm', 'backToCircumstances']) assert.ok(src.includes(`cmd==='${cmd}'`), `${cmd} is wired`);
  assert.ok(!src.includes('paths()'), 'the old two road screen is gone');
});

test('the takeover door lists every club in every league, and grades none of them', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'entry.css'), 'utf8');
  const atlas = W.atlas.countries;
  assert.ok(atlas.length >= 18, 'a league in every football nation the world has');
  for (const c of atlas) assert.ok(c.members.length >= 18, `${c.name} lists its whole league`);
  assert.ok(atlas.filter(c => c.members.length === 20).length >= 8, 'the big leagues are twenty clubs deep');
  assert.ok(src.includes('W.atlas.countries.map(c=>`<button type="button" data-entry="pickLeague"'), 'the league rail is the atlas, not a hand written list');
  assert.ok(src.includes('country.members.map(m=>`<button type="button" class="entry-club'), 'the clubs are the league members');
  assert.ok(src.includes('if(cmd===\'pickLeague\')') && src.includes("if(cmd==='pickClub')"), 'a league and a club are both choosable');
  assert.ok(src.includes("if(chosenAmbition().id==='existing')return clubPick();"), 'Continue on the takeover door opens the club list');
  assert.ok(src.includes('entry-club-foot') && /No ratings, no budgets, no forecast/.test(src), 'the panel says out loud that nothing is graded');
  const cards = src.slice(src.indexOf('function clubCards'), src.indexOf('function clubPanel'));
  assert.ok(!/star|rating|prestige|budget|value/i.test(cards), 'no grade, price or rating is printed beside a club');
  assert.ok(css.includes('#careerStart[data-entry=clubs]') && css.includes('.entry-club-leagues'), 'the club screen has its own layout');
});
