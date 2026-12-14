'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../src/manager-life');
const Office = require('../src/managers-office');
const Founders = require('../src/founders-committee');
const C = require('../src/commercial');
const Press = require('../src/football-press');

global.TLClubUI = { esc: v => String(v), art: () => '', icon: () => '' };

const start = (id = 'helpers') => {
  const s = W.create({
    name: 'Nia Bell', age: 33, gender: 'Female', nation: 'Ambara', job: 'Community coach',
    marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'found',
  }, id);
  W.activate(s);
  s.club = { name: W.nations.Ambara[0], owner: true, appointed: 0 };
  s.fund = 50000;
  s.districtLife = { place: 'market', hour: 10, energy: 100, trust: 12, contacts: [], done: [], history: [] };
  s.media = { boardTrust: 50, supporterTrust: 50, dressingRoom: 50, journalists: {}, personality: {}, history: [] };
  return s;
};

test('the office strip is drawn from desks that already exist, row by row', () => {
  const s = start();
  Founders.morning(s);
  C.pitch(s, C.shops(s)[0].id);
  s.media.journalists['maren-solberg'] = { score: 5, interactions: 2 };
  s.connections = { people: [{ id: 'trip:Kaitan', name: 'Mina Rivas', role: 'Academy coach', club: 'Rushvale Wanderers', nation: 'Kaitan', lastContact: s.day, status: 'Active' }], countries: [], history: [], credibility: 0 };

  const rows = Office.helpers(s);
  const byLabel = Object.fromEntries(rows.map(r => [r.label, r]));
  assert.ok(byLabel['The founders’ committee'], 'the committee is a row');
  assert.equal(byLabel['The founders’ committee'].note.startsWith(String(Founders.trust(s))), true);
  assert.ok(byLabel[C.shops(s)[0].name], 'the shop doing the shirt deal is a row');
  assert.match(byLabel[C.shops(s)[0].name].note, /a week on the shirts/);
  assert.ok(byLabel['The paper'], 'the paper is a row');
  assert.match(byLabel['The paper'].note, /In your corner/);
  assert.ok(byLabel['Mina Rivas'], 'the kept contact is a row');
  assert.match(byLabel['Mina Rivas'].note, /training ground/);
  assert.ok(byLabel['The street'], 'the street is a row');
  for (const row of rows) {
    assert.ok(row.page, 'every row opens somewhere');
    assert.ok(row.why, 'and says why it is there');
  }
  const html = Office.helpersCard(s);
  assert.match(html, /Who is helping you this week/);
  assert.match(html, new RegExp(C.shops(s)[0].name));
  assert.equal((html.match(/data-hc-open=/g) || []).length, rows.length, 'one button per row');
});

test('an early career gets a short strip, not a wall of zeros', () => {
  const s = start('helpers-early');
  delete s.club;
  delete s.districtLife;
  const rows = Office.helpers(s);
  assert.ok(rows.length >= 1 && rows.length <= 2, 'only the house has anything to say');
  assert.equal(rows[0].label, 'Your own place');
  assert.equal(rows.some(r => r.label === 'The founders’ committee'), false);
  assert.equal(rows.some(r => r.label === 'The paper'), false, 'an unbuilt relationship is not a mood');
});

test('the strip tells the truth about a bad week', () => {
  const s = start('helpers-heavy');
  s.household = JSON.parse(JSON.stringify(require('../src/household').read(s)));
  if (!s.household.partner) s.household.partner = { id: 'h0', name: 'Amara Bell', age: 33, work: 'Schoolteacher' };
  s.household.misses = 2;
  s.household.billDay = s.day + 7;
  s.household.reserve = 0;
  s.cash = 0;
  s.media.journalists['maren-solberg'] = { score: -6, interactions: 3 };
  s.media.journalists['bastien-aubert'] = { score: -5, interactions: 2 };
  const rows = Office.helpers(s);
  const house = rows.find(r => r.label === 'Amara at home');
  assert.ok(house, 'the partner is named, not "family"');
  assert.match(house.note, /costing you/);
  assert.match(house.why, /Essentials unpaid/);
  const paper = rows.find(r => r.label === 'The paper');
  assert.match(paper.note, /Hostile/);
  assert.equal(Press.narrative(s).tone, 'hostile');
});
