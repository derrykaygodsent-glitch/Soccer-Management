/* Nothing is scripted. A beginning does not hand every manager the same chapter; the desk
   reads the career, offers what the situation makes possible this week, and the manager picks
   three things to chase. A club you do not own comes with a board that sets a target; a club
   you own has nobody above you but the choices you make. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const P = require('../src/career-path');
const O = require('../src/managers-office');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');
const BASE = {
  name: 'Ari Mensah', age: 30, gender: 'Male', nation: 'Ghana', job: 'Community coach',
  marital: 'Single', children: [], face: 'Oval', skin: 'Brown', circumstances: 'modest',
};
let seq = 0;
const make = (ambition, road) => {
  const id = 'goals-' + process.pid + '-' + seq++;
  const s = W.create({ ...BASE, ambition, path: road }, id);
  /* The front door has three doors now, and the staff road is shut while it is built.
     A career stored before that change keeps its old beginning, so the tests do the same. */
  if (['unemployed', 'global', 'grassroots'].includes(ambition)) s.profile.ambition = ambition;
  return s;
};

test('a new career starts with an empty list, not a chapter', () => {
  for (const [ambition, road] of [['existing', 'apply'], ['own', 'found'], ['existing', 'apply']]) {
    const s = make(ambition, road);
    assert.deepEqual(s.pathGoals, [], ambition + ' is not handed a storyboard');
    assert.ok(Array.isArray(P.offer(s)), 'but there are questions on the table');
  }
});

test('what is on the table comes from the situation, not from the beginning', () => {
  const idle = make('unemployed', 'apply');
  const idleIds = P.offer(idle).map(o => o.id);
  assert.ok(idleIds.includes('job'), 'a manager with no club can chase a job');
  assert.ok(!idleIds.includes('topHalf'), 'and cannot chase a league position he does not have');
  assert.ok(!idleIds.includes('profit'), 'nor own targets');

  const hired = make('existing', 'apply');
  hired.club = { name: 'Asante Kotoko', owner: false };
  const hiredIds = P.offer(hired).map(o => o.id);
  assert.ok(hiredIds.includes('boardTarget'), 'a hired manager has the board’s target on the table');
  assert.ok(!hiredIds.includes('profit'), 'and not the owner’s questions');

  const owner = make('own', 'found');
  owner.club = { name: 'Kay FC', owner: true };
  const ownerIds = P.offer(owner).map(o => o.id);
  assert.ok(ownerIds.includes('profit') && ownerIds.includes('sponsor') && ownerIds.includes('ground'), 'an owner is asked owner questions');
  assert.ok(!ownerIds.includes('boardTarget') && !ownerIds.includes('trustBoard'), 'and is never given a board’s demand');
});

test('two careers do not see the same list on the same day', () => {
  const lists = [];
  for (let i = 0; i < 12; i++) {
    const s = make('existing', 'apply');
    s.club = { name: 'Asante Kotoko', owner: false };
    s.day = 30;
    lists.push(P.offer(s).map(o => o.id).join(','));
  }
  assert.ok(new Set(lists).size > 1, 'the offers rotate with the career, so no two players read the same story');
});

test('the board sets a target for a hired manager and nobody sets one for an owner', () => {
  const hired = make('existing', 'apply');
  hired.club = { name: 'Asante Kotoko', owner: false };
  const demand = P.boardDemand(hired);
  assert.ok(demand, 'there is a demand');
  assert.ok(demand.want >= 1, 'with a real target read from the club');
  assert.match(demand.text, /The board expects/);
  assert.ok(['inside', 'outside', 'unplaced'].includes(demand.state));

  const owner = make('own', 'found');
  owner.club = { name: 'Kay FC', owner: true };
  assert.equal(P.boardDemand(owner), null, 'an owner answers to nobody but the club’s life');
  const card = O.pathCard(owner);
  assert.match(card, /Your Club, Your Targets/);
  assert.match(card, /Nobody sets your targets/);
});

test('choosing is the point: three at a time, only from the table, and it can be undone', () => {
  const s = make('global', 'apply');
  const first = P.offer(s)[0];
  P.choose(s, first.id);
  assert.equal(s.pathGoals.length, 1);
  assert.equal(s.pathGoals[0].id, first.id);
  assert.throws(() => P.choose(s, first.id), /already chasing/);
  const off = Object.keys(P.GOALS).find(id => !P.offer(s).some(o => o.id === id) && id !== first.id);
  assert.throws(() => P.choose(s, off), /not available/);
  for (const o of P.offer(s).slice(0, 3)) { try { P.choose(s, o.id); } catch { /* already held */ } }
  assert.equal(s.pathGoals.length, P.MAX, 'three is the limit');
  const leftover = P.offer(s)[0];
  if (leftover) assert.throws(() => P.choose(s, leftover.id), /Drop one first/);
  P.drop(s, first.id);
  assert.equal(s.pathGoals.length, P.MAX - 1);
  assert.ok(s.mail.some(m => /dropped/.test(m.text)), 'dropping is recorded, not hidden');
});

test('a goal is met when the career meets it, and lapses when the world moves on', () => {
  const s = make('global', 'apply');
  P.choose(s, 'job');
  const goal = s.pathGoals.find(g => g.id === 'job');
  assert.equal(goal.value, 0);
  s.club = { name: 'Dormaa Ahenkro Harbour', owner: false };
  P.morning(s);
  assert.ok(s.pathHistory.some(h => h.id === 'job' && h.done), 'the job closes the goal and frees the slot');
  assert.equal(s.pathGoals.length, 0, 'the list is his again');
  assert.ok(s.mail.some(m => /Take charge of a club - done/.test(m.text)));
  const mails = s.mail.length;
  P.morning(s);
  assert.equal(s.mail.length, mails, 'and is never announced twice');

  const t = make('existing', 'apply');
  t.club = { name: 'Asante Kotoko', owner: false };
  P.choose(t, 'boardTarget');
  assert.equal(t.pathGoals.length, 1);
  t.club = null;                      /* the job ends */
  P.morning(t);
  assert.equal(t.pathGoals.length, 0, 'a goal that no longer exists is taken off the list');
  assert.ok(t.mail.some(m => /no longer possible/.test(m.text)), 'with an honest note');
  assert.ok(t.pathHistory.some(h => 'lapsed' in h), 'and it is remembered (day 0 is still a day)');
});

test('nothing in the desk is a fixed sequence: goals are predicates on live state', () => {
  const source = read('career-path.js');
  assert.ok(!/plans\s*=\s*\{/.test(source), 'there is no chapter table');
  assert.match(source, /when: s =>/, 'every goal asks whether it is possible at all');
  assert.match(source, /const MAX = 3;/, 'the list is capped so the choice means something');
  assert.match(source, /boardDemand/, 'the board demand is read, not scripted');
  const life = read('manager-life.js');
  assert.match(life, /case 'pathGoal':\{const P=g\.TLCareerPath\|\|require\('\.\/career-path'\);P\.choose\(s,v\);break;\}/, 'the player can choose from the office');
  assert.match(life, /case 'pathDrop':\{const P=g\.TLCareerPath\|\|require\('\.\/career-path'\);P\.drop\(s,v\);break;\}/, 'and drop what no longer matters');
  assert.ok(!/TLCareerPath.*\.open\(s\)/.test(life), 'creation no longer writes a briefed chapter');
});
