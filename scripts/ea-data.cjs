#!/usr/bin/env node
/* The squads football actually has, from EA Sports FC 27 — and a version stamp for them.
 *
 *   node scripts/ea-data.cjs fetch     download the newest public FC27 snapshot into data/ea-cache
 *   node scripts/ea-data.cjs build     turn the cache into src/ea-players.json + src/world-version.json
 *   node scripts/ea-data.cjs report    what the file says about a few clubs, and how it differs from
 *                                      the divisions the world was built with
 *
 * Where the numbers come from: EA Sports FC 27's published player database, mirrored as CSV by
 * github.com/mattabelhom/fc-27-players-dataset and github.com/LakshmiKanth11/EA_FC_ANALYSIS.
 * Both are public, read-only downloads of the game's own ratings: the same 1-99 overalls SoFIFA
 * shows, with the real transfer window applied (Cucurella is at Real Madrid, not Chelsea).
 *
 * What this file does NOT do: touch a save. A career pins the data version it was created with and
 * keeps the squad file it froze; `world-version.json` is how a new career knows what it is getting.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, 'data', 'ea-cache');
const SOURCES = [
  {
    id: 'fc27-github-dataset',
    url: 'https://raw.githubusercontent.com/mattabelhom/fc-27-players-dataset/main/fc27-players-2026-10-11.csv',
    file: 'fc27-players-2026-10-11.csv'
  },
  {
    id: 'fc27-github-analysis',
    url: 'https://raw.githubusercontent.com/LakshmiKanth11/EA_FC_ANALYSIS/main/EA_FC_PLAYERS_DATASET_AND_%20DASHBOARD/data/players.csv',
    file: 'fc27-players-2026-09.csv'
  }
];

/* The game's sixteen ratings, in the order world-players.json stores them. */
const KEYS = ['aggression', 'composure', 'dribbling', 'freeKicks', 'handling', 'pace', 'passing', 'penalties', 'positioning', 'reflexes', 'shooting', 'stamina', 'tackling', 'throwPower', 'throwing', 'workRate'];

/* EA position -> the role the match engine selects by. */
const ROLE = {
  GK: 'GK', CB: 'DC', LCB: 'DC', RCB: 'DC', SW: 'DC',
  LB: 'FB', RB: 'FB', LWB: 'WB', RWB: 'WB',
  CDM: 'DM', LDM: 'DM', RDM: 'DM', CM: 'CM', LCM: 'CM', RCM: 'CM',
  CAM: 'AM', LAM: 'AM', RAM: 'AM', CF: 'ST', ST: 'ST', LS: 'ST', RS: 'ST',
  LM: 'W', RM: 'W', LW: 'W', RW: 'W', LF: 'W', RF: 'W'
};

const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\b(fc|afc|cf|sc|ac|ssc|club|calcio|the|de|of)\b/g, ' ').replace(/[^a-z0-9]/g, '');
const clip = (n, lo = 1, hi = 20) => Math.max(lo, Math.min(hi, Math.round(n)));

/* EA names a club the way a fan says it: Spurs, Man Utd, Nott'm Forest. The world names it the way
   the league table does. One table, written down, so nothing is guessed at run time. */
