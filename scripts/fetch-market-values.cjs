/* Fetch Transfermarkt market values for the reviewed leagues, server-side (Actions), and write
 * one JSON per league into data/market-values/ for matching into the rosters locally. Values are
 * recorded exactly as transfermarkt writes them: euros, no conversion (Phase E).
 *
 * Usage: node scripts/fetch-market-values.cjs [all|id,id,...]
 * Runs in GitHub Actions (workflow market-values.yml).
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const OUT = path.join(__dirname, '..', 'data', 'market-values');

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
  { id: 'poland', slug: 'pko-ekstraklasa', code: 'PL1' },
  { id: 'brazil', slug: 'campeonato-brasileiro-serie-a', code: 'BRA1' },
  { id: 'argentina', slug: 'torneo-apertura', code: 'ARG1' },
  { id: 'colombia', slug: 'liga-betplay-dimayor', code: 'COLP' },
  { id: 'usa', slug: 'major-league-soccer', code: 'MLS1' },
  { id: 'mexico', slug: 'liga-mx-apertura', code: 'MEXA' },
  { id: 'ghana', slug: 'premier-league', code: 'GHPL' },
  { id: 'nigeria', slug: 'nigeria-professional-football-league', code: 'NPFL' },
  { id: 'egypt', slug: 'egyptian-premier-league' },
  { id: 'japan', slug: 'j1-league' },
  { id: 'saudi', slug: 'saudi-professional-league', code: 'SA1' },
];

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* The run page and the branch are the only channels back from a runner. */
function note(markdown) {
  console.log(markdown);
  const f = process.env.GITHUB_STEP_SUMMARY;
  if (f) { try { fs.appendFileSync(f, markdown + '\n'); } catch {} }
}

/* The WAF serves a JavaScript challenge: a real browser solves it and keeps the clearance
   cookie, so puppeteer is the primary fetcher. got-scraping and plain fetch are fallbacks. */
