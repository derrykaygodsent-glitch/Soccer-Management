/* Device preferences for the desk. Stored apart from careers so a new save
   inherits how you like the game, not who you managed. */
(function (g) {
  'use strict';
  const KEY = 'touchline.prefs.v1';
  const DEFAULTS = { master: 90, crowd: 75, motion: 'full', scenes: 'on' };

  function all() {
    let raw = {};
    try { raw = JSON.parse(g.localStorage.getItem(KEY) || '{}') || {}; } catch { raw = {}; }
    const out = { ...DEFAULTS };
    for (const key of Object.keys(DEFAULTS)) {
      const value = raw[key];
      if (key === 'master' || key === 'crowd') {
        const n = Number(value);
        if (Number.isFinite(n)) out[key] = Math.max(0, Math.min(100, Math.round(n)));
      } else if (typeof value === 'string' && value) out[key] = value;
      else if (typeof value === 'boolean') out[key] = value;
    }
    return out;
  }

  const get = (key) => all()[key];

  function set(key, value) {
    const next = { ...all(), [key]: value };
    try { g.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
    apply();
    return next;
  }

  function reset() {
    try { g.localStorage.removeItem(KEY); } catch { /* storage blocked */ }
    apply();
    return all();
  }

  function apply() {
    if (!g.document) return;
    const p = all();
    const root = g.document.documentElement;
    if (!root || !root.dataset) return;
    root.dataset.motion = p.motion === 'reduced' ? 'reduced' : '';
    root.dataset.scenes = p.scenes === 'off' ? 'off' : '';
    if (g.TLAudio) {
      if (g.TLAudio.setVolume) g.TLAudio.setVolume(p.master);
      if (g.TLAudio.setCrowd) g.TLAudio.setCrowd(p.crowd);
    }
  }

  apply();

  g.TLPrefs = { KEY, DEFAULTS, all, get, set, reset, apply };
})(window);
