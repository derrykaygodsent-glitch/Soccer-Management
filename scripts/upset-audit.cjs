#!/usr/bin/env node
/* Is the league too predictable? Plays the goals model the league table actually uses, thousands of
 * times, and compares it with what the real 2025/26 season did.
 *
 *   node scripts/upset-audit.cjs [seasons]
 *
 * Real football, 2025/26 (1,752 matches, five leagues): 44% home wins, 25.5% draws, 30.5% away wins.
 * The bottom six at home to the top six won 17%, drew 17% and lost 67%.
 * The top six at home to the bottom six won 71%, drew 17% and lost 13%.
 *
 * The model read here is manager-life's district(): five attempts per side, each scoring with
 * p = clamp(.28 + (attack - defence) * .028, .08, .62), where attack and defence are the best XI's
 * shooting+passing and positioning+tackling averages. If the numbers below drift away from the real
 * ones, that is the line to change.
 */
'use strict';
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const D = require(path.join(ROOT, 'src', 'data.js'));
const W = require(path.join(ROOT, 'src', 'world-players.json'));
const Life = require(path.join(ROOT, 'src', 'manager-life.js'));

const squadOf = club => Life.pool.filter(p => p.club === club);
const unit = club => {
  const xi = D.bestXI(squadOf(club), '4-4-2').xi.map(s => s.player);
  return {
    attack: xi.reduce((v, p) => v + p.attrs.shooting + p.attrs.passing, 0) / 22,
    defence: xi.reduce((v, p) => v + p.attrs.positioning + p.attrs.tackling, 0) / 22
  };
};

/* mulberry32, the same generator the game uses, so a run can be repeated exactly. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HOME = Number(process.env.HOME_EDGE ?? 0.025);        // what-if: points of probability added at home
const SHOCK = Number(process.env.MATCH_SHOCK ?? 0.04);     // what-if: per-match variance in that probability
const FORM = Number(process.env.FORM_EDGE ?? 0);        // what-if: form swings
const SLOPE = Number(process.env.SLOPE ?? 0.044);
const BASE = Number(process.env.BASE ?? 0.24);       // what-if: how far one unit of attack moves the chance

function playOnce(h, a, random) {
  const goals = (j, o, home) => {
    const shock = SHOCK * (random() - 0.5) * 2;
    const p = Math.max(0.07, Math.min(0.62, BASE + (j.attack - o.defence) * SLOPE + (home ? HOME : -HOME) + shock));
    let total = 0;
    for (let k = 0; k < 5; k++) if (random() < p) total++;
    return total;
  };
  return [goals(h, a, true), goals(a, h, false)];
}

const english = Object.keys(Life.nations).length ? Life.nations : {};
const clubs = (english.England || []).slice(0, 20);
const units = new Map(clubs.map(c => [c, unit(c)]));
const strongest = [...clubs].sort((x, y) => units.get(y).attack - units.get(x).attack);
const top6 = new Set(strongest.slice(0, 6)), bottom6 = new Set(strongest.slice(-6));

const seasons = Number(process.argv[2]) || 300;
const tally = { all: { n: 0, h: 0, d: 0, a: 0, goals: 0 }, bottomHome: { n: 0, h: 0, d: 0, a: 0 }, topHome: { n: 0, h: 0, d: 0, a: 0 } };
for (let s = 0; s < seasons; s++) {
  const random = rng(7919 * (s + 1));
  for (let i = 0; i < clubs.length; i++) for (let j = i + 1; j < clubs.length; j++) {
    const home = clubs[i], away = clubs[j];
    const [hg, ag] = playOnce(units.get(home), units.get(away), random);
    const buckets = [tally.all];
    if (bottom6.has(home) && top6.has(away)) buckets.push(tally.bottomHome);
    if (top6.has(home) && bottom6.has(away)) buckets.push(tally.topHome);
    for (const t of buckets) {
      t.n++; t.goals += hg + ag;
      if (hg > ag) t.h++; else if (hg === ag) t.d++; else t.a++;
    }
  }
}

const show = (label, t, real) => {
  const pct = n => `${((100 * n) / Math.max(1, t.n)).toFixed(0)}%`;
  console.log(`${label.padEnd(26)} home ${pct(t.h).padStart(4)}  draw ${pct(t.d).padStart(4)}  away ${pct(t.a).padStart(4)}   ${String(t.n).padStart(6)} games   real: ${real}`);
};
console.log(`goals model: base ${BASE}, home edge ${HOME}, shock ${SHOCK}, slope ${SLOPE}`);
console.log(`${(tally.all.goals / Math.max(1, tally.all.n)).toFixed(2)} goals a game (real 2025/26: 2.78)\n`);
show('all fixtures', tally.all, '44 / 26 / 31');
show('bottom at home v top', tally.bottomHome, '17 / 17 / 67');
show('top at home v bottom', tally.topHome, '71 / 17 / 13');

/* Where does the gap actually sit? The strongest and weakest sides, in the engine's own units. */
const best = strongest[0], worst = strongest.at(-1);
const b = units.get(best), w = units.get(worst);
const pFor = (attack, defence) => Math.max(0.07, Math.min(0.62, 0.28 + (attack - defence) * 0.028));
console.log(`\n${best}: attack ${b.attack.toFixed(1)} defence ${b.defence.toFixed(1)}`);
console.log(`${worst}: attack ${w.attack.toFixed(1)} defence ${w.defence.toFixed(1)}`);
console.log(`${best} at home to ${worst}: ${(5 * pFor(b.attack, w.defence)).toFixed(2)} expected goals v ${(5 * pFor(w.attack, b.defence)).toFixed(2)}`);
