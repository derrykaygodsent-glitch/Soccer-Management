/* Headless play. The browser drives the engine with a fine step and a frame clock;
   tests and probes drive the same engine without a screen, so this module owns the
   only piece of harness logic they share: how to run ninety minutes of match time,
   and how to get a career to a job and to a fixture.
   Nothing here changes the simulation - it only calls it. */
const path = require('path');
const src = name => require(path.join(__dirname, '..', 'src', name));
const W = src('manager-life');
const L = src('league-matchday');
const F = src('fa-season'), Y = src('season-turnover');

const PROFILE = (name = 'Ari Mensah') => ({
  name, age: 30, gender: 'Male', nation: 'Ghana', job: 'Community coach',
  marital: 'Single', children: [], face: 'Oval', skin: 'Brown',
  path: 'apply', ambition: 'existing', circumstances: 'modest',
});

/* Ninety minutes at a coarse step, with a finer step whenever a set piece is waiting
   for players to take up position. Coarse steps keep a whole season affordable; the
   fine fallback keeps penalties and free kicks from stalling. */
function runMatch(m, limit = 400000) {
  let dt = 0.5, stall = 0, phase = m.phase, ticks = 0;
  while (m.phase !== 'fulltime' && ticks++ < limit) {
    if (m.phase === 'halftime') m.continueSecondHalf();
    m.step(dt);
    if (m.phase === phase) {
      stall++;
      if (phase !== 'open' && stall > 240) { dt = 0.025; stall = 0; }
    } else {
      if (phase !== 'open') dt = 0.5;
      phase = m.phase;
      stall = 0;
    }
  }
  return m;
}

/* Play the fixture that is due today, if there is one. */
function playFixture(state) {
  const f = L.fixture(state);
  if (!f || f.day !== state.day) return { state, played: null };
  const m = runMatch(L.replay(f, state));
  if (m.phase !== 'fulltime') throw new Error(`match did not finish: ${m.phase} (${f.key})`);
  /* score is always the manager's club first, whichever end the match was played at */
  const ours = m.teams[f.own]?.score ?? 0, theirs = m.teams[1 - f.own]?.score ?? 0;
  return { state: L.finish(state, f, m), played: { key: f.key, home: !!f.own, team: f.team, host: f.host, score: [ours, theirs] } };
}

/* Walk the calendar until a fixture is due, playing anything that comes up. */
function playNext(state, maxDays = 200) {
  for (let i = 0; i < maxDays; i++) {
    const r = playFixture(state);
    state = r.state;
    if (r.played) return { state, played: r.played };
    state = W.act(state, 'advance');
  }
  return { state, played: null };
}

/* Apply for work and take the first job that is offered. */
/* A board can say no, so this keeps knocking: the manager's own nation first, then the world,
   and it only stops when the contract is signed. Interview answers that travel well are used -
   a clear priority and candour - because the point is to reach the job, not to model a refusal. */
/* Only clubs with football left to play. A job at a club whose season ended in October is a
   job with nothing to do, and every test that walks to the next fixture would walk for ever. */
function playable(state, nation, club) {
  try {
    const fixtures = F.fixtures(state, nation, Y.season(state.day));
    return fixtures.some(f => (f.team === club || f.host === club) && f.day >= state.day);
  } catch { return true; }
}

function appoint(state) {
  const home = state.profile?.nation;
  const order = [home, ...W.atlas.countries.map(c => c.name).filter(n => n !== home)];
  /* Knock on every door in the nation, smallest club first: an unqualified manager is turned down
     by the biggest board in the country and hired by the one that needs him. */
  for (const nation of order) {
    const clubs = (W.nations[nation] || []).filter(c => playable(state, nation, c)).slice().reverse();
    for (const club of clubs) {
      for (const answer of ['budget|transparent', 'academy|transparent', 'promotion|transparent']) {
        let next = state;
        try { next = W.act(next, 'apply', club); } catch { break; }
        for (let i = 0; i < 14 && !next.interview && !next.club; i++) next = W.act(next, 'advance');
        if (next.club) return next;
        if (!next.interview) break;
        try { next = W.act(next, 'answer', answer); } catch { break; }
        for (let i = 0; i < 4; i++) {
          next = W.act(next, 'advance');
          const offer = next.mail.find(m => m.offerClub && !m.offerHandled);
          if (offer) return W.act(next, 'acceptJobOffer', offer.offerClub);
          if (next.club) return next;
          if (!next.interview) break;
        }
      }
    }
  }
  return state;
}

/* A career's id is its seed, so it must be stable: a wall-clock id makes a test pass in the
   morning and fail after lunch. Ids are numbered inside the process instead. */
let careers = 0;
function career(id = 'headless-' + (++careers), profile = PROFILE()) {
  let s = W.activate(W.create(profile, id)) || W.create(profile, id);
  return appoint(s);
}

module.exports = { W, L, PROFILE, appoint, career, runMatch, playFixture, playNext };
