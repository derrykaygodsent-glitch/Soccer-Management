/* Headless play. The browser drives the engine with a fine step and a frame clock;
   tests and probes drive the same engine without a screen, so this module owns the
   only piece of harness logic they share: how to run ninety minutes of match time,
   and how to get a career to a job and to a fixture.
   Nothing here changes the simulation - it only calls it. */
const path = require('path');
const src = name => require(path.join(__dirname, '..', 'src', name));
const W = src('manager-life');
const L = src('league-matchday');

const PROFILE = (name = 'Ari Mensah') => ({
  name, age: 30, gender: 'Male', nation: 'Gana', job: 'Community coach',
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
function appoint(state) {
  for (const club of W.nations.Gana.slice(0, 6)) {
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

function career(id = 'headless-' + Date.now(), profile = PROFILE()) {
  let s = W.activate(W.create(profile, id)) || W.create(profile, id);
  return appoint(s);
}

module.exports = { W, L, PROFILE, appoint, career, runMatch, playFixture, playNext };
