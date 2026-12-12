const { test } = require('node:test'),
  a = require('node:assert/strict'),
  vm = require('node:vm'),
  fs = require('node:fs');

/* The reading room is presentation only, so it can be booted against a small
   stand-in for the game world and asked for every kind of post. */
const rows = [
  { rank: 1, name: 'Bay', tier: 0, p: 5, w: 3, d: 1, l: 1, gs: 8, gc: 6, gd: 2, pts: 10, form: ['W', 'W', 'D', 'L', 'W'] },
  { rank: 2, name: 'Port', tier: 0, p: 5, w: 2, d: 2, l: 1, gs: 7, gc: 5, gd: 2, pts: 8, form: ['D', 'W', 'D', 'W', 'L'] },
  { rank: 3, name: 'Vale', tier: 0, p: 5, w: 2, d: 1, l: 2, gs: 5, gc: 6, gd: -1, pts: 7, form: ['L', 'W', 'D', 'L', 'W'] }
];
const pool = [
  { id: 'p1', name: 'Ari Soro', pos: 'DC', age: 24, nation: 'Espanya', club: 'Port', value: 52000, attrs: { pace: 11, passing: 10, shooting: 4, tackling: 14, positioning: 13, composure: 9, stamina: 12, workRate: 13 } },
  { id: 'p2', name: 'Luca Marina', pos: 'MC', age: 19, nation: 'Espanya', club: 'Vale', value: 31000, attrs: { pace: 13, passing: 15, shooting: 8, tackling: 9, positioning: 11, composure: 12, stamina: 14, workRate: 10 } },
  { id: 'p3', name: 'Ivo Kone', pos: 'FW', age: 27, nation: 'Espanya', club: 'Bay', value: 61000, attrs: { pace: 15, passing: 9, shooting: 16, tackling: 3, positioning: 14, composure: 13, stamina: 11, workRate: 9 } },
  { id: 'p4', name: 'Nico Varela', pos: 'DC', age: 31, nation: 'Espanya', club: 'Port', value: 12000, attrs: { pace: 7, passing: 9, shooting: 2, tackling: 12, positioning: 11, composure: 10, stamina: 8, workRate: 11 } },
  { id: 'p5', name: 'Sol Daro', pos: 'GK', age: 22, nation: 'Espanya', club: 'Port', value: 18000, attrs: { pace: 6, passing: 8, shooting: 1, tackling: 4, positioning: 15, composure: 12, stamina: 9, workRate: 8 } }
];

function boot(opts = {}) {
  const g = {
    TLClubUI: {
      esc: v => String(v ?? ''),
      art: () => opts.noArt ? '' : '<img class="cc-art" src="data:image/webp;base64,AA" alt="">',
      hasArt: () => !opts.noArt
    },
    TLManagerLife: {
      date: d => `D${d}`,
      money: v => `L${v}`,
      pool,
      nations: { Espanya: ['Bay', 'Port', 'Vale'] },
      table: () => opts.noTable ? [] : rows
    },
    TLClubProfile: { ability: p => Math.round(Object.values(p.attrs).reduce((n, v) => n + v, 0) * 1.2) },
    TLData: { seedFor: () => 7 }
  };
  for (const name of ['inbox-articles', 'inbox-newsroom'])
    vm.runInNewContext(fs.readFileSync(require.resolve('../src/' + name), 'utf8'), { window: g });
  return g;
}

const state = {
  day: 40,
  club: { name: 'Port', stadium: 'Dock Road' },
  profile: { name: 'Derry Ankomah', nation: 'Espanya' },
  roster: ['p1', 'p4', 'p5'],
  fund: 24000,
  mail: [],
  contracts: { p1: { name: 'Ari Soro', club: 'Port', wage: 640, end: 130, payDay: 47, arrears: 0 } },
  jobApplications: []
};

