'use strict';
/* The career loop, end to end and headless: take a job, buy a player, play a match,
   get paid for it, save, reload and find the whole career still there.
   This is the acceptance test for the integration work, not a unit test of one module. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const W = require('../src/manager-life');
const Y = require('../src/season-turnover');
const Ledger = require('../src/season-ledger');
const Books = require('../src/club-books');
const Contracts = require('../src/player-contracts');
const H = require('../scripts/headless.cjs');

const appoint = H.appoint;
const play = state => H.playFixture(state);
const mailKeys = s => (s.mail || []).map(m => [m.day, m.from, m.text].join('|'));

test('a manager can take a job, sign a player, play a match and reload with nothing lost', () => {
  let s = W.activate(W.create(H.PROFILE('Ari Mensah'), 'career-loop')) || W.create(H.PROFILE('Ari Mensah'), 'career-loop');
  assert.equal(s.worldVersion, require('../src/meridian').version);

  s = appoint(s);
  assert.ok(s.club, 'the manager was appointed');
  const club = s.club.name;
  assert.ok(W.nations.Ghana.includes(club));
  assert.ok(s.roster.length >= 18, 'an appointed manager inherits a squad');

  /* every player in the squad is on real terms, and the club has a ground */
  assert.equal(Object.keys(s.contracts).length, s.roster.length, 'the inherited squad has contracts');
  const bill = Object.values(s.contracts).reduce((n, c) => n + c.wage, 0);
  assert.ok(bill > 0 && bill < s.fund, 'the wage bill is real and affordable');
  assert.ok(s.club.governance?.estate?.capacity > 0, 'the club has a ground to play on');

  let ledger = Ledger.ledger(s);
  assert.equal(ledger.club, club);
  assert.equal(ledger.contracts.total, s.roster.length);
  assert.equal(ledger.contracts.bill, bill);
  assert.ok(ledger.board.trust >= 0 && ledger.board.trust <= 100);
  assert.ok(Array.isArray(Ledger.summary(s)) && Ledger.summary(s).length >= 3);

  /* scouting: a player in the same nation is known, shortlisted and bid for */
  const cover = new Map();
  for (const p of W.pool) if (p.club) cover.set(p.club + '|' + p.pos, (cover.get(p.club + '|' + p.pos) || 0) + 1);
  /* A club will sell the cheapest player it can spare, in a position where it still has cover. */
  const target = W.pool
    .filter(p => p.club && p.club !== club && W.nations.Ghana.includes(p.club) && !s.roster.includes(p.id) && cover.get(p.club + '|' + p.pos) > 1)
    .sort((a, b) => a.value - b.value)[0];
  assert.ok(target, 'there is a player at another club');
  const deal = Contracts.deal(s, target);
  assert.ok(deal && deal.wage > 0 && deal.end > s.day, 'players at other clubs have a wage and an expiry');
  s = W.act(s, 'shortlist', target.id);
  assert.ok(s.shortlist.includes(target.id));
  const beforeFund = s.fund;
  s = W.act(s, 'marketOrder', 'buy|' + target.id);
  assert.ok(s.plans.some(p => p.kind === 'marketDeal'), 'the bid is queued for an answer');
  let signed = null;
  for (let i = 0; i < 25 && !signed; i++) {
    s = W.act(s, 'advance');
    signed = s.roster.includes(target.id) ? target : null;
  }
  assert.ok(signed, 'the signing went through');
  assert.ok(s.contracts[target.id], 'the new player is on a contract');
  assert.ok(s.fund < beforeFund, 'the fee came out of the club account');
  assert.ok(s.mail.some(m => /registration|transfer/i.test(m.from || '') || String(m.text || '').includes(target.name)), 'the office wrote the signing down');
  assert.ok((Books.totals(s).lines.fees || 0) > 0, 'the fee is posted in the club books');

  /* a matchday: play it in the real engine, then read the consequences */
  let played = null;
  for (let i = 0; i < 70 && !played; i++) {
    const r = play(s);
    s = r.state;
    played = r.played;
    if (!played) s = W.act(s, 'advance');
  }
  assert.ok(played, 'a fixture was played');
  assert.equal(played.score.length, 2);
  assert.ok(s.leagueScores[played.key], 'the result is in the league record');
  const row = W.table('Ghana', s.day).find(r => r.name === club);
  assert.equal(row.p, 1, 'the table counted the match');
  assert.ok(row.pts >= 0 && row.pts <= 3);
  assert.ok(s.dressing?.people && Object.keys(s.dressing.people).length > 0, 'the dressing room recorded the match');
  assert.ok(s.mail.some(m => m.report || /report/i.test(m.from || '')), 'a match report reached the inbox');
  ledger = Ledger.ledger(s);
  assert.equal(ledger.table.played, 1);
  assert.ok(ledger.form.played >= 1);
  assert.ok(Books.totals(s).lines.wages > 0, 'wages went out of the account');

  /* a home match pays at the gate */
  const gates = s.club.governance.gates || [];
  if (played.home) assert.ok(gates.length > 0 && gates[0].net > 0, 'the home gate was banked');

  /* saving and reloading changes nothing and duplicates nothing */
  const keys = mailKeys(s);
  const reload = JSON.parse(JSON.stringify(s));
  W.activate(reload);
  assert.deepEqual(Ledger.ledger(reload), Ledger.ledger(s));
  assert.deepEqual(Books.totals(reload), Books.totals(s));
  assert.deepEqual(reload.contracts, s.contracts);
  assert.deepEqual(mailKeys(reload), keys, 'no mail was duplicated by the reload');

  /* and the loop keeps running without throwing for a month */
  const year = Y.season(s.day);
  for (let i = 0; i < 30; i++) s = W.act(s, 'advance');
  assert.ok(s.day > 30);
  assert.ok(Y.season(s.day) >= year);
});