const CLUB_ALIAS = {
  'spurs': 'Tottenham Hotspur', 'man utd': 'Manchester United', 'man united': 'Manchester United',
  "nott'm forest": 'Nottingham Forest', 'nottingham forest': 'Nottingham Forest', 'brighton': 'Brighton & Hove Albion',
  'newcastle utd': 'Newcastle United', 'wolves': 'Wolverhampton Wanderers', 'west ham': 'West Ham United',
  'bournemouth': 'Bournemouth', 'sheffield utd': 'Sheffield United', 'qpr': 'Queens Park Rangers',
  'inter': 'Inter', 'milan': 'Milan', 'napoli': 'Napoli', 'roma': 'Roma', 'lazio': 'Lazio', 'atalanta': 'Atalanta',
  'bayern munich': 'Bayern Munich', 'bayern': 'Bayern Munich', 'leverkusen': 'Bayer Leverkusen', 'bayer leverkusen': 'Bayer Leverkusen',
  'monchengladbach': 'Borussia Mönchengladbach', 'm\'gladbach': 'Borussia Mönchengladbach', 'dortmund': 'Borussia Dortmund',
  'frankfurt': 'Eintracht Frankfurt', 'eintracht frankfurt': 'Eintracht Frankfurt', 'bremen': 'Werder Bremen', 'werder bremen': 'Werder Bremen',
  'psg': 'Paris Saint-Germain', 'paris sg': 'Paris Saint-Germain', 'marseille': 'Marseille', 'lyon': 'Lyon', 'monaco': 'Monaco', 'lille': 'Lille', 'nice': 'Nice', 'lens': 'Lens', 'rennes': 'Rennes',
  'om': 'Marseille', 'olympique marseille': 'Marseille', 'ol': 'Lyon', 'olympique lyonnais': 'Lyon',
  'losc lille': 'Lille', 'losc': 'Lille', 'stade rennais': 'Rennes', 'rennes': 'Rennes', 'stade brestois': 'Brest',
  'aj auxerre': 'Auxerre', 'le havre': 'Le Havre', 'celta': 'Celta Vigo', 'oviedo': 'Real Oviedo', 'levante': 'Levante',
  'rc deportivo': 'Deportivo La Coruña', 'deportivo': 'Deportivo La Coruña', 'málaga cf': 'Málaga', 'malaga cf': 'Málaga',
  'r. racing club': 'Racing Santander', 'racing club': 'Racing Santander', 'venezia': 'Venezia', 'frosinone': 'Frosinone',
  'monza': 'Monza', 'fc schalke 04': 'Schalke 04', 'schalke 04': 'Schalke 04', 'sc paderborn 07': 'Paderborn',
  'sv elversberg': 'Elversberg', 'le mans fc': 'Le Mans', 'estac troyes': 'Troyes', 'troyes': 'Troyes',
  'paris fc': 'Paris FC', 'ipswich': 'Ipswich Town', 'hull city': 'Hull City', 'coventry city': 'Coventry City',
  'havre ac': 'Le Havre', 'angers sco': 'Angers', 'levante ud': 'Levante', '1. fc koln': 'FC Köln', '1. fc köln': 'FC Köln', 'stade brestois 29': 'Brest', 'le havre ac': 'Le Havre',
  '1. fsv mainz 05': 'Mainz 05', 'mainz 05': 'Mainz 05', 'fc koln': 'FC Köln', 'koln': 'FC Köln', 'ca osasuna': 'Osasuna',
  'fc bayern münchen': 'Bayern Munich', 'bayern münchen': 'Bayern Munich', 'milano fc': 'Milan', 'lombardia fc': 'Inter',
  'bergamo calcio': 'Atalanta', 'latium': 'Lazio', 'napoli': 'Napoli', 'rome': 'Roma', 'internazionale': 'Inter',
  'atletico madrid': 'Atlético Madrid', 'athletic bilbao': 'Athletic Bilbao', 'real betis': 'Real Betis', 'celta vigo': 'Celta Vigo',
  'alaves': 'Alavés', 'espanyol': 'Espanyol', 'leganes': 'Leganés', 'valladolid': 'Valladolid', 'sociedad': 'Real Sociedad', 'real sociedad': 'Real Sociedad'
};

const csv = text => {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); field = ''; if (row.length > 1) rows.push(row); row = []; }
    else if (c !== '\r') field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift().map(h => h.replace(/^\uFEFF/, ''));
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
};

const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

/* The name a supporter would say. EA's `common_name` is sometimes a surname, sometimes an initial. */
function displayName(r) {
  const first = (r.first_name || '').trim(), last = (r.last_name || '').trim(), common = (r.common_name || '').trim();
  const expand = text => {
    const m = /^([A-ZÀ-Ý])\.\s+(.+)$/.exec(text);
    return m && first ? `${first} ${m[2]}` : text;
  };
  if (!common) return `${first} ${last}`.trim();
  if (common.includes(' ')) return expand(common);
  if (first && norm(first) !== norm(common)) return `${first} ${common}`;
  const tail = last.split(/\s+/).filter(t => !/^[A-Z]\.$/.test(t)).pop();
  return tail ? `${common} ${tail}` : common;
}

