#!/usr/bin/env node
/* The world's players, built from real football.
 *
 *   node scripts/build-world.cjs
 *
 * Inputs (all from github.com/openfootball, public domain, cached by scripts/real-data.cjs):
 *   src/real-tables.json        real league tables, 2000/01 - 2025/26
 *   src/real-squads.json        the real 2025/26 squads, read from every match line-up
 *   data/real-cache/names/*.txt real names by nation, with position and year of birth
 *
 * Output:
 *   src/world-players.json      every club in the world, with real people in it
 *   src/club-strength.json      the real record each club's strength was read from
 *
 * The rule the user set: a real club has a real squad. Where openfootball published the season's
 * line-ups (England, Spain, Italy, Germany, France) the players are the men who actually played.
 * Everywhere else the names come from that country's real pool of footballers, so the person is
 * real even where the club tie is a simulation assumption, not a verified registration. Dated
 * club corrections are kept separately in src/data/verified-squads.json so rebuilding this
 * baseline cannot silently overwrite them or replace player IDs in existing careers.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, 'data', 'real-cache');

const readJSON = file => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const TABLES = readJSON('src/real-tables.json');
const SQUADS = readJSON('src/real-squads.json');
/* EA Sports FC 27: the current season's squads and the ratings the game publishes. Written by
   scripts/ea-data.cjs; a save never reads it directly - it reads the squad file it was born with. */
const EA = fs.existsSync(path.join(ROOT, 'src', 'ea-players.json')) ? readJSON('src/ea-players.json') : null;

global.window = global;
const ATLAS = require(path.join(ROOT, 'src', 'world-atlas.js'));
const D = require(path.join(ROOT, 'src', 'data.js'));

const KEYS = ['aggression', 'composure', 'dribbling', 'freeKicks', 'handling', 'pace', 'passing', 'penalties', 'positioning', 'reflexes', 'shooting', 'stamina', 'tackling', 'throwPower', 'throwing', 'workRate'];
const TLData = require('../src/data.js');
const LEAGUE_COUNTRY = { eng: 'ENG', esp: 'ESP', ita: 'ITA', ger: 'GER', fra: 'FRA' };

/* A league we have no results for is still a real league. Its level is an estimate, written down
   rather than hidden: the coefficient is where that country's football sits, and the spread is
   small because we are not going to pretend we know its table. */
const MODELLED = {
  NED: { level: 62, spread: 6 }, POR: { level: 60, spread: 6 }, TUR: { level: 55, spread: 6 },
  POL: { level: 48, spread: 5 }, BRA: { level: 64, spread: 7 }, ARG: { level: 62, spread: 7 },
  COL: { level: 54, spread: 5 }, USA: { level: 52, spread: 5 }, MEX: { level: 50, spread: 5 },
  JPN: { level: 52, spread: 5 }, SAU: { level: 52, spread: 5 }, GHA: { level: 44, spread: 5 },
  NGA: { level: 44, spread: 5 }, EGY: { level: 44, spread: 4 }, KEN: { level: 39, spread: 4 }
};
const LEAGUE_COEFF = { ENG: 1, ESP: 0.98, ITA: 0.97, GER: 0.97, FRA: 0.93 };

/* ---------------------------------------------------------------------------------------------
   Club strength, read off the real tables
   ------------------------------------------------------------------------------------------- */
const seasonWeight = n => (n === 0 ? 1 : n === 1 ? 0.6 : n === 2 ? 0.4 : 0);

function strengthTable() {
  const out = {};
  for (const [lg, league] of Object.entries(TABLES.leagues)) {
    const country = LEAGUE_COUNTRY[lg];
    if (!country) continue;
    /* Every season a club has is read, weighted towards the last three: a club that has been out of
       the league for a while keeps the record it earned rather than losing its identity. */
    const seasons = Object.keys(league.seasons).sort().reverse();
    out[country] = out[country] || {};
    for (const [i, season] of seasons.entries()) {
      const w = seasonWeight(Math.min(i, 3));
      for (const row of league.seasons[season].table) {
        const rec = out[country][row.club] || (out[country][row.club] = { club: row.club, ppg: 0, weight: 0, seasons: [], lastPos: null, lastSeason: null });
        rec.ppg += (row.pts / row.p) * w;
        rec.weight += w;
        rec.seasons.push({ season, pos: row.pos, pts: row.pts, p: row.p });
        if (!rec.lastSeason) { rec.lastSeason = season; rec.lastPos = row.pos; }
      }
    }
  }
  const LO = 0.85, HI = 2.4;                     // the real football range: about 0.9 to 2.4 points a game
  for (const [country, clubs] of Object.entries(out)) {
    for (const [club, rec] of Object.entries(clubs)) {
      const ppg = rec.weight ? rec.ppg / rec.weight : 1.2;
      const within = Math.max(0, Math.min(1, (ppg - LO) / (HI - LO)));
      const strength = Math.round(Math.max(22, Math.min(95, (25 + 70 * within) * (LEAGUE_COEFF[country] || 1))));
      Object.assign(rec, { ppg: Number(ppg.toFixed(3)), strength });
      delete rec.weight;
    }
  }
  return out;
}

