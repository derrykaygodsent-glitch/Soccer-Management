/* A matchday the manager does not attend is still played by the league. The table shows it;
   the inbox used to stay silent. Now the fixture is reported from the league's own table -
   the same numbers the standings use - and reported once. */
const test = require('node:test');
const assert = require('node:assert');
const H = require('../scripts/headless.cjs');

const L = H.L, W = H.W;

function job() {
  let s = null;
  for (let i = 0; i < 14 && !s?.club; i++) s = H.career('absent-' + process.pid + '-' + Date.now() + '-' + i);
  assert.ok(s?.club, 'a job to skip a matchday from');
  return s;
}

/* Walk the calendar until a league fixture is due today. */
function toMatchday(s, play = false) {
  for (let guard = 0; guard < 220; guard++) {
    const f = L.fixture(s);
    if (f && !f.friendly && f.day === s.day) {
      if (!play) return { s, f };
      const r = H.playFixture(s);
      return { s: r.state, f, played: r.played };
    }
    if (f && f.friendly && f.day === s.day && !play) { s = W.act(s, 'advance'); continue; }
    s = W.act(s, 'advance');
  }
  assert.fail('no league matchday inside the window');
}

test('skipping a league matchday reports the result the table already knows', () => {
  const start = toMatchday(job());
  const { f, s: atGround } = start;
  const skipped = W.act(atGround, 'advance');
  const notes = (skipped.mail || []).filter(m => m.topic === 'absent');
  assert.equal(notes.length, 1, 'one note, not a stream of them');
  const note = notes[0];
  assert.match(note.text, /played without you/, 'it says the fixture was played');
  assert.match(note.text, new RegExp(f.team.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'and names the home side');
  assert.match(note.text, new RegExp(f.host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'and the away side');
  assert.match(note.text, /\d+·\d+/, 'with a real scoreline');
  assert.match(note.text, /(won|drew|lost)/, 'and what it meant for the club');
  const nextUp = L.fixture(skipped);
  assert.ok(!nextUp || nextUp.day > f.day, 'the fixture that was missed is behind the career now');
  const later = W.act(skipped, 'advance');
  assert.equal((later.mail || []).filter(m => m.topic === 'absent').length, 1, 'it is never reported twice');
});

test('a matchday the manager attends is never reported as an absence', () => {
  const { f, played, s } = toMatchday(job(), true);
  assert.ok(played && played.key === f.key, 'the fixture was played');
  assert.equal((s.mail || []).filter(m => m.topic === 'absent').length, 0, 'nothing is reported missing');
  const tomorrow = W.act(s, 'advance');
  assert.equal((tomorrow.mail || []).filter(m => m.topic === 'absent').length, 0, 'and not the day after either');
});

test('the daily loop asks the matchday desk before it moves the calendar', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const life = fs.readFileSync(path.join(__dirname, '..', 'src', 'manager-life.js'), 'utf8');
  assert.match(life, /roomMatchday\(s\);try\{\(g\.TLLeagueMatchday\|\|require\('\.\/league-matchday'\)\)\.absent\(s\);\}catch\{\}s\.day\+\+;/, 'absence is checked on the day, before the clock moves');
});