const ageOf = birthdate => {
  const m = /(\d{2})[-/](\d{2})[-/](\d{4})/.exec(String(birthdate || ''));
  if (!m) return 26;
  const year = Number(m[3]), month = Number(m[2]);
  /* the season is 2026/27 and the game's clock is in December 2026 */
  return Math.max(15, Math.min(45, 2026 - year - (month > 12 ? 1 : 0)));
};

/* ---------------------------------------------------------------------------------------------
   1-99 to the engine's 1-20
   -------------------------------------------------------------------------------------------
   The engine was tuned on a 1-20 scale where a Premier League regular sits around 14 and a
   League Two regular around 8. EA's overall is mapped onto that band, and every sub-attribute is
   read as a deviation from the player's own overall, so a quick winger is quick for his level
   without turning the top of the league into a different sport. */
function ratingsFor(r) {
  const ovr = num(r.overall_rating, 65);
  const level = 6 + (ovr - 60) * 0.42;
  const deviation = (v, fallback) => {
    const value = num(v, NaN);
    if (!Number.isFinite(value)) return level + fallback;
    return level + (value - ovr) * 0.26;
  };
  const avg = (...vals) => {
    const clean = vals.map(v => num(v, NaN)).filter(Number.isFinite);
    return clean.length ? clean.reduce((a, b) => a + b, 0) / clean.length : NaN;
  };
  const gk = /^(GK)$/.test(r.position || '');
  const defence = { CB: 1, LCB: 1, RCB: 1, LB: .8, RB: .8, LWB: .6, RWB: .6, CDM: .6, SW: 1 }[r.position] || 0;
  return {
    aggression: clip(deviation(r.mentality_aggression, 0)),
    composure: clip(deviation(r.mentality_composure, 0)),
    dribbling: clip(deviation(avg(r.skill_dribbling, r.skill_ball_control), 0)),
    freeKicks: clip(deviation(r.skill_fk_accuracy, -1)),
    handling: gk ? clip(deviation(r.goalkeeping_handling, 0)) : clip(level - 8),
    pace: clip(deviation(avg(r.movement_acceleration, r.movement_sprint_speed), 0)),
    passing: clip(deviation(avg(r.attacking_short_passing, r.skill_long_passing), 0)),
    penalties: clip(deviation(r.mentality_penalties, 0)),
    positioning: gk ? clip(deviation(r.goalkeeping_positioning, 0)) : clip(deviation(defence > .5 ? avg(r.def_awareness, r.mentality_positioning) : r.mentality_positioning, 0)),
    reflexes: gk ? clip(deviation(r.goalkeeping_reflexes, 0)) : clip(level - 8),
    shooting: clip(deviation(avg(r.attacking_finishing, r.power_shot_power), 0)),
    stamina: clip(deviation(r.power_stamina, 0)),
    tackling: clip(deviation(avg(r.defending_standing_tackle, r.defending_sliding_tackle), 0)),
    throwPower: clip(deviation(r.power_strength, 0)),
    throwing: gk ? clip(deviation(r.goalkeeping_kicking, 0)) : clip(deviation(avg(r.attacking_short_passing, r.skill_long_passing), -1)),
    workRate: clip(deviation(avg(r.power_stamina, r.mentality_aggression, r.movement_reactions), -1))
  };
}

const roleOf = r => ROLE[r.position] || ROLE[(r.alternate_positions || '').split(/[,\s]+/).filter(Boolean)[0]] || 'CM';

/* The newest snapshot that is complete enough to use: it has to say whether a player is a man or a
   woman (or every club's roster ends up with two teams in it) and it has to carry the goalkeeping
   attributes the engine needs. A newer file that cannot do that is reported, not used. */
function newestCache() {
  if (!fs.existsSync(CACHE)) return null;
  const files = fs.readdirSync(CACHE).filter(f => f.endsWith('.csv')).map(f => {
    const head = fs.readFileSync(path.join(CACHE, f), 'utf8').slice(0, 2000);
    const stamp = (/(\d{4}-\d{2}-\d{2})/.exec(f) || [])[1] || '';
    return { file: path.join(CACHE, f), stamp, gender: /,gender,/.test(head), gk: /goalkeeping_reflexes|gk_reflexes/.test(head) };
  }).sort((a, b) => (b.stamp || '').localeCompare(a.stamp || ''));
  const usable = files.filter(f => f.gender && f.gk);
  const skipped = files.filter(f => !(f.gender && f.gk));
  for (const f of skipped) console.log(`skipped ${path.basename(f.file)}: ${!f.gender ? 'no gender column' : 'no goalkeeping attributes'}`);
  return usable.length ? usable[0].file : null;
}

