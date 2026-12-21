/* The Squad room: the roster, the opened player and the four facts under it. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

global.TLClubUI = { esc, art: (name) => `<img class="cc-art" src="media/${name}.jpg" alt="">`, icon: () => '' };
global.TLScoutCentre = {
  names: { GK: 'Goalkeeper', DC: 'Centre-back', FB: 'Full-back', DM: 'Holding midfielder', CM: 'Central midfielder', AM: 'Attacking midfielder', W: 'Winger', ST: 'Striker' },
  face: (p) => `<svg class="face" data-player="${esc(p.name)}"></svg>`
};
global.TLPlayerMind = {
  groups: { Technical: 'passing tackling technique', Mental: 'positioning workRate vision', Physical: 'pace stamina strength' },
  read: () => ({
    ratings: { passing: 14, tackling: 16, technique: 12, positioning: 15, workRate: 17, vision: 11, pace: 13, stamina: 14, strength: 12, handling: 5, reflexes: 6 },
    hidden: { leadership: 12, professionalism: 15, ambition: 11 },
    traits: ['Marks tightly', 'Plays short passes']
  })
};
global.TLDynamics = { state: () => ({ fitness: 88, sharp: 74, mood: 72, settled: 68, knock: false, injuredUntil: 0 }) };
global.TLData = {
  ROLE_WEIGHTS: { DC: (a) => (a.tackling + a.positioning + a.strength) / 3, GK: (a) => (a.handling + a.reflexes) / 2, CM: (a) => (a.passing + a.workRate + a.vision) / 3 },
  FORMATIONS: { '4-4-2': [
    { role: 'GK', x: 0, y: .5 }, { role: 'FB', x: .28, y: .18 }, { role: 'DC', x: .24, y: .42 }, { role: 'DC', x: .24, y: .58 },
    { role: 'FB', x: .28, y: .82 }, { role: 'W', x: .55, y: .12 }, { role: 'CM', x: .5, y: .38 }, { role: 'CM', x: .5, y: .62 },
    { role: 'W', x: .55, y: .88 }, { role: 'ST', x: .8, y: .4 }, { role: 'ST', x: .8, y: .6 }
  ] }
};
global.TLMatchBoard = { active: () => ({}), lineup: () => ({ xi: [] }) };
global.TLMatchesDesk = {
  ledger: () => ({
    played: [
      { comp: 'Premier Division', day: 188, team: 'Akoma United', host: 'Techiman City', score: [2, 1], own: 0 },
      { comp: 'Premier Division', day: 181, team: 'Akoma United', host: 'Berekum Rovers', score: [0, 0], own: 1 }
    ],
    ahead: [
      { comp: 'Premier Division', day: 197, team: 'Akoma United', host: 'Kumasi Corinthians', kickoff: '15:00' },
      { comp: 'Premier Division', day: 204, team: 'Berekum Rovers', host: 'Akoma United', kickoff: '18:00' }
    ]
  })
};
global.TLManagersOffice = { crest: (name) => `<span class="crest" data-club="${esc(name)}"></span>` };

const money = (n) => 'L' + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
global.TLManagerLife = {
  pool: [],
  money,
  iso: (day) => new Date(Date.UTC(2026, 10, 12) + day * 864e5).toISOString().slice(0, 10),
  date: (day) => global.TLManagerLife.iso(day)
};

const squad = require('../src/squad-office.js');

const player = (id, name, pos, age, num, value) => ({
  id, name, pos, age, num, value, nation: 'England',
  attrs: { passing: 13, tackling: 15, technique: 11, positioning: 14, workRate: 16, vision: 10, pace: 12, stamina: 13, strength: 12, handling: 12, reflexes: 13 }
});
global.TLManagerLife.pool = [
  player('p1', 'Kofi Bell', 'GK', 34, 1, 228800),
  player('p2', 'Haru Mensa', 'GK', 31, 2, 371300),
  player('p3', 'Javi Costa', 'DC', 29, 3, 46500),
  player('p4', 'Luca Costa', 'DC', 31, 4, 1186400),
  player('p5', 'Theo Soro', 'ST', 20, 9, 33600)
];

const career = {
  id: 'career-squad', day: 194,
  profile: { name: 'Derry Ankomah', nation: 'Espana', place: 'Kumasi', job: 'Manager' },
  club: { name: 'Akoma United', emblem: '◇', stadium: 'Akoma Stadium' },
  roster: ['p1', 'p2', 'p3', 'p4', 'p5'],
  contracts: { p1: { wage: 3200, end: 900, payDay: 900, arrears: 0 } },
  tactic: '4-4-2',
  practices: [{ xi: ['p1', 'p3'] }, { xi: ['p1'] }],
  plans: [], mail: [], dressing: {}
};

const render = (patch) => { squad.reset(); squad.set(patch || {}); return squad.render(career); };

test('the register lists every player with the numbers that decide selection', () => {
  const html = render();
  assert.match(html, /<h2>Squad<\/h2>/);
  assert.match(html, /First Team/);
  assert.match(html, /First Team · <b>5<\/b> Players/);
  for (const name of ['Kofi Bell', 'Haru Mensa', 'Javi Costa', 'Luca Costa', 'Theo Soro']) {
    assert.match(html, new RegExp(name), `the roster is missing ${name}`);
  }
  for (const head of ['Player', 'Pos', 'Age', 'OVR', 'Fitness', 'Morale', 'Contract', 'Value']) {
    assert.match(html, new RegExp(`>${head}<`), `the table is missing the ${head} column`);
  }
  assert.match(html, /class="sqd-scroll" role="region" aria-label="Player roster rows" tabindex="0"/, 'the roster scroller is named and keyboard reachable');
});

test('the filters narrow the roster to one unit and never invent players', () => {
  const keepers = render({ filter: 'gk' });
  /* the roster itself is filtered; the formation panel still names the whole XI */
  const roster = keepers.split('<aside class="sqd-card"')[0];
  assert.match(roster, /Kofi Bell/);
  assert.match(roster, /Haru Mensa/);
  assert.doesNotMatch(roster, /Javi Costa/);
  assert.match(keepers, /2 players in this part of the squad/);
  const forwards = render({ filter: 'fwd' });
  const forwardRoster = forwards.split('<aside class="sqd-card"')[0];
  assert.match(forwardRoster, /Theo Soro/);
  assert.doesNotMatch(forwardRoster, /Kofi Bell/);
});

