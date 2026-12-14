'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const Field = require('../src/scouting-travel');
const Talent = require('../src/world-talent');
const Market = require('../src/transfer-market');
const F = require('../src/fa-season');
const Y = require('../src/season-turnover');

global.TLClubUI = { esc: v => String(v), art: () => '' };
const source = file => fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8');
const start = (id = 'scouting-social') => {
  const s = W.create({
    name: 'Nia Bell', age: 31, gender: 'Female', nation: 'Ambara', job: 'Community coach',
    marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'found',
  }, id);
  W.activate(s);
  s.connections = { people: [], countries: [], history: [], credibility: 0 };
  return s;
};
const tripTo = (s, nation, days) => {
  s.day = 0; s.cash = 50000; s.trip = { n: nation, start: 0, end: days };
  for (let i = 1; i <= days; i++) {
    s.day = i;
    Field.morning(s, W.pool, (from, text) => s.mail.unshift({ day: s.day, from, text }));
  }
  return s;
};

test('a scouting trip leaves a named contact at a real club, and the notebook offers that training ground', () => {
  const s = start();
  tripTo(s, 'Kaitan', 3);
  assert.equal(s.trip, null, 'the trip is over');
  const kept = s.connections.people.filter(c => c.club);
  assert.equal(kept.length, 1, 'one name is kept per country, not a list of strangers');
  const [contact] = kept;
  assert.equal(contact.nation, 'Kaitan');
  assert.equal(contact.role, 'Academy coach');
  assert.equal(contact.status, 'Active');
  assert.ok(F.clubs(s, 'Kaitan', Y.season(s.day)).includes(contact.club), 'the club is a real club in that country');
  assert.equal(contact.organisation, contact.club);
  const letter = s.mail.find(m => m.subject === 'A name kept from the trip');
  assert.ok(letter, 'the kept name arrives as a letter');
  assert.equal(letter.kind, 'notice');
  assert.equal(letter.topic, 'scouting');
  assert.match(letter.text, new RegExp(contact.name));
  assert.match(letter.text, new RegExp(contact.club));
  const [ground] = Talent.grounds(s);
  assert.equal(ground.club, contact.club);
  assert.equal(ground.ready, true, 'a fresh contact opens the ground immediately');
  // The Scouting panel renders the door, and the button carries the club.
  const panel = Talent.panel(s, W.pool);
  assert.match(panel, /Training grounds you can open/);
  assert.ok(panel.includes('<button class="cc-btn" data-life="trainingGround" data-v="' + contact.club + '">'));
});

test('a training ground reports on that club only, through the command the panel renders', () => {
  const s = start();
  tripTo(s, 'Kaitan', 3);
  const club = s.connections.people[0].club;
  const next = W.act(s, 'trainingGround', club);
  const found = next.worldTalentReports;
  assert.ok(found.length >= 1 && found.length <= 2, 'a session shows one or two players');
  for (const report of found) {
    assert.equal(report.club, club, 'only players registered at that club');
    assert.equal(report.source, 'Training ground · ' + club);
    assert.ok(next.fieldNotes[report.nation].includes(report.playerId), 'the session writes field notes');
  }
  assert.throws(() => W.act(next, 'trainingGround', club), /needs time/, 'four weeks between sessions');
  next.day += Talent.GROUND_COOLDOWN;
  const again = W.act(next, 'trainingGround', club);
  assert.ok(again.worldTalentReports.length >= found.length, 'the cooldown passes and the ground reopens');
});

test('signing a player from a club you were let into cools the contact, and time repairs it', () => {
  const s = start();
  tripTo(s, 'Kaitan', 3);
  const club = s.connections.people[0].club;
  s.club = { name: 'Harbour FC', owner: true, appointed: 0 };
  s.fund = 500000;
  s.legacy = {};
  const target = W.pool.find(p => p.club === club && !s.roster.includes(p.id));
  assert.ok(target, 'the club has someone to sign');
  Market.settle(s, { kind: 'marketDeal', id: target.id, from: club, to: s.club.name, price: 1000, type: 'buy', wage: 400 }, target, W.pool);
  assert.ok(s.roster.includes(target.id), 'the signing completed');

  const contact = s.connections.people[0];
  assert.equal(contact.status, 'Cooling');
  assert.equal(contact.trust, -1, 'trust falls by three from two');
  assert.equal(contact.coolUntil, s.day + Talent.COOL);
  assert.match(contact.lastOutcome, new RegExp(target.name));
  const [ground] = Talent.grounds(s);
  assert.equal(ground.cooling, true);
  assert.equal(ground.ready, false);
  const letter = s.mail.find(m => m.subject === 'A cold shoulder');
  assert.ok(letter, 'the contact says so themselves');
  assert.equal(letter.from, contact.name);
  assert.equal(letter.topic, 'scouting');
  assert.throws(() => Talent.session(s, club, W.pool), /gone quiet/);
  const cooled = Talent.panel(s, W.pool);
  assert.match(cooled, /cooling until/);
  assert.equal(cooled.includes('data-life="trainingGround"'), false, 'a cooling contact has no button to press');

  s.day += Talent.COOL;
  assert.equal(Talent.morning(s).length, 1, 'the cooling expires on the calendar, not on a button');
  assert.equal(s.connections.people[0].status, 'Active');
  assert.equal(s.connections.people[0].trust, 1);
  assert.ok(s.mail.some(m => m.subject === 'Water under the bridge'));
  assert.equal(Talent.grounds(s)[0].ready, true);
  s.worldTalentReports = [];
  assert.ok(Talent.session(s, club, W.pool).length >= 1, 'and the ground is open again');
});

test('no contact means no ground, and the whole coupling is wired to real commands', () => {
  const s = start();
  s.club = { name: 'Harbour FC', owner: true, appointed: 0 };
  s.fund = 500000;
  s.legacy = {};
  assert.deepEqual(Talent.grounds(s), []);
  assert.throws(() => Talent.session(s, 'Rushvale Wanderers', W.pool), /no contact at that club/);
  // Signing from a club nobody opened cools nothing.
  const stranger = W.pool.find(p => p.club === 'Rushvale Wanderers');
  Market.settle(s, { kind: 'marketDeal', id: stranger.id, from: 'Rushvale Wanderers', to: s.club.name, price: 1000, type: 'buy', wage: 400 }, stranger, W.pool);
  assert.deepEqual(s.connections.people, []);
  // And the pieces are joined: the panel's button is a handled command, and the desks call these functions.
  const has = (file, text) => assert.ok(source(file).includes(text), file + ' should contain ' + text);
  has('manager-life.js', "case 'trainingGround':Talent.session(");
  has('scouting-travel.js', 'Talent.keepContact(s,n,pool)');
  has('scouting-travel.js', 'Talent.morning(s)');
  has('transfer-market.js', '.poached(s,e.from,p)');
  has('world-talent.js', 'trainingGround');
});
