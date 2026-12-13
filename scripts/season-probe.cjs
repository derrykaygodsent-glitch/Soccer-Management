/* Full-season proof: appoint a manager, play every fixture through the real engine,
   save and reload mid-season, finish the season, then start the next one.
   Run: node scripts/season-probe.cjs [days]
   This is the harness the acceptance test is built from; it is deliberately headless. */
const path = require('path');
const H = require(path.join(__dirname, 'headless.cjs'));
const W = H.W;
const L = require(path.join(__dirname, '..', 'src', 'league-matchday'));
const Y = require(path.join(__dirname, '..', 'src', 'season-turnover'));
const Book = require(path.join(__dirname, '..', 'src', 'season-ledger'));

const profile = {
  name: 'Ari Mensah', age: 30, gender: 'Male', nation: 'Ambara', job: 'Community coach',
  marital: 'Single', children: [], face: 'Oval', skin: 'Brown',
  path: 'apply', ambition: 'existing', circumstances: 'modest',
};

function appoint(state) {
  for (const club of W.nations.Ambara.slice(0, 6)) {
    try { state = W.act(state, 'apply', club); } catch { continue; }
    for (let i = 0; i < 12 && !state.interview; i++) state = W.act(state, 'advance');
    if (!state.interview) continue;
    try { state = W.act(state, 'answer', 'academy|transparent'); } catch { continue; }
    for (let i = 0; i < 4; i++) {
      state = W.act(state, 'advance');
      const offer = state.mail.find(m => m.offerClub && !m.offerHandled);
      if (offer) return W.act(state, 'acceptJobOffer', offer.offerClub);
    }
  }
  return state;
}

/* The engine steps in seconds of match time. The browser runs a fine step; a headless
   season runs a coarse one (half a second) so ninety minutes cost a few hundred ticks.
   The match, the statistics and the settlement are the same code either way. */
function playFixture(state) {
  return H.playFixture(state);
}

const roundTrip = s => JSON.parse(JSON.stringify(s));

function run(limit = 400) {
  let s = W.activate(W.create(profile, 'season-' + Date.now())) || W.create(profile, 'season');
  s = H.appoint(s);
  if (!s.club) throw new Error('no appointment');
  const club = s.club.name;
  const season = Y.season(s.day);
  const startFund = s.fund;
  const report = { club, season, day: s.day, fundStart: Math.round(startFund), matches: [], errors: [], saved: null, nextSeason: null };

  let saved = false;
  for (let guard = 0; guard < limit; guard++) {
    if (Y.season(s.day) !== season) break;
    const r = playFixture(s);
    if (r.played) report.matches.push(r.played);
    s = r.state;
    try { s = W.act(s, 'advance'); } catch (e) { report.errors.push(`day ${s.day}: ${e.message}`); }
    /* half way through the season, save and reload exactly as the browser would */
    if (!saved && report.matches.length >= 9) {
      const before = Book.ledger(s);
      const clone = roundTrip(s);
      W.activate(clone);
      const after = Book.ledger(clone);
      report.saved = {
        day: before.day === after.day, table: JSON.stringify(before.table) === JSON.stringify(after.table),
        fund: before.money.fund === after.money.fund, contracts: before.contracts.total === after.contracts.total,
        mail: s.mail.length === clone.mail.length, books: JSON.stringify(s.books) === JSON.stringify(clone.books),
      };
      saved = true;
    }
  }
  report.seasonEnd = { day: s.day, season: Y.season(s.day) };
  report.fundEnd = Math.round(s.fund);
  report.ledger = Book.ledger(s);
  report.summary = Book.summary(s);
  report.books = s.books;
  /* the new season has to be playable too */
  for (let i = 0; i < 60 && !L.fixture(s); i++) s = W.act(s, 'advance');
  const first = playFixture(s);
  report.nextSeason = { day: s.day, season: Y.season(s.day), played: first.played, ledger: Book.ledger(first.state).table };
  s = first.state;
  report.final = Book.summary(s);
  report.goals = report.matches.reduce((n, m) => n + m.score[0] + m.score[1], 0);
  report.errors = report.errors.slice(0, 5);
  return report;
}

if (require.main === module) {
  const t0 = Date.now();
  const out = run();
  out.ms = Date.now() - t0;
  console.log(JSON.stringify({ ...out, matches: out.matches.length, scoreline: out.matches.slice(0, 3) }, null, 1));
}
module.exports = { run, playFixture, profile };