function helpers(g, extra = {}) {
  return {
    esc: v => String(v ?? ''),
    art: g.TLClubUI.art,
    hasArt: g.TLClubUI.hasArt,
    money: v => String(v ?? ''),
    cash: v => `L${v}`,
    date: d => `D${d}`,
    shield: n => `<i data-crest="${n}"></i>`,
    face: id => `<i data-face="${id}"></i>`,
    headline: (m, c) => m.subject || m.report?.title || String(m.text || '').split(/(?<=[.!?])\s/)[0] || c[0],
    report: m => m.report || {},
    player: id => pool.find(p => p.id === id) || null,
    bid: () => null,
    isTrial: m => m.topic === 'terraceTrial',
    trial: () => null,
    briefing: () => '<section class="press-briefing">briefing</section>',
    standings: () => ({ nation: 'Espanya', rows }),
    ...extra
  };
}

const cases = {
  news: [{ from: 'Meridian Wire', text: 'Bay sit first in the Espanya district table on 10 points.', day: 38 }, ['', '', 'News desk']],
  match: [{ from: 'Match correspondent', day: 39, text: 'Full time at Dock Road.', preview: 'f1', report: { title: 'Port chase Bay into matchday', facts: [['Competition', 'Espanya District']], body: ['The teams are level on points.'] } }, ['', '', 'Matchday']],
  report: [{ from: 'Match correspondent', day: 39, text: 'Result entered in the district table.', report: { title: 'Port 2 · 1 Bay', score: { home: 'Port', away: 'Bay', line: '2 · 1' }, facts: [['Competition', 'Espanya District'], ['Attendance', '1,240']], body: ['Port came from behind.'], star: { id: 'p1', name: 'Ari Soro', rating: 8.4 } } }, ['', '', 'Matchday']],
  board: [{ from: 'Board secretary', day: 30, text: 'The board has reviewed the quarterly accounts. Reserves are healthy.', reference: 'BR-14' }, ['', '', 'Governance']],
  transfer: [{ from: 'Transfer desk', day: 36, playerId: 'p3', topic: 'transferBid', text: 'Bay have asked about Nico Varela.', report: { facts: [['Fee', 'L900,000'], ['Wage', 'L1,200']] } }, ['', '', 'Transfers']],
  contract: [{ from: 'Player representative', day: 35, playerId: 'p1', text: 'Ari Soro declined the shorter deal and wants L900 per week.', report: { title: 'Ari Soro · contract decision', facts: [['Player wage', 'L640 / week']] } }, ['', '', 'Transfers']],
  expiry: [{ from: 'Club secretary', day: 34, topic: 'expiry', playerId: 'p1', players: [{ id: 'p1', name: 'Ari Soro', end: 130, wage: 640 }, { id: 'p4', name: 'Nico Varela', end: 130, wage: 480 }], text: 'Ari Soro and Nico Varela enter the final 90 days. Renew in the player file.' }, ['', '', 'Squad']],
  scouting: [{ from: 'Scouting notebook', day: 33, text: 'District trial: Luca Marina · winger at Vale; Ivo Kone · forward at Bay. Open the player file for the report.' }, ['', '', 'Recruitment']],
  staff: [{ from: 'Coach', day: 32, topic: 'staff', text: 'My work record is in Staff.', report: { facts: [['Role', 'Coach']] } }, ['', '', 'Staff']],
  career: [{ from: 'Vale United', day: 31, offerClub: 'Vale', text: 'Vale want you as their next manager. The board has approved a two-year plan.' }, ['', '', 'Careers']],
  press: [{ from: 'The Londra Sporting Post', day: 30, pressConferenceId: 'pc1', subject: 'Press conference request · New signing conference', text: 'Kofi Adjei has requested a new signing conference. The questions are based on club events.' }, ['', '', 'Careers']],
  registration: [{ from: 'Registration office', day: 29, kit: 'League', club: 'Port', start: 26, end: 29, text: 'League: the amendment window closes today. Review your list and shirt numbers.' }, ['', '', 'Registration']],
  trial: [{ from: 'Terrace · Trial requests', day: 28, topic: 'terraceTrial', applicantId: 'app1', text: 'Luca Marina replied to your trial post.' }, ['', '', 'Social']]
};

