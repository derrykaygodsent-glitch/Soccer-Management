/* The world's data version, and the copy a career keeps of it.
 *
 * The squads come from the real game database and they change: a January transfer, a rating update,
 * a new season. This file is how a career can be up to date without any of that reaching a save that
 * is already running. When a career is created (and again when it takes a job at a new club) the
 * rows for the clubs it can see are copied into the save. From then on the save reads its own copy:
 * a newly published squad list reaches new careers, never an existing one.
 */
(function (g) {
  'use strict';

  const inlined = /* @WORLD_VERSION@ */ null;
  const manifest = inlined || (typeof require === 'function' ? require('./world-version.json') : {}) || {};
  const version = () => manifest.dataVersion || 'unversioned';
  const info = () => ({ version: version(), season: manifest.season || '', snapshot: manifest.snapshot || '', sources: manifest.sources || [], counts: manifest.counts || {} });

  const row = p => [p.id, p.name, p.pos, p.age, p.num, Number.isFinite(p.ovr) ? p.ovr : null, ...Object.values(p.attrs || {})];

  /* Copy the clubs' players into the save. Called once per club; a player already frozen is left
     alone, so a save that has been running for seasons does not have its own history rewritten. */
  function pin(s, players, clubs) {
    if (!s || !Array.isArray(players)) return s;
    s.worldData = s.worldData || { version: version(), keys: Object.keys(players[0]?.attrs || {}), players: [] };
    const known = new Set(s.worldData.players.map(r => r[0]));
    const wanted = clubs && clubs.length ? new Set(clubs) : null;
    for (const p of players) {
      if (!p.club || known.has(p.id)) continue;
      if (wanted && !wanted.has(p.club)) continue;
      known.add(p.id);
      s.worldData.players.push(row(p));
    }
    return s;
  }

  /* Put the save's own copy back over the current database. A player the save has never frozen
     (a new signing, a player who arrived through the transfer market) keeps the current data. */
  function apply(s, players) {
    const frozen = s && s.worldData && Array.isArray(s.worldData.players) ? s.worldData.players : null;
    if (!frozen || !frozen.length) return players;
    const keys = s.worldData.keys || Object.keys(players[0]?.attrs || {});
    const byId = new Map(frozen.map(r => [r[0], r]));
    return players.map(p => {
      const f = byId.get(p.id);
      if (!f) return p;
      const [, name, pos, age, num, ovr, ...values] = f;
      return { ...p, name, pos, age, num, ovr, attrs: Object.fromEntries(keys.map((k, i) => [k, values[i]])) };
    });
  }

  /* What the save is playing, in words a manager can read: "FC27, June 2026 rules" is fine, a hash
     is not. */
  function label(s) {
    const data = s && s.worldData ? s.worldData.version : version();
    return `Squads: ${String(data).replace(/^fc27-/, 'FC27 ')}`;
  }

  g.TLWorldVersion = { version, info, pin, apply, label, manifest };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.TLWorldVersion;
})(typeof window === 'undefined' ? global : window);
