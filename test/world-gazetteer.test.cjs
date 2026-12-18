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
  const ids = atlas.countries.flatMap(c => c.settlements.map(p => p.id));
  assert.equal(new Set(ids).size, ids.length, 'settlement ids are unique across the world');
  for (const country of atlas.countries) {
    /* one Córdoba in Spain and one in Argentina is the world being the world: names must be
       unique inside a nation, not across continents. */
    const names = country.settlements.map(p => p.name);
    assert.equal(new Set(names).size, names.length, `${country.name} names each settlement once`);
  }
  const clubs = atlas.countries.flatMap(c => c.members.map(m => m.name));
  assert.equal(new Set(clubs).size, clubs.length, 'club names stay unique');
  const clubIds = atlas.countries.flatMap(c => c.members.map(m => m.id));
  assert.equal(new Set(clubIds).size, clubIds.length, 'club ids stay unique');
});

/* The reference list is a GeoNames extract, not the whole atlas of the world: real towns such as
   Obuasi, Gifu or Reggio Emilia are missing from it. So the towns are checked for recognition in
   bulk, and the football towns the game cannot do without are named one by one. */
test('the map carries the football towns as well as the grounds: Obuasi, Tamale, Norwich', () => {
  let total = 0, recognised = 0;
  const unknown = [];
  for (const country of atlas.countries) {
    assert.ok(country.towns.length >= 10, `${country.name} lists its other towns (${country.towns.length})`);
    assert.equal(country.settlements.length, country.places.length + country.towns.length);
    /* a town is never a second copy of a city that already has a ground */
    const norm = name => name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const cities = new Set(country.places.map(p => norm(p.name)));
    for (const town of country.towns) {
      assert.equal(town.club, null, `${town.name} hosts no club of the twenty`);
      assert.ok(!cities.has(norm(town.name)), `${town.name} is not doubled`);
      total += 1;
      if (gazetteer.hit(town.name)) recognised += 1; else unknown.push(town.name);
    }
  }
  assert.ok(recognised / total > 0.9, `${recognised} of ${total} towns are in the gazetteer; outside it: ${unknown.join(', ')}`);
  const town = code => atlas.byName[code].towns.map(t => t.name);
  for (const name of ['Obuasi', 'Tamale', 'Cape Coast', 'Sekondi', 'Techiman', 'Bolgatanga']) assert.ok(town('Ghana').includes(name), `Ghana's map names ${name}`);
  for (const name of ['Norwich', 'Oxford', 'Preston', 'Blackpool']) assert.ok(town('England').includes(name), `England's map names ${name}`);
  /* a town that has been promoted into the league becomes a ground, not a town with no club */
  const grounds = atlas.byName.England.places.map(p => p.name);
  for (const name of ['Ipswich', 'Hull', 'Coventry']) assert.ok(grounds.includes(name), `England's map has a ground at ${name}`);
  assert.equal(atlas.byName.Ghana.places.find(p => p.name === 'Obuasi'), undefined, 'Obuasi is a town on the map, not a club city');
  assert.ok(atlas.byName.Ghana.towns.find(t => t.name === 'Obuasi'), 'Obuasi is on the map');
});

/* The invented world is gone, and it stays gone: these are the names the old invented leagues,
   clubs and grounds carried, and none of them may come back into the build. */
test('the retired place names stay retired', () => {
  const retired = ['Riverside', 'Northbridge', 'Kingsdown', 'Eastvale', 'Harbourport', 'Silverlake',
    'Oakfield', 'Cinderlane', 'Quayside', 'Ironhollow', 'Wintervale', 'Fjordgate', 'Snowline',
    'Kilnvale', 'Ironbark', 'Saltmarket', 'Vasmarki', 'Norvenni', 'Ambaran', 'Saltmire', 'Bellview'];
  const root = require('node:path').join(__dirname, '..');
  const files = require('node:fs').readdirSync(require('node:path').join(root, 'src'))
    .filter(name => name.endsWith('.js')).map(name => ['src/' + name, require('node:fs').readFileSync(require('node:path').join(root, 'src', name), 'utf8')]);
  files.push(['index.html', require('node:fs').readFileSync(require('node:path').join(root, 'index.html'), 'utf8')]);
  const found = [];
  for (const [file, text] of files) for (const name of retired) if (text.includes(name)) found.push(`${file}: ${name}`);
  assert.deepEqual(found, [], 'no retired name survives in the build');
});

test('every division is a real-sized league of eighteen to twenty clubs', () => {
  for (const country of atlas.countries) {
    const size = country.members.length;
    assert.ok(size >= 18 && size <= 20, `${country.name} fields ${size} clubs`);
    assert.ok(country.league && country.league.length > 3, `${country.name} names its league`);
  }
});
