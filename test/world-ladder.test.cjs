const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const L = require('../src/world-ladder.js');

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 10, 25, 6, 0, 0); /* a morning */

function memory() {
  const held = new Map();
  return {
    getItem: (k) => (held.has(k) ? held.get(k) : null),
    setItem: (k, v) => held.set(k, String(v)),
    removeItem: (k) => held.delete(k),
    held
  };
}
function fresh(store = memory(), world = 'https://world.test') {
  globalThis.TLCloud = { world: () => world };
  L.useStorage(store);
  return store;
}
const row = (patch = {}) => ({ manager: 'Ari Mensah', club: 'Bibiani Gold Stars', day: 40, season: 2026, matches: 6, board_trust: 61, ...patch });

test.afterEach(() => { delete globalThis.TLCloud; L.reset(); });

test('an untouched device has read nothing, and says so rather than showing a blank board', () => {
  fresh();
  const cache = L.read({ now: T0 });
  assert.equal(cache.read, false);
  assert.equal(cache.rows.length, 0);
  assert.equal(cache.at, null);
  assert.equal(L.rank(cache.rows, 'Ari Mensah'), null);
  assert.match(L.render({ profile: { name: 'Ari Mensah' } }), /No ladder has been read on this device yet/);
  assert.match(L.note(cache), /No ladder has been read/);
});

test('the first read is written to the device and the next open is served from it', async () => {
  const store = fresh();
  let calls = 0;
  const loader = async () => { calls += 1; return [row(), row({ manager: 'Kofi Boateng', club: 'Heart of Lions', day: 39, board_trust: 54 })]; };
  const first = await L.refresh(loader, { now: T0 });
  assert.equal(first.source, 'cloud');
  assert.equal(first.rows.length, 2);
  assert.equal(first.error, null);
  assert.equal(calls, 1);
  assert.ok(store.held.has(L.key), 'the ladder is held on the device');

  const second = await L.refresh(loader, { now: T0 + 60 * 60 * 1000 });
  assert.equal(second.source, 'cache');
  assert.equal(second.rows.length, 2);
  assert.equal(calls, 1, 'opening the locker twice in a day reads the world once');
  assert.equal(L.read({ now: T0 + 60 * 60 * 1000 }).fresh, true);
});

test('the ladder is read again once a day, and on demand', async () => {
  fresh();
  let calls = 0;
  const loader = async () => { calls += 1; return [row({ day: 40 + calls })]; };
  await L.refresh(loader, { now: T0 });
  assert.equal(calls, 1);
  const stale = L.read({ now: T0 + DAY + 1 });
  assert.equal(stale.fresh, false, 'a board a day old is stale');
  const nightly = await L.refresh(loader, { now: T0 + DAY + 1 });
  assert.equal(nightly.source, 'cloud');
  assert.equal(calls, 2, 'the night after a read, the world is read again');
  assert.equal(nightly.rows[0].day, 42);

  const forced = await L.refresh(loader, { now: T0 + DAY + 2, force: true });
  assert.equal(forced.source, 'cloud');
  assert.equal(calls, 3, 'the refresh button is honoured even when the cache is fresh');
});

test('a device with no network keeps the last board it read and reports the failure', async () => {
  fresh();
  await L.refresh(async () => [row()], { now: T0 });
  const offline = await L.refresh(async () => { throw new Error('Failed to fetch'); }, { now: T0 + 2 * DAY });
  assert.equal(offline.source, 'cache');
  assert.equal(offline.error, 'Failed to fetch');
  assert.equal(offline.rows.length, 1, 'the board already on the device is not thrown away');
  assert.match(L.render({ profile: { name: 'Ari Mensah' } }, { error: offline.error }), /Failed to fetch/);
});

test('a first read that fails leaves an honest empty board, not a made-up one', async () => {
  fresh();
  const none = await L.refresh(async () => { throw new Error('Ladder unavailable.'); }, { now: T0 });
  assert.equal(none.source, 'none');
  assert.deepEqual(none.rows, []);
  assert.equal(none.error, 'Ladder unavailable.');
  const card = L.render({ profile: { name: 'Ari Mensah' } }, { error: none.error });
  assert.match(card, /The last attempt failed: Ladder unavailable\./);
  assert.match(card, /No ladder has been read on this device yet/);
  assert.doesNotMatch(card, /It is read when the cloud locker opens/, 'a failed read is not described as a read that has not happened yet');
  const bare = await L.refresh(null, { now: T0 });
  assert.equal(bare.source, 'none');
  assert.equal(bare.error, 'No ladder source.');
});

test('rows are kept only when they carry a manager, and board trust survives the cache', async () => {
  fresh();
  const rows = L.clean([
    row(),
    row({ manager: '   ' }),
    row({ manager: null }),
    { club: 'No name FC' },
    row({ manager: 'A'.repeat(70), club: 'B'.repeat(90), day: -3, board_trust: 900 })
  ]);
  assert.equal(rows.length, 2, 'rows without a manager are dropped, never renamed');
  assert.equal(rows[0].manager, 'Ari Mensah');
  assert.equal(rows[1].manager.length, 48);
  assert.equal(rows[1].club.length, 64);
  assert.equal(rows[1].day, null, 'a negative day is not a day');
  assert.equal(rows[1].board, 100, 'board trust is clamped to the bar it is drawn on');

  const held = await L.refresh(async () => [row()], { now: T0 });
  assert.equal(held.rows[0].board, 61);
  const back = L.read({ now: T0 + 1000 });
  assert.equal(back.rows[0].board, 61, 'reading the cache back keeps board trust');
  assert.equal(back.rows[0].matches, 6);
});

