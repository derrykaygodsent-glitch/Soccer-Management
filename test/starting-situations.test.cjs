'use strict';
/* What the four starting situations actually do. The screen was cut from six cards and a
   difficulty dial to four starts that each carry real numbers: work that pays, a business
   already trading, arrears to clear, and the patience of the people above the manager. */
const test = require('node:test'), assert = require('node:assert/strict');
const W = require('../src/manager-life'), A = require('../src/ambitions'), E = require('../src/personal-enterprise');
const profile = extra => ({
  name: 'Jo', age: 28, gender: 'Female', nation: 'England', job: 'Corporate official', marital: 'Single', children: [],
  skin: 'Brown', face: 'Oval', hair: 'Short crop', beard: 'None', height: 174, build: 'Medium', attire: 'Track jacket', accessory: 'None',
  path: 'found', ambition: 'own', ...extra
});
const make = (situation, extra = {}) => {
  const sit = A.situations.find(x => x.id === situation);
  return W.create(profile({ circumstances: { situation, money: sit.money, home: sit.home }, ...extra }), 'sit-' + situation + (extra.id || ''));
};

test('four situations, and the two the player asked to lose are gone', () => {
  assert.deepEqual(A.situations.map(s => s.id), ['modest', 'business', 'expectations', 'tough']);
  assert.equal(A.situationFor({ situation: 'comfortable' }).id, 'modest', 'an old comfortable save lands on the plain start');
  assert.equal(A.situationFor({ situation: 'family' }).id, 'modest', 'and so does an old family save');
  for (const s of A.situations) {
    for (const field of ['label', 'line', 'what', 'icon', 'money', 'home','patience']) assert.ok(String(s[field] || '').trim(), `${s.id} has a ${field}`);
    assert.ok(Array.isArray(s.gives) && s.gives.length, `${s.id} says on the card what it hands the manager`);
    assert.ok(!/difficulty/i.test(s.what + s.line), `${s.id} is not described as a difficulty setting`);
  }
});

test('the plain start hands a man a cushion and no work', () => {
  const s = make('modest');
  assert.equal(s.enterprise, undefined, 'no post and no business: the work is found in the district');
  assert.equal(s.debt, undefined, 'and nothing is owed');
});

test('the side business comes with work: a weekly post and a stall trading on day one', () => {
  const s = make('business');
  assert.ok(s.enterprise.post.weekly > 0, 'the post pays on its own schedule');
  assert.equal(s.enterprise.stall.inherited, true, 'the stall is already open, not bought');
  const before = s.cash;
  s.day += 7; E.morning(s);
  assert.ok(s.cash > before, 'a week passes and the wallet is up without the manager doing anything');
  assert.equal(s.enterprise.post.weeks, 1, 'the post paid once');
});

test('high expectations is an advantage with a bill attached, not a difficulty label', () => {
  const rich = make('expectations'), plain = make('modest'), busy = make('business');
  assert.ok(rich.enterprise.post.weekly > busy.enterprise.post.weekly, 'the salaried post is the best paid');
  assert.ok(rich.media.reputation > plain.media.reputation, 'the connections are real standing');
  assert.equal(rich.profile.circumstances.home, 'owned', 'and the housing is owned');
  assert.ok(rich.media.supporterTrust < plain.media.supporterTrust, 'founders expect the promised start: less patience, not less money');
  assert.equal(rich.debt, undefined);
});

test('a tough start is arrears and an empty wallet: the hardest road, paid down weekly', () => {
  const hard = make('tough'), plain = make('modest');
  assert.ok(hard.debt.owed > 0 && hard.debt.opening === hard.debt.owed);
  assert.ok(hard.cash < plain.cash, 'the wallet is thinner than the plain start');
  assert.equal(hard.enterprise, undefined, 'no post waiting');
  const owed = hard.debt.owed, cash = hard.cash;
  hard.day += 7; E.morning(hard);
  assert.ok(hard.debt.owed < owed, 'a payment comes off the arrears');
  assert.equal(hard.cash, cash - (owed - hard.debt.owed), 'and it comes out of the wallet, not the club');
});

test('a save made before situations carries its money and rent and nothing it never agreed to', () => {
  const legacy = W.create(profile({ circumstances: { money: 'comfortable', home: 'owned' } }), 'legacy');
  assert.equal(legacy.enterprise, undefined, 'no post is invented for an old save');
  assert.equal(legacy.debt, undefined, 'and no arrears either');
  assert.equal(legacy.media.reputation, 12, 'the background still decides the standing');
});

test('taking over and starting your own club are told apart by who holds the expectation', () => {
  const own = make('expectations'), take = make('expectations', { path: 'apply', ambition: 'existing', id: '-take' });
  assert.equal(own.profile.path, 'found');
  assert.equal(take.profile.path, 'apply');
  assert.ok(take.media.boardTrust < 50, 'a board that appointed a big name gives him less rope');
  assert.ok(own.media.supporterTrust < 50, 'founders who backed a big name expect it to show');
  assert.ok(take.media.supporterTrust >= 50, 'the supporters of an existing club did not back him personally');
});
