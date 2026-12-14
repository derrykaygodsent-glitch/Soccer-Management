/* Regenerates `docs/crest-preview.html` from the real crest book.

   Every club in `src/world-crests.js` gets its badge drawn by `src/club-crest.js`, in the size a
   profile draws it and in the size a league table draws it. Nothing here is a copy of a real badge:
   the badge is built from the club's own colours, its silhouette and one charge.

   Run: node scripts/crest-preview.cjs
*/
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/club-crest.js');
const book = require('../src/world-crests.js');
const real = require('../src/world-real.js');

const nationOf = Object.fromEntries(real.NATIONS.map(([code, name, , , , , , clubs]) => [
  code, { name, clubs: clubs.map(line => line.slice(0, line.lastIndexOf('|')).trim()) },
]));

const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const sections = [];
let total = 0;
for (const [code, nation] of Object.entries(nationOf)) {
  const clubs = nation.clubs.filter(name => book.CRESTS[name]);
  if (!clubs.length) continue;
  total += clubs.length;
  const cards = clubs.map(name => {
    const row = book.CRESTS[name];
    return `<figure>
      <div class="big">${C.svg(name)}</div>
      <figcaption><b>${esc(name)}</b><small>${esc(row[2])} · ${esc(row[3])} · ${esc(row[4])}<br>${row[0]} ${row[1]}</small></figcaption>
      <div class="sm">${C.svg(name, { compact: true })}</div>
    </figure>`;
  }).join('\n');
  sections.push(`<section><h2>${esc(nation.name)} <span>${clubs.length} clubs</span></h2><div class="grid">${cards}</div></section>`);
}

const towns = Object.entries(real.TOWNS).map(([code, list]) => `${nationOf[code].name}: ${list.join(', ')}`);

const html = `<!doctype html>
<meta charset="utf-8">
<title>Touchline 26 — club badges</title>
<style>
:root{color-scheme:dark}
body{margin:0;padding:32px;background:#0b0708;color:#ecdccd;font:14px/1.5 Inter,system-ui,sans-serif}
h1{font:600 22px/1.2 Inter,system-ui;margin:0 0 6px}
p.lede{color:#9c8b7e;margin:0 0 26px;max-width:78ch}
h2{font:600 15px/1.3 Inter,system-ui;margin:34px 0 12px;padding-bottom:8px;border-bottom:1px solid #241a1d;color:#f9f0e8}
h2 span{color:#7d6d62;font-weight:400;font-size:12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
figure{margin:0;padding:12px 8px 10px;border:1px solid #241a1d;border-radius:12px;background:linear-gradient(#160f12,#100b0d);text-align:center}
figure .big svg{width:78px;height:88px;display:block;margin:0 auto}
figure .sm svg{width:26px;height:29px;display:block;margin:6px auto 0;opacity:.95}
figcaption b{display:block;font-size:12px;color:#f9f0e8;line-height:1.25;margin-top:6px}
figcaption small{display:block;color:#7d6d62;font-size:10px;margin-top:2px;line-height:1.35}
footer{margin-top:36px;color:#7d6d62;font-size:12px;max-width:90ch}
</style>
<h1>Club badges</h1>
<p class="lede">${total} clubs. Four silhouettes, eight field treatments and thirty-five charges, drawn from the club's own
two colours and its initials. Block letters are geometry, not a font. Nothing is copied from a real badge: a cannon stands for
Arsenal because Arsenal is a cannon club, and the shape of the shield is ours. The small badge underneath is what a league
table draws.</p>
${sections.join('\n')}
<footer><b>Towns without a club of the twenty</b><br>${esc(towns.join(' · '))}</footer>`;

const out = path.join(__dirname, '..', 'docs', 'crest-preview.html');
fs.writeFileSync(out, html);
console.log(`Wrote ${path.relative(process.cwd(), out)}: ${total} clubs, ${(html.length / 1024).toFixed(0)} KiB`);
