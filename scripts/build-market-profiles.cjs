'use strict';
/* Price every league's unquoted players from that league's own recorded market figures.
 *
 * A player with a sourced quote keeps the figure exactly as the source recorded it — this
 * script never touches quotes. What it writes is the per-nation profile that the simulation
 * uses when a player has no quote of his own: the median figure the league's sources record
 * as the baseline, and the cheapest figure they record as the floor. Ghana and Nigeria had
 * hand-set profiles from an earlier pass and keep theirs untouched.
 *
 * node scripts/build-market-profiles.cjs   (rewrites marketValues.profiles, byte-stable) */
const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '..', 'data', 'market-values');
const SQUADS = path.join(__dirname, '..', 'src', 'data', 'verified-squads.json');
const KEEP = new Set(['Ghana', 'Nigeria']);

/* League id (the file name in data/market-values) → the nation name the game's clubs carry. */
const NATION = {
  england: 'England', spain: 'Spain', italy: 'Italy', germany: 'Germany', france: 'France',
  netherlands: 'Netherlands', portugal: 'Portugal', turkey: 'Turkey', poland: 'Poland',
  brazil: 'Brazil', argentina: 'Argentina', colombia: 'Colombia', usa: 'United States',
  mexico: 'Mexico', ghana: 'Ghana', nigeria: 'Nigeria', egypt: 'Egypt', japan: 'Japan',
  saudi: 'Saudi Arabia',
};

const round1k = n => Math.round(n / 1000) * 1000;

function main() {
  const reviewed = JSON.parse(fs.readFileSync(SQUADS, 'utf8'));
  const market = reviewed.marketValues;
  if (!market) throw Error('verified-squads.json has no marketValues block');
  const before = JSON.stringify(reviewed, null, 1) + '\n';

  const nations = new Set();
  for (const edition of Object.values(reviewed.editions)) {
    for (const club of Object.values(edition)) if (club.nation) nations.add(club.nation);
  }

  const files = fs.readdirSync(DATA).filter(f => f.endsWith('.json')).sort();
  const report = [];
  for (const file of files) {
    const id = file.replace(/\.json$/, '');
    const nation = NATION[id];
    if (!nation) throw Error(`no nation mapped for league '${id}' — add it to NATION`);
    if (!nations.has(nation)) throw Error(`'${nation}' is not a nation any reviewed club plays in`);
    if (KEEP.has(nation)) { report.push(`${nation}: authored profile kept`); continue; }

    const league = JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8'));
    const values = league.players.map(p => p.value).filter(v => Number.isFinite(v) && v > 0);
    if (values.length < 100) throw Error(`${id}: only ${values.length} figures — fetch looks broken`);
    values.sort((a, b) => a - b);
    const mid = values.length >> 1;
    const median = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
    const baselineEur = round1k(median);
    const minEur = round1k(values[0]);
    market.profiles[nation] = { source: id, baselineEur, minEur };
    report.push(`${nation}: baseline €${baselineEur.toLocaleString('en-US')} (median), floor €${minEur.toLocaleString('en-US')} (min), n=${values.length}`);
  }

  for (const [nation, profile] of Object.entries(market.profiles)) {
    if (!nations.has(nation)) throw Error(`profile for '${nation}' but no reviewed club plays there`);
    if (!Number.isFinite(profile.baselineEur) || !Number.isFinite(profile.minEur)) throw Error(`${nation}: profile incomplete`);
  }

  const after = JSON.stringify(reviewed, null, 1) + '\n';
  if (after !== before) fs.writeFileSync(SQUADS, after);
  console.log(after === before ? 'profiles already current' : 'marketValues.profiles written');
  for (const line of report) console.log('  ' + line);
}

main();
