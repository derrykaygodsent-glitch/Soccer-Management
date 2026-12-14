/* People.

   The world holds millions of footballers, coaches, journalists and neighbours, so nobody can
   ship a list of them. This module invents one on demand: give it a seed and a place, and it
   returns the same person every time.

   Two rules make the world feel like a world rather than twenty national teams.

   One: people move. A club in England is not twenty-two Englishmen. Most of its squad is local,
   a good share arrived from the same continent, and the rest came from anywhere - exactly how
   a real league looks. The name follows the person's heritage, not their shirt: a Kavoran
   family three generations in United States still names its sons from Kavoran pools, and the player
   reads `foreign-born` because the game cares where he was formed.

   Two: names cluster in tribes. Every nation carries three naming traditions, each with its own
   given names and surnames, so a Ghana squad reads Ghanaian, a Japan squad reads Japan, and a
   mixed dressing room reads mixed without anybody having to explain it.

   Breadth: twenty nations x twenty-four given names x twenty-four surnames is 576 name shapes
   in every nation and more than eleven thousand across the world - and the same name belongs to
   more than one person, which it does in life too. Identity is the id, never the name. */
(function (g) {
  'use strict';
  const atlas = g.TLWorldAtlas || require('./world-atlas');

  const hash = s => {
    let h = 2166136261 >>> 0;
    s = String(s);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  };
  const mulberry32 = a => () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rand = seed => mulberry32(hash(seed));
  const pick = (rnd, list) => list[Math.min(list.length - 1, (rnd() * list.length) | 0)];

  const countries = atlas.countries;
  const byCode = atlas.byCode || Object.fromEntries(countries.map(c => [c.code, c]));

  /* Every naming tradition in the world, flattened, with the nation it belongs to. */
  const TRIBES = [];
  for (const c of countries) {
    for (const [tribe, given, family] of c.tribes) {
      TRIBES.push({ nation: c.name, code: c.code, continent: c.continent, tribe, given, family });
    }
  }
  const nationTribes = Object.fromEntries(countries.map(c => [c.code, TRIBES.filter(t => t.code === c.code)]));
  const codesByContinent = {};
  for (const c of countries) (codesByContinent[c.continent] ||= []).push(c.code);

  /* Where a person's family comes from, given the country they play in. */
  const WEIGHTS = {};
  function weights(code) {
    if (WEIGHTS[code]) return WEIGHTS[code];
    const home = byCode[code];
    const rows = [];
    const add = (c, w) => rows.push([c.code, w]);
    if (home) add(home, 0.55);
    const same = (home ? codesByContinent[home.continent] || [] : []).filter(x => x !== code);
    same.forEach(x => add(byCode[x], 0.20 / Math.max(1, same.length)));
    const rest = countries.filter(c => c.code !== code && !same.includes(c.code));
    rest.forEach(c => add(c, 0.25 / Math.max(1, rest.length)));
    return (WEIGHTS[code] = rows);
  }

  function heritage(clubCode, rnd) {
    const rows = weights(clubCode);
    let v = rnd(), total = rows.reduce((n, r) => n + r[1], 0);
    v *= total;
    for (const [code, w] of rows) { if ((v -= w) < 0) return code; }
    return rows[0][0];
  }

  const nationOf = value => {
    if (!value) return null;
    if (byCode[value]) return value;
    const byName = countries.find(c => c.name === value || c.adjective === value);
    return byName ? byName.code : null;
  };

  /* A club's country: an atlas club id starts with its nation code, and atlas club names are
     unique, so a name is enough for squads built from a bare club record. */
  const clubNation = (club, seed) => {
    if (typeof club === 'number') return countries[club % countries.length].code;
    if (!club) return countries[hash(seed) % countries.length].code;
    const m = /^([A-Z]{3})-/.exec(club);
    if (m && byCode[m[1]]) return m[1];
    const direct = nationOf(club);
    if (direct) return direct;
    /* `atlas.clubNation` is keyed by club name and holds the nation's name, so it has to be
       resolved back to a code: every caller expects a code, and heritage weights are keyed by
       one. Returning the name here made a named club fall back to a random country, which is
       how a Ghanaian club ended up with no Ghanaian in it. */
    const named = atlas.clubNation;
    if (named && named[club]) { const code = nationOf(named[club]); if (code) return code; }
    const c = countries.find(c => (c.members || []).some(x => x.name === club));
    if (c) return c.code;
    return countries[hash(String(club) + (seed || '')) % countries.length].code;
  };

  /* One person. `seed` may be any stable string or number. */
  function person(seed, opts) {
    opts = opts || {};
    const rnd = rand(seed);
    /* `home` is where the club plays, `club` is its name; a named club resolves through the
       atlas, and a caller that only knows the country can say so directly. */
    const club = clubNation(opts.home || opts.club, seed);
    const from = nationOf(opts.nation) || heritage(club, rnd);
    const tribes = nationTribes[from];
    const tribe = opts.tribe ? (tribes.find(t => t.tribe === opts.tribe) || pick(rnd, tribes)) : pick(rnd, tribes);
    const country = byCode[from];
    const given = opts.given || pick(rnd, tribe.given);
    /* Most surnames stay inside the family's tradition; a good share cross over, the way a
       marriage, a move or a spelling does inside any country. */
    const family = opts.family || (rnd() < 0.7 ? pick(rnd, tribe.family) : pick(rnd, pick(rnd, country.tribes)[2]));
    const name = given + ' ' + family;
    return {
      name, given, family,
      tribe: tribe.tribe,
      nation: country.name,
      code: from,
      continent: country.continent,
      clubNation: byCode[club] ? byCode[club].name : '',
      foreignBorn: from !== club,
    };
  }

  const name = (seed, opts) => person(seed, opts).name;
  const givenName = (seed, opts) => person(seed, opts).given;
  const surname = (seed, opts) => person(seed, opts).family;

  /* A squad for a club: same country first, then the continent, then the world. */
  function squad(seed, club, count) {
    const out = [];
    for (let i = 0; i < (count || 18); i++) out.push(person(seed + ':' + i, { club }));
    return out;
  }

  const GIVEN = [...new Set(TRIBES.flatMap(t => t.given))];
  const FAMILY = [...new Set(TRIBES.flatMap(t => t.family))];

  const api = {
    version: '1.0',
    hash, rand, pick,
    countries, TRIBES, GIVEN, FAMILY,
    nationTribes, weights, heritage, nationOf, clubNation,
    person, name, givenName, surname, squad,
  };
  g.TLWorldPeople = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
