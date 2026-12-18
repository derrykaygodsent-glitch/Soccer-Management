/* Real football, checked against what everyone remembers. Every number here is the arithmetic
   of real results published in the public domain by openfootball, so a wrong parser shows up
   as a wrong table, not as a plausible one. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const T = require('../src/real-tables.json'), S = require('../src/real-squads.json');

const season = (lg, s) => T.leagues[lg].seasons[s];
const club = (lg, s, name) => season(lg, s).table.find(r => r.club === name);

test('the shipped tables are real seasons, and every one of them adds up', () => {
  let seasons = 0, matches = 0;
  for (const [id, lg] of Object.entries(T.leagues)) {
    for (const [s, data] of Object.entries(lg.seasons)) {
      seasons++; matches += data.matches;
      const t = data.table, size = t.length;
      assert.ok(size === 20 || size === 18, `${id} ${s}: twenty clubs, or eighteen`);
      /* A season is every club playing every other twice, except the ones history cut short:
         2019/20 in France stopped at twenty-seven games and its table is still the real table. */
      assert.ok(data.matches <= size * (size - 1), `${id} ${s}: never more football than a full season`);
      const perClub = (2 * data.matches) / size;
      let w = 0, d = 0, played = 0;
      for (const r of t) {
        w += r.w; d += r.d; played += r.p;
        assert.ok(Math.abs(r.p - perClub) <= 1, `${id} ${s}: ${r.club} played ${r.p} of about ${perClub}`);
        assert.equal(r.w + r.d + r.l, r.p, `${id} ${s}: ${r.club} results add to its games`);
        assert.equal(r.pts, r.w * 3 + r.d, `${id} ${s}: ${r.club} points are three for a win`);
        assert.equal(r.gd, r.gf - r.ga, `${id} ${s}: ${r.club} goal difference`);
      }
      assert.equal(played, 2 * data.matches, `${id} ${s}: two clubs play every match`);
      assert.equal(w + d / 2, data.matches, `${id} ${s}: every match is a win for someone or a draw`);
      assert.equal(new Set(t.map(r => r.club)).size, size, `${id} ${s}: each club once`);
      for (let i = 1; i < t.length; i++) {
        const [a, b] = [t[i - 1], t[i]];
        assert.ok(a.pts > b.pts || (a.pts === b.pts && a.gd >= b.gd), `${id} ${s}: sorted on points then goal difference`);
      }
    }
  }
  assert.ok(seasons >= 70, `at least seventy real league seasons, got ${seasons}`);
  assert.ok(matches >= 25000, `at least twenty-five thousand real matches, got ${matches}`);
});

test('the seasons everyone remembers come out right', () => {
  assert.equal(club('eng', '2015-16', 'Leicester City').pos, 1, 'Leicester won the league');
  assert.equal(club('eng', '2015-16', 'Leicester City').pts, 81);
  assert.equal(club('eng', '2015-16', 'Chelsea').pos, 10, 'and Chelsea finished tenth');
  assert.equal(club('eng', '2015-16', 'Chelsea').pts, 50);
  assert.equal(club('eng', '2017-18', 'Manchester City').pts, 100, 'City reached a hundred');
  assert.equal(club('eng', '2017-18', 'Manchester City').gf, 106);
  const unbeaten = club('eng', '2003-04', 'Arsenal');
  assert.equal(unbeaten.pos, 1); assert.equal(unbeaten.l, 0, 'the Invincibles lost nothing');
  assert.equal(unbeaten.d, 12); assert.equal(unbeaten.pts, 90);
  assert.equal(club('eng', '2016-17', 'Chelsea').pts, 93, 'and Chelsea won it with ninety-three');
  assert.equal(club('eng', '2022-23', 'Chelsea').pos, 12, 'their worst finish in the set is twelfth');
  assert.equal(club('esp', '2023-24', 'Real Madrid').pos, 1, 'Madrid won La Liga in 2023/24');
  assert.equal(club('ita', '2023-24', 'Inter').pos, 1, 'Inter won Serie A in 2023/24');
  assert.equal(club('ger', '2023-24', 'Bayer Leverkusen').pos, 1, 'and Leverkusen went unbeaten');
  assert.equal(club('ger', '2023-24', 'Bayer Leverkusen').l, 0);
});

