/* Board confidence, supporter trust and the dressing room are read from the season,
   not left at fifty. Every number here is evidence: the table, the last five results,
   the money in the account and the mood of the squad itself. */
(function (g) {
  'use strict';
  const W = () => g.TLManagerLife || require('./manager-life');
  const Dyn = () => g.TLDynamics || require('./team-dynamics');
  const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(v)));

  const nationOf = s => {
    const list = W().nations || {};
    return Object.keys(list).find(k => list[k].includes(s.club?.name)) || s.profile?.nation || null;
  };
  function ladder(s) {
    if (!s.club) return [];
    try { return W().table(nationOf(s), s.day) || []; } catch { return []; }
  }
  /* The league entries are keyed `season|nation|tier|round|leg` and always hold our
     score first, away score second, whichever ground the match was played on. */
  function results(s, count = 5) {
    const Y = g.TLTurnover || require('./season-turnover');
    let year = 0;
    try { year = Y.season(s.day); } catch { year = 0; }
    const rows = Object.entries(s.leagueScores || {})
      .filter(([key]) => key.split('|')[0] === String(year))
      .sort((a, b) => (Number(a[0].split('|')[3]) || 0) - (Number(b[0].split('|')[3]) || 0))
      .map(([, v]) => (Array.isArray(v?.score) ? v.score : null))
      .filter(Boolean);
    return rows.slice(-count);
  }
  /* The table already keeps a form string for the club; when matches were recorded
     here as well the two agree, and when a fixture was simmed by the league the table
     is still the record. */
  function formPoints(s) {
    const mine = ladder(s).find(r => r.name === s.club?.name);
    if (mine && Array.isArray(mine.form) && mine.form.length) {
      const marks = mine.form.slice(-5);
      const points = marks.reduce((n, m) => n + (m === 'W' ? 3 : m === 'D' ? 1 : 0), 0);
      return { points, played: marks.length, text: marks.join(' ') };
    }
    const list = results(s);
    if (!list.length) return { points: 0, played: 0, text: '·' };
    const marks = list.map(([us, them]) => (us > them ? 'W' : us === them ? 'D' : 'L'));
    const points = marks.reduce((n, m) => n + (m === 'W' ? 3 : m === 'D' ? 1 : 0), 0);
    return { points, played: marks.length, text: marks.join(' ') };
  }
  function mood(s) {
    const people = (s.roster || []).map(id => W().pool.find(p => p.id === id)).filter(Boolean);
    if (!people.length) return 50;
    try {
      const snap = Dyn().snapshot(s, people);
      const values = people.map(p => { const v = snap.players?.[p.id] || {}; return ((v.mood ?? 65) + (v.settled ?? 65)) / 2; });
      return clamp(values.reduce((n, v) => n + v, 0) / values.length);
    } catch { return 50; }
  }
  /* Expected finish: the promise made to the board at appointment, otherwise mid-table. */
  function expectation(s, rank, clubs) {
    const target = Number(s.club?.promise?.target) || 0;
    if (target > 0) return target;
    return Math.max(1, Math.ceil((clubs || 12) / 2)) || Math.max(1, rank);
  }
  function refresh(s) {
    if (!s.club || s.legacy?.exit) return s;
    if (!s.media) s.media = {};
    const table = ladder(s);
    const clubs = table.length || 12;
    const mine = table.find(r => r.name === s.club.name);
    const rank = mine ? table.indexOf(mine) + 1 : 0;
    const expected = expectation(s, rank || clubs, clubs);
    const form = formPoints(s);
    const played = mine?.p || 0;
    /* Before a ball is kicked the table is only an alphabetical guess, so nothing is
       read from it. Once matches are played the position and the form carry weight. */
    const weight = Math.min(1, played / 6);
    const formFactor = form.played ? (form.points / (form.played * 3) - 0.5) * 24 * weight : 0;
    /* Before a ball is kicked the last finish is the evidence: a manager who ended
       the season in the bottom three starts the next one with the board watching. */
    const last = s.media?.lastSeason;
    const carry = !played && last && last.year === (() => { try { return (g.TLTurnover || require('./season-turnover')).season(s.day); } catch { return 0; } })() ? last.rank : 0;
    const placeFactor = played && rank ? (expected - rank) * 3 * weight : carry ? (expected - carry) * 2 : 0;
    const money = s.fund >= 0 ? 6 : -18;
    s.media.boardTrust = clamp(50 + placeFactor + formFactor * 0.6 + money);
    s.media.supporterTrust = clamp(50 + placeFactor * 0.8 + formFactor);
    s.media.dressingRoom = mood(s);
    s.media.form = form.text;
    s.media.position = rank || null;
    s.media.expected = expected;
    return s;
  }
  /* Plain language for the board screen and for the season letter. */
  function status(s) {
    const trust = Number((g.TLFounders || require('./founders-committee')).boardTrust(s));
    if (trust >= 75) return { label: 'Delighted', tone: 'good' };
    if (trust >= 60) return { label: 'Satisfied', tone: 'good' };
    if (trust >= 42) return { label: 'Stable', tone: 'muted' };
    if (trust >= 28) return { label: 'Concerned', tone: 'warn' };
    return { label: 'Under pressure', tone: 'bad' };
  }
  const api = { refresh, status, results, formPoints, mood, nationOf, ladder, expectation };
  g.TLConfidence = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
