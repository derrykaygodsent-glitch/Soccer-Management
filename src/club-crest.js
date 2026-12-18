/* Club badges, built the way real badges are built.

   Look at the badges that actually work at 18 pixels - in a league table, on a fixture list, in
   a phone notification - and they are nearly all the same anatomy:

     a strong silhouette (roundel, shield, crest, pennant)
     two flat colours, one dark and one light
     a band across the middle holding big, blocky letters
     a thin keyline or two separating field, band and rim

   That is what this draws. No gradients, no gloss, no heraldic clutter that turns to mud when
   it is scaled down. The lettering is geometry rather than text: every capital A-Z is a set of
   strokes in a 10 x 14 box, so a badge looks the same on a machine with no fonts at all and
   never reflows when a webfont arrives. Roundels set the club's name around the ring from the
   same glyphs, rotated letter by letter.

   Everything is seeded from the club's name: a club's badge is the same in every screen, save
   and season. Pure strings - no DOM, no canvas, no network. */
(function (g) {
  'use strict';

  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hash = text => { let h = 2166136261; const str = String(text || 'club'); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rgb = hex => {
    const t = String(hex || '').replace('#', '');
    const full = t.length === 3 ? t.split('').map(c => c + c).join('') : t;
    const n = parseInt(full.slice(0, 6), 16);
    return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [128, 128, 128];
  };
  const hexOf = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => hexOf(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
  const lum = hex => {
    const [r, g2, b] = rgb(hex).map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g2 + 0.0722 * b;
  };
  const LIGHT = '#fbf6ec';
  const DARK = '#141010';
  const contrast = (a, b) => {
    const hi = Math.max(lum(a), lum(b)), lo = Math.min(lum(a), lum(b));
    return (hi + 0.05) / (lo + 0.05);
  };
  const inkOn = (bg, prefer) => (prefer && Math.abs(lum(bg) - lum(prefer)) > 0.3 ? prefer : lum(bg) > 0.28 ? DARK : LIGHT);

  /* ---------- block capitals: strokes in a 10 wide x 14 tall box ---------- */
  const G = {
    A: 'M1.4 13.6 5 1.6l3.6 12M2.8 9.3h4.4',
    B: 'M2.6 1.6v12M2.6 1.6h2.9a3 3 0 0 1 0 6H2.6M2.6 7.6h3.4a3 3 0 0 1 0 6H2.6',
    C: 'M8.7 4.1A5 5.2 0 1 0 8.7 10.9',
    D: 'M2.6 1.6v12M2.6 1.6h2.6a6.3 6 0 0 1 0 12H2.6',
    E: 'M8.4 1.6H2.6v12h5.8M2.6 7.6h5.2',
    F: 'M8.4 1.6H2.6v12M2.6 7.4h5',
    G: 'M8.7 4.1A5 5.2 0 1 0 8.8 9.4V7.7H6.2',
    H: 'M2.6 1.6v12M8.4 1.6v12M2.6 7.6h5.8',
    I: 'M5 1.6v12M2.9 1.6h4.2M2.9 13.6h4.2',
    J: 'M7.6 1.6v8.7a3.7 3.6 0 0 1-6.3 2.1',
    K: 'M2.6 1.6v12M8.6 1.6 2.8 7.8M4.8 5.9 8.8 13.6',
    L: 'M2.6 1.6v12h5.8',
    M: 'M1.9 13.6V1.6L5 8.8l3.1-7.2v12',
    N: 'M2.4 13.6V1.6l5.6 12V1.6',
    O: 'M5 1.6a3.7 6 0 1 0 0 12 3.7 6 0 1 0 0-12',
    P: 'M2.6 13.6V1.6h3.2a3.3 3.4 0 0 1 0 6.8H2.6',
    Q: 'M5 1.6a3.7 6 0 1 0 0 12 3.7 6 0 1 0 0-12M6.1 10 9.2 13.6',
    R: 'M2.6 13.6V1.6h3.2a3.3 3.4 0 0 1 0 6.8H2.6M5.5 8.4l3.3 5.2',
    S: 'M8.6 3.7C8 1.9 2.3 1.4 2 4.4c-.3 3.1 6.5 2.6 6.5 5.5 0 2.8-5.9 3.1-7.2 1',
    T: 'M1.4 1.6h7.2M5 1.6v12',
    U: 'M2.4 1.6v7.7a2.7 3.4 0 0 0 5.4 0V1.6',
    V: 'M1.5 1.6 5 13.6l3.5-12',
    W: 'M0.9 1.6 2.9 13.6 5 5.9l2.1 7.7 2-12',
    X: 'M1.9 1.6 8.1 13.6M8.1 1.6 1.9 13.6',
    Y: 'M1.7 1.6 5 7.6l3.3-6M5 7.6v6',
    Z: 'M2 1.6h6.2L2 13.6h6.3',
    '0': 'M5 1.6a3.3 6 0 1 0 0 12 3.3 6 0 1 0 0-12',
    '1': 'M3.1 4.3 5 1.6v12',
    '2': 'M2 4.2C2.2 1.7 8.1 1.4 8.3 4.5c.2 2.4-6.4 6.2-6.4 9.1h6.5',
    '3': 'M2.1 2.7C3.1 1.2 8.3 1.3 8.3 4.4c0 1.9-2.1 2.4-3.3 2.4 1.4 0 3.5.5 3.5 2.6 0 3.3-5.2 3.5-6.4 1.9',
    '4': 'M6.3 13.6V1.6L1.5 9.8h7.2',
    '5': 'M8.1 1.6H2.7l-.4 5.2c2.1-1.1 6.2-.5 6.2 2.9 0 3.5-5 3.9-6.4 2.1',
    '6': 'M7.5 2.3C5 1.1 2 2.5 2 7.3c0 3.5 1.4 6.4 3.3 6.4 1.9 0 3.2-1.7 3.2-3.9s-1.3-3.5-3.1-3.5c-1.5 0-3 .9-3.4 2.3',
    '7': 'M1.9 1.6h6.3L4.1 13.6',
    '8': 'M5 1.6a2.9 3 0 1 0 0 6 2.9 3 0 1 0 0-6M5 7.6a3.3 3.1 0 1 0 0 6.2 3.3 3.1 0 1 0 0-6.2',
    '9': 'M8 5.7C8.4 3.1 5.4 1.2 3.4 2.1c-2 1-1.9 5.5.4 6 2.2.5 4.2-1.4 4.2-3.3M8 5.7c0 4.9-1.9 8.2-4.3 8.2',
  };
  const CW = 10, CH = 14, SW = 3.15;

  const glyph = (ch, ink) => `<path d="${G[ch]}" fill="none" stroke="${ink}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round"/>`;

  /* A word of capitals centred on (cx, cy) at a given cap height. */
  function word(text, ink, cx, cy, height, tracking = 1.9) {
    const chars = [...String(text || '').toUpperCase()];
    if (!chars.length) return '';
    const scale = height / CH;
    const advance = (CW + tracking) * scale;
    const total = advance * chars.length - tracking * scale;
    let x = cx - total / 2, out = '';
    for (const ch of chars) {
      if (G[ch]) out += `<g transform="translate(${x.toFixed(2)} ${(cy - height / 2).toFixed(2)}) scale(${scale.toFixed(4)})">${glyph(ch, ink)}</g>`;
      x += advance;
    }
    return out;
  }

  /* Letters set around an arc, each one rotated to the tangent. */
  function ringWord(text, ink, cx, cy, radius, capHeight, fromDeg, toDeg) {
    const chars = [...String(text || '').toUpperCase()].filter(c => c !== ' ');
    if (!chars.length) return '';
    const step = (toDeg - fromDeg) / chars.length;
    const scale = capHeight / CH;
    let out = '';
    chars.forEach((ch, i) => {
      if (!G[ch]) return;
      const a = fromDeg + step * (i + 0.5), rad = (a * Math.PI) / 180;
      const x = cx + radius * Math.cos(rad), y = cy + radius * Math.sin(rad);
      out += `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(a + 90).toFixed(2)}) scale(${scale.toFixed(4)}) translate(${(-CW / 2).toFixed(2)} ${(-CH / 2).toFixed(2)})">${glyph(ch, ink)}</g>`;
    });
    return out;
  }

  /* ---------- silhouettes: all cut into one 64 x 72 box ---------- */
  const SHAPES = {
    roundel: { outer: 'M32 5a30.5 30.5 0 1 0 0 61 30.5 30.5 0 0 0 0-61Z', disc: { x: 32, y: 35.5, r: 30.5, inner: 22.4 }, centre: { x: 32, y: 35.5, r: 18 } },
    shield: { outer: 'M9 4h46a3.4 3.4 0 0 1 3.4 3.4v23.2c0 9.8-6 17.4-13.6 22.2L32 61.4l-12.8-8.6C11.6 48 5.6 40.4 5.6 30.6V7.4A3.4 3.4 0 0 1 9 4Z', band: { y: 23, h: 16 }, centre: { x: 32, y: 31, r: 16 } },
    pennant: { outer: 'M5 5h54v36.4L32 64 5 41.4Z', band: { y: 22, h: 16 }, centre: { x: 32, y: 30, r: 16 } },
    banner: { outer: 'M10 5h44a3 3 0 0 1 3 3v45L32 67 7 53V8a3 3 0 0 1 3-3Z', band: { y: 21, h: 16 }, centre: { x: 32, y: 29, r: 15 } },
  };

  const PATTERNS = {
    solid: () => '',
    halvesV: alt => `<rect x="32" y="0" width="36" height="72" fill="${alt}"/>`,
    halvesH: alt => `<rect x="0" y="0" width="64" height="21" fill="${alt}"/>`,
    quarters: alt => `<rect x="32" y="0" width="36" height="21" fill="${alt}"/><rect x="0" y="38" width="32" height="34" fill="${alt}"/>`,
    hoops: alt => [0, 54].map(y => `<rect x="0" y="${y}" width="64" height="9" fill="${alt}"/>`).join(''),
    stripes: alt => [5, 21, 37, 53].map(x => `<rect x="${x}" y="0" width="6" height="72" fill="${alt}"/>`).join(''),
    sash: alt => `<rect x="-20" y="12" width="104" height="10" transform="rotate(-38 32 36)" fill="${alt}"/>`,
    chief: alt => `<rect x="0" y="0" width="64" height="12" fill="${alt}"/>`,
  };

  /* Marks are drawn in a 24 x 24 box. One charge, one ink: the shapes a badge is built around -
     the cannon of Arsenal, the porcupine of Asante Kotoko, the ship of Manchester United. */
  const MARKS = {
    /* a football drawn in one ink: the seams are the drawing, so it works on a pale boss and on a
       dark roundel alike */
    ball: ink => `<g fill="none" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><circle cx="12" cy="12" r="9.4"/><path d="M12 4.4 18 9.2l-2.3 7.4H8.3L6 9.2Z"/><path d="M12 1.4v3M1.4 12h4.6M17.6 9.2h5M8.3 16.6l-3.1 3.6M15.7 16.6l3.1 3.6M12 22.6v-3"/></g>`,
    star: ink => `<path d="M12 1.6 15 8.9l7.7.6-5.9 5.1 1.8 7.5L12 18.1l-6.6 4 1.8-7.5-5.9-5.1 7.7-.6Z" fill="${ink}"/>`,
    crescent: ink => `<path d="M15.4 2.4a10.5 10.5 0 1 0 0 19.2 11.9 11.9 0 1 1 0-19.2Z" fill="${ink}"/>`,
    ballLine: ink => `<g fill="none" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"><circle cx="12" cy="12" r="9.4"/><path d="M12 4.4 18 9.2l-2.3 7.4H8.3L6 9.2Z"/></g>`,
    cannon: ink => `<g fill="${ink}"><rect x="2" y="8.4" width="13" height="4.4" rx="1.6"/><circle cx="7.6" cy="16.2" r="3.4"/><rect x="14" y="6.4" width="3.6" height="8.4" rx="1.2"/><path d="M5.6 8.4 8.6 4h4.2l-2.2 4.4Z"/></g>`,
    ship: ink => `<g fill="${ink}"><path d="M2 14.6h20l-3.2 5.6H5.2Z"/><rect x="11.1" y="2.4" width="1.9" height="12.2"/><path d="M13.4 4h6.2l-6.2 4.4ZM10.6 5.8H4.6l6 4.2Z"/></g>`,
    castle: ink => `<path d="M3 21V9.4h2.6V6h2.4v3.4h2.4V6h3.2v3.4h2.4V6H19v3.4h2V21Z" fill="${ink}"/>`,
    tower: ink => `<g fill="${ink}"><path d="M6.4 8 12 2.4 17.6 8Z"/><rect x="8.4" y="8" width="7.2" height="13"/></g>`,
    rose: ink => `<g fill="${ink}"><circle cx="12" cy="12" r="4.2"/><g fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round"><path d="M12 2.6c2.4 0 3.8 1.8 3.2 3.8M12 21.4c-2.4 0-3.8-1.8-3.2-3.8M2.6 12c0-2.4 1.8-3.8 3.8-3.2M21.4 12c0 2.4-1.8 3.8-3.8 3.2M5.2 5.2c1.7-1.7 3.9-.9 4.6.9M18.8 18.8c-1.7 1.7-3.9.9-4.6-.9M18.8 5.2c1.7 1.7.9 3.9-.9 4.6M5.2 18.8c-1.7-1.7-.9-3.9.9-4.6"/></g></g>`,
    tree: ink => `<g fill="${ink}"><rect x="10.7" y="12" width="2.6" height="9"/><path d="M12 2.4 5.2 12h13.6ZM12 6.6 7.4 13.4h9.2Z"/></g>`,
    palm: ink => `<g fill="${ink}"><rect x="11.2" y="10" width="1.8" height="11"/><path d="M12 3c3-1 6 .4 7.4 3-3-1.4-5.4-.8-7.4 1-2-1.8-4.4-2.4-7.4-1C6 3.4 9 2 12 3Z"/></g>`,
    crown: ink => `<path d="M3 18.4h18l-1.7-9.6-4.5 4.1L12 4.6l-2.8 8.3-4.5-4.1Z" fill="${ink}"/>`,
    cockerel: ink => `<g fill="${ink}"><path d="M9.2 3.4c1 0 1.8.8 1.8 1.8 0 .5-.2 1-.5 1.3l3.3 2.4-3.5.8 2.6 4.6-3.2-.8-1.6 3.3-1.4-3.3-3 .8 2.4-4.6-3.3-1 3.4-2.4c-.3-.4-.4-.8-.4-1.3 0-1 .8-1.8 1.8-1.8Z"/><path d="M9.2 12.6c2.6 0 4.4 1.6 4.4 4 0 2.6-2 4.6-4.4 4.6s-4.4-2-4.4-4.6c0-2.4 1.8-4 4.4-4Z" opacity=".55"/></g>`,
    bird: ink => `<path d="M2 13.6c4 1.2 6.4-.8 8.4-3C12.4 8.6 14.4 5.6 17.4 5.6c2.6 0 4.2 1.8 4.2 4 0 3.2-2.2 5.2-5.4 5.2l3.2 4.4-4.4-1.2-2 3.4-.9-3.6-4.3 1 1.1-3.2C6 15.6 3.8 15 2 13.6Z" fill="${ink}"/>`,
    lion: ink => `<g fill="${ink}"><path d="M12 3l2 1.6 2.6-.6 1 2.6 2.4 1.4-.8 2.6.8 2.6-2.4 1.4-1 2.6-2.6-.6L12 21l-2-1.6-2.6.6-1-2.6L4 15.4l.8-2.6L4 10.2l2.4-1.4 1-2.6 2.6.6Z"/><circle cx="12" cy="12" r="3.9"/></g>`,
    wolf: ink => `<path d="M12 2.6l4.2 3.2 4.2-.6-2.2 4.6 2.2 3.4-3.6 1-1.8 5.2-3-3-3 3L7.2 14.2 3.6 13.2l2.2-3.4L3.6 5.2l4.2.6Z" fill="${ink}"/>`,
    eagle: ink => `<path d="M12 3.6c1.5 0 2.3 1 2.5 2.3l7.3 2.5-5.2 2.1 3.1 3.6-4.6-.6L12 20.4l-3.1-6.9-4.6.6 3.1-3.6-5.2-2.1 7.3-2.5c.2-1.3 1-2.3 2.5-2.3Z" fill="${ink}"/>`,
    bull: ink => `<path d="M3.6 5.6c0 3.4 2.2 5.6 4.6 6.2v2.4c0 3.2 1.7 5.2 3.8 5.2s3.8-2 3.8-5.2v-2.4c2.4-.6 4.6-2.8 4.6-6.2l-2.4 1.2-1.2 2.6-2.2-1.4H9.4L7.2 9.4 6 6.8Z" fill="${ink}"/>`,
    dragon: ink => `<path d="M3 18.6c3.4.5 5.6-1 6.6-3.2l-2.2-1 1.1-3.3-3.3.7 2.2-4 4.4.7 1.1-3.4 3.3 2.3 4.4-1.1-1.1 3.3 2.2 3.3-3.3 1.1 1.1 3.3-4.4-1.1-2.2 4.4-2.2-3.3Z" fill="${ink}"/>`,
    porcupine: ink => `<path d="M12 2.4l1.5 3.1 2.7-2.1-.7 3.4 3.2-1.1-.7 3.3 3.3-.4-1.7 2.9 3.3.6-2.6 2.2 2.6 2.2-3.3.6 1.7 2.9-3.3-.4.7 3.3-3.2-1.1.7 3.4-2.7-2.1L12 21.6l-1.5-3.5-2.7 2.1.7-3.4-3.2 1.1.7-3.3-3.3.4 1.7-2.9L2 10.5l2.6-2.2L2 6.1l3.3-.6-1.7-2.9 3.3.4-.7-3.3 3.2 1.1-.7-3.4 2.7 2.1Z" fill="${ink}"/>`,
    elephant: ink => `<path d="M4 17.6c0-5.4 3.2-9.6 8.4-9.6 4.2 0 6.6 2.2 6.6 5.4v3l2 1v3.2h-3.2l-1-3.2h-2.2l1 3.2h-2.2l-1-3.2H8.4l-1.2 3.2H4Z" fill="${ink}"/>`,
    horse: ink => `<path d="M6 21V11l3-5.4 1.6 1.6L12 4l2.6 3.6L18 9l1.4 4-2.4-.6-1.4 2.2V21h-3v-4.4h-2.2V21Z" fill="${ink}"/>`,
    mountain: ink => `<path d="M1.6 20.4 9 6.8l4.2 7.4 2-3.2 5.2 9.4Z" fill="${ink}"/>`,
    sun: ink => `<g fill="${ink}"><circle cx="12" cy="12" r="5"/><g stroke="${ink}" stroke-width="1.8" stroke-linecap="round"><path d="M12 1.6v3M12 19.4v3M1.6 12h3M19.4 12h3M4.8 4.8l2.1 2.1M17.1 17.1l2.1 2.1M19.2 4.8l-2.1 2.1M6.9 17.1l-2.1 2.1"/></g></g>`,
    wave: ink => `<g fill="${ink}"><path d="M1.4 9.6c2.8-2.8 4.6-2.8 7.4 0s4.6 2.8 7.4 0 4.4-2.8 6.4-.6v4c-2-2.2-3.6-2.2-6.4.6s-4.6 2.8-7.4 0-4.6-2.8-7.4 0Z"/><path d="M1.4 16c2.8-2.8 4.6-2.8 7.4 0s4.6 2.8 7.4 0 4.4-2.8 6.4-.6v3.4c-2-2.2-3.6-2.2-6.4.6s-4.6 2.8-7.4 0-4.6-2.8-7.4 0Z"/></g>`,
    anchor: ink => `<g fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="4.4" r="2.2"/><path d="M12 6.6v13.8M7.4 12h9.2M4.4 13.6c.6 4 3.6 6.4 7.6 6.4s7-2.4 7.6-6.4"/></g>`,
    key: ink => `<g fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"><circle cx="7.2" cy="7.2" r="4.2"/><path d="M10.2 10.2 20.2 20.2M16.6 16.6l2.4-2.4M13.4 13.4l2.4-2.4"/></g>`,
    hammer: ink => `<g fill="${ink}"><rect x="10.4" y="9" width="3.2" height="13" rx="1"/><path d="M4 4h11.2c2.8 0 4.8 1.4 4.8 3.4S18.6 11 15.6 11H9.2l-1.4-2.6h7.4c1 0 1.6-.4 1.6-1s-.6-1-1.6-1H4Z"/></g>`,
    flame: ink => `<path d="M12 2.2c3.2 4.2 6 5.4 6 9.4a6 6 0 0 1-12 0c0-3 2-4.2 3.2-6.2.8 2 1.6 2.6 2.8 3.2 0-2.2 0-4.4 0-6.4Z" fill="${ink}"/>`,
    arrow: ink => `<g fill="${ink}"><rect x="2.6" y="10.6" width="13" height="2.8" rx="1"/><path d="M14.6 5.8 21.6 12l-7 6.2Z"/></g>`,
    cross: ink => `<path d="M9.7 2h4.6v7.7H22v4.6h-7.7V22H9.7v-7.7H2V9.7h7.7Z" fill="${ink}"/>`,
    spear: ink => `<g fill="${ink}"><rect x="11.1" y="6.4" width="1.8" height="15.2" rx=".8"/><path d="M12 1.4 15.4 8h-6.8Z"/></g>`,
    drum: ink => `<g fill="${ink}"><ellipse cx="12" cy="7" rx="8" ry="3.2"/><path d="M4 7v9.4c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2V7c0 1.8-3.6 3.2-8 3.2S4 8.8 4 7Z"/></g>`,
    boot: ink => `<path d="M3 6.4h6l1 5.8 6 2c3 1 5 2 5 4v2.4H3Z" fill="${ink}"/>`,
    starLine: ink => `<path d="M12 2.4 15.2 9l7.2.6-5.5 4.8 1.7 7.1L12 17.6 5.4 21.5l1.7-7.1L1.6 9.6 8.8 9Z" fill="none" stroke="${ink}" stroke-width="2"/>`,
  };

  const GLYPH_OK = ch => ch === ' ' || Object.hasOwn(G, ch.toUpperCase());
  const monogram = name => {
    const words = String(name || '?').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
    if (!words.length) return '?';
    const skip = /^(fc|afc|cf|sc|ac|club|the|of)$/i;
    const useful = words.filter(w => !skip.test(w));
    const set = useful.length ? useful : words;
    return (set.length > 1 ? set[0][0] + set[1][0] : set[0][0]).toUpperCase();
  };
  const shortName = name => {
  const words = String(name || 'CLUB').split(/\s+/).filter(w => w && !/^(fc|afc|cf|sc|ac|club)$/i.test(w));
  const first = (words[0] || 'CLUB').toUpperCase();
  return first.length > 10 ? first.slice(0, 10) : first;
};

  const PALETTE = [['#7d1b22', '#f2e3cf'], ['#15335f', '#e9f0fa'], ['#1c4a37', '#f0e2b4'], ['#3a2a5c', '#e8dcf7'],
    ['#8c2f39', '#f7e9c9'], ['#0e3f49', '#d6ebee'], ['#4a1c2e', '#f7dde6'], ['#241f3d', '#dfe0f5'],
    ['#a3202c', '#fff1e6'], ['#125a4a', '#e6f6ec'], ['#0f4c81', '#eaf3ff'], ['#b4562a', '#ffe9d6'],
    ['#1f4d2b', '#f4f0d0'], ['#2b2b6b', '#f2d98d'], ['#8a2f4a', '#ffe6ee'], ['#0d3a4d', '#ffe9b8'],
    ['#6a1b4d', '#ffe8f3'], ['#123c6b', '#f4d9a0'], ['#3d5c1f', '#f7f2d6'], ['#7a2140', '#ffeede']];

  /* The real clubs carry their own colours and charges (`world-crests.js`): a cannon for Arsenal,
     a porcupine for Asante Kotoko, blue and white stripes for Athletic. Anything not in that book
     (a created club, a rival the player invents) still gets a stable design from the name. */
  let crestBook = null;
  function crestOf(name) {
    if (crestBook === null) {
      const src = (typeof g !== 'undefined' && g.TLWorldCrests) || (typeof require === 'function' ? safeRequire() : null);
      crestBook = (src && src.CRESTS) || {};
    }
    const row = crestBook[String(name || '')];
    return Array.isArray(row) ? row : null;
  }
  function safeRequire() {
    try { return require('./world-crests.js'); } catch (e) { return null; }
  }

  function design(name, opts = {}) {
    const h = hash(name);
    const real = crestOf(name);
    const pair = PALETTE[h % PALETTE.length];
    const primary = opts.primary || (real && real[0]) || pair[0];
    const secondary = opts.secondary || (real && real[1]) || pair[1];
    /* one colour has to be clearly darker than the other, or the badge turns to mush */
    let dark = primary, light = secondary;
    if (lum(dark) > lum(light)) [dark, light] = [light, dark];
    /* the book's own pair (or a manager who happened to pick exactly it) is worn faithfully */
    const faithful = !!real && (!opts.primary || opts.primary === real[0]) && (!opts.secondary || opts.secondary === real[1]);
    if (opts.custom) {
      dark = primary;
      light = contrast(primary, secondary) >= 3.2 ? secondary : inkOn(primary);
    } else if (faithful) {
      /* A real club keeps its own colours, but a badge still has to read. Claret beside navy
         (Barcelona) or sky beside white (Lazio) keeps the field and swaps the ink for a neutral:
         a pale shield takes dark lettering, a deep one takes cream. */
      if (contrast(dark, light) < 3.2) light = inkOn(dark);
      if (contrast(dark, light) < 3.2) { dark = mix(dark, '#0b0709', 0.4); light = inkOn(dark); }
    } else {
      if (lum(dark) > 0.42) dark = mix(dark, '#0b0709', 0.55);
      if (lum(light) < 0.55) light = mix(light, '#ffffff', 0.55);
      /* a washed-out pair reads as cardboard: give the light colour a little more life */
      if (Math.abs(rgb(light)[0] - rgb(light)[2]) < 12 && Math.abs(rgb(light)[1] - rgb(light)[2]) < 12) light = '#f7efdf';
    }
    const shapeKey = (Object.hasOwn(SHAPES, opts.shape) && opts.shape) || (real && SHAPES[real[2]] && real[2]) || ['roundel', 'shield', 'shield', 'roundel', 'shield', 'pennant', 'roundel', 'shield', 'banner', 'shield'][(h >>> 3) % 10];
    const pattern = (Object.hasOwn(PATTERNS, opts.pattern) && opts.pattern) || (real && PATTERNS[real[3]] && real[3]) || ['solid', 'solid', 'halvesV', 'quarters', 'hoops', 'stripes', 'solid', 'sash'][(h >>> 7) % 8];
    const realMark = real && MARKS[real[4]] ? real[4] : null;
    const wantsMark = realMark ? true : ['shield', 'pennant', 'banner'].includes(shapeKey) ? (h >>> 11) % 10 < 5 : false;
    const markKey = opts.mark === 'none' ? null : Object.hasOwn(MARKS, opts.mark) ? opts.mark : opts.glyph ? null : realMark || (!wantsMark ? null : ['star', 'ball', 'crescent'][(h >>> 13) % 3]);
    return {
      name: String(name || 'Club'),
      primary, secondary, dark, light,
      field: dark, ink: light, accent: opts.custom ? secondary : light,
      shape: shapeKey, pattern, mark: markKey, compact: !!opts.compact,
      monogram: monogram(name), ring: shortName(name),
      glyph: opts.glyph && String(opts.glyph).length <= 2 && [...String(opts.glyph)].every(ch => GLYPH_OK(ch)) ? String(opts.glyph).slice(0, 2).toUpperCase() : null,
      stars: Math.max(0, Math.min(5, Number(opts.stars) || 0)),
      id: 'cb' + (opts.scope ? hash(name + ':' + opts.scope) : h).toString(36),
      custom: !!opts.custom,
    };
  }

  /* The kit is the crest, worn. One decision - the club's two colours - decides the badge, the
     shirts, the shorts, the socks, the collar and the number, so no screen can disagree. */
  function kit(name, opts = {}) {
    const d = design(name, opts);
    const shirt = d.pattern === 'solid' ? d.dark : d.primary;
    const shorts = d.dark === shirt ? mix(d.dark, '#0b0709', 0.35) : d.dark;
    const socks = shorts;
    const number = lum(shirt) > 0.45 ? '#12100f' : '#f8f3e7';
    return { shirt, shorts, socks, trim: d.light, collar: d.light, number, primary: d.primary, secondary: d.secondary, dark: d.dark, light: d.light, pattern: d.pattern };
  }

  function svg(name, opts = {}) {
    const d = design(name, opts);
    const shape = SHAPES[d.shape];
    const paint = PATTERNS[d.pattern](d.accent);
    const rim = mix(d.dark, '#0b0709', 0.6);
    const letters = d.glyph || d.monogram;
    const boxes = [];

    if (d.shape === 'roundel') {
      const { x, y, r, inner } = shape.disc;
      /* dark disc, light ring lettering, light inner disc, dark monogram: the classic roundel */
      const ringInk = inkOn(d.dark, d.light);
      boxes.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${d.dark}"/>`);
      boxes.push(`<circle cx="${x}" cy="${y}" r="${r - 1.2}" fill="none" stroke="${d.light}" stroke-opacity=".55" stroke-width="1.1"/>`);
      /* a compact badge drops the ring lettering: a league table may draw forty of them */
      if (d.ring.length >= 3 && !d.compact) boxes.push(ringWord(d.ring, ringInk, x, y, r - 4.3, 4.8, -152, -28));
      boxes.push(`<circle cx="${x}" cy="${y}" r="${inner}" fill="${d.custom && d.pattern !== 'solid' ? d.dark : d.light}"/>`);
      boxes.push(`<circle cx="${x}" cy="${y}" r="${inner}" fill="none" stroke="${d.dark}" stroke-width="1.5"/>`);
      if (d.custom && d.pattern !== 'solid') boxes.push(`<g clip-path="url(#${d.id}-disc)">${PATTERNS[d.pattern](d.accent)}</g><circle cx="${x}" cy="${y}" r="${inner * .76}" fill="${d.light}"/>`);
      if (d.mark && (d.custom || !d.glyph && !d.compact)) {
        /* the charge sits in the middle of the roundel; the club's letters ride the ring around it */
        const size = inner * (d.custom ? 1.15 : 1.55);
        boxes.push(`<g transform="translate(${(x - size / 2).toFixed(2)} ${(y - size / 2 + (d.custom ? -3 : 0.4)).toFixed(2)}) scale(${(size / 24).toFixed(3)})">${MARKS[d.mark](d.field)}</g>`);
        if (d.custom) boxes.push(word(letters, d.field, x, y + 10, 6, 0.55));
      } else {
        boxes.push(word(letters, d.field, x, y + 0.4, inner * (letters.length > 1 ? 0.8 : 1.04), letters.length > 1 ? 0.8 : 0));
      }
    } else {
      const band = shape.band;
      boxes.push(`<path d="${shape.outer}" fill="${rim}"/>`);
      boxes.push(`<g transform="translate(32 36) scale(0.945) translate(-32 -36)"><path d="${shape.outer}" fill="${d.dark}"/><g clip-path="url(#${d.id})">${paint}</g><path d="${shape.outer}" fill="none" stroke="${d.light}" stroke-opacity=".33" stroke-width="2.2"/></g>`);
      /* the band: flat light strip, thin dark keylines, letters in the dark colour */
      boxes.push(`<g clip-path="url(#${d.id})"><rect x="0" y="${band.y}" width="64" height="${band.h}" fill="${d.light}"/><rect x="0" y="${band.y}" width="64" height="1.6" fill="${d.dark}" fill-opacity=".55"/><rect x="0" y="${band.y + band.h - 1.6}" width="64" height="1.6" fill="${d.dark}" fill-opacity=".55"/></g>`);
      /* The charge sits on a light boss above the band, so it reads whether the field under it is
         solid, striped or halved: a castle on black-and-white stripes is a castle, not a gap. */
      const markAbove = d.mark && (d.custom || !d.glyph && !d.compact);
      if (markAbove) {
        const top = 4.6, room = band.y - top;
        const size = Math.max(9, Math.min(19, room)), cx = 32, cy = top + room / 2 + 0.2;
        const plate = Math.min(size * 0.6, room / 2 + 1.2);
        boxes.push(`<g clip-path="url(#${d.id})"><circle cx="${cx}" cy="${cy.toFixed(2)}" r="${plate.toFixed(2)}" fill="${d.light}"/>` +
          `<g transform="translate(${(cx - size / 2).toFixed(2)} ${(cy - size / 2 + 0.2).toFixed(2)}) scale(${(size / 24).toFixed(3)})">${MARKS[d.mark](d.dark)}</g></g>`);
      }
      const bandLetters = letters.length > 2 ? letters.slice(0, 2) : letters;
      boxes.push(word(bandLetters, d.field, 32, band.y + band.h / 2 + 0.5, band.h * (bandLetters.length > 1 ? 0.84 : 0.94), bandLetters.length > 1 ? 0.7 : 0));
    }

    const stars = d.stars && d.shape !== 'roundel'
      ? Array.from({ length: d.stars }, (_, i) => `<g transform="translate(${(32 - d.stars * 4.2 + i * 8.4).toFixed(1)} 3.4) scale(0.34)">${MARKS.star(d.light)}</g>`).join('')
      : '';
    return `<svg class="tl-crest" viewBox="0 0 64 72" role="img" aria-hidden="true" focusable="false"><title>${esc(d.name)}</title>` +
      `<defs><clipPath id="${d.id}"><path d="${shape.outer}"/></clipPath>${d.custom && shape.disc ? `<clipPath id="${d.id}-disc"><circle cx="${shape.disc.x}" cy="${shape.disc.y}" r="${shape.disc.inner}"/></clipPath>` : ''}</defs>` +
      boxes.join('') + stars + `</svg>`;
  }

  const badge = (name, opts = {}) => `<span class="tl-badge${opts.size ? ' is-' + opts.size : ''}" aria-hidden="true">${svg(name, opts)}</span>`;

  function clubOptions(club) {
    const custom = club?.identity?.crest;
    if (!custom) return {primary:club?.primary, secondary:club?.secondary};
    const valid = v => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
    return { custom:true, shape:custom.shape, pattern:custom.pattern, mark:custom.mark || 'none', glyph:custom.initials,
      primary:valid(custom.primary) ? custom.primary : undefined, secondary:valid(custom.secondary) ? custom.secondary : undefined };
  }
  const api = { clubOptions, svg, badge, design, kit, monogram, shortName, word, ringWord, hash, PALETTE, SHAPES, PATTERNS, MARKS, GLYPHS: G };
  g.TLClubCrest = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
