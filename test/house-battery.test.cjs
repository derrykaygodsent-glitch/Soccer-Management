'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../src/manager-life');
const H = require('../src/household');
const Dyn = require('../src/team-dynamics');
const Media = require('../src/media-conference');

global.TLClubUI = { esc: v => String(v), art: () => '' };

const start = (id = 'house-battery') => {
  const s = W.create({
    name: 'Nia Bell', age: 34, gender: 'Female', nation: 'Ambara', job: 'Community coach',
    marital: 'Married', children: ['Girl'], face: 'Oval', skin: 'Brown', path: 'found',
  }, id);
  W.activate(s);
  s.club = { name: W.nations.Ambara[0], owner: true, appointed: 0 };
  s.roster = W.pool.filter(p => p.club === s.club.name).slice(0, 18).map(p => p.id);
  s.household = JSON.parse(JSON.stringify(H.read(s)));
  if (!s.household.partner) s.household.partner = { id: 'h0', name: 'Amara Bell', age: 33, work: 'Schoolteacher' };
  return s;
};
const heavy = s => {
  s.household.misses = 3;
  s.household.billDay = s.day + 7;
  s.household.reserve = 0;
  s.cash = 0;
  s.household.trust = 1;
  s.household.warned = true;
  return s;
};
const squad = s => W.pool.filter(p => s.roster.includes(p.id));

test('a week at home is named, weighed and shown, and never hides a number', () => {
  const calm = start('battery-calm');
  assert.equal(H.strain(calm).level, 0);
  assert.equal(H.strain(calm).label, 'Nothing in the way');
  assert.match(H.render(calm), /Nothing in the way this week/);

  const s = heavy(start('battery-heavy'));
  const strain = H.strain(s);
  const keys = strain.factors.map(f => f.key);
  assert.deepEqual(keys, ['bills', 'reserve', 'wallet', 'partner', 'time'].filter(k => keys.includes(k)));
  assert.ok(keys.includes('bills') && keys.includes('partner') && keys.includes('wallet'));
  assert.equal(strain.level, strain.factors.reduce((n, f) => n + f.weight, 0), 'the level is the sum of the factors');
  assert.equal(strain.sharpness, Math.min(4, strain.level));
  assert.equal(strain.composure, Math.min(2, Math.ceil(strain.level / 2)));
  assert.equal(strain.label, 'The house is winning');

  const page = H.render(s);
  assert.match(page, /THE HOUSE IS THE BATTERY/, 'the household states what it costs');
  for (const factor of strain.factors) assert.ok(page.includes(factor.label), factor.label + ' is listed');
  assert.match(page, /−4 sharpness/);
  assert.match(page, /−2 composure/);
  assert.match(page, /data-life="houseDeposit"/, 'money strain offers the action that mends it');
  assert.match(page, /data-life="houseText"/, 'and a partner cooling offers the one that mends that');
});

test('the house takes its cut of every training session, and the cut is the strain', () => {
  const calm = start('battery-train-calm');
  const strained = heavy(start('battery-train-heavy'));
  for (const s of [calm, strained]) { s.dressing = null; Dyn.sync({}, s, W.pool); }
  const before = s => Object.fromEntries(squad(s).map(p => [p.id, Dyn.state(s, p).sharp]));
  const a = before(calm), b = before(strained);
  Dyn.train(calm, squad(calm));
  Dyn.train(strained, squad(strained));
  const gains = (s, from) => squad(s).map(p => Dyn.state(s, p).sharp - from[p.id]);
  const calmGain = gains(calm, a), strainedGain = gains(strained, b);
  assert.ok(calmGain.every(g => g === calmGain[0]), 'a calm house gives every player the same session');
  assert.equal(calmGain[0], 6);
  assert.equal(strainedGain[0], 2, 'four points of strain come off a six-point session');
  assert.ok(strainedGain.every(g => g === strainedGain[0]));
  // Nothing else about the session changed: the squad, the coaches and the club are the same.
  assert.equal(calmGain.length, strainedGain.length);
});

test('a heavy week lands flatter in the press room, and the answer says why', () => {
  const calm = start('battery-press-calm');
  const strained = heavy(start('battery-press-heavy'));
  /* The same room, the same journalist and the same words: only the house differs. */
  const answer = s => {
    const conference = Media.create('pc-shared-room', 'postmatch', { club: 'Golden Coast United', day: 4 });
    const question = conference.questions[0];
    const option = question.options.find(o => o.truth > 0 && o.board > 0) || question.options[0];
    return { result: Media.apply(s, conference, option.id).answer, media: s.media, conference, question, option };
  };
  const a = answer(calm), b = answer(strained);
  assert.equal(a.result.strain, undefined, 'a quiet house is not mentioned');
  assert.equal(b.result.strain, 'The house is winning');
  assert.equal(b.result.flat, 2);
  assert.equal(a.option.id, b.option.id, 'both managers gave the same answer');
  // The same words: the positives are worth two less, the negatives are untouched.
  const delta = (media, key) => media[key] - 50;
  const cut = Math.min(a.option.board, b.result.flat);
  assert.ok(cut > 0);
  assert.equal(delta(a.media, 'boardTrust') - delta(b.media, 'boardTrust'), cut);
  assert.ok(delta(b.media, 'boardTrust') >= 0, 'strain never turns a good answer into a bad one');
  assert.ok(delta(b.media, 'supporterTrust') <= delta(a.media, 'supporterTrust'));
  // And it is stated in the room before the first answer.
  const panel = require('../src/football-press').conferencePanel(strained, b.conference);
  assert.match(panel, /A heavy week at home/);
  assert.match(panel, /earns 2 less in this room/);
  assert.equal(/A heavy week at home/.test(require('../src/football-press').conferencePanel(calm, a.conference)), false);
});

test('a parent falls ill once, on a date, and the house gets lighter on its own', () => {
  const s = start('battery-care');
  s.household.careDay = undefined;
  H.morning(s);
  const day = s.household.careDay;
  assert.ok(Number.isFinite(day), 'the date is set the first time the household is read');
  s.day = day - 1;
  H.morning(s);
  assert.equal(s.household.care, undefined, 'nothing happens before the date');
  s.day = day;
  H.morning(s);
  const care = s.household.care;
  assert.ok(care, 'the call arrives');
  assert.equal(care.until, s.day + 21, 'three weeks of travelling');
  assert.match(care.parent, /Your (mother|father)/);
  assert.ok(s.mail.some(m => m.from === 'Family & home' && m.text.includes('is unwell')));
  const strain = H.strain(s);
  assert.ok(strain.factors.some(f => f.key === 'care'), 'the travelling is strain, named on the page');
  assert.match(H.render(s), /is unwell/);

  s.day = care.until;
  H.morning(s);
  assert.equal(s.household.care, undefined, 'it ends on the date it said');
  assert.equal(s.household.careOver, true);
  assert.ok(s.mail.some(m => m.text.includes('back on their feet')));
  assert.equal(H.strain(s).factors.some(f => f.key === 'care'), false);
  s.day += 400;
  H.morning(s);
  assert.equal(s.household.care, undefined, 'it does not come back a second time');
});
