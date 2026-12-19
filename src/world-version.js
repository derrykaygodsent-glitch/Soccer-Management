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

  const reviewed = /* @VERIFIED_SQUADS@ */ null || require('./data/verified-squads.json');
  const rosterEdition = () => reviewed.latest;
  // Releases are append-only deltas. Older careers resolve the same chain they started with.
  function editionClubs(key) {
    if (!Object.hasOwn(reviewed.editions,key)) return null;
    const chain=[], seen=new Set();
    while (key) {
      if (seen.has(key)||!Object.hasOwn(reviewed.editions,key)) throw Error('Invalid squad edition history');
      seen.add(key);
      chain.unshift(reviewed.editions[key]);
      key=reviewed.parents?.[key];
    }
    const clubs=Object.create(null);
    for (const batch of chain) {
      Object.assign(clubs,batch);
      for (const roster of Object.values(batch)) for (const move of roster.loanMoves||[]) {
        const name=Object.keys(clubs).find(name=>clubs[name].clubId===move.fromClubId);
        if (!name) continue;
        const from=clubs[name], values={...from.values};
        delete values[move.playerId];
        clubs[name]={...from,players:from.players.filter(row=>row[0]!==move.playerId),...(from.values?{values}:{})};
      }
    }
    return clubs;
  }
  const reviewedClubs = edition => Object.keys(editionClubs(edition)||{});
  const squadReview = (s, club) => {const clubs=editionClubs(s?.rosterEdition);return clubs&&Object.hasOwn(clubs,club)?clubs[club]:null;};

  // A published market value is a dated estimate, not a completed fee. The figure is kept
  // exactly as its source records it — the same number, never converted into another currency.
  const market = reviewed.marketValues || {};
  function valuation(player, data, previous, roster) {
    const ability = data.ROLE_WEIGHTS[player.pos](player.attrs);
    const id = /^m1:([^:]+):verified:([^:]+)$/.exec(player.id);
    const inlineQuotes = ['flashscore','premier-league','laliga','serie-a','bundesliga','ligue-1','netherlands','liga-portugal'].includes(roster?.method);
    const quote = inlineQuotes && id && Object.hasOwn(roster.values || {},id[2]) ? roster.values[id[2]] : null;
    if (quote && !previous) return {value:quote.eur, marketReference:{...quote}};
    const price = !inlineQuotes && id && market.players?.[`${id[1]}:${id[2]}`];
    if (price && !previous) {
      const [eur, source, asOf] = price;
      return {value:eur, marketReference:{eur, url:market.sources[source], asOf, checked:market.checked}};
    }
    // A generated player is priced like the league he plays in: the club's own nation first,
    // so an academy graduate who carries a foreign heritage at home still meets the market
    // of the league that employs him.
    const league = (g.TLMeridian||require('./meridian')).clubNation?.[player.club];
    const profile = player.club && market.profiles?.[league || player.home || player.nation];
    if (!profile) return {value:Math.round((ability/50)**5*100000/100)*100, marketReference:null};
    if (previous?.id === player.id && (price || previous?.marketReference)) {
      // After time passes in a career, the result is simulated rather than an unchanged public quote.
      const before = data.ROLE_WEIGHTS[previous.pos](previous.attrs);
      return {value:Math.max(1000,Math.round(previous.value*Math.max(.8,Math.min(1.2,1+(ability-before)*.018-(player.age>30?.09:0)))/100)*100), marketReference:null};
    }
    const ageFactor = player.age < 19 ? .7 : player.age > 30 ? Math.max(.45, 1 - (player.age - 30) * .1) : 1;
    const roleFactor = player.pos === 'GK' ? .85 : 1;
    /* A generated player is priced like the league he plays in: the profile's baseline is the
       median figure that league's own sources record, each ability point past the middle is
       worth 4% of that baseline, and age and position factor it as before. For Ghana (baseline
       40,000) this is byte-for-byte the arithmetic the profile was authored with. */
    const euros = Math.round((profile.baselineEur * (1 + (ability-65)*.04) * ageFactor * roleFactor)/5000)*5000;
    const capped = profile.maxEur == null ? euros : Math.min(profile.maxEur, euros);
    return {value:Math.max(profile.minEur,capped), marketReference:null};
  }

  /* A reviewed club is a whole roster replacement, never a merge with national-pool names.
     For incomplete player attributes, use an in-game estimate, not a fabricated external rating. */
  function verifiedRows(edition, snapshot, data) {
    const clubs = editionClubs(edition);
    if (!clubs) return snapshot.rows;
    const removed = new Set(Object.values(clubs).flatMap(club=>club.excludeLegacyIds||[]));
    const rows = snapshot.rows.filter(r => !Object.hasOwn(clubs, r[2]) && !removed.has(r[0]));
    const keyFor = name => name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    for (const [club, roster] of Object.entries(clubs)) {
      const peers = snapshot.rows.filter(r => r[2] === club);
      const reserved = new Set(roster.players.map(p => p[4]).filter(Boolean));
      let spare = 1;
      const byName = new Map();
      if (['premier-league','laliga','serie-a','bundesliga','ligue-1','netherlands','liga-portugal'].includes(roster.method)) for (const peer of peers) {
        const key=keyFor(peer[3]);
        byName.set(key, byName.has(key)?null:peer);
      }
      for (const [key, name, role, age, num, nation] of roster.players) {
        const id = `m1:${roster.clubId}:verified:${key}`;
        const sameRole = peers.filter(row => row[4] === role);
        const model = sameRole.length ? sameRole : peers;
        const match = byName.get(key);
        const ratings = match && (match[4]==='GK')===(role==='GK') && age!=null && Math.abs(match[5]-age)<=2
          ? match.slice(7,7+snapshot.keys.length) : snapshot.keys.map((attr,i) => {
          const base = model.length ? model.reduce((total,row)=>total+row[7+i],0)/model.length : 8;
          const difference = (data.seedFor(id + ':' + attr) >>> 0) % 3 - 1;
          return Math.min(20,Math.max(1,Math.round(base + difference)));
        });
        while (reserved.has(spare)) spare++;
        const shirt = num || spare;
        reserved.add(shirt);
        rows.push([id,nation || roster.nation,club,name,role,age ?? 22,shirt,...ratings,null]);
      }
    }
    return rows;
  }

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

  // Append-only chain: an edition inherits every league pin in its own ancestry, never a later one.
  function inheritsEdition(edition, ancestor) {
    const seen = new Set();
    for (let key = edition; key && !seen.has(key); key = reviewed.parents?.[key]) {
      if (key === ancestor) return true;
      seen.add(key);
    }
    return false;
  }

  g.TLWorldVersion = { version, info, pin, apply, label, manifest, inheritsEdition, rosterEdition, squadReview, editionClubs, reviewedClubs, verifiedRows, valuation };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.TLWorldVersion;
})(typeof window === 'undefined' ? global : window);
