/* The world ladder: the one public table a career writes to when it saves. Reading it on
   every locker open would hammer a free project and show an empty panel the moment a
   device is offline, so the game keeps the last ladder it read, refreshes it at most once
   a day, and shows the board it already has while it waits. Nothing here writes to the
   database and nothing here touches a career save: it is a cache of a public list. */
(function (g) {
  'use strict';
  const KEY = 'touchline.ladder.v1';
  const EVERY = 24 * 60 * 60 * 1000; /* the ladder is read once a day */
  const LIMIT = 12;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* A browser that refuses storage (private mode, a full quota) still plays; it just
     falls back to the copy held in memory for this tab. */
  let memory = null, injected = null;
  const storage = () => {
    if (injected) return injected;
    try { const ls = g.localStorage; if (ls && typeof ls.getItem === 'function' && typeof ls.setItem === 'function') return ls; } catch { /* refused */ }
    return null;
  };
  function load() {
    const s = storage();
    let raw = null;
    try { raw = s ? s.getItem(KEY) : memory; } catch { raw = memory; }
    try { const value = JSON.parse(raw || 'null'); return value && typeof value === 'object' ? value : null; } catch { return null; }
  }
  function save(value) {
    const s = storage(), raw = JSON.stringify(value);
    memory = raw;
    try { if (s) s.setItem(KEY, raw); } catch { /* keeps the memory copy */ }
    return value;
  }

  /* Which world the board belongs to. A different build talks to a different project,
     and one world's ladder must never be shown under another world's label. */
  function world() {
    try { const c = g.TLCloud; if (c && typeof c.world === 'function') return String(c.world() || 'local'); } catch { /* offline build */ }
    return 'local';
  }

  const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : '');
  const count = (v, max) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.min(max, Math.round(n)) : null;
  };
  /* Only rows the database really returned survive: a manager name, a club, a day. A row
     with no manager is dropped rather than filled in with a made-up name. */
  function clean(rows) {
    if (!Array.isArray(rows)) return [];
    const out = [];
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      const manager = text(row.manager, 48);
      if (!manager) continue;
      out.push({
        manager,
        club: text(row.club, 64),
        day: count(row.day, 1000000),
        season: count(row.season, 10000),
        matches: count(row.matches, 100000),
        /* a row read back out of the cache already carries the short name */
        board: count(row.board_trust ?? row.board, 100),
      });
      if (out.length >= LIMIT) break;
    }
    return out;
  }

  /* The cache as the screens read it: what rows, when they were read, and whether the
     read belongs to this world at all. */
  function read(opts = {}) {
    const now = Number(opts.now) || Date.now();
    const held = load(), want = opts.world || world();
    if (!held || !Array.isArray(held.rows) || held.world !== want) {
      return { world: want, rows: [], at: null, read: false, age: null, fresh: false, next: null, now };
    }
    const when = Number(held.at);
    const age = Number.isFinite(when) ? Math.max(0, now - when) : null;
    return {
      world: want, rows: clean(held.rows), at: Number.isFinite(when) ? when : null,
      read: true, age, fresh: age != null && age < EVERY,
      next: Number.isFinite(when) ? when + EVERY : null, now,
    };
  }

  function write(rows, opts = {}) {
    const now = Number(opts.now) || Date.now(), want = opts.world || world();
    const value = { v: 1, world: want, at: now, rows: clean(rows) };
    save(value);
    return { world: want, rows: value.rows, at: now, read: true, age: 0, fresh: true, next: now + EVERY, now };
  }

  const ago = (ms) => {
    if (!Number.isFinite(ms) || ms < 0) return 'not read yet';
    if (ms < 60000) return 'just now';
    const minutes = Math.floor(ms / 60000);
    if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
    const days = Math.floor(hours / 24);
    return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  };

  /* The night's read. A fresh cache is the answer; an old one is refetched once, and a
     network that is not there leaves the last good board standing rather than blanking it. */
  async function refresh(loader, opts = {}) {
    const now = Number(opts.now) || Date.now();
    const cache = read({ now, world: opts.world });
    if (!opts.force && cache.read && cache.fresh) return { ...cache, source: 'cache', error: null };
    if (typeof loader !== 'function') return { ...cache, source: cache.rows.length ? 'cache' : 'none', error: 'No ladder source.' };
    try {
      const rows = clean(await loader());
      const next = write(rows, { now, world: opts.world });
      return { ...next, source: 'cloud', error: null };
    } catch (error) {
      return { ...cache, source: cache.rows.length ? 'cache' : 'none', error: error && error.message ? error.message : 'Ladder unavailable.' };
    }
  }

  /* Where the manager sits on the board they are looking at. Matched on the name a career
     saves under, nothing else. */
  function rank(rows, name) {
    /* the same name written with a stray double space is still the same manager */
    const flat = (v) => String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const want = flat(name);
    if (!want) return null;
    const at = (rows || []).findIndex(r => flat(r.manager) === want);
    return at < 0 ? null : at + 1;
  }

  function note(cache, extra = '') {
    const failed = extra ? ` The last attempt failed: ${extra}` : '';
    if (!cache || !cache.read) {
      return extra
        ? `No ladder has been read on this device yet.${failed}.`
        : 'No ladder has been read on this device yet. It is read when the cloud locker opens.';
    }
    if (!cache.rows.length) return `No career has saved to this world yet.${failed}`;
    return `Read ${ago(cache.age)} · the game refreshes it once a day${extra ? ` · ${extra}` : ''}.`;
  }

  /* ---------- the card the career hub shows ---------- */
  function render(s, opts = {}) {
    const cache = read({ now: opts.now });
    const mine = rank(cache.rows, s && s.profile && s.profile.name);
    const actions = `<div class="crh-actions"><button type="button" class="crh-btn is-quiet" data-cloud>Open the cloud locker</button>${opts.refresh ? '<button type="button" class="crh-btn is-quiet" data-ladder-refresh>Read the ladder now</button>' : ''}</div>`;
    if (!cache.rows.length) {
      return `<p class="crh-ladder-empty">${esc(note(cache, opts.error || ''))}</p>${actions}`;
    }
    const rows = cache.rows.map((r, i) => {
      const you = mine === i + 1;
      return `<li data-mine="${you ? '1' : '0'}"><span class="crh-ladder-rank">${i + 1}</span><span class="crh-ladder-who"><b>${esc(r.manager)}</b><small>${esc(r.club || 'Between clubs')}${r.day == null ? '' : ` · day ${r.day}`}${r.matches ? ` · ${r.matches} matches` : ''}</small></span><span class="crh-ladder-board">${r.board == null ? '' : `board ${r.board}`}</span></li>`;
    }).join('');
    return `<ol class="crh-ladder">${rows}</ol>
      <p class="crh-note">${esc(note(cache, opts.error || ''))}${mine ? ` You are ${mine} of ${cache.rows.length} on this board.` : ''}</p>${actions}`;
  }

  /* Tests and the desktop shell need a clean cache without touching a real browser store. */
  function useStorage(fake) { injected = fake || null; return api; }
  function reset() { memory = null; injected = null; const s = storage(); try { if (s && s.removeItem) s.removeItem(KEY); } catch { /* nothing to clear */ } return api; }

  const api = { key: KEY, every: EVERY, limit: LIMIT, world, clean, read, write, refresh, rank, ago, note, render, useStorage, reset };
  g.TLWorldLadder = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