/* ---------------------------------------------------------------------------------------------
   Real names by nation
   ------------------------------------------------------------------------------------------- */
const nameKey = n => String(n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();

function namePools() {
  const dir = path.join(CACHE, 'names');
  const pools = {};
  if (!fs.existsSync(dir)) return pools;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.txt')) continue;
    const code = file.replace('.txt', '');
    const list = [];
    for (const line of fs.readFileSync(path.join(dir, file), 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([^,]+),\s*([GDMF])\s*,\s*[^,]*,\s*b\.\s*([^,@]+?)\s*(?:@(.*))?$/);
      if (!m) continue;
      const name = m[1].trim();
      if (!/^[A-ZÀ-Ý]/.test(name) || name.length < 5) continue;
      const born = (m[3].match(/\d{4}$/) || [])[0];
      list.push({ name, pos: { G: 'GK', D: 'DF', M: 'MF', F: 'FW' }[m[2]], born: born ? Number(born) : null, nation: code });
    }
    if (list.length) pools[code] = list;
  }
  return pools;
}

/* ---------------------------------------------------------------------------------------------
   The squad a club needs, role by role
   ------------------------------------------------------------------------------------------- */
const SHAPE = [['GK', 2], ['DC', 4], ['FB', 3], ['DM', 1], ['CM', 3], ['AM', 1], ['W', 2], ['ST', 2]];
/* two vocabularies meet here: the game's roles, and the four groups the line-up files use */
const GROUP = { GK: 'GK', DF: 'DF', MF: 'MF', FW: 'FW', DC: 'DF', FB: 'DF', DM: 'MF', CM: 'MF', AM: 'MF', W: 'FW', ST: 'FW' };
const EXPAND = { GK: ['GK'], DF: ['DC', 'DC', 'DC', 'DC', 'FB', 'FB', 'FB'], MF: ['DM', 'CM', 'CM', 'CM', 'AM'], FW: ['W', 'W', 'ST', 'ST'] };

function rng(seed) {
  let h = 2166136261 >>> 0;
  for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return () => {
    h ^= h << 13; h >>>= 0; h ^= h >> 17; h ^= h << 5; h >>>= 0;
    return h / 4294967296;
  };
}

/* Scouting, and the only place a rating comes from: the club's real level, the role, and a small
   deterministic wobble so two centre-halves are not the same centre-half. */
const ROLE_BIAS = {
  GK: { handling: 6, reflexes: 6, positioning: 4, composure: 2, throwing: 4, throwPower: 3, pace: -5, dribbling: -5, shooting: -8, tackling: -6, stamina: -4, freeKicks: -3, penalties: -4, aggression: -2 },
  DC: { tackling: 5, positioning: 5, composure: 3, aggression: 3, passing: 1, pace: 0, dribbling: -3, shooting: -4, freeKicks: -4, handling: -8, reflexes: -8, throwing: -6, throwPower: -4, penalties: -3, stamina: 1, workRate: 2 },
  FB: { pace: 4, stamina: 4, tackling: 3, workRate: 3, passing: 2, dribbling: 2, positioning: 1, shooting: -3, handling: -8, reflexes: -8, throwing: -6, throwPower: 1, penalties: -3, composure: 0, aggression: 1, freeKicks: 0 },
  DM: { tackling: 5, positioning: 4, passing: 3, workRate: 3, stamina: 2, composure: 2, aggression: 2, dribbling: -1, shooting: -2, pace: -1, handling: -8, reflexes: -8, throwing: -6, throwPower: 0, penalties: -1, freeKicks: 0 },
  CM: { passing: 5, stamina: 3, composure: 3, workRate: 2, dribbling: 2, positioning: 1, tackling: 1, freeKicks: 2, shooting: 0, pace: 0, handling: -8, reflexes: -8, throwing: -6, throwPower: -1, penalties: 1, aggression: 0 },
  AM: { passing: 4, dribbling: 4, composure: 3, shooting: 2, freeKicks: 2, pace: 1, stamina: 0, tackling: -2, positioning: -1, handling: -8, reflexes: -8, throwing: -6, throwPower: -1, penalties: 2, aggression: -1, workRate: 0 },
  W: { pace: 6, dribbling: 5, shooting: 2, stamina: 2, passing: 1, composure: 1, tackling: -3, positioning: -2, handling: -8, reflexes: -8, throwing: -6, throwPower: -1, penalties: 1, freeKicks: 1, aggression: 0, workRate: 1 },
  ST: { shooting: 6, positioning: 5, composure: 4, pace: 3, dribbling: 2, aggression: 2, passing: -1, stamina: 0, tackling: -4, handling: -8, reflexes: -8, throwing: -6, throwPower: -1, penalties: 3, freeKicks: 1, workRate: 0 }
};

