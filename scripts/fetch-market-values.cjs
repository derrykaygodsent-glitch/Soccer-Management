/* Record the market values Transfermarkt publishes for the reviewed leagues — exactly as the
 * site writes them, euros with no conversion (Phase E). One JSON per league is written to
 * .staging/market-values/ for matching into the rosters locally; nothing is committed here.
 *
 * Usage: node scripts/fetch-market-values.cjs [all|id,id,...]
 * Runs in GitHub Actions (workflow market-values.yml) where Transfermarkt is reachable.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const OUT = path.join(__dirname, '..', 'data', 'market-values');

/* The run page is the only channel back from a runner: write progress where it can be read. */
function note(markdown) {
  console.log(markdown);
  const f = process.env.GITHUB_STEP_SUMMARY;
  if (f) { try { fs.appendFileSync(f, markdown + '\n'); } catch {} }
}
const DELAY_MS = 900;

/* The reviewed leagues, keyed by the slug every transfermarkt URL carries. */
const TARGETS = [
  { id: 'england', slug: 'premier-league' },
  { id: 'spain', slug: 'laliga' },
  { id: 'italy', slug: 'serie-a' },
  { id: 'germany', slug: 'bundesliga' },
  { id: 'france', slug: 'ligue-1' },
  { id: 'netherlands', slug: 'eredivisie' },
  { id: 'portugal', slug: 'liga-portugal' },
  { id: 'turkey', slug: 'super-lig' },
  { id: 'poland', slug: 'ekstraklasa' },
  { id: 'brazil', slug: 'brasileirao' },
  { id: 'argentina', slug: 'liga-profesional' },
  { id: 'colombia', slug: 'liga-betplay' },
  { id: 'usa', slug: 'mls' },
  { id: 'mexico', slug: 'liga-mx' },
  { id: 'ghana', slug: 'ghana-premier-league' },
  { id: 'nigeria', slug: 'nigeria-professional-football-league' },
  { id: 'egypt', slug: 'egyptian-premier-league' },
  { id: 'japan', slug: 'j1-league' },
  { id: 'saudi', slug: 'saudi-professional-league' },
];

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url, tries = 4) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'en-GB,en;q=0.9' }, redirect: 'follow' });
    if (res.ok) return await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < tries) {
      await sleep(2000 * attempt);
      continue;
    }
    throw Error(`${res.status} ${url}`);
  }
}

/* "€1.50m", "€175Th.", "€220.00m", "€25" — the number transfermarkt writes, in euros. */
function euros(text) {
  const m = /^€\s*([\d.,]+)\s*(bn|m|Th\.)?\s*$/.exec(String(text).replace(/\s+/g, ' ').trim());
  if (!m) return null;
  const n = Number(m[1].replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  const unit = m[2] === 'bn' ? 1e9 : m[2] === 'm' ? 1e6 : m[2] === 'Th.' ? 1e3 : 1;
  return Math.round(n * unit);
}

const strip = html => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#\d+;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/* One market-values table row: player (with profile url), club (with verein id) and value. */
function parseRows(html) {
  const rows = [];
  for (const chunk of html.split(/<tr\b[^>]*>/i).slice(1)) {
    const player = /<a[^>]+href="\/[^"]*?\/profil\/spieler\/(\d+)[^"]*"[^>]*>([\s\S]*?)<\/a>/i.exec(chunk);
    if (!player) continue;
    const clubLink = /<a[^>]+href="\/[^"]*?\/(?:startseite|kader)\/verein\/(\d+)[^"]*"[^>]*>([\s\S]*?)<\/a>/i.exec(chunk);
    const clubImg = /<img[^>]+(?:alt|title)="([^"]+)"[^>]*>/i.exec(chunk);
    const valueCell = /<td[^>]+class="[^"]*rechts[^"]*"[^>]*>([\s\S]*?)<\/td>/i.exec(chunk)
      || /€\s*[\d.,]+\s*(?:bn|m|Th\.)?/i.exec(chunk);
    const name = strip(player[2]) || (/title="([^"]+)"/.exec(player[0]) || [])[1] || '';
    if (!name) continue;
    const club = clubLink ? strip(clubLink[2]) : '';
    const clubId = clubLink ? clubLink[1] : null;
    const clubName = club || (clubImg ? clubImg[1] : '');
    const rawValue = valueCell ? strip(valueCell[1]) : '';
    const value = euros(rawValue);
    if (!clubName || value == null || value <= 0) continue;
    rows.push({
      name,
      club: clubName,
      clubId,
      playerId: player[1],
      url: `https://www.transfermarkt.com/x/profil/spieler/${player[1]}`,
      value,
      raw: rawValue,
    });
  }
  return rows;
}

