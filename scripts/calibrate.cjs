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
  for (let i = 0; i < 6000 && m.phase !== 'fulltime'; i++) {
    if (m.phase === 'halftime') m.continueSecondHalf();
    m.step(1 / 40);
  }
  const score = m.teams.map(t => t.score);
  return [score[0], score[1]];
}

const fixtures = process.argv.slice(3).length
  ? process.argv.slice(3).map(s => s.split(':'))
  : [['Arsenal', 'Burnley'], ['Burnley', 'Arsenal'], ['Arsenal', 'Manchester City'], ['Chelsea', 'Burnley']];
const runs = Number(process.argv[2]) || 40;

for (const [home, away] of fixtures) {
  let h = 0, d = 0, a = 0, goals = 0;
  for (let i = 1; i <= runs; i++) {
    const [hg, ag] = play(home, away, 900000 + i * 7919);
    goals += hg + ag;
    if (hg > ag) h++; else if (hg === ag) d++; else a++;
  }
  const pct = n => `${Math.round((100 * n) / runs)}%`;
  console.log(`${home} v ${away}: home ${pct(h)}  draw ${pct(d)}  away ${pct(a)}   ${(goals / runs).toFixed(2)} goals a game`);
}
