/* §43 E — one list-state component. Every list family renders empty, loading and
   error through these three, so a new screen cannot invent a fourth. */
(function (g) {
  'use strict';
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  g.TLStates = {
    empty(text, way) { return `<div class="tl-state tl-state-empty" role="status"><p>${esc(text)}</p>${way ? `<div class="tl-state-way">${way}</div>` : ''}</div>`; },
    loading(line) { return `<div class="tl-state tl-state-loading" role="status"><p>${esc(line)}</p></div>`; },
    error(what, retry) { return `<div class="tl-state tl-state-error" role="alert"><p>${esc(what)}</p>${retry ? `<div class="tl-state-way">${retry}</div>` : ''}</div>`; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