async function main() {
  const want = (process.argv[2] || 'all').split(',').map(s => s.trim()).filter(Boolean);
  const targets = TARGETS.filter(t => want.includes('all') || want.includes(t.id));
  if (!targets.length) throw Error(`no targets matched: ${want.join(',')}`);
  fs.mkdirSync(OUT, { recursive: true });

  /* Resolve each slug to its competition code from transfermarkt's own navigation. */
  note(`## market-values: ${targets.map(t => t.id).join(', ')}`);
  const nav = await get('https://www.transfermarkt.com/navigation/wettbewerbe');
  const codes = new Map();
  for (const m of nav.matchAll(/href="\/([^"/]+)\/startseite\/wettbewerb\/([A-Z0-9]+)"/g)) codes.set(m[1], m[2]);
  const failures = [];
  for (const t of targets) {
    const code = codes.get(t.slug);
    if (!code) { failures.push(`${t.id}: slug ${t.slug} not in navigation`); continue; }
    const source = `https://www.transfermarkt.com/${t.slug}/marktwerte/wettbewerb/${code}/pos//detailpos/0/altersklasse/alle/plus/1`;
    try {
      const players = [];
      const seen = new Set();
      const rawSamples = [];
      for (let page = 1; page <= 80; page++) {
        const html = await get(`https://www.transfermarkt.com/${t.slug}/marktwerte/wettbewerb/${code}/pos//detailpos/0/altersklasse/alle/plus/${page}`);
        if (page === 1 && t === targets[0]) { try { fs.writeFileSync(path.join(OUT, '_sample.html'), html); } catch {} }
        const rows = parseRows(html);
        if (!rows.length) break;
        let added = 0;
        for (const r of rows) {
          const key = `${r.clubId || r.club}:${r.name}`;
          if (seen.has(key)) continue;
          seen.add(key); players.push(r); added++;
          if (rawSamples.length < 5 && !rawSamples.includes(r.raw)) rawSamples.push(r.raw);
        }
        if (!added) break;
        await sleep(DELAY_MS);
      }
      const out = { league: t.id, slug: t.slug, code, source, fetchedAt: new Date().toISOString().slice(0, 10), players };
      fs.writeFileSync(path.join(OUT, `${t.id}.json`), JSON.stringify(out, null, 1));
      note(`- **${t.id}**: ${players.length} players · values ${rawSamples.join(', ')} · first: ${players.slice(0, 3).map(p => `${p.club} — ${p.name} — €${p.value}`).join(' | ')}`);
    } catch (err) {
      failures.push(`${t.id}: ${err.message}`);
      console.error(`FAILED ${t.id}: ${err.message}`);
      if (process.env.GITHUB_ACTIONS) console.log(`::error::market-values ${t.id}: ${String(err && err.message || err)}`);
    }
  }
  if (failures.length) {
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, '_failures.txt'), failures.join('\n'));
    console.error(`failures (${failures.length}):\n  ${failures.join('\n  ')}`);
    if (failures.length === targets.length) process.exitCode = 1;
  }
}

main().catch(err => {
  console.error(err);
  const dump = [String(err && err.stack || err), err && err.cause ? 'cause: ' + String(err.cause.stack || err.cause) : ''].join(String.fromCharCode(10));
  try {
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, '_error.txt'), dump);
  } catch {}
  note('## market-values failed' + String.fromCharCode(10) + String.fromCharCode(10) + dump);
  process.exitCode = 1;
});