function load(file) {
  const records = csv(fs.readFileSync(file, 'utf8'));
  const men = records.filter(r => /^men/i.test(r.gender || "Men's Football") && r.overall_rating);
  const snapshot = (/snapshot_date"?:"?(\d{2}-\d{2}-\d{4})/.exec(fs.readFileSync(file, 'utf8').slice(0, 400000)) || [])[1]
    || (/fc27-players-(\d{4}-\d{2}-\d{2})/.exec(path.basename(file)) || [])[1];
  return { records: men, snapshot: snapshot ? snapshot.split('-').reverse().join('-') : null, edition: 'fc27' };
}

/* ---------------------------------------------------------------------------------------------
   fetch
   ------------------------------------------------------------------------------------------- */
async function fetchAll() {
  fs.mkdirSync(CACHE, { recursive: true });
  let saved = 0;
  for (const source of SOURCES) {
    const target = path.join(CACHE, source.file);
    if (fs.existsSync(target) && fs.statSync(target).size > 100000) { console.log(`cached  ${source.file}`); continue; }
    const response = await fetch(source.url, { headers: { 'user-agent': 'touchline-26 data fetch (one request)' } });
    if (!response.ok) { console.error(`failed  ${source.url} (${response.status})`); continue; }
    const body = Buffer.from(await response.arrayBuffer());
    fs.writeFileSync(target, body);
    saved++;
    console.log(`saved   ${source.file} (${(body.length / 1024).toFixed(0)} KiB)`);
  }
  console.log(saved ? `${saved} new snapshot(s) in data/ea-cache` : 'nothing new to fetch');
}

/* ---------------------------------------------------------------------------------------------
   build
   ------------------------------------------------------------------------------------------- */
function atlas() {
  const g = global.window = global;
  require(path.join(ROOT, 'src', 'world-atlas.js'));
  return g.TLWorldAtlas;
}

/* EA club name -> the clubs this world knows. Three passes: the name itself, a written alias for
   the clubs EA renames (Milano FC, Lombardia FC, Spurs), then a careful fuzzy pass inside the
   same country, so "Stade Rennais" finds Rennes without "Real Madrid" finding Real Sociedad. */
function resolver(A) {
const byNorm = new Map();
for (const country of A.countries) for (const member of country.members) byNorm.set(norm(member.name), { country: country.code, name: member.name });
const canonical = name => norm(name).replace(/^(as|ac|ssc|ss|us|sv|vfb|vfl|tsg|osc|rc|ca|cd|sd|ud|rcd|sl|fc|cf|sc|afc|ol|om|ogc|bk|if|sk)/, '').replace(/(fc|cf|sc|ac|afc|calcio|1900|1909|1913|1899)$/, '');
const byCanon = new Map();
for (const country of A.countries) for (const member of country.members) {
  const key = canonical(member.name);
  if (!byCanon.has(key)) byCanon.set(key, []);
  byCanon.get(key).push({ country: country.code, name: member.name });
}
const distance = (a, b) => {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
};
const resolve = (raw, countryHint) => {
  const key = String(raw || '').trim();
  if (!key) return null;
  const direct = byNorm.get(norm(key));
  if (direct) return direct;
  const alias = CLUB_ALIAS[key.toLowerCase()] || CLUB_ALIAS[key.toLowerCase().replace(/\s+(fc|afc|cf|calcio)$/i, '')];
  if (alias) { const hit = byNorm.get(norm(alias)); if (hit) return hit; }
  const canon = canonical(key);
  const exact = byCanon.get(canon);
  if (exact && exact.length === 1) return exact[0];
  if (exact && countryHint) { const same = exact.find(c => c.country === countryHint); if (same) return same; }
  /* fuzzy: at most two edits per ten characters, and never when it is ambiguous */
  let best = null, bestScore = 0, tied = false;
  for (const [candidate, clubs] of byCanon) {
    if (Math.abs(candidate.length - canon.length) > 4 || canon.length < 5) continue;
    const ratio = 1 - distance(canon, candidate) / Math.max(canon.length, candidate.length);
    if (ratio < 0.82) continue;
    const score = ratio + (clubs.some(c => c.country === countryHint) ? 0.1 : 0);
    if (score > bestScore + 1e-9) { best = clubs[0]; bestScore = score; tied = false; }
    else if (Math.abs(score - bestScore) < 1e-9) tied = true;
  }
  return best && !tied ? best : null;
};
  return resolve;
}