function run(g, m, c, s = state, extra) {
  return g.TLInboxNewsroom.render(s, { m, c, id: 'mail-1', actions: '<button data-life="go" data-v="squad">Open squad</button>', others: [{ id: 'mail-2', m: { from: 'Meridian Wire', day: 20, text: 'Bay sit first in the Espanya district table.' }, c, from: 'Meridian Wire', day: 20, headline: 'Bay sit first' }] }, helpers(g, extra));
}

test('every kind of post prints its own page', () => {
  const g = boot();
  for (const [name, [m, c]] of Object.entries(cases)) {
    const html = run(g, m, c);
    const kind = /nws nws--([a-z]+)/.exec(html)?.[1];
    a.ok(kind, `${name} rendered a room page`);
    a.ok(!/undefined|NaN/.test(html), `${name} has no placeholder values`);
    a.ok(!/<img(?![^>]*src=)/.test(html), `${name} has no image without a source`);
    a.ok(/<h1|<h2/.test(html), `${name} has a heading`);
    if (!['board', 'registration'].includes(kind)) a.match(html, /data-read-mail="mail-2"/, `${name} links related posts`);
    a.ok(html.includes('data-life="go"'), `${name} keeps its actions`);
  }
});

test('a news brief carries reporting, not a repeated headline', () => {
  const g = boot();
  const [m, c] = cases.news;
  const html = run(g, m, c);
  const body = html.split('class="nws-prose"')[1].split('</div>')[0];
  a.ok((body.match(/<p[ >]/g) || []).length >= 3, 'at least three paragraphs of body');
  a.ok((body.match(/<h2/g) || []).length >= 2, 'section headings in the body');
  a.ok(!body.includes('Bay sit first in the Espanya district table on 10 points.'), 'the headline sentence is not repeated in the body');
  a.ok(html.includes('nws-table'), 'the live table is printed');
});

test('a subject line and its sentence are not printed twice', () => {
  const g = boot();
  const m = {
    from: 'Managers’ desk', day: 30,
    subject: 'Valencza United part company with Arlo Kael',
    text: 'Valencza United parted company with Arlo Kael. The board is accepting applications.'
  };
  const html = run(g, m, ['', '', 'Manager market']);
  const prose = html.split('class="nws-prose"')[1].split('</div>')[0];
  a.ok(!/parted company with Arlo Kael/.test(prose), 'the sentence is not repeated in the body');
  a.match(html, /class="nws-standfirst">The board is accepting applications\./, 'the deck is the next line');
  a.ok(html.includes('The job on offer'), 'the vacancy is given context');
});

test('classification follows the message, not the sender alone', () => {
  const g = boot();
  const H = helpers(g);
  const kind = (m, c = ['', '', '']) => g.TLInboxNewsroom.kind(m, c, H);
  a.equal(kind(cases.report[0]), 'match');
  a.equal(kind(cases.board[0]), 'board');
  a.equal(kind(cases.career[0]), 'career');
  a.equal(kind(cases.press[0]), 'press');
  a.equal(kind(cases.registration[0]), 'registration');
  a.equal(kind(cases.scouting[0]), 'scouting');
  a.equal(kind(cases.expiry[0]), 'transfer');
  a.equal(kind({ from: 'Club secretary', text: 'Something else.' }, ['', '', 'Squad']), 'document');
});

test('the dossier finds the players its note names', () => {
  const g = boot();
  const html = run(g, cases.scouting[0], cases.scouting[1]);
  a.ok(html.includes('nws-player'), 'a player panel is printed');
  a.ok(html.includes('Luca Marina'), 'the named player is identified');
  a.ok(html.includes('Scout’s verdict'), 'a verdict is offered');
  a.ok(html.includes('In the notebook'), 'the rest of the notebook is listed');
});

