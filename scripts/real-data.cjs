#!/usr/bin/env node
/* Real football, from the open public-domain data at github.com/openfootball.
 *
 *   node scripts/real-data.cjs fetch    pull the season files into data/real-cache (gitignored)
 *   node scripts/real-data.cjs tables   write src/real-tables.json (what the game ships)
 *
 * The source is football.txt: one line per fixture, "Home  2-1 (1-0)  Away". Nothing here is
 * invented: a table is the arithmetic of real results, so a club's real finish can be read back
 * and checked against what everyone remembers.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, 'data', 'real-cache');
const OUT = path.join(ROOT, 'src', 'real-tables.json');

/* The leagues the game plays in, and the openfootball repo path each one lives at.
   A league is only here once its season file exists for the season, which is checked on fetch. */
const LEAGUES = [
  /* Season files come in two forms: the fixtures file and, once a season is over, a "-full" file
     carrying every result. The full file wins when it exists, so a finished season builds a
     finished table on the same date everyone else has one. */
  { id: 'eng', name: 'English Premier League', repo: 'openfootball/england', files: n => [`${n}/1-premierleague-full.txt`, `${n}/1-premierleague.txt`], seasons: [2000, 2028] },
  { id: 'esp', name: 'Spanish La Liga', repo: 'openfootball/espana', files: n => [`${n}/1-liga-full.txt`, `${n}/1-liga.txt`], seasons: [2000, 2028] },
  { id: 'ita', name: 'Italian Serie A', repo: 'openfootball/italy', files: n => [`${n}/1-seriea-full.txt`, `${n}/1-seriea.txt`], seasons: [2000, 2028] },
  { id: 'ger', name: 'German Bundesliga', repo: 'openfootball/deutschland', files: n => [`${n}/1-bundesliga-full.txt`, `${n}/1-bundesliga.txt`], seasons: [2000, 2028] },
  { id: 'fra', name: 'French Ligue 1', repo: 'openfootball/europe', files: n => [`france/${n}_fr1-full.txt`, `france/${n}_fr1.txt`], seasons: [2014, 2028] }
];

/* Real squads, published for a single season (2023/24) in four leagues: shirt number, name,
   nationality, position, year of birth, and the club each player came from. */
const SQUAD_SEASON = '2023-24';
const SQUAD_LEAGUES = [
  { id: 'eng', repo: 'openfootball/england', home: 'ENG' },
  { id: 'esp', repo: 'openfootball/espana', home: 'ESP' },
  { id: 'ita', repo: 'openfootball/italy', home: 'ITA' },
  { id: 'ger', repo: 'openfootball/deutschland', home: 'GER' }
];
const SQUAD_OUT = path.join(ROOT, 'src', 'real-squads.json');
const ROSTER_CACHE = path.join(CACHE, 'squads-2023-24.json');
const NAME_CACHE = path.join(CACHE, 'names');
const INDEX_CACHE = path.join(CACHE, 'name-index.json');

/* The twenty nations the game plays in, and where openfootball publishes a pool of real names for
   each: the players' own country, their positions and their years of birth. */
const NAME_NATIONS = [
  ['ENG', 'europe/england'], ['ESP', 'europe/spain'], ['ITA', 'europe/italy'], ['GER', 'europe/germany'],
  ['FRA', 'europe/france'], ['NED', 'europe/netherlands'], ['POR', 'europe/portugal'], ['TUR', 'europe/turkey'],
  ['POL', 'europe/poland'], ['BRA', 'south-america/brazil'], ['ARG', 'south-america/argentina'],
  ['COL', 'south-america/colombia'], ['USA', 'north-america/united-states'], ['MEX', 'north-america/mexico'],
  ['JPN', 'asia/japan'], ['SAU', 'middle-east/saudi-arabia'], ['GHA', 'africa/ghana'], ['NGA', 'africa/nigeria'],
  ['EGY', 'africa/egypt'], ['KEN', 'africa/kenya']
];

const seasonName = start => `${start}-${String((start + 1) % 100).padStart(2, '0')}`;

