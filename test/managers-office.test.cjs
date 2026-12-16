/* The Manager's Office is the page a manager lands on: date, next fixture, to-do, life, money, wire. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const read = (dir, name) => fs.readFileSync(path.join(__dirname, '..', dir, name), 'utf8');
const iso = day => new Date(Date.UTC(2026, 10, 12) + day * 864e5).toISOString().slice(0, 10);

const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
global.TLClubUI = { esc, art: name => `<img class="cc-art" src="media/${name}.jpg" alt="">`, icon: () => '' };
global.TLManagerLife = {
  iso,
  date: day => iso(day),
  money: n => 'L' + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','),
  pool: [],
  table: () => [],
  nations: {},
};
global.TLCareerEntry = { portrait: () => '<svg viewBox="0 0 10 10"></svg>' };
global.TLMatchesDesk = {
  ledger: () => ({
    ahead: [{ kind: 'league', comp: 'Premier Division', day: 197, key: 'md6', team: 'Akoma United', host: 'Techiman City', kickoff: '15:00' }],
    played: [{ kind: 'league', comp: 'Premier Division', day: 190, team: 'Akoma United', host: 'Berekum Rovers', score: [2, 1], own: 0 }],
  }),
};
global.TLDeskAttention = { badges: () => ({ counts: { inbox: 2 }, actions: { bids: 1 } }) };
global.TLGuide = { decision: () => ['match', 'Matchday', 'Continue to enter your match.', 'day'] };
global.TLHousehold = { read: () => ({ partner: { name: 'Ama Soro' }, billDay: 199 }) };
global.TLClubProfile = { clubNation: () => 'Ghana' };
global.TLScreenHead = require('../src/screen-head.js');   /* the rail is built from the real hub map */

const office = require('../src/managers-office.js');

const career = (extra = {}) => ({
  id: 'career-test',
  day: 194,
  profile: { name: 'Derry Ankomah', nation: 'Ghana', place: 'Kumasi', job: 'Manager' },
  club: { name: 'Akoma United', emblem: '◇', stadium: 'Akoma Stadium' },
  roster: [],
  staff: [],
  plans: [{ kind: 'houseBill', due: 196 }],
  mail: [],
  contracts: {},
  cash: 2500,
  fund: 420000,
  ...extra,
});