test('a grouped contract memo lists every player and their deal', () => {
  const g = boot();
  const html = run(g, cases.expiry[0], cases.expiry[1]);
  a.ok(html.includes('nws-run-list'), 'the run is a list');
  a.ok(html.includes('Nico Varela') && html.includes('Ari Soro'), 'both players appear');
  a.ok(!html.includes('Renew in the player file'), 'the instruction is not printed as body copy');
  a.ok((html.match(/<p[ >]/g) || []).length >= 1, 'the memo still has prose');
});

test('missing pictures and missing tables degrade without empty frames', () => {
  const g = boot({ noArt: true, noTable: true });
  for (const [name, [m, c]] of Object.entries(cases)) {
    const html = run(g, m, c);
    a.ok(!html.includes('<figure'), `${name} prints no empty figure`);
    a.ok(!/undefined|NaN/.test(html), `${name} stays clean`);
  }
});

test('a bare message still renders a page', () => {
  const g = boot({ noTable: true });
  const html = run(g, { from: 'Unknown office', day: 1, text: '' }, ['', '', '']);
  a.ok(html.includes('nws--document'));
  a.ok(!/undefined|NaN/.test(html));
});

test('a missing player does not break the player file', () => {
  const g = boot();
  const html = run(g, { from: 'Transfer desk', playerId: 'nobody', text: 'Talks opened.' }, ['', '', 'Transfers']);
  a.ok(html.includes('nws--transfer'));
  a.ok(!html.includes('nws-player'), 'no panel is drawn for a player who is not there');
  a.ok(!/undefined|NaN/.test(html));
});

/* The full match report: the blocks the letter is made of, in the places the
   reader expects them, and nothing printed that the match did not record. */
const story = {
  v: 1,
  competition: 'Espanya District',
  venue: 'Dock Road',
  line: 'Port 1 · 2 Bay',
  deck: 'Port led; Bay answered and took it late.',
  paragraphs: [
    'Bay took the points at Dock Road after coming from behind.',
    'Yannick Weiss put Port ahead on 11 minutes.',
    'Dani Lombardi scored the goal that decided it on 76 minutes.',
    'Port had 9 attempts to 8, 4 of them on target and still lost the match.',
    'Joel Lindgren was sent off on 71 minutes, and Port played the rest with ten.',
    'Dani Lombardi finished with the best rating on the pitch, 9.2, with 2 goals.',
    'Bay take three points; Port leave with nothing.'
  ],
  moments: [
    { minute: 11, side: 0, kind: 'goal', text: 'Yannick Weiss' },
    { minute: 34, side: 1, kind: 'pen', text: 'Dani Lombardi (pen)' },
    { minute: 71, side: 0, kind: 'red', text: 'Joel Lindgren sent off' },
    { minute: 76, side: 1, kind: 'goal', text: 'Dani Lombardi' }
  ],
  numbers: [['Attempts', 9, 8], ['On target', 4, 4], ['Expected goals', '1.05', '1.62'], ['Possession', '48%', '52%'], ['Pass accuracy', '72%', '73%']],
  ratings: [
    { name: 'Dani Lombardi', pos: 'MC', side: 1, rating: 9.2, goals: 2, assists: 0, club: 'Bay' },
    { name: 'Yannick Weiss', pos: 'FW', side: 0, rating: 7.8, goals: 1, assists: 0, club: 'Port' }
  ],
  star: { name: 'Dani Lombardi', rating: 9.2, goals: 2, assists: 0, side: 1 },
  quote: { by: 'Port manager', text: 'We had the better of the chances and nothing to show for it.' },
  half: [2, 1],
  leadChanges: 0,
  winner: 'Bay'
};
const resultMail = {
  from: 'League office', day: 39, opened: true,
  text: 'Full time: Port 1·2 Bay. Result entered in the district table.',
  report: {
    title: 'Port 1·2 Bay',
    score: { home: 'Port', away: 'Bay', line: '1-2' },
    facts: [['Competition', 'Espanya District'], ['Venue', 'Dock Road'], ['Final score', '1-2']],
    body: ['Bay take three points.'],
    star: { id: 'p1', name: 'Dani Lombardi', rating: 9.2 },
    story
  }
};