test('no club in the shipped leagues is a made-up name', () => {
  const madeUp = /\b(FC United of Nowhere|Player \d+|Club \d+|Team [A-Z]|Unknown)\b/;
  for (const [id, lg] of Object.entries(T.leagues)) {
    for (const [s, data] of Object.entries(lg.seasons)) {
      for (const r of data.table) {
        assert.ok(!madeUp.test(r.club), `${id} ${s}: ${r.club} is a real club`);
        assert.ok(/^[A-ZÀ-Ý0-9]/.test(r.club), `${id} ${s}: ${r.club} is written as a club is written`);
      }
    }
  }
});

test('the squads are the men who played the 2025/26 season', () => {
  assert.equal(S.season, '2025-26', 'the newest complete season, not a pre-season roster');
  const chelsea = S.leagues.eng.clubs.Chelsea;
  assert.ok(chelsea.length >= 20, 'a senior squad, not a team sheet');
  const names = chelsea.map(p => p.name);
  for (const who of ['Robert Sanchez', 'Cole Palmer', 'Enzo Fernandez', 'Moises Caicedo']) {
    assert.ok(names.includes(who), `${who} played for Chelsea in 2025/26`);
  }
  assert.ok(!names.some(n => /^(Player|Unknown|TBD)\b/i.test(n)), 'and nobody is a placeholder');
  assert.ok(!names.some(n => /[()[\]\d]/.test(n)), 'and no name carries a bracket or a minute');
  let clubs = 0, players = 0, withBirth = 0;
  for (const [id, lg] of Object.entries(S.leagues)) {
    for (const [name, squad] of Object.entries(lg.clubs)) {
      clubs++; players += squad.length;
      assert.ok(squad.length >= 16, `${id} ${name}: a real squad size`);
      for (const pos of ['GK', 'DF', 'MF', 'FW']) assert.ok(squad.some(p => p.pos === pos), `${id} ${name}: someone plays ${pos}`);
      for (const p of squad) {
        assert.ok(['GK', 'DF', 'MF', 'FW'].includes(p.pos), `${id} ${p.name}: a position`);
        assert.ok(p.apps >= 1 && p.starts <= p.apps, `${id} ${p.name}: appeared at least once, started no more often`);
        assert.ok(p.depth >= 0 && p.depth <= 1, `${id} ${p.name}: how far forward he is listed`);
        assert.ok(Number.isInteger(p.goals) && p.goals >= 0, `${id} ${p.name}: goals`);
        if (p.born) { withBirth++; assert.ok(p.born > 1960 && p.born < 2015, `${id} ${p.name}: born ${p.born}`); }
      }
    }
  }
  assert.ok(clubs >= 94, `at least the ninety-four clubs published, got ${clubs}`);
  assert.ok(players >= 2400, `at least twenty-four hundred real players, got ${players}`);
  assert.ok(withBirth / players > 0.6, 'most of them with a year of birth');
});

test('the real clubs are the game\'s own clubs, spelled the same, and the divisions are this season\'s', () => {
  const atlas = require('../src/world-atlas');
  const D = require('../src/world-divisions.json');
  const byCode = { eng: 'ENG', esp: 'ESP', ita: 'ITA', ger: 'GER', fra: 'FRA' };
  for (const [lg, code] of Object.entries(byCode)) {
    const members = atlas.countries.find(c => c.code === code).members.map(m => m.name);
    const division = D.countries[code].clubs.map(c => c.name);
    assert.deepEqual(members.slice().sort(), division.slice().sort(), `${code}: the league is the league that is playing`);
    /* a club that played the 2025/26 season and is still up is spelled exactly as it was */
    for (const club of Object.keys(S.leagues[lg].clubs)) {
      if (division.includes(club)) assert.ok(members.includes(club), `${club} is a club the world knows, spelled the same`);
    }
  }
});