/* The leagues whose 2026/27 membership this world can state as fact, with the city each promoted
   club plays in. The city is only needed for clubs the world did not already have. */
const LEAGUE_COUNTRY = {
  'Premier League': 'ENG', 'LALIGA EA SPORTS': 'ESP', 'Serie A Enilive': 'ITA', 'Bundesliga': 'GER',
  "Ligue 1 McDonald's": 'FRA', 'Eredivisie': 'NED', 'Liga Portugal': 'POR', 'Trendyol Süper Lig': 'TUR',
  'Liga BBVA MX': 'MEX', 'Liga do Brasil': 'BRA', 'LPF': 'ARG', 'MLS': 'USA', 'Liga Colombia': 'COL',
  'ROSHN Saudi League': 'SAU', 'PKO Bank Polski Ekstraklasa': 'POL'
};
const DIVISION_COUNTRY = new Set(['ENG', 'ESP', 'ITA', 'GER', 'FRA']);
const CITY = {
  'Hull City': 'Hull', 'Coventry City': 'Coventry', 'Ipswich Town': 'Ipswich',
  'Deportivo La Coruña': 'A Coruña', 'Málaga': 'Málaga', 'Racing Santander': 'Santander',
  'Venezia': 'Venice', 'Frosinone': 'Frosinone', 'Monza': 'Monza',
  'Schalke 04': 'Gelsenkirchen', 'Paderborn': 'Paderborn', 'Elversberg': 'Spiesen-Elversberg',
  'Le Mans': 'Le Mans', 'Troyes': 'Troyes', 'Paris FC': 'Paris',
  'Hull City': 'Hull', 'Coventry City': 'Coventry', 'Ipswich Town': 'Ipswich', 'Ipswich': 'Ipswich',
  'Sheffield United': 'Sheffield', 'Sheffield Wednesday': 'Sheffield', 'Norwich City': 'Norwich',
  'Watford': 'Watford', 'Middlesbrough': 'Middlesbrough', 'Stoke City': 'Stoke-on-Trent',
  'West Bromwich Albion': 'West Bromwich', 'Swansea City': 'Swansea', 'Cardiff City': 'Cardiff',
  'Derby County': 'Derby', 'Preston North End': 'Preston', 'Blackburn Rovers': 'Blackburn',
  'Queens Park Rangers': 'London', 'Millwall': 'London', 'Charlton Athletic': 'London',
  'Portsmouth': 'Portsmouth', 'Southampton': 'Southampton', 'Leicester City': 'Leicester',
  'Bristol City': 'Bristol', 'Oxford United': 'Oxford', 'Wrexham': 'Wrexham', 'Lincoln City': 'Lincoln',
  'Racing Santander': 'Santander', 'Deportivo La Coruña': 'A Coruña', 'Real Zaragoza': 'Zaragoza',
  'Sporting Gijón': 'Gijón', 'Málaga': 'Málaga', 'Granada': 'Granada', 'Almería': 'Almería',
  'Cádiz': 'Cádiz', 'Huesca': 'Huesca', 'Mirandés': 'Miranda de Ebro', 'Eibar': 'Eibar',
  'Castellón': 'Castellón', 'Albacete': 'Albacete', 'Burgos': 'Burgos', 'Córdoba': 'Córdoba',
  'Elche': 'Elche', 'Getafe': 'Getafe'
};

/* Which twenty clubs each country's top division actually has this season, ordered as the source
   lists them. A club the world does not know yet (a promoted side) is added with its city. */