function ratings(pos, level, seed) {
  const r = rng(seed), bias = ROLE_BIAS[pos] || ROLE_BIAS.CM;
  const attrs = {};
  for (const key of KEYS) {
    const b = bias[key] || 0;
    const raw = level + b + (r() * 2.4 - 1.2);
    attrs[key] = Math.max(1, Math.min(20, Math.round(raw)));
  }
  return attrs;
}

/* A club's level in 1-20 words the engine speaks: about 6 at the bottom of a league, 16 at the top. */
const levelFor = strength => Math.max(4.5, Math.min(16.5, 4.6 + (strength - 22) * 0.135));

function firstIndex(positions, group) {
  return positions.findIndex(p => GROUP[p] === group);
}

function buildSquads(strength, pools) {
  const rows = { clubs: {}, strength };
  const used = new Set();
  const byNation = code => pools[code] || [];
  const pickName = (list, seed) => {
    const r = rng(seed);
    for (let attempt = 0; attempt < 40; attempt++) {
      const p = list[Math.floor(r() * list.length)];
      if (!p) break;
      const key = nameKey(p.name) + ':' + p.born;
      if (!used.has(key)) { used.add(key); return p; }
    }
    const p = list[Math.floor(r() * list.length)];
    return p ? { ...p } : null;
  };
  return { rows, firstIndex, byNation, pickName };
}

/* ---------------------------------------------------------------------------------------------
   Build
   ------------------------------------------------------------------------------------------- */
const STRENGTH = strengthTable();
const POOLS = namePools();
const CONTINENT = {};
for (const [code, name, adj, continent] of require(path.join(ROOT, 'src', 'world-real.js')).NATIONS) CONTINENT[code] = continent;

const rows = [];
const strengthOut = { source: 'openfootball (public domain) results; Transfermarkt-free', built: new Date().toISOString().slice(0, 10), measured: {}, modelled: {} };
const usedNames = new Set();

const nationalPool = (code) => {
  const own = POOLS[code] || [];
  const region = Object.entries(POOLS).filter(([c]) => CONTINENT[c] === CONTINENT[code] && c !== code).flatMap(([, v]) => v);
  return { own, all: [...own, ...region] };
};

function takePlayer(entry, role, born, num) {
  return { entry, role, born, num };
}

