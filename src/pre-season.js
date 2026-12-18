/* The ten weeks between the last league match and the next opener are part of the job.
   The club arranges its own friendlies so the calendar never goes dead after the final
   whistle: three dates, three local opponents, and a letter from the secretary.
   Everything here reuses the friendly that already exists in the field desk, so the
   match, the report and the dressing-room consequences are the ones the game already has. */
(function (g) {
  'use strict';
  const W = () => g.TLManagerLife || require('./manager-life');
  const F = () => g.TLFASeason || require('./fa-season');
  const Y = () => g.TLTurnover || require('./season-turnover');
  const Fld = () => g.TLFieldwork || require('./scouting-travel');
  const D = () => g.TLData || require('./data.js');

  function nation(s) {
    if (s.club?.owner) return s.profile?.nation || null;
    return Object.keys(W().nations || {}).find(n => W().nations[n].includes(s.club?.name)) || null;
  }
  /* The next opening day and the season it belongs to. */
  function window(s) {
    const n = nation(s);
    if (!n) return null;
    const next = Fld().preseason(s);
    return { n, season: next.y, opening: next.opening, days: next.opening - s.day };
  }
  /* Three dates inside the ten-week window, never on a league matchday. */
  function dates(s, n, season, opening) {
    /* Four dates in whatever pre-season is left, never later than a week before the opener. */
    const gap = Math.max(21, opening - s.day);
    const spacing = [0.9, 0.65, 0.4, 0.15].map(share => opening - Math.max(7, Math.round(gap * share)));
    const fixtures = F().fixtures(s, n, season);
    return spacing.filter(day => day > s.day && !fixtures.some(f => f.day === day && (f.team === s.club?.name || f.host === s.club?.name)));
  }
  function opponents(s, n, season, count) {
    const pool = F().clubs(s, n, season).filter(name => name !== s.club?.name);
    if (!pool.length) return [];
    /* A seeded shuffle, not a walk with a stride: a stride that shares a factor with the size
       of the league can revisit the same three clubs for ever, and leagues here are not all the
       same size. */
    const seed = D().seedFor('preseason:' + s.id + ':' + season);
    let a = seed >>> 0;
    const rnd = () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const draw = pool.slice();
    for (let i = draw.length - 1; i > 0; i--) {
      const j = (rnd() * (i + 1)) | 0;
      [draw[i], draw[j]] = [draw[j], draw[i]];
    }
    return draw.slice(0, Math.min(count, draw.length));
  }
  /* Called as the season turns over: put the friendlies in the diary. */
  function arrange(s) {
    if (!s.club || s.legacy?.exit) return s;
    const w = window(s);
    if (!w || w.season < Y().season(s.day)) return s;
    if (s.preSeason && s.preSeason.opening === w.opening) return s;
    const days = dates(s, w.n, w.season, w.opening);
    const hosts = opponents(s, w.n, w.season, days.length);
    const friendlies = days.slice(0, hosts.length).map((day, i) => ({ day, host: hosts[i], played: false }));
    s.preSeason = { season: w.season, opening: w.opening, friendlies, arranged: s.day };
    if (friendlies.length) {
      const list = friendlies.map(f => `${f.host} (${W().date(f.day)})`).join(', ');
      s.mail.unshift({
        day: s.day,
        from: 'Club secretary',
        topic: 'preseason',
        text: `Pre-season is arranged: friendlies away at ${list}. The league opens on ${W().date(w.opening)}. Play them from Matches to build sharpness.`,
      });
    }
    return s;
  }
  /* Every morning: if a friendly is due today, put it on the board. */
  function morning(s) {
    if (!s.club || s.legacy?.exit) return s;
    if (s.preSeason && s.friendly?.result && s.friendly.day) settled(s, s.friendly.day);
    const w = window(s);
    if (!s.preSeason) {
      if (w && w.days > 0 && w.days <= 70 && w.season === Y().season(s.day)) arrange(s);
      return s;
    }
    if (s.preSeason.opening !== w?.opening) {
      /* a new pre-season has begun */
      arrange(s);
      return s;
    }
    const due = s.preSeason.friendlies.find(f => f.day === s.day && !f.played);
    if (!due) return s;
    const live = s.friendly && s.friendly.day === s.day && !s.friendly.result;
    if (live) return s;
    s.friendly = { day: due.day, team: s.club.name, host: due.host };
    return s;
  }
  /* What is still to come, for the ledger and the club screens. */
  function next(s) {
    const fresh = f => !f.played && f.day >= s.day && !(s.friendly?.day === f.day && s.friendly?.result);
    const list = (s.preSeason?.friendlies || []).filter(fresh);
    return list.length ? { ...list[0], opening: s.preSeason.opening } : null;
  }
  /* The result of a friendly is the record of it: mark the diary entry as played. */
  function settled(s, day) {
    const entry = (s.preSeason?.friendlies || []).find(f => f.day === day);
    if (entry) entry.played = true;
    return s;
  }
  const api = { arrange, morning, next, settled, window, nation };
  g.TLPreSeason = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