function divisions(records, A, resolve) {
  const byLeague = new Map();
  for (const r of records) {
    const club = String(r.club || '').trim();
    if (!club || !r.league) continue;
    if (!byLeague.has(r.league)) byLeague.set(r.league, new Map());
    byLeague.get(r.league).set(club, (byLeague.get(r.league).get(club) || 0) + 1);
  }
  const countries = {};
  for (const [league, city, code] of Object.entries(LEAGUE_COUNTRY).map(([league, code]) => [league, null, code])) {
    const clubs = byLeague.get(league);
    if (!clubs || clubs.size < 10) continue;
    const country = A.countries.find(c => c.code === code);
    if (!country || !DIVISION_COUNTRY.has(code)) continue;
    /* every club in the country has a town, not just the first club of each town */
    const townOf = new Map(country.places.map(p => [p.id, p.name]));
    const cityOf = new Map(country.members.map(m => [m.name, townOf.get(m.home)]).filter(([, town]) => town));
    const list = [...clubs.entries()].sort((a, b) => b[1] - a[1]).map(([raw]) => {
      const alias = CLUB_ALIAS[raw.toLowerCase()];
      const known = resolve(raw, code);
      const name = alias || (known ? known.name : raw);
      const town = cityOf.get(name) || CITY[name] || name.replace(/\s+(FC|AFC|CF|SC|AC|City|Town|United|Utd|Club)$/i, '').trim();
      return { name, city: town, promoted: !cityOf.has(name) };
    });
    countries[code] = { league, clubs: list };
  }
  return countries;
}

function build() {
  const file = newestCache();
  if (!file) throw new Error('no FC27 snapshot in data/ea-cache - run: node scripts/ea-data.cjs fetch');
  const { records, snapshot, edition } = load(file);
  const A = atlas();

  const resolve = resolver(A);

  const clubs = {}, leagues = {}, unmatched = new Map(), playersByClub = new Map();
  /* A club in a league we can name a country for belongs to that country even if this world has
     never had it - a promoted side is a real club with a real squad, not an unknown. */
  const clubOf = r => {
    const known = resolve(r.club, LEAGUE_COUNTRY[r.league]);
    if (known) return known;
    const code = LEAGUE_COUNTRY[r.league];
    if (!code) return null;
    const raw = String(r.club || '').trim();
    return raw ? { country: code, name: CLUB_ALIAS[raw.toLowerCase()] || raw } : null;
  };
  for (const r of records) {
    const club = clubOf(r);
    if (!club) {
      const name = String(r.club || '').trim();
      if (name) unmatched.set(name, (unmatched.get(name) || 0) + 1);
      continue;
    }
    const role = roleOf(r);
    const attrs = ratingsFor(r);
    const entry = [displayName(r), role, ageOf(r.birthdate), num(r.overall_rating, 65), num(r.potential_rating || r.potential, num(r.overall_rating, 65)), ...KEYS.map(k => attrs[k])];
    const key = `${club.country}:${club.name}`;
    if (!clubs[key]) { clubs[key] = { league: String(r.league || ''), players: [] }; playersByClub.set(key, new Set()); }
    /* one row per man: a database can list the same player twice (a loan, a duplicate snapshot) */
    const signature = norm(entry[0]);
    if (playersByClub.get(key).has(signature)) continue;
    playersByClub.get(key).add(signature);
    clubs[key].players.push(entry);
    if (r.league) {
      leagues[club.country] = leagues[club.country] || {};
      leagues[club.country][r.league] = leagues[club.country][r.league] || [];
      if (!leagues[club.country][r.league].includes(club.name)) leagues[club.country][r.league].push(club.name);
    }
  }

  /* A club's own overall, the way the game publishes it: the mean of the eleven best by rating. */
  for (const club of Object.values(clubs)) {
    const ratings = club.players.map(p => p[3]).sort((a, b) => b - a).slice(0, 11);
    club.ovr = ratings.length ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length) : 0;
    club.players.sort((a, b) => b[3] - a[3]);
  }

  const version = `fc27-${snapshot || '2026-09-12'}`;
  const out = { version, edition, snapshot: snapshot || '2026-09-12', source: SOURCES.map(s => s.id), keys: KEYS, clubs, leagues };
  const target = path.join(ROOT, 'src', 'ea-players.json');
  fs.writeFileSync(target, JSON.stringify(out));

  const playerCount = Object.values(clubs).reduce((n, c) => n + c.players.length, 0);
  const manifest = {
    dataVersion: version,
    season: '2026/27',
    snapshot: out.snapshot,
    fetchedAt: new Date().toISOString().slice(0, 10),
    sources: [{
      id: 'EA Sports FC 27 player database',
      via: 'github.com/mattabelhom/fc-27-players-dataset, github.com/LakshmiKanth11/EA_FC_ANALYSIS',
      licence: 'public data, read-only mirror of the published game database',
      url: SOURCES[0].url
    }],
    counts: { clubs: Object.keys(clubs).length, players: playerCount, leagues: Object.keys(leagues).length },
    files: {},
    note: 'A career pins the dataVersion it was created with and never adopts a newer one; only a new career reads this file.'
  };
  for (const name of ['ea-players.json', 'world-players.json', 'club-strength.json']) {
    const p = path.join(ROOT, 'src', name);
    if (fs.existsSync(p)) manifest.files[name] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 16);
  }
  fs.writeFileSync(path.join(ROOT, 'src', 'world-version.json'), JSON.stringify(manifest, null, 2));

  /* The divisions the 2026/27 season is actually playing: promotion and relegation applied. */
  const table = divisions(records, A, resolve);
  fs.writeFileSync(path.join(ROOT, 'src', 'world-divisions.json'), JSON.stringify({ version, season: '2026/27', source: 'EA Sports FC 27 league membership', countries: table }, null, 1));
  const moved = [];
  for (const [code, entry] of Object.entries(table)) {
    const before = new Set((A.countries.find(c => c.code === code)?.members || []).map(m => m.name));
    const now = new Set(entry.clubs.map(c => c.name));
    const promoted = [...now].filter(n => !before.has(n)), relegated = [...before].filter(n => !now.has(n));
    if (promoted.length || relegated.length) moved.push(`${code}: in ${promoted.join(', ') || '—'} | out ${relegated.join(', ') || '—'}`);
  }
  if (moved.length) console.log(`divisions moved:\n  ${moved.join('\n  ')}`);

  const size = fs.statSync(target).size;
  console.log(`${version}: ${playerCount} players at ${Object.keys(clubs).length} clubs (${(size / 1024).toFixed(0)} KiB)`);
  console.log(`wrote src/ea-players.json and src/world-version.json`);
  if (unmatched.size) console.log(`EA clubs this world does not have: ${[...unmatched.keys()].slice(0, 12).join(', ')}${unmatched.size > 12 ? ' …' : ''}`);
}

