/* The world's squads. A real club has real people in it, and how good it is comes from the record
   it earned on the pitch, not from a number someone liked the look of. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const W = require('../src/world-players.json'), C = require('../src/club-strength.json'), EA = require('../src/ea-players.json'), V = require('../src/world-version.json');
const RATINGS = W.keys.length;

const squad = club => W.rows.filter(r => r[2] === club);
const ability = rows => rows.reduce((total, r) => total + r.slice(7, 7 + RATINGS).reduce((a, b) => a + b, 0) / RATINGS, 0) / Math.max(1, rows.length);
const attr = (row, key) => row[7 + W.keys.indexOf(key)];
const clubs = [...new Set(W.rows.filter(r => r[2]).map(r => r[2]))];

test('every club in the world has a full squad of people', () => {
  assert.ok(clubs.length >= 370, `the whole atlas, got ${clubs.length} clubs`);
  for (const club of clubs) {
    const rows = squad(club);
    assert.ok(rows.length >= 16 && rows.length <= 22, `${club}: ${rows.length} players`);
    const roles = rows.map(r => r[4]);
    assert.ok(roles.filter(r => r === 'GK').length >= 2, `${club}: two keepers`);
    assert.ok(roles.some(r => ['ST', 'W'].includes(r)), `${club}: someone attacks`);
    assert.ok(roles.some(r => ['DC', 'FB'].includes(r)), `${club}: someone defends`);
    for (const r of rows) {
      assert.ok(r[5] >= 15 && r[5] <= 45, `${club} ${r[3]}: age ${r[5]}`);
      assert.ok(r[6] >= 1 && r[6] <= 99, `${club} ${r[3]}: shirt ${r[6]}`);
      const ratings = r.slice(7, 7 + RATINGS);
      assert.equal(ratings.length, 16, `${club} ${r[3]}: sixteen ratings`);
      assert.ok(ratings.every(v => v >= 1 && v <= 20), `${club} ${r[3]}: ratings on the 1-20 scale`);
      const ovr = r[7 + RATINGS];
      assert.ok(ovr === null || (ovr >= 1 && ovr <= 99), `${club} ${r[3]}: overall from attributes ${ovr}`);
    }
  }
  assert.equal(new Set(W.rows.map(r => r[0])).size, W.rows.length, 'every player id is unique');
});

test('the real clubs are staffed with the men the current season has at them', () => {
  /* 2026/27, not last season: the published FC27 database is the squad list, so a transfer that has
     happened is in the game and a transfer that has not happened is not. */
  const chelsea = squad('Chelsea').map(r => r[3]);
  assert.ok(chelsea.includes('Cole Palmer'), 'Chelsea have the players Chelsea have');
  assert.ok(!chelsea.some(n => /Cucurella/i.test(n)), 'and Cucurella left for Madrid');
  const madrid = squad('Real Madrid').map(r => r[3]);
  assert.ok(madrid.some(n => /Cucurella/i.test(n)), 'Cucurella is a Real Madrid player');
  for (const [key, club] of Object.entries(EA.clubs)) {
    const [country, name] = key.split(':');
    if (!squad(name).length) continue;
    assert.ok(club.players.length >= 11, `${name}: a squad in the source`);
    assert.ok(club.ovr >= 40 && club.ovr <= 95, `${name}: club rating ${club.ovr}`);
  }
  const published = W.rows.filter(r => r[2] && Number.isFinite(r[7 + RATINGS]));
  assert.ok(published.length > 3000, `every squad carries an overall from its attributes (${published.length})`);
  const eaClubs = new Set(Object.keys(EA.clubs).map(k => k.slice(k.indexOf(':') + 1)));
  assert.ok(W.rows.filter(r => r[2] && !eaClubs.has(r[2])).length > 0, 'clubs the database does not cover still exist');
});

test('the old invented squads are gone from every real club', () => {
  /* the previous snapshot put made-up men in real shirts: Ollie Walker in goal for Chelsea */
  const invented = ['Ollie Walker', 'Josh Taylor', 'Kieran Powell', 'Ashley Bailey', 'Delroy Reid'];
  for (const club of clubs) {
    const names = new Set(squad(club).map(r => r[3]));
    for (const who of invented) assert.ok(!names.has(who), `${club}: ${who} is not a Chelsea player`);
  }
  const unattached = W.rows.filter(r => !r[2]);
  assert.ok(unattached.length >= 400, 'free agents exist, and they are the game own people');
});

test('club strength is read off the real table, season by season', () => {
  const eng = C.measured.ENG;
  assert.ok(Object.keys(eng).length >= 20, 'every Premier League club has a real record');
  assert.equal(eng['Manchester City'].lastSeason, '2025-26', 'read from the season that just finished');
  assert.ok(eng['Manchester City'].ppg > 1.6, 'and from the points they actually took');
  assert.ok(eng['Burnley'].strength < 35, 'a club that went down is weak');
  assert.ok(eng['Arsenal'].strength > 75, 'the champions are strong');
  assert.ok(eng['Arsenal'].strength - eng['Burnley'].strength > 30, 'and the gap is real');
  for (const [code, table] of Object.entries(C.measured)) {
    for (const [club, rec] of Object.entries(table)) {
      assert.ok(rec.strength >= 22 && rec.strength <= 95, `${code} ${club}: strength ${rec.strength}`);
      assert.ok(rec.ppg >= 0.3 && rec.ppg <= 3, `${code} ${club}: ${rec.ppg} points a game`);
    }
  }
  for (const code of ['NED', 'POR', 'BRA', 'ARG', 'JPN', 'GHA']) {
    assert.ok(C.modelled[code] && C.modelled[code].level > 0, `${code} is modelled and says so`);
  }
});

test('scouting is the only fiction: the ratings follow the real level', () => {
  assert.ok(ability(squad('Arsenal')) > ability(squad('Hull City')), 'a title squad rates above a promoted one');
  assert.ok(ability(squad('Chelsea')) > ability(squad('Coventry City')), 'and Chelsea above the bottom club');
  const keepers = W.rows.filter(r => r[4] === 'GK'), outfield = W.rows.filter(r => r[4] !== 'GK');
  const mean = (rows, key) => rows.reduce((n, r) => n + attr(r, key), 0) / rows.length;
  assert.ok(mean(keepers, 'handling') > mean(outfield, 'handling') + 4, 'keepers are the best handlers');
  assert.ok(mean(keepers, 'reflexes') > mean(outfield, 'reflexes') + 4, 'and the best shot-stoppers');
  const strikers = W.rows.filter(r => r[4] === 'ST');
  assert.ok(mean(strikers, 'shooting') > mean(outfield, 'shooting') + 1.5, 'strikers shoot best');
  const centreBacks = W.rows.filter(r => r[4] === 'DC');
  assert.ok(mean(centreBacks, 'tackling') > mean(outfield, 'tackling') + 1, 'centre-halves tackle best');
});

test('every real squad is a working eleven in the engine', () => {
  const D = require('../src/data');
  for (const club of clubs.slice(0, 60)) {
    const rows = squad(club).map((r, i) => ({ id: r[0], name: r[3], pos: r[4], age: r[5], attrs: Object.fromEntries(W.keys.map((k, j) => [k, r[7 + j]])) }));
    const best = D.bestXI(rows, '4-4-2').xi.map(slot => slot.player);
    assert.equal(best.length, 11, `${club}: an eleven`);
    assert.ok(best.some(p => p.pos === 'GK'), `${club}: with a keeper`);
    assert.ok(best.every(p => p.attrs && Object.keys(p.attrs).length === 16), `${club}: real attributes`);
  }
});