function gh(args) {
  return execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function fetchAll() {
  fs.mkdirSync(CACHE, { recursive: true });
  let got = 0, missed = 0;
  for (const lg of LEAGUES) {
    for (let y = lg.seasons[0]; y < lg.seasons[1]; y++) {
      const season = seasonName(y);
      const dest = path.join(CACHE, lg.id, season + '.txt');
      if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) continue;
      let body = null;
      for (const rel of lg.files(season)) {
        try { body = gh(['api', `repos/${lg.repo}/contents/${rel}`, '--jq', '.content']); break; }
        catch { /* the full file is not always published; the fixtures file is the fallback */ }
      }
      if (!body) { missed++; continue; }
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, Buffer.from(body.trim(), 'base64'));
      got++;
    }
  }
  console.log(`fetched ${got} season files, ${missed} not published, into ${path.relative(ROOT, CACHE)}`);
}

/* Club names arrive with their legal suffixes and a few historic spellings. The game's own name
   is the key, so one alias table turns a result line into a club the rest of the game knows. */
const ALIAS = {
  'AFC Bournemouth': 'Bournemouth', 'Bournemouth AFC': 'Bournemouth',
  'Arsenal FC': 'Arsenal', 'Aston Villa FC': 'Aston Villa', 'Barnsley FC': 'Barnsley',
  'Birmingham City FC': 'Birmingham City', 'Blackburn Rovers FC': 'Blackburn Rovers',
  'Blackpool FC': 'Blackpool', 'Bolton Wanderers FC': 'Bolton Wanderers',
  'Bradford City AFC': 'Bradford City', 'Brighton & Hove Albion FC': 'Brighton & Hove Albion',
  'Bristol City FC': 'Bristol City', 'Burnley FC': 'Burnley', 'Cardiff City FC': 'Cardiff City',
  'Charlton Athletic FC': 'Charlton Athletic', 'Chelsea FC': 'Chelsea',
  'Coventry City FC': 'Coventry City', 'Crystal Palace FC': 'Crystal Palace',
  'Derby County FC': 'Derby County', 'Everton FC': 'Everton', 'Fulham FC': 'Fulham',
  'Huddersfield Town AFC': 'Huddersfield Town', 'Hull City AFC': 'Hull City',
  'Ipswich Town FC': 'Ipswich Town', 'Leeds United FC': 'Leeds United',
  'Leicester City FC': 'Leicester City', 'Liverpool FC': 'Liverpool',
  'Manchester City FC': 'Manchester City', 'Manchester United FC': 'Manchester United',
  'Middlesbrough FC': 'Middlesbrough', 'Newcastle United FC': 'Newcastle United',
  'Norwich City FC': 'Norwich City', 'Nottingham Forest FC': 'Nottingham Forest',
  'Portsmouth FC': 'Portsmouth', 'Queens Park Rangers FC': 'Queens Park Rangers',
  'Reading FC': 'Reading', 'Sheffield United FC': 'Sheffield United',
  'Sheffield Wednesday FC': 'Sheffield Wednesday', 'Southampton FC': 'Southampton',
  'Stoke City FC': 'Stoke City', 'Sunderland AFC': 'Sunderland', 'Swansea City AFC': 'Swansea City',
  'Swindon Town FC': 'Swindon Town', 'Tottenham Hotspur FC': 'Tottenham Hotspur',
  'Watford FC': 'Watford', 'West Bromwich Albion FC': 'West Bromwich Albion',
  'West Ham United FC': 'West Ham United', 'Wigan Athletic FC': 'Wigan Athletic',
  'Wimbledon FC': 'Wimbledon', 'Wolverhampton Wanderers FC': 'Wolverhampton Wanderers',
  'Real Madrid CF': 'Real Madrid', 'FC Barcelona': 'Barcelona', 'Club Atlético de Madrid': 'Atlético Madrid',
  'Atlético de Madrid': 'Atlético Madrid', 'Sevilla FC': 'Sevilla', 'Valencia CF': 'Valencia',
  'Villarreal CF': 'Villarreal', 'Real Sociedad': 'Real Sociedad', 'Athletic Club': 'Athletic Bilbao',
  'Celta de Vigo': 'Celta Vigo', 'Real Betis': 'Real Betis', 'RCD Espanyol': 'Espanyol',
  'Rayo Vallecano': 'Rayo Vallecano', 'Málaga CF': 'Málaga', 'Deportivo La Coruña': 'Deportivo La Coruña',
  'Juventus FC': 'Juventus', 'AC Milan': 'AC Milan', 'FC Internazionale Milano': 'Inter',
  'Internazionale': 'Inter', 'SSC Napoli': 'Napoli', 'AS Roma': 'Roma', 'SS Lazio': 'Lazio',
  'ACF Fiorentina': 'Fiorentina', 'Atalanta BC': 'Atalanta', 'Torino FC': 'Torino',
  'Bologna FC 1909': 'Bologna', 'Udinese Calcio': 'Udinese', 'US Sassuolo Calcio': 'Sassuolo',
  'Hellas Verona FC': 'Hellas Verona', 'Cagliari Calcio': 'Cagliari', 'US Lecce': 'Lecce',
  'FC Bayern München': 'Bayern Munich', 'Bayern München': 'Bayern Munich',
  'Borussia Dortmund': 'Borussia Dortmund', 'RB Leipzig': 'RB Leipzig',
  'Bayer 04 Leverkusen': 'Bayer Leverkusen', 'FC Schalke 04': 'Schalke 04',
  'Eintracht Frankfurt': 'Eintracht Frankfurt', 'VfB Stuttgart': 'VfB Stuttgart',
  'SV Werder Bremen': 'Werder Bremen', 'Borussia Mönchengladbach': 'Borussia Mönchengladbach',
  'VfL Wolfsburg': 'VfL Wolfsburg', 'TSG 1899 Hoffenheim': 'Hoffenheim', '1. FC Köln': 'FC Köln',
  'Paris Saint-Germain FC': 'Paris Saint-Germain', 'Paris Saint-Germain': 'Paris Saint-Germain',
  'Olympique de Marseille': 'Marseille', 'Olympique Lyonnais': 'Lyon', 'AS Monaco FC': 'Monaco',
  'AS Monaco': 'Monaco', 'LOSC Lille': 'Lille', 'Lille OSC': 'Lille', 'Stade Rennais FC': 'Rennes',
  'OGC Nice': 'Nice', 'AS Saint-Étienne': 'Saint-Étienne', 'FC Girondins de Bordeaux': 'Bordeaux',
  'Lazio Roma': 'Lazio', 'Sassuolo Calcio': 'Sassuolo', 'Genoa CFC': 'Genoa', 'US Palermo': 'Palermo',
  'Delfino Pescara': 'Pescara', 'FC Crotone': 'Crotone', 'AC Chievo Verona': 'Chievo', 'Chievo Verona': 'Chievo',
  'Sampdoria UC': 'Sampdoria', 'UC Sampdoria': 'Sampdoria',
  'Athletic Club Bilbao': 'Athletic Bilbao', 'Real Sociedad de Fútbol': 'Real Sociedad',
  'Real Club Celta de Vigo': 'Celta Vigo', 'RC Celta': 'Celta Vigo', 'RCD Espanyol de Barcelona': 'Espanyol',
  'RCD Mallorca': 'Mallorca', 'Real Betis Balompié': 'Real Betis', 'Málaga CF': 'Málaga',
  'Granada CF': 'Granada', 'Cádiz CF': 'Cádiz', 'Elche CF': 'Elche', 'CA Osasuna': 'Osasuna',
  'SD Huesca': 'Huesca', 'Girona FC': 'Girona', 'UD Almería': 'Almería', 'CD Leganés': 'Leganés',
  'Deportivo Alavés': 'Alavés', 'Rayo Vallecano de Madrid': 'Rayo Vallecano', 'UD Las Palmas': 'Las Palmas',
  'Real Club Deportivo de La Coruña': 'Deportivo La Coruña', 'Real Sporting de Gijón': 'Sporting Gijón',
  'Real Valladolid CF': 'Real Valladolid', 'Getafe CF': 'Getafe', 'Real Zaragoza': 'Real Zaragoza',
  'FC Bayern Munich': 'Bayern Munich', 'Borussia VfL Mönchengladbach': 'Borussia Mönchengladbach',
  '1. FC Union Berlin': 'Union Berlin', 'Verein für Bewegungsspiele Stuttgart': 'VfB Stuttgart',
  'SC Freiburg': 'Freiburg', '1. FSV Mainz 05': 'Mainz 05', 'FC Augsburg': 'Augsburg',
  'Hertha BSC': 'Hertha Berlin', '1. FC Nürnberg': 'Nürnberg', 'Fortuna Düsseldorf': 'Fortuna Düsseldorf',
  '1. FC Heidenheim': 'Heidenheim', 'SV Darmstadt 98': 'Darmstadt 98', 'SpVgg Greuther Fürth': 'Greuther Fürth',
  'Stade Rennais FC 1901': 'Rennes', 'Stade Brestois 29': 'Brest', 'Montpellier HSC': 'Montpellier',
  'RC Strasbourg Alsace': 'Strasbourg', 'FC Lorient': 'Lorient', 'FC Metz': 'Metz', 'Toulouse FC': 'Toulouse',
  'Angers SCO': 'Angers', 'En Avant Guingamp': 'Guingamp', 'AS Nancy Lorraine': 'Nancy', 'ESTAC Troyes': 'Troyes',
  'Amiens SC': 'Amiens', 'Dijon FCO': 'Dijon', 'Nîmes Olympique': 'Nîmes',
  /* the "-full" season files spell a few clubs the way a scoreboard does */
  "Borussia M'gladbach": 'Borussia Mönchengladbach', 'Hamburger': 'Hamburger SV', 'Hamburger SV': 'Hamburger SV',
  'Wolfsburg': 'VfL Wolfsburg', 'VfL Wolfsburg': 'VfL Wolfsburg', 'Freiburg': 'SC Freiburg', 'SC Freiburg': 'SC Freiburg',
  'Mainz': 'Mainz 05', 'Mainz 05': 'Mainz 05', 'Köln': 'FC Köln', 'FC Köln': 'FC Köln',
  'Real Madrid C.F.': 'Real Madrid', 'Athletic Bilbao': 'Athletic Club', 'Athletic Club': 'Athletic Club',
  'Olympique Marseille': 'Marseille', 'Stade Brestois': 'Brest', 'Paris': 'Paris FC', 'Paris FC': 'Paris FC', 'FC Nantes': 'Nantes', 'Nantes': 'Nantes',
  'Internazionale Milano': 'Inter', 'Hellas Verona FC': 'Hellas Verona', 'Paris Saint-Germain FC': 'Paris Saint-Germain'
};