function report() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'ea-players.json'), 'utf8'));
  const squad = key => (data.clubs[key] || { players: [] }).players;
  const label = p => `${p[0]} ${p[3]}`;
  for (const key of Object.keys(data.clubs).filter(k => /(Arsenal|Chelsea|Real Madrid|Burnley|Manchester City)$/.test(k))) {
    const s = squad(key);
    console.log(`${key.padEnd(22)} ovr ${String(data.clubs[key].ovr).padStart(2)}  ${s.slice(0, 6).map(label).join(', ')} …`);
  }
  const cuca = Object.entries(data.clubs).flatMap(([k, c]) => c.players.filter(p => /Cucurella/i.test(p[0])).map(p => `${p[0]} — ${k} (${p[3]})`));
  console.log(`\nCucurella: ${cuca.join('; ') || 'not found'}`);
  const A = atlas();
  for (const country of A.countries) {
    const top = Object.entries(data.leagues[country.code] || {}).find(([name]) => /premier|la liga|laliga|serie a|bundesliga|ligue 1/i.test(name));
    if (!top) continue;
    const now = new Set(top[1]), before = new Set(country.members.map(m => m.name));
    const promoted = [...now].filter(c => !before.has(c)), relegated = [...before].filter(c => !now.has(c));
    if (promoted.length || relegated.length) console.log(`${country.code} ${top[0]}: in ${promoted.join(', ') || '—'} | out ${relegated.join(', ') || '—'}`);
  }
}

const command = process.argv[2] || 'build';
if (command === 'fetch') fetchAll();
else if (command === 'build') build();
else if (command === 'report') report();
else console.log('usage: node scripts/ea-data.cjs fetch|build|report');