function squadFor(country, club, strength, seedBase) {
  const real = (SQUADS.leagues[Object.keys(LEAGUE_COUNTRY).find(k => LEAGUE_COUNTRY[k] === country)] || { clubs: {} }).clubs[club];
  const level = levelFor(strength);
  const squad = [];
  const taken = new Set();
  const { own, all } = nationalPool(country);
  const order = ['GK', 'DC', 'FB', 'DM', 'CM', 'AM', 'W', 'ST'];

  if (real && real.length >= 14) {
    /* The men who played, placed by what the season said about them: defenders are listed from the
       centre outwards, midfielders from the holder forwards, and a forward who scored twenty is a
       striker while one who scored four is a winger. */
    const group = { GK: [], DF: [], MF: [], FW: [] };
    for (const p of real) (group[p.pos] || group.MF).push(p);
    const take = (list, role, count) => {
      for (const p of list) {
        if (count <= 0) break;
        if (taken.has(p.name)) continue;
        taken.add(p.name);
        squad.push({ name: p.name, role, born: p.born, starts: p.starts, real: true });
        count--;
      }
    };
    const byStarts = (a, b) => b.starts - a.starts || a.name.localeCompare(b.name);
    take([...group.GK].sort(byStarts), 'GK', 2);
    const df = [...group.DF].sort((a, b) => (a.depth ?? 0.5) - (b.depth ?? 0.5) || byStarts(a, b));
    take(df, 'DC', 4);
    take(df, 'FB', 3);
    const mf = [...group.MF].sort((a, b) => (a.depth ?? 0.5) - (b.depth ?? 0.5) || byStarts(a, b));
    take(mf, 'DM', 1);
    take(mf.reverse().splice(0, 1), 'AM', 1);
    take(mf.reverse(), 'CM', 3);
    const fw = [...group.FW].sort((a, b) => (b.goals || 0) - (a.goals || 0) || byStarts(a, b));
    take(fw, 'ST', 2);
    take(fw, 'W', 2);
  }
  /* Any gap - a role the season's line-ups never filled, or a club with no line-ups published -
     is filled from that country's real pool, same role, so the person is still a real footballer. */
  for (const role of order) {
    const need = SHAPE.find(s => s[0] === role)[1];
    let have = squad.filter(p => p.role === role).length;
    const group = GROUP[role];
    const pool = all.filter(p => p.pos === group);
    const fallback = all;
    let cursor = 0;
    while (have < need) {
      const r = rng(`${seedBase}:${role}:${have}:${cursor}`);
      const list = pool.length ? pool : fallback;
      const pick = list[Math.floor(r() * list.length)];
      const key = pick ? nameKey(pick.name) + ':' + pick.born : null;
      cursor++;
      if (!pick || (key && usedNames.has(key) && cursor < 60)) continue;
      if (key) usedNames.add(key);
      squad.push({ name: pick.name, role, born: pick.born, real: false });
      have++;
    }
  }
  /* Shirt numbers and ages: the season is 2026/27, so a man born in 1998 is twenty-eight. */
  const numbers = { GK: [1, 13], DC: [2, 4, 5, 6], FB: [3, 12, 22], DM: [8], CM: [14, 16, 24], AM: [10], W: [7, 11], ST: [9, 19] };
  const numUsed = new Set();
  return squad.map((p, i) => {
    const r = rng(`${seedBase}:${p.name}:${i}`);
    /* no year of birth in the sources: a regular is in his twenties, a fringe player is younger */
    const born = p.born || ((p.starts || 0) > 15 ? 1994 + Math.floor(r() * 6) : 2001 + Math.floor(r() * 6));
    const age = Math.max(16, Math.min(39, 2026 - born));
    const roleNums = (numbers[p.role] || [20]).filter(n => !numUsed.has(n));
    const num = roleNums[0] || [23, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43].find(n => !numUsed.has(n)) || 50 + i;
    numUsed.add(num);
    return { name: p.name, role: p.role, age, num, real: p.real, starts: p.starts || 0, attrs: ratings(p.role, level + (p.starts > 25 ? 0.6 : 0), `${seedBase}:${p.name}:attrs`) };
  });
}

/* ---------------------------------------------------------------------------------------------
   The FC27 squad: the men who are at the club this season, at the ratings the game publishes
   -------------------------------------------------------------------------------------------
   Nothing is invented here. The shape is the game's (2 keepers, 4 centre-halves, 3 full-backs,
   a holder, three midfielders, a ten, two wingers, two strikers), and the men in those slots are
   the club's real players, best first at the role the engine will ask them to play. */
function eaSquad(key) {
  const club = EA && EA.clubs[key];
  if (!club || club.players.length < 11) return null;
  const men = club.players.map(([name, role, age, ovr, pot, ...values]) => ({
    name, role, age, ovr, pot: pot || ovr, attrs: Object.fromEntries(KEYS.map((k, i) => [k, values[i]]))
  }));
  const roleFit = (p, role) => D.ROLE_WEIGHTS[role](p.attrs);
  const used = new Set(), squad = [], short = [];
  /* First the men who play the position: a right-back is a right-back, not a spare centre-half. */
  for (const [role, count] of SHAPE) {
    const natural = men.filter(p => !used.has(p) && (p.role === role || (['FB', 'WB'].includes(role) && ['FB', 'WB'].includes(p.role))))
      .sort((a, b) => roleFit(b, role) - roleFit(a, role));
    const picked = natural.slice(0, count);
    for (const p of picked) { used.add(p); squad.push({ ...p, role }); }
    if (picked.length < count) short.push([role, count - picked.length]);
  }
  /* Then the gaps: the best remaining man for the shirt, in the order the team needs filling. */
  for (const [role, need] of short) {
    const ranked = men.filter(p => !used.has(p)).map(p => ({ p, score: roleFit(p, role) })).sort((a, b) => b.score - a.score);
    for (const { p } of ranked.slice(0, need)) { used.add(p); squad.push({ ...p, role }); }
  }
  if (squad.length !== 18) return null;
  /* Shirt numbers: the keeper wears 1, and nobody wears the same number twice. */
  const NUMBERS = { GK: [1, 13], DC: [2, 4, 5, 6], FB: [3, 12, 22], DM: [8], CM: [14, 16, 24], AM: [10], W: [7, 11], ST: [9, 19] };
  const taken = new Set();
  return squad.map((p, i) => {
    const free = (NUMBERS[p.role] || [20]).find(n => !taken.has(n));
    const num = free || [21, 23, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40].find(n => !taken.has(n)) || 50 + i;
    taken.add(num);
    return { ...p, num };
  });
}

