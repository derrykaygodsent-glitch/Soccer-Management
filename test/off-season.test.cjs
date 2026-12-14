/* The ten weeks after the last league match are part of the season. The club arranges
   its own friendlies, the calendar stops on those days, and the results never touch the
   league table. This is the guarantee the off-season was missing: no dead stretch. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../scripts/headless.cjs');
const Pre = require('../src/pre-season');
const Y = require('../src/season-turnover');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');

/* A career sitting in the dead stretch between the rollover and the next opener. */
let seq = 0;
function inOffSeason() {
  /* appointment is a job search, not a guarantee: keep applying until somebody answers with a
     calendar that actually has a dead stretch in front of it. The club is drawn from the world,
     so the test proves the window rather than assuming one particular appointment. */
  let s = null, w = null;
  for (let tries = 0; tries < 12 && !(s && w); tries++) {
    const c = H.career('offseason-' + process.pid + '-' + seq++);
    if (!c?.club) continue;
    const firstOpening = Pre.window(c).opening;
    const moved = { ...c, day: firstOpening + 420, leagueSession: null };
    const candidate = Pre.window(moved);
    if (!candidate || candidate.days <= 60) continue;
    moved.day = candidate.opening - 60;
    if (![candidate.season, candidate.season - 1].includes(Y.season(moved.day))) continue;
    s = moved; w = candidate;
  }
  assert.ok(s?.club, 'a job to run the pre-season from');
  assert.ok(w && w.days > 60, 'the season has finished and the next one is months away');
  assert.ok(Y.season(s.day) <= w.season, 'nothing is being played while the club waits for the opener');
  return s;
}

test('the club arranges friendlies for the gap and they sit before the opener', () => {
  let s = inOffSeason();
  const w = Pre.window(s);
  assert.ok(w && w.opening > s.day, 'there is an opening day ahead');
  s = Pre.arrange(s);
  const list = s.preSeason.friendlies;
  assert.ok(list.length >= 3, 'at least three dates are arranged');
  for (const f of list) {
    assert.ok(f.day > s.day && f.day < w.opening, 'every friendly falls inside the window');
    assert.ok(f.host && f.host !== s.club.name, 'and against somebody else');
  }
  assert.equal(new Set(list.map(f => f.day)).size, list.length, 'never two games on one day');
  assert.equal(new Set(list.map(f => f.host)).size, list.length, 'never the same opponent twice');
  assert.ok(s.mail.some(m => m.topic === 'preseason' && m.text.includes('Pre-season is arranged')), 'the secretary writes it down');
  const again = Pre.arrange(structuredClone(s));
  assert.deepEqual(again.preSeason, s.preSeason, 'arranging twice does not rewrite the diary');
});

test('a friendly day is a matchday the calendar can stop on, and it settles as a friendly', () => {
  let s = inOffSeason();
  s = Pre.arrange(s);
  const entry = s.preSeason.friendlies[0];
  const leagueBefore = Object.keys(s.leagueScores || {}).length;
  for (let day = s.day; day < entry.day; day++) s = H.W.act(s, 'advance');
  assert.equal(s.day, entry.day, 'walked to the friendly');
  const f = H.L.fixture(s);
  assert.ok(f && f.friendly, 'the fixture list offers the friendly');
  assert.equal(f.host, entry.host);
  const r = H.playFixture(s);
  assert.ok(r.played, 'the friendly is playable through the same engine');
  s = r.state;
  assert.equal(Object.keys(s.leagueScores || {}).length, leagueBefore, 'no league points are at stake');
  assert.equal((s.friendlyHistory || []).length, 1, 'the result is recorded as a friendly');
  assert.deepEqual(s.friendlyHistory[0].result.length, 2, 'with a score');
  assert.equal(s.preSeason.friendlies.filter(x => x.played).length, 1, 'and the diary is ticked off');
  assert.notEqual(Pre.next(s)?.day, entry.day, 'the next date is the next one, not the one just played');
});

test('the league season still arrives after the friendlies', () => {
  let s = inOffSeason();
  s = Pre.arrange(s);
  let found = null;
  for (let i = 0; i < 220 && !found; i++) {
    const f = H.L.fixture(s);
    if (f && !f.friendly) found = f;
    else if (!f) s = H.W.act(s, 'advance');
    else s = H.W.act(s, 'advance');
  }
  assert.ok(found, 'a league fixture appears once the opener arrives');
  assert.ok(found.day > s.preSeason.opening - 15, 'and it is the new season');
});

test('the daily loop and the turnover both call the pre-season desk', () => {
  const life = read('manager-life.js');
  assert.match(life, /s\.day\+\+;try\{\(g\.TLPreSeason\|\|require\('\.\/pre-season'\)\)\.morning\(s\);\}catch\{\}/, 'every morning is checked');
  assert.match(life, /prizeMoney\(s,archive,year,mail\);try\{\(g\.TLPreSeason\|\|require\('\.\/pre-season'\)\)\.arrange\(s\);\}catch\{\}/, 'the turn of the season arranges the friendlies');
  const office = read('managers-office.js');
  assert.match(office, /const pre = \(g\.TLPreSeason \|\| require\('\.\/pre-season'\)\)\.next\(s\);/, 'the office looks at the pre-season diary');
  assert.match(office, /pre\.day <= ahead\[0\]\.day/, 'and shows a friendly when it comes before the league');
  const matchday = read('league-matchday.js');
  assert.match(matchday, /function fixture\(s\)\{if\(s\.legacy\?\.exit\)return null;if\(s\.leagueSession\)return .*?;const fr=friendly\(s\);if\(fr\)return fr;/, 'the fixture list consults the friendly before the league');
});
