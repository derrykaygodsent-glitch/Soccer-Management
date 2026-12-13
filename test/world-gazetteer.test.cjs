/* A name that is also a real town leaks Earth into an invented world: a reader from that region
   reads it as their own place, and the fiction turns into a stand-in for real football. The atlas
   is hand-written, so the check cannot be a review — it is this test, run against a generated
   list of real place names (see `scripts/gazetteer.cjs`). */
const test = require('node:test');
const assert = require('node:assert');
const atlas = require('../src/world-atlas.js');
const gazetteer = require('../scripts/real-toponyms.cjs');

/* A nation's name is a key inside every saved career (`profile.nation`, `nations[...]`, the
   catalogue's nation column), so renaming one is a migration, not an edit. These are the names
   that collide, kept deliberately and listed here so a new collision cannot hide among them. */
const NATIONS_KEPT = ['Altamira'];

test('the collision check still recognises a borrowed name and still allows invented ones', () => {
  assert.equal(gazetteer.hit('Ibarra'), 'ibarra', 'a real city is caught');
  assert.equal(gazetteer.hit('Andean FC'), 'andean', 'a borrowed word inside a club is caught');
  assert.equal(gazetteer.hit('Ironhollow United'), null, 'an invented club is allowed');
  assert.equal(gazetteer.hit('Albion'), 'albion', 'a bare real place name is still a place');
  assert.equal(gazetteer.hit('Thornvale Albion'), null, 'but a football suffix may use the word');
  assert.ok(gazetteer.size > 50000, 'the list is a gazetteer, not a handful of names');
});

test('no settlement or club in the atlas reuses a real place name', () => {
  const hits = [];
  for (const country of atlas.countries) {
    for (const place of country.places) {
      const why = gazetteer.hit(place.name);
      if (why) hits.push(`settlement ${place.name} (${country.name}) collides with "${why}"`);
    }
    for (const club of country.members) {
      const why = gazetteer.hit(club.name);
      if (why) hits.push(`club ${club.name} (${country.name}) collides with "${why}"`);
    }
  }
  assert.deepEqual(hits, [], 'rename the settlement or club, then run scripts/gazetteer.cjs again');
});

test('nation names are clean apart from the ones saved careers still carry', () => {
  const collisions = atlas.countries.filter(country => gazetteer.hit(country.name)).map(country => country.name);
  assert.deepEqual(collisions.sort(), NATIONS_KEPT.slice().sort());
});

test('a renamed settlement keeps its nation\'s shape and stays unique', () => {
  const names = atlas.countries.flatMap(country => country.places.map(place => place.name));
  assert.equal(names.length, 100);
  assert.equal(new Set(names).size, 100, 'settlements are unique across the world');
  const clubs = atlas.countries.flatMap(country => country.members.map(club => club.name));
  assert.equal(new Set(clubs).size, clubs.length, 'club names stay unique');
});
