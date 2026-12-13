'use strict';
/* A slice of a season with the consequences switched on: matches count in the table,
   the gate pays, wages go out, the board reacts, then the season rolls over and the
   next one starts with the books and the contracts intact. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const W = require('../src/manager-life');
const Y = require('../src/season-turnover');
const Ledger = require('../src/season-ledger');
const Books = require('../src/club-books');
const Confidence = require('../src/club-confidence');
const H = require('../scripts/headless.cjs');

test('a played season reaches the table, the account, the board and the next season', () => {
  let s = W.activate(W.create(H.PROFILE('Nia Adjei'), 'career-season')) || W.create(H.PROFILE('Nia Adjei'), 'career-season');
  s = H.appoint(s);
  assert.ok(s.club);
  const club = s.club.name;
  const season = Y.season(s.day);
  const startFund = s.fund;
  const results = [];

  /* play five fixtures, advancing the calendar between them */
  for (let guard = 0; guard < 160 && results.length < 5; guard++) {
    const r = H.playFixture(s);
    s = r.state;
    if (r.played) { results.push(r.played); continue; }
    s = W.act(s, 'advance');
  }
  assert.equal(results.length, 5, 'five matches were played');

  /* the table is built from the matches that were actually played */
  const row = W.table('Ambara', s.day).find(r => r.name === club);
  assert.equal(row.p, 5, 'the table counted every played match');
  const points = results.reduce((n, r) => n + (r.score[0] > r.score[1] ? 3 : r.score[0] === r.score[1] ? 1 : 0), 0);
  assert.equal(row.pts, points, 'the points in the table are the points won');
  assert.equal(row.gs, results.reduce((n, r) => n + r.score[0], 0));
  assert.equal(row.gc, results.reduce((n, r) => n + r.score[1], 0));

  /* matchday money: the gate for home fixtures, wages for the payroll */
  const books = Books.totals(s).lines;
  const home = results.filter(r => r.home).length;
  if (home) assert.ok(books.gate > 0, 'home matches paid at the gate');
  assert.ok(books.wages > 0, 'wages were paid');
  assert.ok(s.club.governance.gates.length >= home, 'each home match has a gate entry');
  assert.ok(s.fund !== startFund, 'the account moved over the season');

  /* the board and the supporters are reading the season, not sitting on fifty */
  const status = Confidence.status(s);
  assert.ok(['Delighted', 'Satisfied', 'Stable', 'Concerned', 'Under pressure'].includes(status.label));
  assert.ok(s.media.boardTrust >= 0 && s.media.boardTrust <= 100);
  const wins = results.filter(r => r.score[0] > r.score[1]).length;
  const losses = results.filter(r => r.score[0] < r.score[1]).length;
  if (wins > losses) assert.ok(s.media.boardTrust > 40, 'a winning run is not treated as a crisis');

  /* the ledger agrees with the state it reads */
  const ledger = Ledger.ledger(s);
  assert.equal(ledger.table.played, 5);
  assert.equal(ledger.table.points, points);
  assert.equal(ledger.contracts.bill, Object.values(s.contracts).reduce((n, c) => n + c.wage, 0));
  assert.equal(ledger.money.lines.gate, books.gate);
  assert.equal(ledger.season, season);
  assert.ok(Ledger.summary(s).some(line => line.includes(club)));

  /* roll the season over: the archive, the prize money and the new calendar */
  s.day = Y.dayOf(season + 1, 6, 1) - 1;
  s = W.act(s, 'advance');
  assert.equal(Y.season(s.day), season + 1, 'the new season has started');
  assert.ok(s.seasonBook.length >= 1, 'the finished season is archived');
  const archive = s.seasonBook.at(-1);
  assert.equal(archive.year, season);
  assert.ok(archive.nations.Ambara.table.some(r => r[0] === club), 'the archive holds the final table');
  assert.ok(s.media.lastSeason && s.media.lastSeason.rank >= 1, 'the finish is written down');
  assert.ok((s.books[season] || Books.book(s, season)).prize > 0, 'prize money was paid into the account');
  assert.ok(Object.keys(s.contracts).length > 0, 'contracts carry into the new season');
  assert.ok(s.club.governance.estate.capacity > 0, 'the ground is still there');

  /* and the whole thing survives a save and reload */
  const before = { ledger: Ledger.ledger(s), books: Books.totals(s), contracts: s.contracts, mail: s.mail.length };
  const reload = JSON.parse(JSON.stringify(s));
  W.activate(reload);
  assert.deepEqual(Ledger.ledger(reload).table, before.ledger.table);
  assert.deepEqual(Books.totals(reload), before.books);
  assert.deepEqual(reload.contracts, before.contracts);
  assert.equal(reload.mail.length, before.mail);

  /* the next season is playable - and the off-season gives the squad friendlies first */
  let played = null;
  for (let guard = 0; guard < 220 && !played; guard++) {
    const r = H.playFixture(s);
    s = r.state;
    if (r.played && !String(r.played.key).startsWith('friendly|')) played = r.played;
    if (!r.played) s = W.act(s, 'advance');
  }
  assert.ok(played, 'a match in the new season was played');
  assert.ok((s.friendlyHistory || []).length >= 1, 'the dead stretch was filled with pre-season friendlies');
  const newRow = W.table('Ambara', s.day).find(r => r.name === club);
  assert.equal(newRow.p, 1, 'the new season table starts counting again');
});
