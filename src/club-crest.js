/* Club crests, drawn — a coat of arms per club, not a letter in a circle.

   Every badge is generated from the club's own name and colours: a shield, a way of dividing
   it, and a charge, all picked from the name so the same club always wears the same arms.
   The generator is pure string work (no DOM), which means the crest travels into the match
   feed, the office, the world guide and a saved page without a canvas.

   Heraldry rules worth keeping are kept: two tinctures that read against each other, a charge
   in metal on colour, a field division that never hides the charge. Nothing here invents a
   real club's badge - the shapes are generic heraldic furniture, and the name is on the art
   only as an accessible title. */
(function (g) {
  'use strict';

  const METALS = ['#f2e3cf', '#eaf0f8', '#f0e2b4', '#e4d6f6', '#f6e6c8', '#d3e8ec'];
  const ENAMELS = ['#7d1b22', '#15335f', '#1c4a37', '#3a2a5c', '#6d3c12', '#0e3f49', '#4a1c2e', '#241f3d'];

  const hash = text => { let h = 2166136261; const str = String(text || 'club'); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rgb = hex => {
    const t = String(hex || '').replace('#', '');
    const full = t.length === 3 ? t.split('').map(c => c + c).join('') : t;
    const n = parseInt(full.slice(0, 6), 16);
    return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [128, 128, 128];
  };
  const hexOf = ([r, gg, b]) => '#' + [r, gg, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => hexOf(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
  const lum = hex => { const [r, gg, b] = rgb(hex).map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * gg + 0.0722 * b; };
  const light = hex => lum(hex) > 0.55;
  /* A charge has to be seen from the back of the stand: keep a real gap in lightness between
     the field and whatever is painted on it. */
  function readable(field, ink) {
    const f = lum(field);
    if (ink && Math.abs(f - lum(ink)) >= 0.3) return ink;
    return f > 0.24 ? '#140d0f' : '#fbf6ec';
  }

  /* Three shields, all cut to the same 64 x 72 box so a badge can sit in any row. */
  const SHIELDS = [
    'M32 2 60 11v27c0 16-12.5 26-28 32C16.5 64 4 54 4 38V11Z',
    'M32 3 60 12v22c0 18-13 29-28 35C17 63 4 52 4 34V12Z',
    'M32 2 59 9v25c0 15-10 27-27 34C15 61 5 49 5 34V9Z',
  ];

  /* Field divisions, drawn wide enough to bleed past the shield edge and then clipped. */
  const DIVISIONS = {
    plain: () => '',
    perPale: alt => `<rect x="32" y="0" width="32" height="72" fill="${alt}"/>`,
    perFess: alt => `<rect x="0" y="0" width="64" height="33" fill="${alt}"/>`,
    perChevron: alt => `<path d="M-2 40 32 14 66 40v34H-2Z" fill="${alt}"/>`,
    quarterly: alt => `<rect x="32" y="0" width="32" height="36" fill="${alt}"/><rect x="0" y="36" width="32" height="36" fill="${alt}"/>`,
    barry: alt => [0, 18, 36, 54].map(y => `<rect x="0" y="${y}" width="64" height="9" fill="${alt}"/>`).join(''),
    bend: alt => `<rect x="-16" y="17" width="96" height="13" transform="rotate(-42 32 36)" fill="${alt}"/>`,
    cross: alt => `<rect x="26" y="0" width="12" height="72" fill="${alt}"/><rect x="0" y="23" width="64" height="12" fill="${alt}"/>`,
  };

  /* Charges: heraldic furniture, not portraiture - each one fits inside a 26-unit square. */
  const CHARGES = {
    star: ink => `<path d="M32 15.5 37 26.5l11.5 1.3-8.6 8 2.2 11.5L32 41.4l-10.1 5.9 2.2-11.5-8.6-8L27 26.5Z" fill="${ink}"/>`,
    ball: ink => `<circle cx="32" cy="34" r="11.5" fill="${ink}"/><g stroke="#0b0709" stroke-width="1.5" stroke-opacity=".55" fill="none"><path d="M20.5 34h23M32 22.5v23"/><path d="M25 27.5 32 34l7-6.5M25 40.5 32 34l7 6.5"/></g>`,
    chevron: ink => `<path d="M17.5 41 32 24.5 46.5 41l-4.4 5.2L32 34.4 21.9 46.2Z" fill="${ink}"/>`,
    tower: ink => `<path d="M21.5 46V27h4.4v-4.4h4.4V27h3.4v-4.4h4.4V27h4.4v19Z" fill="${ink}"/><rect x="19" y="46" width="26" height="3.4" fill="${ink}"/>`,
    crescent: ink => `<path d="M37.5 19.5a15 15 0 1 0 0 29 17.5 17.5 0 1 1 0-29Z" fill="${ink}"/>`,
    lozenge: ink => `<path d="M32 17.5 47 34 32 50.5 17 34Z" fill="${ink}"/>`,
    wreath: ink => `<g fill="${ink}"><path d="M31.5 48.5C22 44 18.5 34 21 24c5 3.5 9 9.5 10.5 16.5Z"/><path d="M32.5 48.5C42 44 45.5 34 43 24c-5 3.5-9 9.5-10.5 16.5Z"/></g>`,
    spear: ink => `<path d="M32 14 39 29h-4.6v9.6h-4.8V29H25Z" fill="${ink}"/><rect x="30.6" y="38" width="2.8" height="11" fill="${ink}"/>`,
    portcullis: ink => `<g stroke="${ink}" stroke-width="3" fill="none"><path d="M23 22v25M32 22v25M41 22v25M20 28h24M20 37h24"/></g>`,
  };

  const divisions = Object.keys(DIVISIONS);
  const charges = Object.keys(CHARGES);

  /* Everything about one crest, as data - so a screen can describe it and a test can read it. */
  function design(name, opts = {}) {
    const h = hash(name);
    const primary = opts.primary || ENAMELS[h % ENAMELS.length];
    const secondary = opts.secondary || (light(primary) ? mix(primary, '#2b1a1c', 0.62) : METALS[(h >>> 3) % METALS.length]);
    /* a charge must read: metal on colour, or colour on metal */
    /* A pale club colour becomes a pale-but-legible field, with a dark charge; a deep colour
       keeps its own field and takes a metal charge. */
    const pale = lum(primary) > 0.45;
    const field = pale ? mix(primary, '#0b0709', 0.4) : primary;
    const ink = readable(field, opts.ink || (pale ? mix(field, '#0b0709', 0.85) : '#f8f2e7'));
    const division = divisions[(h >>> 5) % divisions.length];
    const charge = charges[(h >>> 9) % charges.length];
    return {
      name: String(name || 'Club'),
      primary, secondary, ink,
      shield: SHIELDS[(h >>> 13) % SHIELDS.length],
      division, charge,
      field,
      id: 'cc' + h.toString(36),
    };
  }

  function inner(d) {
    const paint = DIVISIONS[d.division](d.secondary);
    return paint;
  }

  function svg(name, opts = {}) {
    const d = design(name, opts);
    const glyph = opts.glyph && String(opts.glyph).length <= 2 ? String(opts.glyph) : null;
    const charge = glyph
      ? `<text x="32" y="42" text-anchor="middle" font-family="Barlow Condensed, Inter, system-ui, sans-serif" font-weight="700" font-size="26" fill="${d.ink}" letter-spacing="1">${esc(glyph.toUpperCase())}</text>`
      : CHARGES[stringOr(d.charge)](d.ink);
    const title = `<title>${esc(d.name)}</title>`;
    const rim = mix(d.field, '#0b0709', 0.45);
    return `<svg class="tl-crest" viewBox="0 0 64 72" role="img" aria-hidden="true" focusable="false">${title}<defs><clipPath id="${d.id}"><path d="${d.shield}"/></clipPath></defs><path d="${d.shield}" fill="${rim}"/><g clip-path="url(#${d.id})"><path d="${d.shield}" fill="${d.field}"/>${inner(d)}${charge}</g><path d="${d.shield}" fill="none" stroke="${d.ink}" stroke-opacity=".5" stroke-width="1.6"/></svg>`;
  }
  const stringOr = v => (typeof v === 'string' ? v : 'star');

  /* A badge wrapper for the desk: the crest plus, optionally, the initials a tiny screen needs. */
  function badge(name, opts = {}) {
    const size = opts.size ? ' is-' + opts.size : '';
    return `<span class="tl-badge${size}" aria-hidden="true">${svg(name, opts)}</span>`;
  }

  const api = { svg, badge, design, hash, SHIELDS, DIVISIONS, CHARGES, divisions, charges };
  g.TLClubCrest = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
