/* No two careers see the same events.

   The goal desk is what a manager chases; this is what happens to him. The deck is seeded by
   the career, the day and the club, so two managers in the same league meet different knocks
   on the door - and a reloaded save meets the same ones, because a story that re-rolls on
   reload is not a story. Some occurrences wait for an answer; silence is an answer too. */
const test = require('node:test');
const assert = require('node:assert');
const W = require('../src/manager-life');
const E = require('../src/event-deck');
const O = require('../src/managers-office');

const BASE = {
  name: 'Ari Mensah', age: 30, gender: 'Male', nation: 'Gana', job: 'Community coach',
  marital: 'Single', children: [], face: 'Oval', skin: 'Brown', circumstances: 'modest',
};
const career = (id) => {
  const s = W.create({ ...BASE, ambition: 'existing', path: 'apply' }, id);
  s.club = { name: 'Akra United', owner: false };
  s.roster = W.pool.slice(0, 16).map(p => p.id);
  return s;
};
const run = (s, days) => {
  const seen = [];
  for (let i = 0; i < days; i++) {
    s.day += 1;
    E.morning(s);
    if (s.events.pending) {
      const ev = E.EVENTS[s.events.pending.id];
      seen.push(s.events.pending.id);
      E.answer(s, ev.choice[0].id);
    } else if (s.events.log.length) {
      const last = s.events.log[s.events.log.length - 1];
      if (last.day === s.day) seen.push(last.id);
    }
  }
  return seen;
};

test('two careers in the same club see different events on the same days', () => {
  const a = run(career('career-a'), 45);
  const b = run(career('career-b'), 45);
  assert.ok(a.length > 5 && b.length > 5, 'both careers met the world');
  assert.notDeepEqual(a, b, 'the occurrences differ, not just the numbers');
  const ta = new Set(a), tb = new Set(b);
  assert.ok([...ta].some(id => !tb.has(id)) || a.length !== b.length, 'at least the shape of the story differs');
});

test('a reloaded save does not re-roll its story', () => {
  const one = career('career-same');
  const two = career('career-same');
  const a = run(one, 20), b = run(two, 20);
  assert.deepEqual(a, b, 'same career, same days, same occurrences');
});

test('the deck respects its own cooldowns and speaks in one channel at a time', () => {
  const s = career('career-cooldown');
  const log = [];
  for (let i = 0; i < 120; i++) {
    s.day += 1;
    E.morning(s);
    if (s.events.pending) {
      const ev = E.EVENTS[s.events.pending.id];
      log.push({ day: s.day, id: s.events.pending.id, channel: ev.channel });
      E.answer(s, ev.choice[0].id);
    } else if (s.events.log.length) {
      const last = s.events.log[s.events.log.length - 1];
      if (last.day === s.day) log.push({ day: s.day, id: last.id, channel: last.channel });
    }
  }
  const byId = {};
  for (const e of log) {
    const gap = E.EVENTS[e.id].gap || 10;
    if (byId[e.id] != null) assert.ok(e.day - byId[e.id] >= gap, `${e.id} kept its ${gap}-day gap`);
    byId[e.id] = e.day;
  }
  assert.ok(new Set(log.map(e => e.id)).size >= 4, 'and the world did not settle on one subject');
  const days = log.map(e => e.day);
  assert.equal(new Set(days).size, days.length, 'never two occurrences on one day');
});

test('consequences are the game’s own numbers, and an injury is a real return date', () => {
  const s = career('career-hurt');
  s.media.dressingRoom = 50;
  const out = E.fire(s, 'trainingKnock');
  assert.ok(out, 'the event fired');
  const hurt = Object.entries(s.dressing.people).find(([, p]) => p.injuredUntil > s.day);
  assert.ok(hurt, 'a player is now out');
  assert.ok(hurt[1].injuredUntil > s.day, 'with a date he is back');
  assert.ok(s.media.dressingRoom < 50, 'and the dressing room felt it');
  assert.ok(s.mail.some(m => m.event === 'trainingKnock'), 'the inbox carries it');
});

test('a decision waits for the manager, changes the numbers, and cannot be answered twice', () => {
  const s = career('career-choice');
  s.media.supporterTrust = 50; s.media.boardTrust = 50;
  E.fire(s, 'pressInvite');
  assert.ok(s.events.pending, 'the question is pending');
  const card = O.eventsCard(s);
  assert.match(card, /data-life="eventChoice"/, 'and the office offers the answers');
  const before = s.mail.length;
  E.answer(s, 'talk');
  assert.equal(s.events.pending, null);
  assert.ok(s.media.supporterTrust > 50, 'taking the interview moved the terrace');
  assert.equal(s.mail.length, before + 1, 'one note records the answer');
  assert.throws(() => E.answer(s, 'talk'), /Nothing is waiting/);
  assert.throws(() => E.fire(s, 'pressInvite') && E.answer(s, 'nonsense'), /not one of the answers/);
});

test('silence is an answer: a question left for a week lapses', () => {
  const s = career('career-silent');
  s.media.supporterTrust = 50;
  E.fire(s, 'pressInvite');
  for (let i = 0; i < 8; i++) { s.day += 1; E.morning(s); }
  assert.equal(s.events.pending, null, 'the world moved on');
  assert.ok(s.events.log.some(x => /:ignored$/.test(x.id)));
  assert.ok(s.mail.some(m => /Silence is a decision too/.test(m.text)));
});

test('the board does not speak to a club it does not own, and an owner is asked owner questions', () => {
  const hired = career('career-hired');
  const owner = career('career-owner');
  owner.club = { name: 'Kay FC', owner: true };
  const hiredIds = new Set(), ownerIds = new Set();
  for (const s of [hired, owner]) {
    const target = s.club.owner ? ownerIds : hiredIds;
    for (let i = 0; i < 90; i++) { s.day += 1; E.morning(s); for (const e of s.events.log) target.add(e.id); }
  }
  assert.ok([...hiredIds].some(id => /^board/.test(id)), 'a hired manager hears from directors');
  assert.ok(![...ownerIds].some(id => /^board/.test(id)), 'an owner never does');
  assert.ok([...ownerIds].some(id => /^owner/.test(id)), 'he hears from his own club instead');
});

test('the office shows what happened, from the career’s own log', () => {
  const s = career('career-card');
  run(s, 30);
  const card = O.eventsCard(s);
  assert.match(card, /ev-deck/);
  assert.match(card, /What Happened/);
  assert.equal(O.eventsCard(W.create({ ...BASE, ambition: 'existing', path: 'apply' }, 'career-empty')), '', 'a career with no history gets no card');
});
