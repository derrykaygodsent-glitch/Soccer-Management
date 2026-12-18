/* The world Touchline plays in: twenty invented football nations.

   Nothing here borrows a real country, a real club or a real person. That is a deliberate
   choice, not a limitation: a world of our own cannot be wrong about history, cannot fall out
   of date, and cannot put somebody's badge or name where they did not ask for it. What it must
   do is feel lived in, so every nation has its own geography, its own flag, its own tribes,
   its own naming habits and its own football culture.

   Clubs are named the way football clubs are named - United, Rovers, Athletic, Sporting, FC -
   but never after a city. A supporter says "I follow Kotoko", not "I follow the team from
   Nordhavn". Places exist for grounds, maps and news; they do not name the clubs.

   Names come in tribes, because that is how a real country's surnames cluster: a Kavoran
   forward may be Kavu, Ndari or Sefo, and a Kavoran diaspora family in Ardenia keeps its
   surname for generations. `world-people.js` draws from these pools. */
(function (g) {
  'use strict';

  /* The canon lives in `world-real.js`: twenty real nations, their real top divisions, their cities
     and their naming habits. This file only builds the structures the game walks. */
  const REAL = g.TLWorldReal || require('./world-real');
  const NATIONS = REAL.NATIONS;

  const continents = REAL.CONTINENTS.map(([name, identity, competition]) => ({ name, identity, competition }));
  /* two spellings of one town (İzmir and Izmir, São Paulo and Sao Paulo) are one place */
  const placeKey = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const slug = s => String(s).toLowerCase().replaceAll(' ', '-').replace(/[^a-z0-9-]/g, '');

  /* A club line is "Club Name|City". Places are made from the clubs themselves, so every place has
     a club and no club is invented to fill a table. */
  const countries = NATIONS.map(([code, name, adjective, continent, flag, capital, association, clubs, tribes, derby]) => {
    const byCity = new Map(), byKey = new Map(), places = [], members = [];
    for (const line of clubs) {
      const cut = line.lastIndexOf('|');
      const clubName = line.slice(0, cut).trim(), city = line.slice(cut + 1).trim();
      let place = byCity.get(city);
      if (!place) {
        place = { id: code + '-' + slug(city), name: city, capital: city === capital, club: null };
        byCity.set(city, place);
        byKey.set(placeKey(city), place);
        places.push(place);
      }
      const member = { id: code + '-' + slug(clubName), name: clubName, home: place.id };
      if (!place.club) place.club = member;
      members.push(member);
    }
    /* The rest of the country: the football towns that do not host one of the twenty (Obuasi,
       Tamale, Cape Coast, Norwich, Málaga). They are settlements on the map and in the field
       guide, with no club of ours - a place is allowed to be a place. */
    const towns = [];
    for (const town of (REAL.TOWNS && REAL.TOWNS[code]) || []) {
      const key = placeKey(town);
      if (byKey.has(key)) continue;
      const place = { id: code + '-' + slug(town), name: town, capital: false, club: null };
      byKey.set(key, place);
      towns.push(place);
    }
    return {
      code, name, adjective, continent, capital, places, towns, settlements: places.concat(towns), flag, association,
      tribes: tribes.map(([tribe, given, family]) => [tribe, String(given).split(/\s+/), String(family).split(/\s+/)]),
      members,
      cups: REAL.CUPS[code] || [],
      derby: derby || null,
      league: REAL.LEAGUES[code] || name + ' Premier League',
    };
  });

  /* The season moves clubs. src/world-divisions.json is written from the current game database by
     scripts/ea-data.cjs and says which twenty clubs each measured top division actually holds this
     season, so a promoted side is in the league with its real squad and a relegated one is not.
     A club the canon has never had is added with the town the file gives it. */
  const DIVISIONS = (typeof require === 'function' ? require('./world-divisions.json') : (g.TLWorldDivisions || {})) || {};
  for (const country of countries) {
    const table = (DIVISIONS.countries || {})[country.code];
    if (!table || !Array.isArray(table.clubs) || table.clubs.length < 10) continue;
    const known = new Map(country.members.map(m => [m.name, m]));
    const byPlace = new Map(country.places.map(p => [placeKey(p.name), p]));
    const members = [];
    for (const entry of table.clubs) {
      const existing = known.get(entry.name);
      if (existing) { members.push(existing); known.delete(entry.name); continue; }
      const town = entry.city || entry.name;
      let place = byPlace.get(placeKey(town));
      if (!place) {
        place = { id: country.code + '-' + slug(town), name: town, capital: town === country.capital, club: null };
        byPlace.set(placeKey(town), place);
        country.places.push(place);
      }
      const member = { id: country.code + '-' + slug(entry.name), name: entry.name, home: place.id };
      if (!place.club) place.club = member;
      members.push(member);
    }
    if (members.length < 10) continue;
    country.members = members;
    /* A ground whose club went down is a town again, not a place with a club that no longer exists. */
    const hosted = new Map(members.map(m => [m.home, m]));
    const kept = [], dropped = [];
    for (const place of country.places) {
      const member = hosted.get(place.id);
      if (member) { place.club = member; kept.push(place); }
      else { place.club = null; dropped.push(place); }
    }
    const towns = country.towns.filter(t => !kept.some(p => placeKey(p.name) === placeKey(t.name)));
    for (const place of dropped) {
      if (towns.some(t => placeKey(t.name) === placeKey(place.name))) continue;
      towns.push({ ...place, capital: false, club: null });
    }
    country.places = kept;
    country.towns = towns;
    country.settlements = kept.concat(towns);
  }

  /* Every nation keeps its own derby, named the way that country names it. */
  const rivalries = [];
  for (const c of countries) {
    const ids = (c.derby || []).map(n => c.members.find(m => m.name === n)).filter(Boolean);
    if (ids.length < 2) continue;
    const [rname, nature] = REAL.DERBIES[c.code] || [c.capital + ' Derby', 'National'];
    rivalries.push({ name: rname, nature, clubs: [ids[0].id, ids[1].id] });
  }

  /* Name pools, flattened for the people generator. */
  const pools = Object.fromEntries(countries.map(c => [c.code, c.tribes.map(([tribe, given, family]) => ({ tribe, given, family }))]));

  const universe = {
    version: '4.0',
    NATIONS,
    continents,
    countries,
    flags: Object.fromEntries(countries.map(c => [c.code, c.flag])),
    rivalries,
    pools,
    divisionSize: 18,
    divisionSizeOf: Object.fromEntries(countries.map(c => [c.name, c.members.length])),
    leagueOf: Object.fromEntries(countries.map(c => [c.name, c.league])),
    divisions: ['Premier League', 'Championship', 'Regional League'],
    domestic: ['Domestic Cup', 'League Cup', 'Super Cup', 'Reserve League', 'Under-21 League', 'Under-18 League'],
    global: ['World Club Championship', 'International Nations Cup', 'Global Super Cup', 'Intercontinental Cup'],
    byName: Object.fromEntries(countries.map(c => [c.name, c])),
    byCode: Object.fromEntries(countries.map(c => [c.code, c])),
    clubNation: Object.fromEntries(countries.flatMap(c => c.members.map(m => [m.name, c.name]))),
  };

  // League membership is pinned to the same append-only edition as starting squads.
  // Do not mutate the baseline atlas: fixture IDs depend on the old club order.
  const lineups = /* @TOP_FLIGHT_LINEUPS@ */ null || require('./data/top-flight-lineups.json');
  const revised = Object.entries(lineups).flatMap(([code, editions]) => editions.map(lineup => {
    const old = universe.byCode[code], places = new Map();
    const members = lineup.clubs.map(([name, city]) => {
      const id = `${code}-${slug(city)}`;
      const member = {id: `${code}-${slug(name)}`, name, home: id};
      if (!places.has(id)) places.set(id, {id, name: city, capital: city === old.capital, club: member});
      return member;
    });
    const towns = [...new Map(old.settlements.filter(p => !places.has(p.id)).map(p => [p.id, {...p, club: null}])).values()];
    return {from: lineup.from, country: {...old, members, places: [...places.values()], towns, settlements: [...places.values(), ...towns]}};
  }));
  const versions = new Map(), editionAtlases = new Map();
  function forEdition(edition) {
    if (!edition) return universe;
    if (editionAtlases.has(edition)) return editionAtlases.get(edition);
    const version = g.TLWorldVersion || require('./world-version');
    const chosen = new Map();
    // Revisions for one country are listed oldest first. Only ancestors of the save can apply.
    for (const revision of revised) {
      if (version.inheritsEdition(edition, revision.from)) chosen.set(revision.country.code, revision);
    }
    if (!chosen.size) return universe;
    const key = JSON.stringify([...chosen].map(([code, r]) => [code, r.from]));
    if (!versions.has(key)) {
      const current = countries.map(c => chosen.get(c.code)?.country || c);
      versions.set(key, {...universe, countries: current,
        byName: Object.fromEntries(current.map(c => [c.name, c])),
        byCode: Object.fromEntries(current.map(c => [c.code, c])),
        divisionSizeOf: Object.fromEntries(current.map(c => [c.name, c.members.length])),
        clubNation: Object.fromEntries(current.flatMap(c => c.members.map(m => [m.name, c.name]))),
      });
    }
    const selected = versions.get(key);
    editionAtlases.set(edition, selected);
    return selected;
  }
  universe.forEdition = forEdition;
  universe.allCountries = [...countries, ...revised.map(r => r.country)];
  g.TLWorldAtlas = universe;
  if (typeof module !== 'undefined') module.exports = universe;
})(typeof window === 'undefined' ? globalThis : window);