test('the opened player shows his file, his terms and his movement', () => {
  const overview = render({ pick: 'p1' });
  assert.match(overview, /Kofi Bell/);
  assert.match(overview, /Goalkeeper \(GK\)/);
  assert.match(overview, /OVR/);
  assert.match(overview, /Scout Note/);
  assert.match(overview, /Key Attributes/);
  const contract = render({ pick: 'p1', tab: 'contract' });
  assert.match(contract, /Weekly wage/);
  assert.match(contract, /L3,200/);
  const history = render({ pick: 'p1', tab: 'history' });
  assert.match(history, /Practice XIs/);
  const attributes = render({ pick: 'p3', tab: 'attributes' });
  assert.match(attributes, /Tackling/);
  assert.match(attributes, /data-band=/);
});

test('team overview sits under the selected player, without season or fixture panels', () => {
  const html = render();
  const playerCard = html.indexOf('<aside class="sqd-card"');
  const teamOverview = html.indexOf('<h3>Team Overview</h3>');
  assert.ok(playerCard >= 0 && teamOverview > playerCard, 'Team Overview follows the selected player card');
  assert.match(html, /Average Rating/);
  assert.match(html, /Squad Size/);
  assert.doesNotMatch(html, /Current Formation|Squad Planner|Season Summary|Next 3 Matches|Matches Played|Kumasi Corinthians/);
});

test('the desktop roster matches its player column and the page clears the fixed dock', () => {
  const css = fs.readFileSync(path.join(__dirname, '../src/squad-office.css'), 'utf8');
  assert.match(css, /@media \(min-width: 861px\) \{[\s\S]*?\.sqd-main \{ flex: 0 0 auto; min-height: 0; \}/);
  assert.match(css, /\.sqd-side \{ min-height: auto; \}/);
  assert.match(css, /\.sqd-list \{ height: 100%; max-height: none; overflow: hidden; contain: size; \}/);
  assert.match(css, /\.sqd-scroll \{ flex: 1 1 auto; min-height: 0; overflow: auto; overscroll-behavior: auto; \}/);
  assert.match(css, /\.sqd-list \{[\s\S]*?overscroll-behavior: auto;/);
  assert.doesNotMatch(css, /\.sqd-(?:list|scroll)\s*\{[^}]*overscroll-behavior:\s*contain/);
  assert.match(css, /#homeScreen\.mof-on\[data-mof-page="squad"\] #homeFrame #clubPage \{\s*padding-bottom: calc\(132px \+ env\(safe-area-inset-bottom\)\);/);
  assert.match(css, /@media \(max-width: 860px\) \{\s*\.sqd-list \{ max-height: 340px; \}\s*\.sqd-scroll \{ max-height: 300px; \}/);
  assert.match(css, /@media \(max-width: 860px\) \{\s*\.sqd-in \{ height: auto; min-height: 0; \}\s*\.sqd-main \{ grid-template-columns: minmax\(0, 1fr\); flex: none; \}/);
  assert.match(css, /#clubPage \{ padding: 70px 18px 132px 30px; \}/);
});

test('any roster row can be selected and opened with the keyboard', () => {
  const html = render({ pick: 'p4' });
  assert.match(html, /<tr data-sqd-pick="p4" aria-selected="true" tabindex="0">/);
  assert.match(html, /<aside class="sqd-card" aria-label="Luca Costa"/);
  const managerDesk = fs.readFileSync(path.join(__dirname, '../src/manager-desk.js'), 'utf8');
  assert.match(managerDesk, /closest\('tr\[data-sqd-pick\]'\)/, 'manager desk delegates row clicks and keyboard selection');
  assert.match(managerDesk, /\['Enter',\s*' '\]\.includes\(e\.key\)/, 'Enter and Space activate a focused player row');
});

test('every room the roster reaches is one click away', () => {
  const html = render();
  for (const id of ['dynamics', 'kitOffice', 'development', 'contracts']) {
    assert.match(html, new RegExp(`data-hc-open="${id}"`), `the roster cannot reach ${id}`);
  }
});

test('player values stay in euros and wages stay in luma without estimate labels', () => {
  const p = global.TLManagerLife.pool[0];
  p.marketReference = { eur: 228800, url: 'https://example.test/player', checked: '2026-11-25' };
  const html = render({ pick: p.id });
  delete p.marketReference;
  assert.match(html, /€228,800/);
  assert.match(html, /€1,866,600/);
  assert.match(html, /L3,200/);
  assert.doesNotMatch(html, /Public est\.|Game est\.|public estimate|value-note|example\.test/);
  assert.doesNotMatch(html, /[\u20a5\u00a5\u00a3$]/);
  assert.doesNotMatch(html, /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u);
});

test('an empty squad explains itself instead of showing a blank table', () => {
  const empty = { ...career, roster: [] };
  squad.reset();
  const html = squad.render(empty);
  assert.match(html, /The first shirt is still open/);
  assert.match(html, /data-hc-open="scouting"/);
});
