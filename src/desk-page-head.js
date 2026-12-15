/* The rooms that predate the hub design have no title of their own.
   This adds one band in the same language as the hubs: a kicker, a display
   title, one honest sentence and two live chips. */
(function (g) {
  'use strict';

  const HEADS = {
    fixtures: {
      kicker: 'CLUB / MATCHES',
      title: 'Matches',
      sub: 'The next fixture, the season ahead and what the squad still needs.'
    },
    faOffice: {
      kicker: 'CLUB / COMPLIANCE',
      title: 'Licensing & discipline',
      sub: 'The national FA licence, misconduct charges and the independent appeals panel.'
    },
    create: {
      kicker: 'CLUB / FOUNDING',
      title: 'Club founding',
      sub: 'Choose where to build your club, prepare the paperwork and apply to a local league.'
    },
    personal: {
      kicker: 'LIFE / MONEY',
      title: 'Personal accounts',
      sub: 'The wallet, the club treasury and every movement between them.'
    }
  };

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const safe = (fn, fallback) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };

  function chips(s) {
    const W = g.TLManagerLife || {};
    const out = [];
    const date = safe(() => W.date(s.day), '');
    if (date) out.push(esc(date));
    const wallet = safe(() => W.money(s.cash), '');
    if (wallet) out.push('Wallet ' + esc(wallet));
    if (s.club) {
      const fund = safe(() => W.money(s.fund), '');
      if (fund) out.push('Club ' + esc(fund));
    } else {
      out.push('No club');
    }
    return out.map((x) => `<span>${x}</span>`).join('');
  }

  function render(page, s) {
    const head = HEADS[page];
    if (!head || !s) return '';
    return `<header class="ds-head">
      <div><small>${esc(head.kicker)}</small><h1>${esc(head.title)}</h1><p>${esc(head.sub)}</p></div>
      <div class="ds-head-chips">${chips(s)}</div>
    </header>`;
  }

  const has = (page) => !!HEADS[page];
  const api = { HEADS, has, render };
  g.TLDeskPageHead = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
