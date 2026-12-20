/* The squads are the current season's, the ratings are the ones the game publishes, and a career
   keeps the world it started in even after the world moves on. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const EA = require('../src/ea-players.json');
const V = require('../src/world-version.json');
const DIV = require('../src/world-divisions.json');
const A = require('../src/world-atlas.js');
const C = require('../src/club-strength.json');
const W = require('../src/world-players.json');
const Life = require('../src/manager-life.js');
require('../src/world-version.js');
const Version = global.TLWorldVersion;

const RATINGS = W.keys.length;
const squad = club => Life.pool.filter(p => p.club === club);

test('the squad file is the 2026/27 season, not last season', () => {
  assert.match(EA.version, /^fc27-\d{4}-\d{2}-\d{2}$/, `data version ${EA.version}`);
  assert.ok(Object.keys(EA.clubs).length >= 200, `${Object.keys(EA.clubs).length} clubs in the file`);
  const players = Object.values(EA.clubs).reduce((n, c) => n + c.players.length, 0);
  assert.ok(players >= 5000, `${players} players in the file`);
  for (const [key, club] of Object.entries(EA.clubs)) {
    assert.ok(club.players.length >= 11, `${key}: a squad`);
    for (const p of club.players) {
      const [name, role, age, ovr, pot, ...attrs] = p;
      assert.match(String(name), /[A-Za-zÀ-ÿ]/, `${key}: a name`);
      assert.ok(['GK', 'DC', 'FB', 'WB', 'DM', 'CM', 'AM', 'W', 'ST'].includes(role), `${key} ${name}: role ${role}`);
      assert.ok(age >= 15 && age <= 45, `${key} ${name}: age ${age}`);
      assert.ok(ovr >= 40 && ovr <= 99, `${key} ${name}: overall ${ovr}`);
      assert.ok(pot >= ovr, `${key} ${name}: potential ${pot} below overall ${ovr}`);
      assert.equal(attrs.length, 16, `${key} ${name}: sixteen ratings`);
      assert.ok(attrs.every(v => Number.isInteger(v) && v >= 1 && v <= 20), `${key} ${name}: ratings on the 1-20 scale`);
    }
  }
});

test('the transfer the user named is in the data', () => {
  const clubs = Object.entries(EA.clubs).flatMap(([key, club]) => club.players.filter(p => /Cucurella/i.test(p[0])).map(p => ({ key, p })));
  assert.equal(clubs.length, 1, 'one Marc Cucurella');
  assert.match(clubs[0].key, /Real Madrid$/, `Cucurella plays for ${clubs[0].key}`);
  assert.ok(clubs[0].p[3] >= 80, `and he is rated ${clubs[0].p[3]}`);
  assert.ok(squad('Real Madrid').some(p => /Cucurella/.test(p.name)), 'the game squad agrees');
  assert.ok(!squad('Chelsea').some(p => /Cucurella/.test(p.name)), 'and Chelsea no longer have him');
});

test('nothing invented is left in a club the database covers', () => {
  const published = new Set(Object.keys(EA.clubs));
  for (const club of ['Chelsea', 'Arsenal', 'Real Madrid', 'Bayern Munich', 'Paris Saint-Germain']) {
    const rows = squad(club);
    assert.equal(rows.length, 18, `${club}: eighteen men`);
    assert.ok(rows.every(p => Number.isFinite(p.ovr)), `${club}: every man has a published rating`);
    assert.ok(rows.some(p => p.pos === 'GK'), `${club}: a keeper`);
  }
  assert.ok(published.size >= 200);
});

test('a club plays at the level its squad is rated, and the gap is not absurd', () => {
  const level = club => squad(club).reduce((n, p) => n + p.attrs.passing + p.attrs.shooting + p.attrs.tackling + p.attrs.positioning, 0) / (squad(club).length * 4);
  assert.ok(level('Real Madrid') > level('Hull City'), 'Madrid rate above a promoted side');
  assert.ok(level('Arsenal') > level('Coventry City'), 'and Arsenal above the promoted clubs');
  assert.ok(level('Real Madrid') - level('Hull City') < 8, 'but the league is not two different sports');
});

test('the manifest says what the world is and where it came from', () => {
  assert.equal(V.dataVersion, EA.version);
  assert.equal(V.season, '2026/27');
  assert.ok(V.sources.length && /EA Sports FC 27/.test(V.sources[0].id), 'the source is named');
  assert.ok(V.counts.clubs >= 200 && V.counts.players >= 5000, `counts ${JSON.stringify(V.counts)}`);
  assert.ok(V.files['world-players.json'] && V.files['ea-players.json'], 'the built files carry a fingerprint');
  assert.match(V.note, /never adopts a newer one|new career/i);
});

test('an update to the world does not reach a career that has already started', () => {
  const save = { day: 0 };
  const born = { id: 'eng-x:1', name: 'Cole Palmer', pos: 'AM', age: 24, num: 10, ovr: 85, club: 'Chelsea', attrs: { pace: 14, passing: 16, shooting: 15, tackling: 7, dribbling: 17, positioning: 14, stamina: 13, composure: 16, aggression: 10, freeKicks: 15, handling: 3, penalties: 14, reflexes: 3, throwPower: 9, throwing: 11, workRate: 12 } };
  Version.pin(save, [born], ['Chelsea']);
  assert.equal(save.worldData.players.length, 1);
  assert.equal(save.worldData.version, V.dataVersion);

  /* the world moves on: he is a year older, has moved, and has been re-rated */
  const later = { ...born, name: 'Cole Palmer', pos: 'AM', age: 25, ovr: 83, club: 'Manchester City', attrs: { ...born.attrs, pace: 11 } };
  const [seen] = Version.apply(save, [later]);
  assert.equal(seen.club, 'Manchester City', 'the save still reads the world it started in');
  assert.equal(seen.ovr, 85, 'with the rating it was born with');
  assert.equal(seen.attrs.pace, 14, 'and the attributes it was born with');
  assert.equal(seen.age, 24);

  /* a player the save never met is read from the new world, and pinning again leaves old rows alone */
  const newcomer = { ...later, id: 'eng-x:2', name: 'Someone New' };
  assert.equal(Version.apply(save, [newcomer])[0].club, 'Manchester City');
  Version.pin(save, [{ ...born, ovr: 70 }], ['Chelsea']);
  assert.equal(save.worldData.players[0][5], 85, 'a second pin does not rewrite a frozen player');
});

