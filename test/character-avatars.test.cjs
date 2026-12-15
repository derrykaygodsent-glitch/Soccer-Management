/* Every person the game draws gets a face from one engine, and the face a manager gave his family on
   the creation form is the face they keep everywhere else. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/characters');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');

test('one person is drawn the same way twice, and two people are drawn differently', () => {
  const a = C.avatar({ seed: 'ama:spouse:0', gender: 'Male', age: 33, name: 'Ella Clarke' });
  const b = C.avatar({ seed: 'ama:spouse:0', gender: 'Male', age: 33, name: 'Ella Clarke' });
  assert.equal(a, b, 'the same seed draws the same portrait');
  assert.match(a, /<svg class="tl-avatar"/, 'the portrait is a real drawing, sized by its container');
  const other = C.avatar({ seed: 'ama:spouse:1', gender: 'Male', age: 33, name: 'Ella Clarke' });
  assert.notEqual(a, other, 'a different seed draws a different face');
  const woman = C.avatar({ seed: 'ama:spouse:0', gender: 'Female', age: 33, name: 'Ella Clarke' });
  assert.notEqual(a, woman, 'the gender changes the drawing');
});

test('names are seeded from the manager, so siblings are never the same person', () => {
  const kids = [0, 1, 2].map((i) => C.name({ nation: 'England', gender: 'Girl', surname: 'Mensah', seed: 'Ama Mensah:kid' + i }).full);
  assert.equal(new Set(kids).size, 3, 'three children, three names');
  assert.ok(kids.every((n) => n.endsWith('Mensah')), 'children carry the manager surname');
  assert.equal(C.surnameOf('Ama Mensah'), 'Mensah');
  assert.equal(C.firstOf('Ama Mensah'), 'Ama');
});

test('the engine is part of the single file the game builds', () => {
  const build = fs.readFileSync(path.join(root, 'build.cjs'), 'utf8');
  assert.match(build, /'characters\.js'/, 'the avatar engine is compiled into index.html');
  const css = read('entry.css');
  assert.match(css, /\.tl-av\{[^}]*width:var\(--av/, 'a portrait has one sized frame everywhere it is used');
});

test('every person on screen is drawn by the engine, not left as a name', () => {
  assert.match(read('district-circle.js'), /C\.avatar\(\{seed:/, 'the woman at the supporters corner');
  assert.match(read('household.js'), /Circle\.portrait\(s,person\)/, 'the partner and the personal circle');
  assert.match(read('family-paths.js'), /TLCharacters\.avatar\(\{/, 'the children');
  assert.match(read('district-people.js'), /CH\.avatar\(\{/, 'the people in the notebook');
  assert.match(read('relationships-hub.js'), /TLDistrictCircle\.portrait/, 'the relationships desk');
});

test('the family named on the creation form keeps its names and faces in the career', () => {
  const family = read('career-entry.js');
  assert.match(family, /seed:\(p\.name\|\|'manager'\)\+':'\+key/, 'the form seeds every person from the manager name');
  assert.match(family, /k\.seed=\(p\.name\|\|'manager'\)\+':kid'\+i/, 'a child is seeded from the manager too');
  const paths = read('family-paths.js');
  assert.match(paths, /made=\(s\.profile\.family&&s\.profile\.family\.kids\|\|\[\]\)\[i\]/, 'a child keeps the name given on the form');
  assert.match(paths, /avatarSeed/, 'and the face that goes with it');
  const house = read('household.js');
  assert.match(house, /avatarSeed:\(s\.profile\.name\|\|'manager'\)\+':spouse:'/, 'the spouse keeps her face too');
});
