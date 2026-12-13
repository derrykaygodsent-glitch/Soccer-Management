/* Six beginnings, six games. The ambition you choose has to change what day one looks like,
   what you are chasing and how the game tells you that you have arrived - not just the money
   you start with. This file tests the career file that carries that difference. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const P = require('../src/career-path');
const Amb = require('../src/ambitions');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');
const BASE = {
  name: 'Ari Mensah', age: 30, gender: 'Male', nation: 'Gana', job: 'Community coach',
  marital: 'Single', children: [], face: 'Oval', skin: 'Brown', circumstances: 'modest',
};
let seq = 0;
const make = (ambition, path) => {
  const s = W.create({ ...BASE, ambition, path }, 'paths-' + process.pid + '-' + seq++);
  return W.activate(s) || s;
};

test('each beginning opens its own file, with its own briefing and objectives', () => {
  const families = {
    grassroots: 'founders', own: 'founders', staff: 'survival',
    unemployed: 'survival', existing: 'inheritance', global: 'travelling',
  };
  for (const [ambition, fam] of Object.entries(families)) {
    const a = Amb.ambition(ambition);
    const s = make(ambition, a.path);
    assert.equal(s.pathPlan.family, fam, ambition + ' belongs to ' + fam);
    assert.equal(P.familyOf(s), fam);
    assert.ok(s.mail.some(m => m.topic === 'path' && m.text === P.briefings[fam].text), ambition + ' gets the ' + fam + ' briefing');
    assert.ok(s.pathObjectives.length >= 4, ambition + ' has a chapter of objectives');
    assert.ok(s.pathObjectives.every(o => o.done === false), 'nothing is done on day one');
    assert.ok(s.pathObjectives.some(o => o.of === (fam === 'founders' ? 'fee' : fam === 'survival' ? 'applications' : fam === 'inheritance' ? 'job' : 'abroad')), 'the chapter matches the road');
  }
});

test('the founders file counts real things: players, the filing fee and the club itself', () => {
  const s = make('grassroots', 'found');
  const value = id => s.pathObjectives.find(o => o.id === id).value;
  s.fund = 1200;
  P.morning(s);
  assert.equal(value('fee'), 1200, 'the fee objective reads the club reserve');
  assert.equal(value('eleven'), 0, 'and the squad objective reads the squad');
  s.fund = 5300;
  s.roster = Array.from({ length: 12 }, (_, i) => 'p' + i);
  s.day = 10;
  P.morning(s);
  const obj = id => s.pathObjectives.find(o => o.id === id);
  assert.equal(obj('fee').done, true, 'the filing fee is met');
  assert.equal(obj('eleven').done, true, 'eleven players are found');
  assert.ok(s.mail.some(m => /Career file/.test(m.from) && /Find eleven players/.test(m.text)), 'the milestone is written down');
  const mails = s.mail.length;
  P.morning(s);
  assert.equal(s.mail.length, mails, 'a milestone is not announced twice');
  s.draft = { name: 'Kay FC' };
  s.club = { name: 'Kay FC', owner: true };
  P.morning(s);
  assert.equal(obj('founded').done, true, 'registering the club closes the third objective');
});

test('the survival file pays attention to the household, and only while there is no job', () => {
  const s = make('unemployed', 'apply');
  const solvent = () => s.pathObjectives.find(o => o.id === 'solvent');
  s.household = { reserve: 0, billDay: 0 };
  s.profile.circumstances = { money: 'thin', home: 'rented', situation: 'tough', difficulty: 'hard' };
  for (let day = 0; day < 5; day++) { s.day = day; P.morning(s); }
  assert.equal(solvent().value, 0, 'an empty household does not count as solvent');
  s.household.reserve = 400;
  for (let day = 5; day < 15; day++) { s.day = day; P.morning(s); }
  assert.equal(solvent().value, 10, 'every morning in credit counts');
  s.club = { name: 'Akra United' };
  const frozen = solvent().value;
  for (let day = 15; day < 25; day++) { s.day = day; P.morning(s); }
  assert.equal(solvent().value, frozen, 'once employed the survival clock stops');
});

test('the travelling file counts countries from the league the career is actually in', () => {
  const s = make('global', 'apply');
  s.club = { name: 'Akra United' };
  s.day = 7;
  P.morning(s);
  const countries = s.pathObjectives.find(o => o.id === 'countries');
  assert.ok(countries.value >= 1, 'the first country is on the record');
  assert.equal(s.pathStats.countries[0], 'Gana');
  assert.equal(s.pathObjectives.find(o => o.id === 'abroad').value, 0, 'home is not abroad');
  const summary = P.summary(s);
  assert.equal(summary.family, 'travelling');
  assert.equal(summary.total, 4);
  assert.equal(summary.done, 1, 'taking the job is already done');
  assert.equal(summary.next.id, 'abroad', 'home is not abroad, so that is next');
  const card = P.card(s);
  assert.match(card, /CAREER FILE · TRAVELLING/);
  assert.match(card, /class="path-objectives"/);
});

test('a career from before this desk is adopted on the next morning, not rewritten', () => {
  const s = make('existing', 'apply');
  const legacy = { ...s, pathObjectives: undefined, pathPlan: undefined, pathStats: undefined };
  assert.equal(P.ensure(legacy), false, 'the file is created');
  assert.equal(legacy.pathPlan.family, 'inheritance');
  assert.equal(legacy.pathPlan.adopted, true, 'and it says so');
  assert.equal(legacy.pathObjectives.length, 4);
  assert.equal(P.ensure(legacy), true, 'a second look changes nothing');
});

test('the daily loop carries the career file, and the ambition list still owns the roads', () => {
  const life = read('manager-life.js');
  assert.match(life, /try\{\(g\.TLCareerPath\|\|require\('\.\/career-path'\)\)\.open\(s\);\}catch\{\}/, 'creation opens the file');
  assert.match(life, /try\{\(g\.TLCareerPath\|\|require\('\.\/career-path'\)\)\.morning\(s\);\}catch\{\}/, 'and every morning maintains it');
  const build = read('../build.cjs');
  assert.match(build, /'career-path\.js'/, 'the desk is in the bundle');
  const ids = Amb.list.map(a => a.id).sort();
  assert.deepEqual(ids, ['existing', 'global', 'grassroots', 'own', 'staff', 'unemployed'], 'all six beginnings stay selectable');
});