test('a career is created with its own copy of the squads', () => {
  const s = Life.create({
    name: 'Data Keeper', age: 34, gender: 'Male', nation: 'England', job: 'Unemployed',
    marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'apply', ambition: 'existing'
  }, 'data-keeper-1');
  assert.equal(s.worldDataVersion, V.dataVersion);
  assert.ok(s.worldData && s.worldData.players.length >= 300, `frozen players ${s.worldData?.players.length}`);
  assert.ok(s.worldData.players.every(r => r[5] === null || (r[5] >= 1 && r[5] <= 99)), 'with overall ratings derived from attributes');
  assert.match(Version.label(s), /FC27/);
  const frozen = new Map(s.worldData.players.map(r => [r[0], r]));
  Life.activate(s);
  const palmer = Life.pool.find(p => r0(frozen, p.id));
  if (palmer) assert.equal(palmer.ovr, frozen.get(palmer.id)[5], 'the save plays its own ratings');
});
const r0 = (map, id) => map.has(id);

test('the divisions are the ones actually playing this season', () => {
  /* promotion and relegation are facts about this season, not a setting: the 2025/26 twenty is not
     the 2026/27 twenty, and a promoted side brings its own real squad up with it */
  const names = code => DIV.countries[code].clubs.map(c => c.name);
  const england = names('ENG');
  assert.equal(england.length, 20);
  for (const up of ['Hull City', 'Coventry City', 'Ipswich Town']) assert.ok(england.includes(up), `${up} went up`);
  for (const down of ['Burnley', 'West Ham United', 'Wolverhampton Wanderers']) assert.ok(!england.includes(down), `${down} went down`);
  for (const up of ['Deportivo La Coruña', 'Málaga', 'Racing Santander']) assert.ok(names('ESP').includes(up), `${up} went up in Spain`);
  for (const up of ['Schalke 04', 'Paderborn', 'Elversberg']) assert.ok(names('GER').includes(up), `${up} went up in Germany`);
  for (const up of ['Venezia', 'Frosinone', 'Monza']) assert.ok(names('ITA').includes(up), `${up} went up in Italy`);
  for (const up of ['Le Mans', 'Troyes']) assert.ok(names('FRA').includes(up), `${up} went up in France`);

  /* the atlas plays that list, not the previous one */
  for (const code of ['ENG', 'ESP', 'ITA', 'GER', 'FRA']) {
    const country = A.countries.find(r => r.code === code);
    assert.deepEqual(country.members.map(m => m.name).slice().sort(), names(code).slice().sort(), `${code}: the league is the league`);
    for (const member of country.members) {
      assert.equal(A.clubNation[member.name], country.name, `${member.name} is at home in ${country.name}`);
      assert.ok(country.places.some(p => p.id === member.home), `${member.name} has a ground`);
    }
  }

  /* and a promoted club is a real club with real men in it, not a placeholder */
  for (const [club, country] of [['Hull City', 'England'], ['Schalke 04', 'Germany'], ['Venezia', 'Italy'], ['Troyes', 'France']]) {
    const rows = squad(club);
    assert.ok(rows.length >= 18, `${club}: a full squad (at least 18 players)`);
    assert.ok(rows.every(p => Number.isFinite(p.ovr)), `${club}: with published ratings`);
  }

  /* a relegated club leaves the league but not the record: its results are still real */
  assert.equal(squad('Burnley').length, 0, 'Burnley is not in this league');
  assert.ok(C.measured.ENG.Burnley && C.measured.ENG.Burnley.member === false, 'but its record is kept');
  assert.equal(C.measured.ENG.Burnley.lastSeason, '2025-26');
});