const clean = raw => {
  const name = raw.trim().replace(/\s+/g, ' ');
  return ALIAS[name] || name.replace(/\s+(FC|AFC|CF|BC|SC|AC|SSC|SS|US|SV|VfB|VfL|TSG|OSC|RCD|RC|CD|SD|UD)$/i, '').trim();
};

/* One season file: walk it, keep every "Home  2-1 (1-0)  Away" line, and ignore the rest. */
/* Two layouts are in the wild, and both are just a fixture line:
     England/Spain 2023/24   Chelsea FC          4-2 (1-0)  West Ham United
     Spain/Italy/Germany/France   Hellas Verona   v AC Milan   2-1 (1-1)
   Either way the score is real; only its side of the names moves. */
function parseSeason(text) {
  const matches = [];
  for (const line of text.split(/\r?\n/)) {
    /* Annotations such as [awarded] describe the fixture, not the football: the score beside
       them is still the score that counts, so the notes are dropped before the names are read. */
    const time = line.replace(/\[[^\]]*\]/g, ' ').match(/^\s+(?:\d{1,2}:\d{2}\s+)?(.*)$/);
    if (!time) continue;
    const rest = time[1];
    const beaded = rest.match(/^(.+?)\s{2,}(\d{1,2})\s*-\s*(\d{1,2})\s*(?:\(\d{1,2}\s*-\s*\d{1,2}\))?\s{2,}(.+?)\s*$/);
    /* The rich "-full" files write "Liverpool v Bournemouth  4-2 (1-0)": one space around the v,
       two before the score. The older files pad every column instead. */
    const versed = rest.match(/^(.+?)\s+v\s+(.+?)\s{2,}(\d{1,2})\s*-\s*(\d{1,2})\s*(?:\(\d{1,2}\s*-\s*\d{1,2}\))?\s*$/);
    /* Both layouts are tried, because a line can satisfy either shape and only one of them
       reads two real club names: "0-3 (0-0)" ends a line, it never starts a name. */
    const readable = name => /[A-Za-zÀ-ÿ]{3}/.test(name || '');
    const candidates = [
      versed ? [versed[1], versed[3], versed[4], versed[2]] : null,
      beaded ? [beaded[1], beaded[2], beaded[3], beaded[4]] : null
    ].filter(Boolean);
    for (const m of candidates) {
      const home = clean(m[0]), away = clean(m[3]);
      if (!readable(home) || !readable(away) || home === away) continue;
      matches.push([home, away, Number(m[1]), Number(m[2])]);
      break;
    }
  }
  return matches;
}