test('a result letter is a full report, not a scoreline and a sentence', () => {
  const g = boot();
  const html = run(g, resultMail, ['', '', 'Matchday']);
  a.ok(html.includes('nws-scoreline'), 'the scoreline still leads');
  a.ok(html.includes('Bay took the points at Dock Road after coming from behind.'), 'the report opens with what happened');
  for (const para of story.paragraphs) a.ok(html.includes(para.slice(0, 30)), 'every paragraph is printed');
  a.ok(html.includes('nws-quote'), 'the dressing room is quoted in its own block');
  a.ok(html.includes('nws-deck') || html.includes('nws-standfirst'), 'the standfirst sits under the score');
});

test('the rail carries the numbers, the minutes and the ratings', () => {
  const g = boot();
  const html = run(g, resultMail, ['', '', 'Matchday']);
  const rail = html.split('class="nws-rail"')[1].split('</aside>')[0];
  a.ok(rail.includes('nws-cmp'), 'a comparison table');
  a.ok(/<th scope="col">Port<\/th>/.test(rail) && /<th scope="col">Bay<\/th>/.test(rail), 'both clubs head the table');
  a.ok(/<th scope="row">Attempts<\/th>/.test(rail), 'every row is labelled');
  a.ok(rail.includes('nws-moments'), 'the minutes are listed');
  a.ok(rail.includes('11\'') && rail.includes('76\''), 'with their minutes');
  a.ok(rail.includes('nws-rates'), 'the ratings table');
  a.ok(rail.includes('Dani Lombardi') && rail.includes('9.2'), 'with the figures');
});

test('the report offers ways on that name a real desk', () => {
  const g = boot();
  const html = run(g, resultMail, ['', '', 'Matchday']);
  const links = html.split('class="nws-links"')[1].split('</nav>')[0];
  a.ok(links, 'a cross-link row');
  a.ok(links.includes('data-league-player="p1"'), 'the star man opens his file');
  a.match(links, /data-v="league"[^>]*>The table/, 'the table names its desk');
  a.match(links, /data-v="fixtures"/, 'so do the fixtures');
  a.ok(!/Highlights/i.test(html), 'no link to a screen the game does not have');
  a.ok(!/›/.test(links), 'no chevron stands in for a destination');
});

test('a report filed before the story engine still renders', () => {
  const g = boot();
  const old = { ...resultMail, report: { ...resultMail.report, story: undefined } };
  const html = run(g, old, ['', '', 'Matchday']);
  a.ok(html.includes('nws--match'));
  a.ok(!html.includes('nws-cmp'), 'no empty comparison table');
  a.ok(!html.includes('nws-moments'), 'no empty minute list');
  a.ok(html.includes('nws-scoreline'), 'the scoreline is still there');
  a.ok(!/undefined|NaN/.test(html));
});

test('a report with a story but no optional blocks stays clean', () => {
  const g = boot();
  const thin = {
    ...resultMail,
    report: { ...resultMail.report, story: { v: 1, paragraphs: ['Bay won it late.'], moments: [], numbers: [], ratings: [], quote: null, deck: '' } }
  };
  const html = run(g, thin, ['', '', 'Matchday']);
  a.ok(html.includes('Bay won it late.'));
  a.ok(!html.includes('nws-quote'), 'no empty quote');
  a.ok(!html.includes('nws-links') || html.includes('data-life="go"'));
  a.ok(!/undefined|NaN/.test(html));
});
