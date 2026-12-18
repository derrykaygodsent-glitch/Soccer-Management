#!/usr/bin/env node
/* Is the match engine too predictable?
 *
 *   node scripts/engine-audit.cjs [matches] [Home:Away ...]
 *
 * The engine plays 216,000 ticks a match - about six minutes of wall clock for two of them - so a
 * hundred matches is a night's work. What it gives cheaply is chance quality: expected goals, shots
 * and the score, sampled quarter of an hour at a time and scaled to ninety minutes. From two
 * expected-goal numbers the result distribution follows as two Poisson draws, which is the same
 * arithmetic scripts/upset-audit.cjs uses for the league table, so the two models can be compared
 * with the same real-world numbers:
 *
 *   2025/26, real: 2.78 goals a game; the bottom six at home to the top six won 17% and lost 67%;
 *   the top six at home to the bottom six won 71% and lost 13%.
 */
'use strict';
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'src', 'engine.js'));
const D = require(path.join(ROOT, 'src', 'data.js'));
const Life = require(path.join(ROOT, 'src', 'manager-life.js'));
const Conditions = require(path.join(ROOT, 'src', 'match-conditions.js'));
const Plan = require(path.join(ROOT, 'src', 'match-plan.js'));
const COND = process.env.COND !== '0';

const MINUTES = Number(process.env.MINUTES || 30);
const STEPS = Math.round((MINUTES * 60) / 0.025);
const squadOf = club => Life.pool.filter(p => p.club === club).map(p => ({ ...p, stats: {} }));
/* One neutral club record for both sides: the same style, the same everything. Only the squads
   differ, which is the thing being measured. */
const club = (name, i) => ({
  ...D.CLUBS[0], id: `audit-${i}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  name, short: name, stadium: `${name} Ground`, style: 'balanced', rep: 70, primary: '#333', secondary: '#eee'
});

function play(home, away, seed, key) {
  // The game dresses a fixture for its crowd and its day (src/match-conditions.js); COND=0 strips
  // that off, so the same fixtures can be measured with and without it.
  const raw = [squadOf(home), squadOf(away)];
  const squads = COND ? Conditions.fixture(raw, { key }) : raw;
  const rating = raw.map(Plan.strength);
  const tactics = [0, 1].map(i => Plan.plan('balanced', { self: rating[i], opponent: rating[1 - i] }));
  const m = new E.Match(club(home, 0), club(away, 1), { seed, squads, homeTactics: tactics[0], awayTactics: tactics[1] });
  m.optimizeXI = D.bestXI;
  m.begin();
  for (let i = 0; i < STEPS && m.phase !== 'fulltime'; i++) {
    if (m.phase === 'halftime') m.continueSecondHalf();
    m.step(0.025);
  }
  return {
    score: m.teams.map(t => t.score),
    xg: m.teams.map(t => t.stats?.xG || 0),
    shots: m.teams.map(t => t.stats?.shots || 0)
  };
}

function poisson(lambda, k) {
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) p *= lambda / i;
  return p;
}
function fromXg(h, a) {
  let win = 0, draw = 0, loss = 0;
  for (let i = 0; i <= 9; i++) for (let j = 0; j <= 9; j++) {
    const p = poisson(h, i) * poisson(a, j);
    if (i > j) win += p; else if (i === j) draw += p; else loss += p;
  }
  return { win, draw, loss };
}

const scale = 90 / MINUTES;
const fixtures = process.argv.slice(3).length
  ? process.argv.slice(3).map(s => s.split(':'))
  : [['Arsenal', 'Hull City'], ['Hull City', 'Arsenal'], ['Chelsea', 'Coventry City'], ['Arsenal', 'Aston Villa']];
const runs = Number(process.argv[2]) || 12;

console.log(`engine, ${MINUTES} minutes a match, ${runs} matches a fixture, xG scaled to 90\n`);
for (const [home, away] of fixtures) {
  let goalsH = 0, goalsA = 0, xgH = 0, xgA = 0, shotsH = 0, shotsA = 0, h = 0, d = 0, a = 0;
  for (let i = 1; i <= runs; i++) {
    const r = play(home, away, 4000 + i * 7717, `${home}:${away}`);
    goalsH += r.score[0]; goalsA += r.score[1];
    xgH += r.xg[0]; xgA += r.xg[1]; shotsH += r.shots[0]; shotsA += r.shots[1];
    if (r.score[0] > r.score[1]) h++; else if (r.score[0] === r.score[1]) d++; else a++;
  }
  const per90 = n => (n / runs) * scale;
  const model = fromXg(per90(goalsH), per90(goalsA));
  const pct = n => `${Math.round((100 * n) / runs)}%`;
  console.log(`${home} v ${away}`);
  console.log(`  goals per 90: ${per90(goalsH).toFixed(2)} - ${per90(goalsA).toFixed(2)}  (${per90(goalsH + goalsA).toFixed(2)} a game)   shots per 90 ${per90(shotsH).toFixed(1)} - ${per90(shotsA).toFixed(1)}   xG ${per90(xgH).toFixed(2)} - ${per90(xgA).toFixed(2)}`);
  console.log(`  from the goals: ${Math.round(model.win * 100)} / ${Math.round(model.draw * 100)} / ${Math.round(model.loss * 100)}   (the ${MINUTES}-minute samples: ${pct(h)} / ${pct(d)} / ${pct(a)})\n`);
}
