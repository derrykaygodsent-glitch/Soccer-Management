#!/usr/bin/env node
/* Does the world play like football?
 *
 *   node scripts/calibrate.cjs [matches]
 *
 * Football is not decided on paper: in the 2025/26 season the bottom six beat the top six at home
 * 17% of the time, drew 17% and lost 67%. This script plays the same fixture with the real squads
 * the game ships and prints what the engine does, so the gap between "the better team usually wins"
 * and "the better team always wins" can be measured instead of assumed.
 */
'use strict';
const path = require('node:path');
const ROOT = path.join(__dirname, '..');


const E = require(path.join(ROOT, 'src', 'engine.js'));
const D = require(path.join(ROOT, 'src', 'data.js'));
const W = require(path.join(ROOT, 'src', 'world-players.json'));
const Life = require(path.join(ROOT, 'src', 'manager-life.js'));

/* The pool the league itself kicks off with, so the numbers below are what a season actually does. */
const squadOf = name => Life.pool.filter(p => p.club === name).map(p => ({ ...p, stats: {} }));
const idOf = name => (W.rows.find(r => r[2] === name) || [])[0].split(':')[1];

function play(home, away, seed) {
  const club = (name, i) => ({ ...D.CLUBS[i], id: idOf(name), name, short: name, stadium: `${name} Ground` });
  const m = new E.Match(club(home, 0), club(away, 1), { seed, squads: [squadOf(home), squadOf(away)] });
  m.optimizeXI = D.bestXI;
  m.begin();
  /* 90 minutes at 40 steps a second: a full match is about 216,000 steps. */
  for (let i = 0; i < 240000 && m.phase !== 'fulltime'; i++) {
    if (m.phase === 'halftime') m.continueSecondHalf();
    m.step(1 / 40);
  }
  const score = m.teams.map(t => t.score);
  const xg = m.teams.map(t => t.stats?.xG || 0);
  return { score, xg, stats: m.teams.map(t => ({ shots: t.stats?.shots || 0, onTarget: t.stats?.onTarget || 0 })) };
}

const fixtures = process.argv.slice(3).length
  ? process.argv.slice(3).map(s => s.split(':'))
  : [['Arsenal', 'Burnley'], ['Burnley', 'Arsenal'], ['Arsenal', 'Manchester City'], ['Chelsea', 'Burnley']];
const runs = Number(process.argv[2]) || 40;

/* The engine plays 216,000 ticks a match, so a hundred of them is a long night. What it does give
   cheaply is expected goals: the chance quality each side actually created. From two xG numbers the
   result distribution follows as two Poisson draws, which is the same arithmetic the league model
   was calibrated with, so a dozen matches per fixture is enough to see whether the engine is
   making football or a coronation. */
function poisson(lambda, k) {
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) p *= lambda / i;
  return p;
}
function fromXg(homeXg, awayXg) {
  let h = 0, d = 0, a = 0;
  for (let i = 0; i <= 9; i++) for (let j = 0; j <= 9; j++) {
    const p = poisson(homeXg, i) * poisson(awayXg, j);
    if (i > j) h += p; else if (i === j) d += p; else a += p;
  }
  return { h, d, a };
}

const offset = Number(process.env.SEED_OFFSET || 0);
const results = [];
for (const [home, away] of fixtures) {
  let h = 0, d = 0, a = 0, goals = 0, homeXg = 0, awayXg = 0, shots = 0;
  for (let i = 1; i <= runs; i++) {
    const out = play(home, away, 900000 + offset + i * 7919);
    const [hg, ag] = out.score;
    goals += hg + ag;
    homeXg += out.xg[0]; awayXg += out.xg[1];
    shots += out.stats[0].shots + out.stats[1].shots;
    if (hg > ag) h++; else if (hg === ag) d++; else a++;
  }
  const pct = n => `${Math.round((100 * n) / runs)}%`;
  const model = fromXg(homeXg / runs, awayXg / runs);
  const line = `${home} v ${away}: home ${pct(h)}  draw ${pct(d)}  away ${pct(a)}   ${(goals / runs).toFixed(2)} goals a game   xG ${(homeXg / runs).toFixed(2)}-${(awayXg / runs).toFixed(2)} (${(shots / runs).toFixed(0)} shots)   from xG: ${Math.round(model.h * 100)}/${Math.round(model.d * 100)}/${Math.round(model.a * 100)}`;
  console.log(line);
  results.push({ home, away, h, d, a, runs, goals: goals / runs, xg: [homeXg / runs, awayXg / runs], model });
}
if (process.env.JSON) console.log('JSON ' + JSON.stringify(results));
