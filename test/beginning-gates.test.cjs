/* A beginning has to be able to fail or be entered, otherwise it is a skin over the same game.
   These are the three rules from the routine: a founder earns the league with a club of his own,
   a survival household that cannot pay ends the career, a travelling manager pays to move. */
const test = require('node:test');
const assert = require('node:assert');
const W = require('../src/manager-life.js');
const HH = require('../src/household.js');
const L = require('../src/career-legacy.js');
const CP = require('../src/career-path.js');

let seq = 0;
function career(ambition, path = 'apply', extra = {}) {
  const s = W.create({
    name: 'Gate ' + (++seq), age: 34, gender: 'Male', nation: 'England', job: 'Unemployed',
    marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path, ambition, ...extra,
  }, 'gate-' + seq);
  /* The front door now opens three doors, and the staff road is shut while it is built.
     The survival and travelling paths still exist for careers made before that change, so
     the tests reach them the way a stored save does: by carrying the old beginning's name. */
  if (['unemployed', 'global', 'grassroots'].includes(ambition)) s.profile.ambition = ambition;
  W.activate(s);
  return s;
}

test('a founder cannot be hired into the league until he has founded a club', () => {
  const s = career('own', 'found');
  assert.equal(CP.familyOf(s), 'founders');
  assert.equal(CP.hasFounded(s), false);
  const club = W.nations.England[0];
  assert.match(CP.leagueGate(s), /founder earns the league/);
  assert.throws(() => W.act(s, 'apply', club), /founder earns the league/);
  assert.throws(() => W.act(s, 'boardVisit', club), /founder earns the league/);
  /* once the club exists - he founded it, or he founded one and lost it - the boards listen */
  const founded = { ...s, founded: true };
  assert.equal(CP.leagueGate(founded), null);
  assert.equal(CP.leagueGate({ ...s, club: { name: club, owner: true } }), null);
  assert.equal(CP.leagueGate({ ...s, formerClubs: { [club]: {} } }), null);
  try { W.act(founded, 'apply', club); } catch (e) { assert.doesNotMatch(e.message, /founder earns the league/); }
  /* an apply-path manager is not held by the founder rule */
  assert.equal(CP.leagueGate(career('existing', 'apply')), null);
});

test('a survival household that cannot pay three weeks running ends the career; other families just pause', () => {
  const broke = s => ({ ...s, day: 5, cash: 0, household: { ...HH.read(s), reserve: 0, billDay: 5 } });
  let s = broke(career('unemployed'));
  assert.equal(CP.familyOf(s), 'survival');
  HH.settle(s);
  assert.equal(s.household.misses, 1, 'the first missed week is counted');
  assert.ok(s.mail.some(m => /Two more weeks/.test(m.text)), 'and named in the inbox');
  assert.equal(L.read(s).status, 'Active', 'one bad week is not the end');
  s.day = s.household.billDay; HH.settle(s);
  assert.equal(s.household.misses, 2);
  s.day = s.household.billDay; HH.settle(s);
  assert.equal(L.read(s).status, 'Retired', 'the third missed week ends the career');
  assert.equal(L.read(s).exit.collapsed, 'household');
  assert.ok(s.mail.some(m => /household could not cover its bills/.test(m.text)));
  assert.ok(!s.plans.some(p => p.kind === 'houseBill'), 'the bill stops with the home');
  assert.throws(() => W.act(s, 'apply', W.nations.England[0]), /retired/);

  /* the same shortfall in another family pauses the payments and keeps the career alive */
  let other = broke(career('existing', 'apply'));
  HH.settle(other);
  assert.equal(other.household.misses, undefined);
  assert.equal(other.household.billDay, null);
  assert.equal(L.read(other).status, 'Active');
});

test('a travelling manager pays to move country, and cannot accept a move he cannot afford', () => {
  const s = career('global', 'apply');
  assert.equal(CP.familyOf(s), 'travelling');
  const club = W.nations.Japan[0];
  const move = CP.relocation(s, 'Japan');
  assert.ok(move && move.cost > 0 && move.to === 'Japan');
  assert.equal(CP.relocation(s, 'England'), null, 'staying at home costs nothing');

  const offer = () => ({ day: s.day, from: 'Board', text: 'We would like you to take charge.', offerClub: club, offerHandled: false });
  const poor = { ...s, cash: 0, household: { ...HH.read(s), reserve: 0 }, mail: [offer(), ...s.mail] };
  assert.throws(() => W.act(poor, 'acceptJobOffer', club), /costs ¥[\d,]+ \(£[\d,]+\); you have £0/);

  const rich = { ...poor, cash: 5000 };
  const next = W.act(rich, 'acceptJobOffer', club);
  assert.equal(next.club.name, club);
  assert.ok(next.cash < 5000, 'the fare came out of personal money');
  assert.equal(next.cash, 5000 - move.cost);
  assert.ok(next.mail.some(m => /Relocation to Japan: the move cost ¥[\d,]+, paid in full\./.test(m.text)), 'and is written down');
  assert.deepEqual(next.lastPost.nation, 'Japan');

  /* a manager who is not travelling pays nothing for the same appointment */
  const settled = career('existing', 'apply');
  const home = W.nations.England[1];
  const settledNext = W.act({ ...settled, cash: 5000, mail: [{ day: settled.day, from: 'Board', text: '', offerClub: home, offerHandled: false }, ...settled.mail] }, 'acceptJobOffer', home);
  assert.equal(settledNext.cash, 5000);
  assert.ok(!settledNext.mail.some(m => /Relocation/.test(m.text)));
});

test('the survival fail state arrives through the calendar, not only through settle', () => {
  let s = career('unemployed', 'apply');
  s.plans.push({ kind: 'houseBill', id: 'Household essentials', due: 7 });
  s.household = { ...HH.read(s), reserve: 0, billDay: 7 };
  for (let i = 0; i < 7; i++) s = W.act(s, 'advance');
  assert.equal(s.day, 7);
  assert.equal(s.household.misses, 1, 'the bill fell due and could not be met');
  assert.equal(L.read(s).status, 'Active');
  for (let i = 0; i < 14; i++) s = W.act(s, 'advance');
  assert.equal(s.day, 21);
  assert.equal(L.read(s).status, 'Retired', 'three missed bills and the career is over');
  assert.equal(L.read(s).exit.collapsed, 'household');
});