let browserPromise = null;
let sharedPage = null;
let browserFailures = 0;
function browser() {
  if (!browserPromise) {
    const race = (promise, ms) => Promise.race([promise, new Promise(resolve => setTimeout(() => resolve(null), ms))]);
    browserPromise = import('puppeteer').then(async m => {
      const opts = { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-blink-features=AutomationControlled'], timeout: 60000 };
      try { return await race(m.default.launch({ ...opts, channel: 'chrome' }), 70000); }
      catch { return await race(m.default.launch(opts), 70000); }
    }).catch(() => null);
  }
  return browserPromise;
}

const bounded = (promise, ms, dflt) => Promise.race([
  promise,
  new Promise(resolve => setTimeout(() => resolve(dflt), ms)),
]);

async function browserGet(url) {
  const b = await browser();
  if (!b) throw Error('puppeteer unavailable');
  const run = (async () => {
    if (!sharedPage || sharedPage.isClosed()) {
      sharedPage = await b.newPage();
      await sharedPage.setCacheEnabled(false);
      await sharedPage.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
      await sharedPage.evaluateOnNewDocument(() => {
        Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
      });
    }
    const page = sharedPage;
    const resp = await bounded(page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 }), 25000, null);
    let html = '';
    for (let i = 0; i < 15; i++) {
      html = await bounded(page.content(), 3000, '');
      if (!html) break;
      if (!html.includes('awsWafCookieDomainList') && html.length > 10000) break;
      await sleep(1000);
    }
    let status = resp ? resp.status() : 200;
    if (!html || html.includes('awsWafCookieDomainList')) status = 202;
    return { status, text: html };
  })();
  let timer;
  const watchdog = new Promise((_, rej) => { timer = setTimeout(() => rej(Error('browserGet timeout')), 65000); });
  try {
    return await Promise.race([run, watchdog]);
  } catch (err) {
    if (err.message === 'browserGet timeout') {
      const stale = sharedPage;
      sharedPage = null;
      try { await bounded(stale && stale.close(), 5000, null); } catch {}
      browserFailures++;
      if (browserFailures >= 3) {
        const dead = b;
        browserPromise = null;
        browserFailures = 0;
        try { await bounded(dead.close(), 5000, null); } catch {}
      }
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/* got-scraping impersonates a real Chrome handshake, which transfermarkt's bot rules accept.
   The package is ESM-only, so it is imported lazily; plain fetch is the fallback. */
let gotScrapingPromise = null;
function loadGotScraping() {
  if (!gotScrapingPromise) gotScrapingPromise = import('got-scraping').then(m => m.gotScraping).catch(() => null);
  return gotScrapingPromise;
}

async function httpGet(url) {
  try { return await browserGet(url); } catch (err) {
    if (process.env.GITHUB_ACTIONS) console.log('::notice::browser path failed: ' + err.message);
  }
  const imp = await loadGotScraping();
  if (imp) {
    const gotScraping = imp;
    const res = await gotScraping({ url, timeout: { request: 30000 } });
    return { status: res.statusCode, text: res.body };
  }
  const res = await fetch(url, {
    headers: {
      'user-agent': UA,
      'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'accept-language': 'en-GB,en;q=0.9',
    },
    redirect: 'follow',
  });
  return { status: res.status, text: await res.text() };
}

async function get(url, tries = 2) {
  const challenge = (status, text) => status === 202 || (status === 200 && text.length < 10000);
  let challengeSaved = false;
  const log = (...a) => { if (process.env.MV_VERBOSE || process.env.GITHUB_ACTIONS) console.log('[get]', ...a); };
  let lastStatus = 0;
  let wasChallenge = false;
  for (let attempt = 1; attempt <= tries; attempt++) {
    let status = 0, text = '';
    try { ({ status, text } = await httpGet(url)); } catch (err) { log('throw', attempt, err.message); }
    lastStatus = status || lastStatus;
    wasChallenge = status ? challenge(status, text) : true;
    if (status >= 200 && status < 300 && !wasChallenge) { log('direct ok', status, text.length, url); return text; }
    log('direct', attempt, status, text.length, url);
    if (process.env.GITHUB_ACTIONS) console.log('::notice::direct attempt ' + attempt + ' ' + status + ' ' + text.length + 'B ' + url.slice(0, 90));
    if (wasChallenge && !challengeSaved) {
      challengeSaved = true;
      try { fs.writeFileSync(path.join(OUT, '_challenge.html'), text); } catch {}
    }
    const retryable = wasChallenge || status === 429 || status >= 500;
    if (retryable && attempt < tries) { await sleep(wasChallenge ? 10000 * attempt : 4000 * attempt); continue; }
    break;
  }
  /* Last resorts: the .co.uk mirror and public proxies, whose IPs transfermarkt does not
     associate with this runner. */
  const alt = url.replace('www.transfermarkt.com', 'www.transfermarkt.co.uk');
  if (wasChallenge && alt !== url) {
    try {
      const res = await httpGet(alt);
      log('fallback', res.status, res.text.length, alt);
      if (res.status >= 200 && res.status < 300 && !challenge(res.status, res.text)) return res.text;
    } catch (err) { log('fallback throw', err.message); }
  }
  throw Error(lastStatus + (wasChallenge ? ' challenge' : '') + ' ' + url);
}

/* "€220.00M", "€175Th.", "€1.50m", "€25" — the number transfermarkt writes, in euros. */
function euros(text) {
  const m = /^€\s*([\d.,]+)\s*(bn|th\.?|m|k|t)?\s*$/i.exec(String(text).replace(/\s+/g, ' ').trim());
  if (!m) return null;
  const n = Number(m[1].replace(/.(?=\d{3}(?:\D|$))/g, '').replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  const unit = (m[2] || '').toLowerCase();
  const scale = unit.startsWith('bn') ? 1e9 : unit.startsWith('th') || unit.startsWith('t') || unit.startsWith('k') ? 1e3 : unit.startsWith('m') ? 1e6 : 1;
  return Math.round(n * scale);
}

const strip = html => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#\d+;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/* transfermarkt's market-value rows nest a position table inside the player cell, so rows are
 * anchored on the per-player value link (/marktwertverlauf/spieler/ID) and the club and name are
 * the nearest preceding links of that player's own row. */
function parseRows(html, ctx) {
  const rows = [];
  const valueRe = /\/marktwertverlauf\/spieler\/(\d+)[^"]*"[^>]*>([^<]*€[^<]*)<\/a>/g;
  for (const m of html.matchAll(valueRe)) {
    const playerId = m[1];
    const rawValue = m[2].trim();
    const value = euros(rawValue);
    if (value == null || value <= 0) continue;
    const before = html.slice(Math.max(0, m.index - 6000), m.index);
    const clubs = [...before.matchAll(/<a title="([^"]+)" href="[^"]*?\/(?:startseite|kader)\/verein\/(\d+)/g)];
    const players = [];
    for (const pm of before.matchAll(/<a title="([^"]+)" href="[^"]*?\/profil\/spieler\/(\d+)/g)) players.push({ name: pm[1], id: pm[2] });
    for (const pm of before.matchAll(/<a href="[^"]*?\/profil\/spieler\/(\d+)[^"]*"[^>]*>([\s\S]*?)<\/a>/g)) {
      const text = strip(pm[2]);
      const fallback = (/title="([^"]+)"/.exec(pm[0]) || [])[1] || '';
      players.push({ name: text || fallback, id: pm[1] });
    }
    const same = players.filter(p => p.id === playerId && p.name);
    const hasCtx = ctx && ctx.club;
    if (!same.length || (!hasCtx && !clubs.length)) continue;
    rows.push({
      name: same[same.length - 1].name,
      club: hasCtx ? ctx.club : clubs[clubs.length - 1][1],
      clubId: hasCtx ? String(ctx.clubId) : clubs[clubs.length - 1][2],
      playerId,
      url: 'https://www.transfermarkt.com/x/profil/spieler/' + playerId,
      value,
      raw: rawValue,
    });
  }
  return rows;
}

async function main() {
  const want = (process.argv[2] || 'all').split(',').map(s => s.trim()).filter(Boolean);
  const targets = TARGETS.filter(t => want.includes('all') || want.includes(t.id));
  if (!targets.length) throw Error('no targets matched: ' + want.join(','));
  fs.mkdirSync(OUT, { recursive: true });

  /* Codes come from the navigation index; a league's own startseite is the fallback. */
  const failures = [];
  let nav = '';
  try { nav = await get('https://www.transfermarkt.com/navigation/wettbewerbe'); } catch {}
  const codes = new Map();
  for (const m of nav.matchAll(new RegExp('/([a-z0-9-]+)/startseite/wettbewerb/([A-Z0-9]+)', 'g'))) if (!codes.has(m[1])) codes.set(m[1], m[2]);
  for (const t of targets) {
    let code = t.code || codes.get(t.slug) || null;
    if (!code) {
      try {
        const page = await get('https://www.transfermarkt.com/' + t.slug + '/startseite');
        const m = new RegExp('/startseite/wettbewerb/([A-Z0-9]+)').exec(page);
        if (m) code = m[1];
      } catch (err) {
        failures.push(t.id + ': startseite ' + (err && err.message || err));
        continue;
      }
    }
    if (!code) { failures.push(t.id + ': slug ' + t.slug + ' not in navigation'); continue; }
    const source = 'https://www.transfermarkt.com/' + t.slug + '/tabelle/wettbewerb/' + code;
    try {
      /* The value list's own pagination replays pages past four; the per-club squad pages
         carry the same recorded values with no pagination, so clubs are walked instead. */
      const players = [];
      const seen = new Set();
      const rawSamples = [];
      const tableHtml = await get(source);
      if (t === targets[0]) { try { fs.writeFileSync(path.join(OUT, '_tabelle.html'), tableHtml); } catch {} }
      const clubs = [];
      const clubSeen = new Set();
      for (const m of tableHtml.matchAll(new RegExp('<a[^>]+/([^"/]+)/(?:startseite|spielplan|kader)/verein/(\\d+)[^>]*>', 'g'))) {
        if (clubSeen.has(m[2])) continue;
        clubSeen.add(m[2]);
        const tag = m[0];
        const titled = /title="([^"]+)"/.exec(tag);
        const around = tableHtml.slice(m.index, m.index + 500);
        const alt = /alt="([^"]+)"/.exec(around);
        clubs.push({ slug: m[1], id: m[2], name: (titled && titled[1]) || (alt && alt[1]) || m[1].replace(/-/g, ' ') });
      }
      if (clubs.length < 4) throw Error('tabelle yielded only ' + clubs.length + ' clubs');
      for (const club of clubs) {
        const kaderUrl = 'https://www.transfermarkt.com/' + club.slug + '/kader/verein/' + club.id;
        const html = await get(kaderUrl);
        if (t === targets[0] && !fs.existsSync(path.join(OUT, '_kader-sample.html'))) {
          try { fs.writeFileSync(path.join(OUT, '_kader-sample.html'), html); } catch {}
        }
        const titleMatch = /<title>\s*([^<]+?)\s+-\s+/.exec(html);
        const clubName = titleMatch ? strip(titleMatch[1]).trim() : club.name;
        let rows = parseRows(html, { club: clubName, clubId: club.id });
        if (!rows.length) {
          /* A silent challenge mid-sweep yields an empty squad page; try it once more. */
          await sleep(5000);
          try {
            const retryHtml = await get(kaderUrl);
            rows = parseRows(retryHtml, { club: clubName, clubId: club.id });
          } catch (err) { /* keep the empty result */ }
          if (process.env.GITHUB_ACTIONS) console.log('::warning::' + t.id + ' ' + club.slug + ' empty, retried rows ' + rows.length);
          if (!rows.length && !fs.existsSync(path.join(OUT, '_empty-' + t.id + '.html'))) {
            try { fs.writeFileSync(path.join(OUT, '_empty-' + t.id + '.html'), html); } catch {}
          }
        }
        let added = 0;
        for (const r of rows) {
          const key = r.clubId + ':' + r.name;
          if (seen.has(key)) continue;
          seen.add(key); players.push(r); added++;
          if (rawSamples.length < 5 && !rawSamples.includes(r.raw)) rawSamples.push(r.raw);
        }
        if (process.env.GITHUB_ACTIONS) console.log('::notice::' + t.id + ' ' + club.slug + ' rows ' + rows.length + ' added ' + added);
        await sleep(DELAY_MS);
      }
      const out = { league: t.id, slug: t.slug, code, source, fetchedAt: new Date().toISOString().slice(0, 10), players };
      fs.writeFileSync(path.join(OUT, t.id + '.json'), JSON.stringify(out, null, 1));
      note('- **' + t.id + '**: ' + players.length + ' players from ' + clubs.length + ' clubs · values ' + rawSamples.join(', ') + ' · first: ' + players.slice(0, 3).map(p => p.club + ' — ' + p.name + ' — €' + p.value).join(' | '));
      await sleep(3000);
    } catch (err) {
      failures.push(t.id + ': ' + (err && err.message || err));
      note('- **' + t.id + '** FAILED: ' + (err && err.message || err));
    }
  }
  if (failures.length) {
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, '_failures.txt'), failures.join('\n'));
    note('### failures' + '\n' + failures.join('\n'));
    if (failures.length === targets.length) process.exitCode = 1;
  }
}

const DELAY_MS = 1500;

if (require.main === module) {
  main().catch(err => {
    console.error(err);
    const dump = [String(err && err.stack || err), err && err.cause ? 'cause: ' + String(err.cause.stack || err.cause) : ''].join('\n');
    try {
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(path.join(OUT, '_error.txt'), dump);
    } catch {}
    note('## market-values failed' + '\n' + dump);
    process.exitCode = 1;
  }).finally(() => {
    /* Chrome handles can keep the event loop alive: leave explicitly once work is done. */
    setTimeout(() => process.exit(process.exitCode || 0), 300);
  });
}

module.exports = { parseRows, euros, strip };