test('the board never grows past twelve and one world never shows another world\'s ladder', async () => {
  fresh();
  const many = Array.from({ length: 20 }, (_, i) => row({ manager: 'Manager ' + i }));
  const held = await L.refresh(async () => many, { now: T0 });
  assert.equal(held.rows.length, 12);
  assert.equal(L.limit, 12);

  const other = L.read({ now: T0, world: 'https://elsewhere.test' });
  assert.equal(other.read, false);
  assert.deepEqual(other.rows, [], 'a different build is a different ladder');
  assert.equal(L.read({ now: T0, world: 'https://world.test' }).rows.length, 12);
});

test('the manager is found on the board by name, and only by name', async () => {
  fresh();
  await L.refresh(async () => [row({ manager: 'Kofi Boateng' }), row({ manager: 'Ari  Mensah' }), row({ manager: 'Third' })], { now: T0 });
  const { rows } = L.read({ now: T0 });
  assert.equal(L.rank(rows, 'ari mensah'), 2);
  assert.equal(L.rank(rows, 'Kofi Boateng'), 1);
  assert.equal(L.rank(rows, 'Nobody'), null);
  assert.equal(L.rank(rows, ''), null);
  assert.equal(L.rank(null, 'Ari Mensah'), null);
});

test('the card shows a read board, flags the manager, and only offers a read when asked to', async () => {
  fresh();
  await L.refresh(async () => [row(), row({ manager: 'Kofi Boateng', club: 'Heart of Lions' })], { now: T0 });
  const past = T0 + 3 * 60 * 60 * 1000;
  const card = L.render({ profile: { name: 'Ari Mensah' } }, { refresh: true, now: past });
  assert.match(card, /World Ladder|Ari Mensah/);
  assert.match(card, /You are 1 of 2 on this board/);
  assert.match(card, /data-ladder-refresh/);
  assert.match(card, /data-cloud/);
  assert.match(card, /Read 3 hours ago/);
  assert.doesNotMatch(L.render({ profile: { name: 'Ari Mensah' } }), /data-ladder-refresh/, 'the locker does not need a second read button');
  assert.match(card, /Heart of Lions · day 40 · 6 matches/);
});

test('a manager name from the world is escaped before it reaches the page', async () => {
  fresh();
  await L.refresh(async () => [row({ manager: '<img src=x onerror=alert(1)>', club: 'A & B' })], { now: T0 });
  const card = L.render({ profile: { name: 'x' } });
  assert.doesNotMatch(card, /<img/);
  assert.match(card, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(card, /A &amp; B/);
});

test('ages read in the units a manager would use', () => {
  assert.equal(L.ago(null), 'not read yet');
  assert.equal(L.ago(30 * 1000), 'just now');
  assert.equal(L.ago(60 * 1000), '1 minute ago');
  assert.equal(L.ago(5 * 60 * 1000), '5 minutes ago');
  assert.equal(L.ago(60 * 60 * 1000), '1 hour ago');
  assert.equal(L.ago(20 * 60 * 60 * 1000), '20 hours ago');
  assert.equal(L.ago(25 * 60 * 60 * 1000), '1 day ago');
  assert.equal(L.ago(3 * DAY), '3 days ago');
});

test('a store that refuses to keep the cache still serves the board for this tab', async () => {
  const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); }, removeItem: () => { throw new Error('denied'); } };
  globalThis.TLCloud = { world: () => 'https://world.test' };
  L.useStorage(broken);
  const held = await L.refresh(async () => [row()], { now: T0 });
  assert.equal(held.rows.length, 1);
  assert.equal(L.read({ now: T0 + 1000 }).rows.length, 1, 'the memory copy stands in for the refused store');
});

test('the locker and the career hub both read the world through this cache', () => {
  const cloud = fs.readFileSync('src/cloud.js', 'utf8');
  assert.match(cloud, /TLWorldLadder/);
  assert.match(cloud, /L\.refresh\(/, 'the locker goes through the cache');
  assert.doesNotMatch(cloud, /async function ladder\(force\)\{\s*const section[\s\S]{0,200}await api\(LADDER\)/, 'the locker no longer reads the world directly on open');
  assert.match(cloud, /run\('ladderOpen'\)/, 'opening the locker reads the cache, not the network');
  assert.match(cloud, /board:\(\)=>/, 'the hub can ask for a read through the cloud client');

  const hub = fs.readFileSync('src/career-hub.js', 'utf8');
  assert.match(hub, /function worldCard/);
  assert.match(hub, /\$\{worldCard\(s, ctx\)\}/, 'the ladder is on the career hub, not only behind the locker');
  assert.match(hub, /data-ladder-refresh/);
  assert.match(fs.readFileSync('build.cjs', 'utf8'), /'world-ladder\.js'/);
  assert.match(fs.readFileSync('src/manager-desk.js', 'utf8'), /touchline:ladder/);
});
