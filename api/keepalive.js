/* Keep-alive for the Touchline world database.
   A free Supabase project is paused after a week without use, and a single-player
   offline game can easily go a week without anyone opening the cloud locker. This
   endpoint is called once a day by Vercel Cron: it reads the world tables and writes
   one heartbeat row, so the project always has real database activity and the world
   tables stay warm. It never touches a manager's saves.

   GET /api/keepalive -> { ok, at, heartbeats, managers, saves, players, live } */
const URL_BASE = (process.env.TOUCHLINE_SUPABASE_URL || 'https://dainetwhnjeucsyezlgf.supabase.co').replace(/\/+$/, '');
const KEY = process.env.TOUCHLINE_PUBLISHABLE_KEY || 'sb_publishable_l2Fud7Sebm1H8hTqgVs9qg_2iEMLtVy';

async function rest(path, init = {}) {
  const response = await fetch(URL_BASE + path, {
    ...init,
    headers: {
      apikey: KEY,
      Authorization: 'Bearer ' + KEY,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  if (!response.ok) throw new Error(`${response.status} ${body?.message || body?.hint || 'request failed'}`);
  return { body, headers: response.headers };
}

/* PostgREST answers a count request with `content-range: 0-0/2880`, so the total is
   read from the header rather than from the number of rows we asked for. */
async function count(table, filter = '') {
  const { body, headers } = await rest(`/rest/v1/${table}?select=*&limit=1${filter}`, {
    headers: { Prefer: 'count=exact', Range: '0-0' },
  });
  const range = headers.get('content-range') || '';
  const total = Number(range.split('/')[1]);
  if (Number.isFinite(total)) return total;
  return Array.isArray(body) ? body.length : 0;
}

/* The last seven days are all a paused-project guard needs; older beats are noise.
   A plain `delete` from this key matches nothing - the heartbeat table has no delete policy
   and must not have one, or any visitor could empty it - so the prune goes through the one
   bounded function the database exposes, and reports how many rows it removed. */
async function prune() {
  const { body } = await rest('/rest/v1/rpc/touchline_prune_heartbeats', {
    method: 'POST',
    body: JSON.stringify({ keep_days: 7 }),
  });
  return Number(body) || 0;
}

module.exports = async function keepalive(req, res) {
  const started = Date.now();
  const out = {
    ok: false, at: new Date().toISOString(), source: 'cron',
    heartbeats: null, managers: null, saves: null, players: null, live: null,
  };
  try {
    /* 1. real reads across the world tables */
    const [saves, players, managers, recent] = await Promise.all([
      count('touchline_careers'),
      count('meridian_players_v1'),
      count('touchline_leaderboard'),
      count('touchline_heartbeat', '&at=gt.' + new Date(Date.now() - 864e5).toISOString()),
    ]);
    /* 2. a real write: one row, which is what tells Supabase the project is in use */
    const beat = await rest('/rest/v1/touchline_heartbeat', {
      method: 'POST',
      body: JSON.stringify({ source: 'cron', note: `vercel cron ${new Date().toISOString().slice(0, 10)}` }),
    });
    const heartbeats = await count('touchline_heartbeat');
    out.pruned = await prune().catch(() => null);
    out.ok = true;
    out.heartbeats = heartbeats;
    out.recent = recent;
    out.saves = saves;
    out.players = players;
    out.managers = managers;
    out.wrote = Array.isArray(beat.body) ? beat.body.length : 0;
    out.live = recent >= 0 && heartbeats > 0;
    out.ms = Date.now() - started;
  } catch (error) {
    out.error = error.message;
    res.statusCode = 502;
  }
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(out));
};
