/* The keep-alive is the only thing standing between the free database and a pause notice.
   It must make real reads, make a real write, and report honest numbers - so it is tested
   against a stubbed network rather than left to a cron that runs once a day. */
const test = require('node:test');
const assert = require('node:assert');
const keepalive = require('../api/keepalive');

const headers = map => ({ get: key => map[String(key).toLowerCase()] ?? null });
const reply = (body, range) => ({
  ok: true,
  status: 200,
  headers: headers(range ? { 'content-range': range } : {}),
  text: async () => JSON.stringify(body),
});

function stub(routes) {
  const calls = [];
  global.fetch = async (url, init = {}) => {
    calls.push({ url, method: init.method || 'GET', headers: init.headers || {}, body: init.body });
    for (const [match, answer] of routes) if (url.includes(match)) return answer(url, init);
    return reply([], '0-0/0');
  };
  return calls;
}

function run() {
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(body) { this.body = body; } };
  return keepalive({ method: 'GET' }, res).then(() => ({ ...res, json: JSON.parse(res.body) }));
}

test('the keep-alive reads the world, writes one beat and reports exact counts', async () => {
  const calls = stub([
    ['touchline_careers', () => reply([{ id: 'a' }], '0-0/2')],
    ['meridian_players_v1', () => reply([{ id: 'p' }], '0-0/2880')],
    ['touchline_leaderboard', () => reply([{ career_id: 'c' }], '0-0/2')],
    ['touchline_heartbeat?select=*&limit=1&at=gt.', () => reply([], '0-0/0')],
    ['touchline_heartbeat?select=*&limit=1', () => reply([{ id: 7 }], '0-0/7')],
    ['touchline_prune_heartbeats', () => reply(3, null)],
    ['touchline_heartbeat', () => reply([{ id: 8 }])],
  ]);
  const res = await run();
  assert.equal(res.statusCode, 200);
  assert.equal(res.json.ok, true);
  assert.equal(res.json.players, 2880, 'the count comes from content-range, not the one row asked for');
  assert.equal(res.json.saves, 2);
  assert.equal(res.json.managers, 2);
  assert.equal(res.json.heartbeats, 7);
  assert.equal(res.json.wrote, 1, 'one heartbeat row per call');
  assert.equal(res.json.live, true);

  const write = calls.find(c => c.url.endsWith('/rest/v1/touchline_heartbeat') && c.method === 'POST');
  assert.ok(write, 'a real write happens');
  assert.equal(JSON.parse(write.body).source, 'cron');
  assert.ok(write.headers.apikey && write.headers.Authorization.startsWith('Bearer '), 'the publishable key is sent both ways');
  const prune = calls.find(c => c.url.includes('/rest/v1/rpc/touchline_prune_heartbeats'));
  assert.ok(prune, 'old beats are pruned, so the table cannot grow forever');
  assert.equal(prune.method, 'POST');
  assert.deepEqual(JSON.parse(prune.body), { keep_days: 7 }, 'the prune keeps the last week');
  assert.equal(res.json.pruned, 3, 'the endpoint reports what the prune removed');
  assert.ok(!calls.some(c => c.method === 'DELETE'), 'the browser key never deletes a row: there is no delete policy');
  assert.equal(res.headers['Cache-Control'], 'no-store, max-age=0', 'a cached answer would not keep anything awake');
});

test('a database that is down is reported, not hidden', async () => {
  global.fetch = async () => { throw new Error('fetch failed'); };
  const res = await run();
  assert.equal(res.statusCode, 502);
  assert.equal(res.json.ok, false);
  assert.match(res.json.error, /fetch failed/);
});