function table(matches) {
  const rows = new Map();
  const row = club => {
    if (!rows.has(club)) rows.set(club, { club, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
    return rows.get(club);
  };
  for (const [home, away, hg, ag] of matches) {
    for (const [club, gf, ga] of [[home, hg, ag], [away, ag, hg]]) {
      const r = row(club);
      r.p++; r.gf += gf; r.ga += ga;
      if (gf > ga) { r.w++; r.pts += 3; } else if (gf === ga) { r.d++; r.pts += 1; } else r.l++;
    }
  }
  return [...rows.values()].sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.club.localeCompare(b.club))
    .map((r, i) => ({ pos: i + 1, club: r.club, p: r.p, w: r.w, d: r.d, l: r.l, gf: r.gf, ga: r.ga, gd: r.gf - r.ga, pts: r.pts }));
}

function build() {
  const out = { source: 'openfootball (public domain), football.txt season results', built: new Date().toISOString().slice(0, 10), leagues: {} };
  for (const lg of LEAGUES) {
    const seasons = {};
    for (let y = lg.seasons[0]; y < lg.seasons[1]; y++) {
      const season = seasonName(y), file = path.join(CACHE, lg.id, season + '.txt');
      if (!fs.existsSync(file)) continue;
      const matches = parseSeason(fs.readFileSync(file, 'utf8'));
      if (matches.length < 100) continue;
      seasons[season] = { matches: matches.length, table: table(matches) };
    }
    if (Object.keys(seasons).length) out.leagues[lg.id] = { name: lg.name, seasons };
    console.log(`${lg.id}: ${Object.keys(seasons).length} seasons, ${Object.values(seasons).reduce((n, s) => n + s.matches, 0)} matches`);
  }
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(`wrote ${path.relative(ROOT, OUT)} (${(fs.statSync(OUT).size / 1024).toFixed(1)} KiB)`);
}

/* A squad file: " 13,  Marcus Bettinelli,   GK,  b. 1992,  Fulham". The name is real, the
   positions are the club's own, and the nation is either printed or the league's own. */
function parseSquad(text, home) {
  const players = [];
  let club = '';
  for (const line of text.split(/\r?\n/)) {
    const head = line.match(/^=\s+(.+?)\s+-\s+/);
    if (head && !club) { club = clean(head[1]); continue; }
    const m = line.match(/^\s*(?:(\d{1,2})\s*,\s*)?(.+?)\s*,\s*(GK|DF|MF|FW)\s*,\s*b\.\s*(\d{4})\s*(?:,\s*(.*))?$/);
    if (!m) continue;
    const raw = m[2].trim();
    const nat = raw.match(/\(([A-Z]{3})\)\s*$/);
    const name = nat ? raw.replace(/\s*\([A-Z]{3}\)\s*$/, '').trim() : raw;
    if (!name || name.length < 3) continue;
    players.push({ no: m[1] ? Number(m[1]) : null, name, nation: nat ? nat[1] : home, pos: m[3], born: Number(m[4]), from: (m[5] || '').trim() || null });
  }
  return { club, players };
}

function buildSquads() {
  const out = { source: 'openfootball (public domain) squads, football.txt format', season: SQUAD_SEASON, built: new Date().toISOString().slice(0, 10), leagues: {} };
  for (const lg of SQUAD_LEAGUES) {
    let files;
    try { files = JSON.parse(gh(['api', `repos/${lg.repo}/contents/${SQUAD_SEASON}/squads`, '--jq', 'map(select(.name|endswith(".txt")))|map(.name)'])); }
    catch (err) { console.log(`${lg.id}: no squads published`); continue; }
    const clubs = {};
    for (const file of files) {
      const text = Buffer.from(gh(['api', `repos/${lg.repo}/contents/${SQUAD_SEASON}/squads/${file}`, '--jq', '.content']).trim(), 'base64').toString('utf8');
      const { club, players } = parseSquad(text, lg.home);
      if (!club || players.length < 11) continue;
      clubs[club] = players.sort((a, b) => a.pos.localeCompare(b.pos) || a.name.localeCompare(b.name));
    }
    out.leagues[lg.id] = { clubs };
    const n = Object.values(clubs).reduce((t, p) => t + p.length, 0);
    console.log(`${lg.id}: ${Object.keys(clubs).length} real squads, ${n} players`);
  }
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(ROSTER_CACHE, JSON.stringify(out));
  console.log(`wrote ${path.relative(ROOT, ROSTER_CACHE)} (${(fs.statSync(ROSTER_CACHE).size / 1024).toFixed(1)} KiB)`);
}

/* ---------------------------------------------------------------------------------------------
   The "-full" season files carry the real starting line-up of every match, so the newest complete
   season is also the newest real squad list: who actually played, how often, where. That is a far
   better record of a club than a pre-season roster published a year earlier.
   ------------------------------------------------------------------------------------------- */
const PARTICLES = new Set(['van', 'von', 'de', 'del', 'della', 'der', 'di', 'da', 'dos', 'das', 'le', 'la', 'al', 'bin', 'ben', 'san', 'st']);
const properName = raw => raw.trim().split(/\s+/).map((tok, i) => {
  const bare = tok.replace(/[^\p{L}\-'.]/gu, '');
  if (!bare) return tok;
  const lower = bare.toLocaleLowerCase();
  if (PARTICLES.has(lower) && i > 0) return tok.replace(bare, lower);
  return tok.replace(bare, lower.replace(/(^|[-'])(\p{L})/gu, (m, sep, ch) => sep + ch.toLocaleUpperCase()));
}).join(' ');

/* Split a line-up block into the groups its dashes describe: keeper, defence, midfield, attack. */
function lineupGroups(text) {
  /* The lines of a formation are separated by " - "; a hyphen inside a surname (Lewis-Skelly,
     Ait-Nouri) is part of the name and must survive. */
  const groups = [];
  let depth = 0, current = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (depth === 0 && ch === '-' && /\s/.test(text[i - 1] || '') && /\s/.test(text[i + 1] || '')) {
      groups.push(current); current = ''; i++; continue;
    }
    current += ch;
  }
  groups.push(current);
  return groups.map(g => g.split(/,(?![^()]*\))/).map(x => x.trim()).filter(Boolean));
}

const barePlayer = raw => {
  let text = String(raw);
  /* substitutions and notes: (60' Andy ROBERTSON), [c], (77' Kevin DIKS) - and nested brackets,
     which is why this runs until nothing bracketed is left */
  for (let i = 0; i < 4; i++) text = text.replace(/\([^()]*\)/g, ' ').replace(/\[[^\[\]]*\]/g, ' ');
  return text.replace(/[()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
};

function parseLineups(text) {
  const lines = text.split(/\r?\n/);
  const squads = new Map();            // club -> name -> { name, pos, starts, apps }
  /* A place in the line-up is a vote for a position, and the vote is counted over a season:
     a player who starts at right back thirty times is a defender however one match was written. */
  const note = (club, name, pos, start, depth) => {
    if (!name || name.length < 3 || /^(Yellow|Red|Refs|Att|Notes?)\b/i.test(name)) return;
    if (/[()\[\]\d]/.test(name)) return;   // a stray bracket or a minute is not a name
    if (!squads.has(club)) squads.set(club, new Map());
    const squad = squads.get(club);
    const key = name.toLocaleLowerCase();
    if (!squad.has(key)) squad.set(key, { name, pos: pos || 'MF', starts: 0, apps: 0, depth: 0, depthN: 0, goals: 0, votes: { GK: 0, DF: 0, MF: 0, FW: 0 } });
    const rec = squad.get(key);
    rec.apps += 1;
    if (start) rec.starts += 1;
    if (pos) rec.votes[pos] += start ? 2 : 1;
    if (typeof depth === 'number') { rec.depth += depth; rec.depthN += 1; }
    return rec;
  };
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i].match(/^(\p{Lu}[^:]{2,40}):\s+(.+)$/u);
    if (!head || /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/.test(lines[i])) continue;
    const club = clean(head[1]);
    let body = head[2];
    /* the block runs on until a blank line or a label such as "Yellow:" */
    for (let j = i + 1; j < lines.length; j++) {
      const next = lines[j];
      if (!next.trim()) break;
      if (/^\s*(Yellow|Red|Refs|Note|Att)\b/i.test(next) || /^[A-Z][^:]{2,40}:\s/.test(next)) break;
      if (!/^\s+\S/.test(next)) break;
      body += ' ' + next.trim();
      i = j;
    }
    const groups = lineupGroups(body);
    const flat = groups.flat();
    if (flat.length < 11) continue;
    note(club, properName(barePlayer(flat[0])), 'GK', true);
    /* Outfield lines are written keeper - defence - midfield - attack; when a line-up is written
       as one long list instead, the order inside it still runs from the back to the front. */
    /* How far forward a man is in the list is the best single signal there is: the line-ups are
       written from the back to the front, whatever shape the manager picked that day. */
    const outfield = groups.slice(1);
    const total = outfield.reduce((n, g) => n + g.length, 0);
    outfield.forEach((group, gi) => {
      const before = outfield.slice(0, gi).reduce((n, g) => n + g.length, 0);
      group.forEach((entry, index) => {
        const share = (before + index) / Math.max(1, total);
        const pos = share < 0.4 ? 'DF' : share < 0.65 ? 'MF' : 'FW';
        note(club, properName(barePlayer(entry)), pos, true, share);
        /* everyone named in brackets came on as a substitute: they played, they did not start */
        for (const sub of (entry.match(/\([^)]*\)/g) || [])) {
          const who = properName(barePlayer(sub));
          if (who && who.length > 3 && !/^\d/.test(who)) note(club, who, pos, false, share);
        }
      });
    });
  }
  return squads;
}

/* The scorers are written under every score, so a season's goals per player fall out of the same
   files. A forward who scored thirty is a centre-forward; one who scored four is a winger. */
function addGoals(text, squads) {
  const goals = new Map();
  for (const line of text.split(/\r?\n/)) {
    if (!/^\s{2,}\(/.test(line) && !/^\s{2,}[\p{Lu}]/u.test(line)) continue;
    /* a booking is not a goal: "Yellow: Milos KERKEZ 43'" has the same shape as a scorer line */
    if (/\b(Yellow|Red|Refs|Att|Notes?)\b\s*:/i.test(line)) continue;
    for (const m of line.matchAll(/([\p{Lu}][\p{L}'\-.]+(?:\s+[\p{Lu}][\p{L}'\-.]+)*)\s+(\d{1,3}(?:\+\d{1,3})?)'/gu)) {
      const who = properName(m[1]);
      if (who.length < 4) continue;
      goals.set(who, (goals.get(who) || 0) + 1);
    }
  }
  for (const squad of squads.values()) for (const rec of squad.values()) rec.goals = goals.get(rec.name) || 0;
}

/* The newest season whose files carry line-ups: openfootball publishes a "-full" file once a
   season is over, so this reads 2025/26 today and will read 2026/27 the day it is published. */
function newestLineupSeason() {
  const seasons = new Set();
  for (const lg of LEAGUES) {
    const dir = path.join(CACHE, lg.id);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) if (f.endsWith('.txt')) seasons.add(Number(f.slice(0, 4)));
  }
  const sorted = [...seasons].sort((a, b) => b - a);
  for (const start of sorted) {
    const season = seasonName(start), file = path.join(CACHE, 'eng', season + '.txt');
    if (!fs.existsSync(file)) continue;
    if (parseLineups(fs.readFileSync(file, 'utf8')).size >= 15) return season;
  }
  return '2025-26';
}

function buildLineups() {
  const season = newestLineupSeason();
  const out = { source: 'openfootball (public domain) match line-ups, football.txt "-full" season files', season, built: new Date().toISOString().slice(0, 10), leagues: {} };
  console.log(`line-ups: ${season}`);
  for (const lg of LEAGUES) {
    const file = path.join(CACHE, lg.id, season + '.txt');
    if (!fs.existsSync(file)) { console.log(`${lg.id}: no ${season} line-ups published`); continue; }
    const text = fs.readFileSync(file, 'utf8');
    const squads = parseLineups(text);
    addGoals(text, squads);
    const clubs = {};
    for (const [club, squad] of squads) {
      const index = fs.existsSync(INDEX_CACHE) ? JSON.parse(fs.readFileSync(INDEX_CACHE, 'utf8')) : {};
      const list = [...squad.values()].filter(p => p.apps >= 1).map(p => {
        const [voted, votes] = Object.entries(p.votes).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
        const key = nameKey(p.name), parts = key.split(' ');
        const known = index[key] || (parts.length > 1 ? index[parts[0][0] + ' ' + parts[parts.length - 1]] : null) || {};
        return {
          name: p.name, pos: known.pos || (votes ? voted : 'MF'), born: known.born || null,
          starts: p.starts, apps: p.apps, goals: p.goals || 0,
          depth: p.depthN ? Number((p.depth / p.depthN).toFixed(2)) : 0.5
        };
      }).sort((a, b) => b.starts - a.starts || b.apps - a.apps || a.name.localeCompare(b.name));
      if (list.length < 11) continue;
      clubs[club] = list;
    }
    out.leagues[lg.id] = { clubs };
    const players = Object.values(clubs).reduce((n, s) => n + s.length, 0);
    console.log(`${lg.id}: ${Object.keys(clubs).length} clubs, ${players} players from the 2025/26 line-ups`);
  }
  fs.writeFileSync(SQUAD_OUT, JSON.stringify(out));
  console.log(`wrote ${path.relative(ROOT, SQUAD_OUT)} (${(fs.statSync(SQUAD_OUT).size / 1024).toFixed(1)} KiB)`);
}

/* ---------------------------------------------------------------------------------------------
   Real names by country. openfootball publishes a pool per nation: a name, a position and a year
   of birth, no club. Every player in a club the world has no roster for is drawn from this pool,
   so the person is real even where the club tie is the game's.
   ------------------------------------------------------------------------------------------- */
const nameKey = n => String(n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
const POS = { G: 'GK', D: 'DF', M: 'MF', F: 'FW' };

function fetchNames() {
  fs.mkdirSync(NAME_CACHE, { recursive: true });
  for (const [code, dir] of NAME_NATIONS) {
    const dest = path.join(NAME_CACHE, code + '.txt');
    if (fs.existsSync(dest) && fs.statSync(dest).size > 500) continue;
    try {
      /* --jq prints the bare file name, not JSON */
      const file = gh(['api', `repos/openfootball/players/contents/${dir}`, '--jq', 'map(select(.name|endswith(".players.txt")))|.[0].name']).trim();
      if (!file) { console.log(`${code}: no pool published`); continue; }
      const body = gh(['api', `repos/openfootball/players/contents/${dir}/${file}`, '--jq', '.content']);
      fs.writeFileSync(dest, Buffer.from(body.trim(), 'base64'));
      const n = fs.readFileSync(dest, 'utf8').split(/\r?\n/).filter(l => /,\s*[GDMF]\s*,/.test(l)).length;
      console.log(`${code}: ${n} real names`);
    } catch (err) {
      console.log(`${code}: could not fetch (${String(err.message).split('\n')[0]})`);
    }
  }
}

/* One index of every real person the sources know: position and year of birth, by name. It is what
   turns a line-up name into a defender or a forward, and a name into an age. */
function buildNameIndex() {
  const index = {};
  const add = (name, pos, born) => {
    const key = nameKey(name);
    if (!key || key.length < 3) return;
    const parts = key.split(' ');
    /* a roster may write a middle name the line-up does not: "Erling Braut Haaland" is also
       filed under "e haaland", and a line-up name finds it that way */
    const short = parts.length > 1 ? parts[0][0] + ' ' + parts[parts.length - 1] : null;
    for (const k of [key, short]) {
      if (!k || k.length < 3) continue;
      const rec = index[k] || (index[k] = {});
      if (pos && !rec.pos) rec.pos = pos;
      if (born && !rec.born) rec.born = born;
      if (!rec.name) rec.name = name;
    }
  };
  if (fs.existsSync(ROSTER_CACHE)) {
    const rosters = JSON.parse(fs.readFileSync(ROSTER_CACHE, 'utf8'));
    for (const lg of Object.values(rosters.leagues)) for (const squad of Object.values(lg.clubs)) for (const p of squad) add(p.name, p.pos, p.born);
  }
  for (const code of fs.existsSync(NAME_CACHE) ? fs.readdirSync(NAME_CACHE) : []) {
    if (!code.endsWith('.txt')) continue;
    for (const line of fs.readFileSync(path.join(NAME_CACHE, code), 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([^,]+),\s*([GDMF])\s*,\s*[^,]*,\s*b\.\s*([^,@]+?)\s*(?:@.*)?$/);
      if (!m) continue;
      const born = m[3].match(/\d{4}$/);
      add(m[1].trim(), POS[m[2]], born ? Number(born[0]) : null);
    }
  }
  fs.writeFileSync(INDEX_CACHE, JSON.stringify(index));
  const known = Object.values(index);
  console.log(`name index: ${known.length} people, ${known.filter(p => p.pos).length} with a position, ${known.filter(p => p.born).length} with a year of birth`);
  return index;
}

const cmd = process.argv[2] || 'tables';
if (cmd === 'fetch') fetchAll();
else if (cmd === 'tables') build();
else if (cmd === 'squads') buildSquads();
else if (cmd === 'lineups') buildLineups();
else if (cmd === 'names') fetchNames();
else if (cmd === 'index') buildNameIndex();
else { console.error('usage: node scripts/real-data.cjs [fetch|tables|squads|lineups|names|index]'); process.exit(1); }
