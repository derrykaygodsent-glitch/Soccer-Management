'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const Founders = require('../src/founders-committee');
const Confidence = require('../src/club-confidence');

global.TLClubUI = { esc: v => String(v), art: () => '' };
const source = file => fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8');

const owned = (id = 'committee') => {
  const s = W.create({
    name: 'Nia Bell', age: 33, gender: 'Female', nation: 'Ambara', job: 'Community coach',
    marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'found',
  }, id);
  W.activate(s);
  s.club = { name: W.nations.Ambara[0], owner: true, appointed: 0 };
  return s;
};
const hired = id => {
  const s = owned(id);
  s.club = { name: W.nations.Ambara[1], owner: false, appointed: 0 };
  s.committee = undefined;
  return s;
};

test('a founders’ club is governed by three named people, and their trust is the board’s', () => {
  const s = owned();
  const c = Founders.state(s);
  assert.ok(c, 'owning a club creates the committee');
  assert.equal(c.members.length, 3);
  assert.deepEqual(c.members.map(m => m.id), ['ground', 'kit', 'minutes']);
  assert.deepEqual(c.members.map(m => m.gave), ['lent the ground', 'paid for the first kit', 'keeps the minutes']);
  for (const m of c.members) {
    assert.ok(m.name.includes(' '), 'a founder has a real name');
    assert.equal(m.trust, 5);
    assert.equal(m.met, null);
  }
  assert.equal(Founders.trust(s), 50);
  // The club's board confidence is the committee's, not the press's.
  s.media = { boardTrust: 92, supporterTrust: 50, dressingRoom: 50 };
  assert.equal(Founders.boardTrust(s), 50);
  assert.equal(Confidence.status(s).label, 'Stable');
  s.media.boardTrust = 5;
  assert.equal(Confidence.status(s).label, 'Stable', 'a founders’ club is not judged by a press answer');

  // A hired manager has a board, not a committee.
  const h = hired('committee-hired');
  assert.equal(Founders.state(h), null);
  assert.equal(Founders.trust(h), null);
  h.media = { boardTrust: 92 };
  assert.equal(Founders.boardTrust(h), 92);
  assert.throws(() => Founders.attend(h), /no founders’ committee/);
});

test('a meeting is scheduled, and turning up is the only thing that earns trust', () => {
  const s = owned();
  const plan = Founders.morning(s);
  assert.ok(plan, 'the first meeting is scheduled');
  assert.equal(plan.due, s.day + 7);
  const agenda = Founders.agendaOf(s, Founders.state(s));
  assert.ok(agenda, 'someone sets the agenda');
  const before = Founders.trust(s);
  s.day = plan.due;
  const result = Founders.attend(s);
  assert.equal(result.agenda.id, agenda.id);
  assert.ok(Founders.trust(s) > before, 'turning up raises the committee');
  assert.equal(Founders.state(s).members.find(m => m.id === agenda.id).trust, 8, 'one for turning up, two more for answering the question');
  assert.equal(Founders.state(s).members.filter(m => m.id !== agenda.id)[0].trust, 6);
  assert.equal(Founders.state(s).meetings, 1);
  for (const m of Founders.state(s).members) assert.equal(m.met, s.day);
  const letter = s.mail.find(m => m.topic === 'committee');
  assert.ok(letter, 'the minutes arrive as a letter');
  assert.equal(letter.from, 'Founding members');
  assert.match(letter.text, /Thank you for turning up/);
  assert.equal(letter.kind, 'notice');
  // Four weeks later, not next week.
  assert.equal(Founders.pending(s).due, s.day + 28);
  assert.equal(Founders.open(s), false, 'the next meeting is a month early');
  assert.throws(() => Founders.attend(s), /will not convene early/);
});

test('missing the meeting costs trust, and the confidence label follows', () => {
  const s = owned();
  const plan = Founders.morning(s);
  const agenda = Founders.agendaOf(s, Founders.state(s));
  s.day = plan.due;
  const missed = Founders.morning(s);
  assert.ok(missed, 'the meeting is marked as missed');
  const c = Founders.state(s);
  assert.equal(c.skipped, 1);
  assert.equal(c.members.find(m => m.id === agenda.id).trust, 3, 'the one who asked loses two');
  for (const m of c.members.filter(m => m.id !== agenda.id)) assert.equal(m.trust, 4);
  assert.equal(Founders.trust(s), 37);
  assert.equal(Confidence.status(s).label, 'Concerned', 'the club’s standing drops with the committee');
  const letter = s.mail.find(m => m.topic === 'committee' && /were not there/.test(m.text));
  assert.ok(letter);
  assert.match(letter.text, new RegExp(agenda.name));
  assert.equal(Founders.pending(s).due, s.day + 28, 'and they will sit again');
});

test('the committee is a screen, a command and a real wire, not a paragraph', () => {
  const s = owned();
  Founders.morning(s);
  const card = Founders.card(s);
  assert.match(card, /Founders’ committee/);
  for (const m of Founders.state(s).members) {
    assert.ok(card.includes(m.name), m.name + ' is on the card');
    assert.ok(card.includes(m.role));
  }
  assert.match(card, /They sit on/);
  assert.equal(card.includes('data-life="committeeAttend"'), false, 'a button appears only when they are sitting');
  s.day = Founders.pending(s).due;
  assert.match(Founders.card(s), /data-life="committeeAttend"/);
  assert.match(card, /Their trust <b>is<\/b> the club’s board confidence/);
  assert.equal(Founders.card(hired('committee-card-hired')), '', 'no card where there is a board');
  // The button is a handled command, the clock runs on every advance, and the page shows the card.
  assert.ok(source('manager-life.js').includes("case 'committeeAttend':(g.TLFounders||require('./founders-committee')).attend(s)"));
  assert.ok(source('manager-life.js').includes("(g.TLFounders||require('./founders-committee')).morning(s)"));
  assert.ok(source('club-hub.js').includes('g.TLFounders?.card?.(s)'));
  assert.ok(source('club-confidence.js').includes('boardTrust(s)'));
});
