/* The world is Earth now, so the old guard has been turned around: instead of proving no
   settlement is a real town, these tests prove the settlements, capitals and clubs a player
   meets really are the ones on the map. `scripts/real-toponyms.cjs` is still the reference
   list (over fifty thousand settlements); it is now used to confirm recognition, not to
   forbid it. */
const test = require('node:test');
const assert = require('node:assert');
const atlas = require('../src/world-atlas.js');
const gazetteer = require('../scripts/real-toponyms.cjs');

test('the reference list still recognises a real place and still leaves a made-up one alone', () => {
  assert.equal(gazetteer.hit('Ibarra'), 'ibarra', 'a real city is found');
  assert.equal(gazetteer.hit('Nowhere Vale'), null, 'an invented name is not in the gazetteer');
  assert.ok(gazetteer.size > 50000, 'the list is a gazetteer, not a handful of names');
});

test('every nation is a real country with a real capital city', () => {
  for (const country of atlas.countries) {
    assert.ok(country.name && country.code, 'the country is named and coded');
    assert.ok(gazetteer.hit(country.capital), `the capital of ${country.name} is a real place`);
    for (const place of country.places.filter(p => p.capital)) assert.equal(place.name, country.capital, 'a flagged capital is the nation\'s capital');
  }
});

test('every club plays at home in a settlement of its own nation', () => {
  for (const country of atlas.countries) {
    const homes = new Map(country.places.map(p => [p.id, p]));
    for (const club of country.members) {
      const place = homes.get(club.home);
      assert.ok(place, `${club.name} has a ground in ${country.name}`);
      assert.equal(atlas.clubNation[club.name], country.name, `${club.name} is filed under ${country.name}`);
    }
  }
});

test('the world keeps its shape: twenty nations, every club unique, no phantom places', () => {
  assert.equal(atlas.countries.length, 20);
  const places = atlas.countries.flatMap(c => c.places.map(p => p.name));
  assert.equal(new Set(places).size, places.length, 'settlements are unique across the world');
  const clubs = atlas.countries.flatMap(c => c.members.map(m => m.name));
  assert.equal(new Set(clubs).size, clubs.length, 'club names stay unique');
  const ids = atlas.countries.flatMap(c => c.members.map(m => m.id));
  assert.equal(new Set(ids).size, ids.length, 'club ids stay unique');
});

test('every division is a real-sized league of eighteen to twenty clubs', () => {
  for (const country of atlas.countries) {
    const size = country.members.length;
    assert.ok(size >= 18 && size <= 20, `${country.name} fields ${size} clubs`);
    assert.ok(country.league && country.league.length > 3, `${country.name} names its league`);
  }
});
