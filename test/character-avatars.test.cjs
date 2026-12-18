/* Every person the game draws gets a face from one engine: spec → head → svg. The face a person is
   given on one screen is the face they wear on every other screen, and the engine is the seam a
   future 3D renderer replaces without touching a single screen. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/characters');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');

test('one identity is drawn the same way twice, and two identities differ', () => {
  const key = C.keyFor('player', 'p12');
  const a = C.head(key, { name: 'Kofi Boateng', age: 27, nation: 'Ghana' });
  const b = C.head(key, { name: 'Kofi Boateng', age: 27, nation: 'Ghana' });
  assert.equal(a, b, 'the same key draws the same portrait');
  assert.match(a, /<svg class="tl-avatar"[^>]*viewBox="0 0 120 140"/, 'the portrait is a real drawing, sized by its container');
  assert.match(a, /preserveAspectRatio="xMidYMid slice"/, 'it fills a small frame without letterboxing');
  const other = C.head(C.keyFor('player', 'p13'), { name: 'Kofi Boateng', age: 27, nation: 'Ghana' });
  assert.notEqual(a, other, 'a different id draws a different face');
  const woman = C.head(key, { name: 'Kofi Boateng', age: 27, nation: 'Ghana', gender: 'Female' });
  assert.notEqual(a, woman, 'gender changes the drawing');
  const older = C.head(key, { name: 'Kofi Boateng', age: 61, nation: 'Ghana' });
  assert.notEqual(a, older, 'age changes the drawing');
});

test('the spec is plain data, so a 3D renderer can read it without the SVG', () => {
  const spec = C.spec(C.keyFor('staff', 'staff-3'), { name: 'Iona Wallace', age: 41, nation: 'England' });
  const json = JSON.parse(JSON.stringify(spec));
  assert.deepEqual(json, spec, 'the spec survives a save and a reload');
  assert.equal(spec.v, 2, 'the spec carries its version');
  for (const field of ['skull', 'eyes', 'brows', 'nose', 'mouth', 'ears', 'hair', 'beard', 'skin']) {
    assert.ok(Object.hasOwn(spec, field), `spec describes ${field}`);
  }
  const again = C.spec(C.keyFor('staff', 'staff-3'), { name: 'Iona Wallace', age: 41, nation: 'England' });
  assert.deepEqual(again, spec, 'spec is deterministic');
  const svg = C.render.svg(spec);
  assert.match(svg, /^<svg/, 'render.svg draws a spec');
  assert.equal(svg, C.render.svg(again), 'render.svg is a pure function of the spec');
});

test('the cache holds one drawing per person, not one per screen', () => {
  C.clear();
  const before = { ...C.stats };
  C.head(C.keyFor('player', 'cache-a'), { name: 'Nia Abdalla', age: 24 });
  C.head(C.keyFor('player', 'cache-a'), { name: 'Nia Abdalla', age: 24 });
  C.head(C.keyFor('player', 'cache-a'), { name: 'Nia Abdalla', age: 24 });
  assert.equal(C.stats.misses - before.misses, 1, 'the first call draws');
  assert.equal(C.stats.hits - before.hits, 2, 'the next calls reuse the drawing');
});

test('identities are unique and varied, not an atlas of repeats', () => {
  C.clear();
  const drawn = new Set();
  for (let i = 0; i < 240; i++) drawn.add(C.head(C.keyFor('player', 'pool-' + i), { age: 18 + (i % 22), nation: ['England', 'Ghana', 'Japan', 'Brazil', 'Egypt'][i % 5] }));
  assert.equal(drawn.size, 240, '240 people, 240 different drawings');
  const heritages = new Set(), skins = new Set();
  for (let i = 0; i < 120; i++) {
    const s = C.spec(C.keyFor('player', 'h-' + i), { age: 30, nation: ['England', 'Ghana', 'Japan', 'Saudi Arabia'][i % 4] });
    heritages.add(s.heritage); skins.add(s.skin);
  }
  assert.ok(heritages.size >= 3, 'the nations of the game are not one complexion');
  assert.ok(skins.size >= 8, 'skin tones are drawn from the whole palette');
});

test('gender comes from the name, so a woman is not drawn as a man', () => {
  assert.equal(C.genderOf('Mara Bennett'), 'Female');
  assert.equal(C.genderOf('Priya Dawson'), 'Female');
  assert.equal(C.genderOf('Leon Rook'), 'Male');
  assert.equal(C.genderOf('Stefan Miles'), 'Male');
  const hints = C.hintsFor('Efua Darko');
  assert.equal(hints.gender, 'Female');
  assert.equal(hints.name, 'Efua Darko');
});

test('keys are canonical: the same person gets the same key on every screen', () => {
  assert.equal(C.keyFor('player', 'p1'), 'player:p1');
  assert.equal(C.keyFor('player', 'p1', 'talk'), 'player:p1:talk');
  assert.equal(C.keyFor('player', ''), '', 'no id, no key');
  assert.equal(C.keyFor('player', null), '');
  const ui = read('club-ui.js');
  assert.match(ui, /CH\.keyFor\(id \? 'person' : 'name', id \|\| name\)/, 'the clubhouse keys a person by id, or by name when it has no id');
  assert.match(ui, /managerFace\(name\)/, 'the manager keeps his photograph, not a drawing');
  assert.match(read('district-people.js'), /CH\.head\(CH\.keyFor\('player',id\)/, 'a player in the district notebook is the player the club knows');
  assert.match(read('district-circle.js'), /C\.keyFor\('contact'/, 'a local contact is keyed once');
  assert.match(read('press-room.js'), /CH\.keyFor\('journalist'/, 'a journalist keeps the same face in every conference');
});

test('every class of person is drawn by the engine', () => {
  const files = ['club-ui.js', 'district-people.js', 'district-circle.js', 'household.js', 'family-paths.js', 'press-room.js', 'player-contracts.js'];
  for (const f of files) {
    const source = read(f);
    assert.match(source, /TLCharacters|C\.head\(|CH\.head\(/, `${f} draws faces with the one engine`);
  }
  assert.match(read('player-contracts.js'), /function agentOf\(/, 'every represented player has a named agent');
  assert.match(read('player-contracts.js'), /agentFace\(/, 'and that agent has a face');
  assert.match(read('club.css'), /\.cc-avatar>svg\.tl-avatar\{/, 'a face fills its clubhouse frame');
  assert.match(read('entry.css'), /\.tl-av\{[^}]*width:var\(--av/, 'a portrait has one sized frame everywhere it is used');
});

test('the engine is part of the single file the game builds', () => {
  const build = fs.readFileSync(path.join(root, 'build.cjs'), 'utf8');
  assert.match(build, /'characters\.js'/, 'the avatar engine is compiled into index.html');
});