let clubCount = 0, realPlayers = 0, poolPlayers = 0, eaClubs = 0;
for (const country of ATLAS.countries) {
  const code = country.code;
  const measured = STRENGTH[code] || null;
  const modelled = MODELLED[code] || { level: 45, spread: 5 };
  strengthOut.measured[code] = {};
  strengthOut.modelled[code] = { level: modelled.level, spread: modelled.spread, clubs: country.members.length };
  country.members.forEach((club, index) => {
    const seedBase = `${code}:${club.name}`;
    const r = rng(seedBase + ':strength');
    const fc27 = EA && EA.clubs[`${code}:${club.name}`];
    /* A club's level is still read from its real results where we have them. Where we do not,
       FC27's own squad rating is a better answer than a country coefficient with a wobble. */
    const strength = measured && measured[club.name]
      ? measured[club.name].strength
      : fc27 && fc27.ovr
        ? Math.round(Math.max(22, Math.min(95, 26 + (fc27.ovr - 58) * 2.4)))
        : Math.round(modelled.level + (r() * 2 - 1) * modelled.spread);
    if (measured && measured[club.name]) {
      const rec = measured[club.name];
      strengthOut.measured[code][club.name] = { strength, ppg: rec.ppg, lastPos: rec.lastPos, lastSeason: rec.lastSeason, seasons: rec.seasons.length, member: true };
    }
    const real = eaSquad(`${code}:${club.name}`);
    const squad = real || squadFor(code, club.name, strength, seedBase);
    if (real) eaClubs++;
    const slug = String(club.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    squad.forEach((p, i) => {
      const id = `m1:${code}-${slug}:${i + 1}`;
      rows.push([id, country.name, club.name, p.name, p.role, p.age, p.num, ...KEYS.map(k => p.attrs[k]), TLData.overall(p.role, p.attrs)]);
      if (p.ovr) realPlayers++; if (!real) poolPlayers++;
    });
    clubCount++;
  });
}

/* A club that is not in this season's division still has its record: the table it earned is real
   history, and a game that forgot Burnley's 2025/26 because Burnley went down would be a worse
   archive than the league itself. */
for (const [code, table] of Object.entries(STRENGTH)) {
  strengthOut.measured[code] = strengthOut.measured[code] || {};
  for (const [club, rec] of Object.entries(table)) {
    if (strengthOut.measured[code][club]) continue;
    strengthOut.measured[code][club] = { strength: rec.strength, ppg: rec.ppg, lastPos: rec.lastPos, lastSeason: rec.lastSeason, seasons: rec.seasons.length, member: false };
  }
}

/* Free agents keep their fictional names: they are the people the game itself invents, and the
   user's rule allows exactly that - fiction outside a real club, never inside one. */
const previous = readJSON('src/world-players.json');
const freeAgents = previous.rows.filter(r => !r[2]);

const out = { keys: KEYS, rows: [...rows, ...freeAgents] };
fs.writeFileSync(path.join(ROOT, 'src', 'world-players.json'), JSON.stringify(out));
fs.writeFileSync(path.join(ROOT, 'src', 'club-strength.json'), JSON.stringify(strengthOut));

const size = fs.statSync(path.join(ROOT, 'src', 'world-players.json')).size;
console.log(`${clubCount} clubs, ${rows.length} players (${eaClubs} clubs with an FC27 squad and its published ratings, ${poolPlayers} clubs still on the national pools), ${freeAgents.length} free agents`);
console.log(`wrote src/world-players.json (${(size / 1024).toFixed(1)} KiB) and src/club-strength.json`);
console.log(`squad season: ${EA ? EA.version : SQUADS.season}`);
console.log(`measured leagues: ${Object.keys(strengthOut.measured).map(c => `${c} ${Object.keys(strengthOut.measured[c]).length}`).join(', ')}`);
