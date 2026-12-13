/* The world, assembled.

   This file used to hold the whole map: twenty nations that were close cousins of real
   countries, each with five cities and five clubs named after them. That is gone. The world is
   now entirely ours - invented nations, invented places, clubs named the way clubs are named -
   and it lives in `src/world-atlas.js`. This file only assembles the universe the rest of the
   game reads: countries, places, clubs, flags, rivalries and the competitions between them.
   Kept as its own module because every screen already asks for `TLMeridian`. */
(function (g) {
  'use strict';
  const atlas = g.TLWorldAtlas || require('./world-atlas');

  const universe = {
    version: atlas.version,
    continents: atlas.continents,
    countries: atlas.countries,
    flags: atlas.flags,
    rivalries: atlas.rivalries,
    pools: atlas.pools,
    byName: atlas.byName,
    byCode: atlas.byCode,
    clubNation: atlas.clubNation,
    divisionSize: atlas.divisionSize,
    divisions: atlas.divisions,
    domestic: atlas.domestic,
    global: atlas.global,
    /* Three associations run a full national league from the first season - the richest, and the
       ones whose history the world tells first. The rest begin as district fields and grow into
       theirs. The value is only ever tested for truth. */
    majorAssociations: Object.fromEntries(['Ambara', 'Costera', 'Kaitan'].map(n => [n, n + ' Premier League'])),
  };

  g.TLMeridian = universe;
  if (typeof module !== 'undefined') module.exports = universe;
})(typeof window === 'undefined' ? globalThis : window);