test('the office names the day, the fixture and the rooms', () => {
  const html = office.render(career());
  assert.match(html, /Manager's Office/);
  assert.match(html, /Today <em>Overview<\/em>/);
  assert.match(html, /Next Match/);
  assert.match(html, /Akoma United/);
  assert.match(html, /Techiman City/);
  assert.match(html, /3:00 PM/);
  assert.match(html, /Techiman City Stadium/);
  assert.match(html, /Away/);
  assert.match(html, /Your To-Do/);
  assert.match(html, /Life &amp; Personal/);
  /* the rooms live in the frame the whole game runs inside, not in the page body */
  const frame = office.chrome(career(), 'home');
  /* the bar hides on every room page and comes back from the top edge, so the
     frame carries a shelf above it: the only way back to date, mail and Continue */
  assert.match(frame, /^<div class="mof-shelf" aria-hidden="true"><\/div><header class="mof-top">/);
  assert.match(frame, /TOUCHLINE <em>26<\/em>/);
  assert.match(frame, /Touchline News/);
  for (const room of ['Matchday', 'Squad', 'Club', 'World', 'Personal', 'Career', 'Relationships', 'Finance', 'Assets', 'Settings']) {
    assert.match(frame, new RegExp(`>${room}<`), `rail is missing ${room}`);
  }
  assert.doesNotMatch(frame, /data-hc-open="planner"/);
  /* core destinations remain available in the rail */
  for (const id of ['home', 'inbox', 'day', 'jobs', 'squad', 'tactics', 'training', 'dynamics', 'medical', 'development', 'kitOffice', 'contracts', 'staff',
    'fixtures', 'league', 'vision', 'finance', 'club', 'transfers', 'bids', 'scouting', 'intelligence', 'clubPromises', 'faOffice', 'create', 'succession',
    'district', 'neighbourhood', 'people', 'social', 'atlas', 'household', 'personal', 'profile', 'legacy']) {
    assert.match(frame, new RegExp(`data-hc-open="${id}"`), `the rail cannot reach ${id}`);
  }
});

test('the bar tucks on room pages and comes back from the top edge', () => {
  const css = read('src', 'managers-office.css');
  /* the shelf is the one gesture that brings the bar back */
  assert.match(css, /\.mof-frame \.mof-shelf \{/);
  assert.match(css, /#homeScreen\.mof-on:not\(\[data-mof-page="home"\]\) \.mof-frame \.mof-top \{[^}]*transform: translateY\(-100%\)/);
  assert.match(css, /\.mof-frame\.is-top-open \.mof-top \{/);
  /* the page gets the room back */
  assert.match(css, /#homeScreen\.mof-on:not\(\[data-mof-page="home"\]\) #clubPage \{ padding-top: calc\(16px \+ var\(--mof-quick-height\)\) !important; \}/);
  /* narrow windows keep the bar */
  assert.match(css, /@media \(max-width: 900px\) \{\s*\.mof-frame \.mof-shelf \{ display: none; \}/);
});

test('the two side panels contain direct destinations and independent locks', () => {
  const frame = office.chrome(career(), 'tactics');
  const football = frame.slice(frame.indexOf('data-panel-side="football"'), frame.indexOf('data-panel-side="life"'));
  const life = frame.slice(frame.indexOf('data-panel-side="life"'));
  assert.match(football, /aria-expanded="false" aria-controls="mofRail-football"[^>]*>.*<span>Football<\/span>/);
  assert.match(football, /<nav[^>]+id="mofRail-football"[^>]+inert>/);
  assert.match(football, /<h3>Squad<\/h3>.*data-hc-open="tactics" aria-current="page"/);
  assert.match(football, /<h3>Matchday<\/h3>(?:(?!<h3>).)*data-hc-open="fixtures"/);
  assert.doesNotMatch(football, /data-hc-open="(life|people)"/);
  assert.match(life, /aria-expanded="false" aria-controls="mofRail-life"[^>]*>.*<span>Social &amp; Life<\/span>/);
  assert.match(life, /<h3>Relationships<\/h3>.*data-hc-open="people"/);
  assert.doesNotMatch(life, /data-hc-open="tactics"/);
  assert.equal((frame.match(/data-rail-lock/g) || []).length, 2);
  assert.doesNotMatch(frame, /data-rail-(group|view|root)/);
});

test('quick links lead directly to common football and life destinations', () => {
  const frame = office.chrome(career(), 'tactics');
  const quick = frame.match(/<nav class="mof-quick"[^>]*>(.*?)<\/nav>/)?.[1];
  assert.ok(quick);
  assert.match(quick, /<button type="button" data-rail-main-menu>Main Menu<\/button>/);
  assert.match(quick, /data-hc-open="tactics" aria-current="page"/);
  for (const id of ['home', 'fixtures', 'transfers', 'household', 'people', 'social']) {
    assert.match(quick, new RegExp(`data-hc-open="${id}"`));
  }
});

test('money is written in luma, never with a currency glyph', () => {
  const html = office.render(career());
  assert.match(html, /L420,000/);
  assert.match(html, /L2,500/);
  assert.doesNotMatch(html, /[\u20a5\u00a5\u20ac\u00a3$]/);
});

test('nothing on the page is an emoji', () => {
  const html = office.render(career());
  assert.doesNotMatch(html, /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u);
});

test('the to-do list is drawn from the career, not written by hand', () => {
  const rows = office.toDo(career());
  assert.ok(rows.length >= 3 && rows.length <= 4);
  assert.equal(rows[0].label, 'Matchday');
  assert.ok(rows.some(r => /mail/i.test(r.label)));
  assert.ok(rows.some(r => r.page === 'day'));
});

test('an unattached manager still gets a whole office', () => {
  const html = office.render(career({ club: null, roster: [], fund: 0, cash: 80 }));
  assert.match(html, /Unattached/);
  assert.match(html, /No club yet/);
  assert.match(html, /Open the job market/);
  assert.match(html, /No board yet/);
  assert.match(html, /L80/);
});

test('a friendly is a fixture when the league has not started', () => {
  const ledger = global.TLMatchesDesk.ledger;
  global.TLMatchesDesk = { ledger: () => ({ ahead: [], played: [] }) };
  const fixture = office.nextFixture(career({ friendly: { day: 199, team: 'Asempa Athletic', host: 'Kumasi Corinthians', kickoff: '18:30' } }));
  global.TLMatchesDesk = { ledger };
  assert.equal(fixture.host, 'Kumasi Corinthians');
  assert.equal(office.kickoff('18:30'), '6:30 PM');
  assert.equal(office.kickoff(''), '3:00 PM');
});

test('crests carry initials, never a picture of a real badge', () => {
  assert.equal(office.initials('Akoma United'), 'AU');
  assert.equal(office.initials('Techiman'), 'TE');
  const svg = office.crest('Akoma United', '◇');
  assert.match(svg, /<svg/);
  assert.match(svg, /Akoma United|◇/);
});

test('the page sheet and the builder both carry the office', () => {
  const sheet = read('src', 'managers-office.css');
  assert.match(sheet, /#homeScreen\.mof-on \.hc-header \{ display: none/);
  assert.match(sheet, /\.mof-scene/);
  const build = read('.', 'build.cjs');
  assert.match(build, /managers-office\.css/);
  assert.match(build, /managers-office\.js/);
  assert.match(build, /officeDusk/);
  const desk = read('src', 'manager-desk.js');
  assert.match(desk, /case 'home':return g\.TLManagersOffice\.render\(s\)/);
});
