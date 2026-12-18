/* The Club Hub — the club as its own front door: who it is, how it is doing,
   what the board expects and what happens next. Everything here is read from
   the career; nothing is stored on this page except which tab is open. */
(function (g) {
  'use strict';

  const U = () => g.TLClubUI || {};
  const W = () => g.TLManagerLife || {};
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const money = (n) => (W().money ? W().money(Number(n) || 0) : (g.TLCurrency||require('./currency')).format(Math.round(Number(n) || 0)));
  const dayText = (d) => { try { return W().date(Number(d)); } catch { return String(d); } };
  const safe = (fn, fallback) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  const TABS = [['overview', 'Overview'], ['board', 'Board'], ['staff', 'Staff'], ['facilities', 'Facilities'], ['vision', 'Club Vision'], ['academy', 'Academy'], ['history', 'History']];

  const PATHS = {
    shield: 'M12 3.2 19.6 6v5.6c0 4.7-3.2 7.7-7.6 8.9-4.4-1.2-7.6-4.2-7.6-8.9V6Z',
    fleet: 'M4.4 12.6h15.2l-1.8 6.2H6.2ZM7.6 12.6V8.4a1.8 1.8 0 0 1 1.8-1.8h5.2a1.8 1.8 0 0 1 1.8 1.8v4.2M12 3.4v3.2',
    money: 'M3.8 7.4h13.4a2 2 0 0 1 2 2v7.2a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2ZM6.6 7.4V5.8a1.6 1.6 0 0 1 2-1.6l9 2M10.5 13.1h.02',
    target: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 16.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4M12 13.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8',
    calendar: 'M4.2 6.6h15.6v12.2a1.8 1.8 0 0 1-1.8 1.8H6a1.8 1.8 0 0 1-1.8-1.8ZM4.2 10.4h15.6M8.2 4.2v3.4M15.8 4.2v3.4',
    clock: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 7.6V12l3 1.8',
    pin: 'M12 20.6s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10M12 13.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2',
    chevron: 'M9.4 5.6 15.8 12l-6.4 6.4',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    dot: 'M12 18.4a6.4 6.4 0 1 0 0-12.8 6.4 6.4 0 0 0 0 12.8',
    trend: 'M3.8 16.4 9 11l3.4 3.4 7.2-7.2M15.4 7.2h4.4v4.4',
    shirt: 'M9.2 4.2 5.4 5.8 3 10.6l3.6 2 1.4-2.4-1 12q5 .9 10 0l-1-12 1.4 2.4 3.6-2-2.4-4.8-3.8-1.6q-3.4 2.6-6.8 0Z',
    ball: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 8l3.2 2.3-1.2 3.8h-4L8.8 10.3ZM12 3.8v4.2M5.2 9.4l3.6.9M18.8 9.4l-3.6.9M7.4 18.6l2.4-3.2M16.6 18.6l-2.4-3.2',
    globe: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M3.8 12h16.4M12 3.6c2.4 2.4 3.6 5.2 3.6 8.4s-1.2 6-3.6 8.4c-2.4-2.4-3.6-5.2-3.6-8.4s1.2-6 3.6-8.4Z',
    users: 'M9.4 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M2.8 19.6v-1.2a4.6 4.6 0 0 1 4.6-4.6h4a4.6 4.6 0 0 1 4.6 4.6v1.2M16.4 5.2a3.2 3.2 0 0 1 0 6.2M17.6 13.9a4.6 4.6 0 0 1 3.6 4.5v1.2',
    stair: 'M4.6 19.4V14h4.8v-4.4H14V5.2h5.4',
    trophy: 'M8.4 4.4h7.2v3.6a3.6 3.6 0 0 1-7.2 0ZM8.4 5.6H5.6v1.6a3 3 0 0 0 2.8 3M15.6 5.6h2.8v1.6a3 3 0 0 1-2.8 3M12 12.4v4.2M8.6 19.6h6.8'
  };
  const ico = (name, cls) => `<svg class="chb-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] || PATHS.dot}"/></svg>`;

  const view = { tab: 'overview' };
  const set = (patch) => Object.assign(view, patch || {});
  const reset = () => { view.tab = 'overview'; };

  /* ---------- reading the career ---------- */
  function clubNation(s) {
    if (!s.club) return s.profile.nation;
    if (s.club.owner) return s.club.promise?.nation || s.profile.nation;
    const nations = W().nations || {};
    return Object.keys(nations).find((k) => (nations[k] || []).includes(s.club.name)) || s.profile.nation;
  }
  function roster(s) {
    const pool = W().pool || [];
    return (s.roster || []).map((id) => pool.find((p) => p.id === id)).filter(Boolean);
  }
  function abilityOf(p) {
    try {
      const fn = g.TLClubProfile?.ability;
      if (fn) return fn(p);
    } catch {}
    const D = g.TLData;
    if (!D?.ROLE_WEIGHTS || !p.attrs) return 0;
    const w = D.ROLE_WEIGHTS[p.pos === 'CB' ? 'DC' : p.pos];
    if (!w) return 0;
    return Math.round(100 * w(p.attrs) / w(new Proxy({}, { get: () => 20 })));
  }
  function tableRow(s, nation) {
    const rows = safe(() => W().table(nation, s.day), []) || [];
    return { rows, row: rows.find((r) => r.name === s.club?.name) || null };
  }
  /* One decision. The manager's choice wins, then the world atlas, then the crest's own seeded pair -
     never the old demo catalogue, which is why a world club used to be drawn in the wrong red. */
  function colours(s) {
    const name = s.club?.name || s.name || 'Club';
    const crest = safe(() => (g.TLClubCrest || require('./club-crest')), null);
    const custom = crest?.clubOptions(s.club);
    const seeded = crest ? safe(() => crest.design(name), null) : null;
    return {
      primary: custom?.primary || seeded?.primary || '#c81d29',
      secondary: custom?.secondary || seeded?.secondary || '#f6eee3',
      source: custom?.primary ? 'chosen' : 'seeded',
    };
  }
  function kitOf(s, opts = {}) {
    const custom = (g.TLFounderStudio || require('./founder-studio')).kit(s.club, opts.away ? 'away' : 'home');
    if (custom) return custom;
    const c = colours(s);
    const crest = safe(() => (g.TLClubCrest || require('./club-crest')), null);
    if (!crest) return { shirt: c.primary, shorts: '#12100f', socks: '#12100f', trim: c.secondary, collar: c.secondary, number: '#f8f3e7' };
    return crest.kit(s.club?.name || s.name || 'Club', { ...(c.source === 'chosen' ? { primary: c.primary, secondary: c.secondary } : {}), ...opts });
  }
  function swatch(hex, label) {
    return `<span class="chb-swatch" style="--sw:${esc(hex)}" title="${esc(label)}"><i></i></span>`;
  }
  function shirtArt(k) {
    /* a small flat shirt, drawn here so the colours are literally the same strings as the crest */
    return `<svg class="chb-kit-shirt" viewBox="0 0 64 64" role="img" aria-label="Home kit">
      <path d="M22 6h20l14 8-6 10-6-3v37H20V21l-6 3-6-10Z" fill="${k.shirt}" stroke="#0b0709" stroke-width="1.6"/>
      <path d="M22 6h20l-3 5a7 7 0 0 1-14 0Z" fill="${k.collar}" stroke="#0b0709" stroke-width="1.4"/>
      <path d="M20 21l-6 3-6-10" fill="none" stroke="${k.trim}" stroke-width="3"/>
      <path d="M44 21l6 3 6-10" fill="none" stroke="${k.trim}" stroke-width="3"/>
      <path d="M38 40h8v26h-8Z" fill="${k.shorts}" opacity=".92"/>
      <text x="32" y="34" text-anchor="middle" font-size="11" font-weight="700" fill="${k.number}" font-family="system-ui,sans-serif">9</text>
    </svg>`;
  }
  function kitCard(s) {
    if (s.club?.identity) return `<section class="chb-card chb-kit"><header class="chb-card-head"><h3>${ico('shirt')}Registered strips</h3></header>${(g.TLFounderStudio || require('./founder-studio')).collection(s.club)}</section>`;
    const c = colours(s), k = kitOf(s);
    const pal = safe(() => (g.TLClubCrest || require('./club-crest')).PALETTE, []) || [];
    /* the first swatch is always the club's own pair, so a manager can hand the badge its colours
       back after trying something else */
    const own = safe(() => (g.TLClubCrest || require('./club-crest')).design(s.club?.name || s.name || 'Club'), null);
    const picked = own && c.primary === own.primary && c.secondary === own.secondary ? -1 : pal.findIndex((p) => p[0] === c.primary);
    const where = c.source === 'chosen' && picked >= 0 ? 'Your choice' : 'The club\'s own colours';
    return `<section class="chb-card chb-kit">
      <header class="chb-card-head"><h3>${ico('shirt')}Colours</h3></header>
      <div class="chb-kit-body">${shirtArt(k)}
        <div class="chb-kit-text">
          <p class="chb-kit-note">${esc(where)}: the badge, the shirts and the shorts all come from these two.</p>
          <p class="chb-kit-sw">${swatch(k.shirt, 'Shirt')}${swatch(k.shorts, 'Shorts')}${swatch(k.socks, 'Socks')}${swatch(k.collar, 'Collar')}</p>
        </div>
      </div>
      <div class="chb-kit-picks" role="group" aria-label="Club colours">
        ${own ? `<button type="button" class="chb-kit-pick" data-life="kitColours" data-v="-1" aria-pressed="${picked === -1 ? 'true' : 'false'}" title="Club colours"><i style="--a:${own.primary};--b:${own.secondary}"></i></button>` : ''}${pal.map((p, i) => `<button type="button" class="chb-kit-pick" data-life="kitColours" data-v="${i}" aria-pressed="${i === picked ? 'true' : 'false'}" title="${esc(`Colours ${i + 1}`)}"><i style="--a:${p[0]};--b:${p[1]}"></i></button>`).join('')}
      </div>
      <p class="chb-kit-foot">Changing them changes the badge on every screen, the kit on the pitch and the collar in your own portrait. Nothing else needs setting.</p>
    </section>`;
  }
  function honours(s) {
    const club = s.club;
    const out = [];
    for (const season of s.seasonBook || []) {
      const national = season.nations?.[clubNation(s)];
      for (const a of [...(national?.honours || []), ...(season.cupAwards || [])]) {
        if ((a.club || a.name) === club?.name) out.push({ season: `${season.year}/${String(season.year + 1).slice(-2)}`, title: a.title, level: a.level || '' });
      }
    }
    return out;
  }
  function ledger(s) { return safe(() => g.TLMatchesDesk?.ledger(s), { played: [], ahead: [] }) || { played: [], ahead: [] }; }
  function result(entry, club) {
    const own = entry.own === 0 ? entry.score[0] : entry.score[1];
    const other = entry.own === 0 ? entry.score[1] : entry.score[0];
    return { tone: own > other ? 'w' : own === other ? 'd' : 'l', score: `${own}–${other}`, opponent: entry.own === 0 ? entry.host : entry.team, home: entry.own === 0 };
  }

  function read(s) {
    const club = s.club;
    const nation = clubNation(s);
    const { rows, row } = tableRow(s, nation);
    const team = roster(s);
    const contracts = Object.values(s.contracts || {});
    const wages = contracts.reduce((n, c) => n + (c.wage || 0), 0);
    const staff = safe(() => g.TLStaffOffice?.read(s), null);
    const staffWages = staff ? Object.values(staff.members || {}).reduce((n, m) => n + (m.wage || 0), 0) : 0;
    const ground = safe(() => g.TLEstate?.venue(s), null);
    const gov = club?.governance || null;
    const promise = club?.promise || null;
    const reserve = promise?.reserve != null ? promise.reserve : Math.ceil((s.fund || 0) * 0.75);
    const target = promise?.target != null ? promise.target : null;
    const book = ledger(s);
    const played = book.played.slice().sort((a, b) => (a.day || 0) - (b.day || 0));
    const ahead = book.ahead.slice().sort((a, b) => (a.day || 0) - (b.day || 0));
    const last = played.slice(-5).reverse().map((e) => ({ ...result(e, club), day: e.day, comp: e.comp }));
    const formPoints = last.reduce((n, r) => n + (r.tone === 'w' ? 3 : r.tone === 'd' ? 1 : 0), 0);
    const meeting = (s.plans || []).filter((p) => ['mandate', 'decision', 'foundersMeeting', 'licence'].includes(p.kind) && p.due >= s.day).sort((a, b) => a.due - b.due)[0] || null;
    const colour = colours(s);
    const profile = safe(() => (g.TLKit?.current ? g.TLKit.current(s) : []), []) || [];
    return { club, nation, rows, row, team, contracts, wages, staff, staffWages, ground, gov, promise, reserve, target, played, ahead, last, formPoints, meeting, colour, lists: profile };
  }

  /* confidence is the board's reading of the season so far: position against
     its own target, the bank against its reserve, and the run of results */
  function confidence(ctx) {
    const lines = [];
    let score = 45;
    if (ctx.row && ctx.target) {
      const inside = ctx.row.rank <= ctx.target;
      score += inside ? 22 : ctx.row.rank <= ctx.target + 3 ? 6 : -8;
      lines.push({ tone: inside ? 'good' : 'warn', text: inside ? `${ordinal(ctx.row.rank)} in the league: inside the top-${ctx.target} the board asked for` : `${ordinal(ctx.row.rank)} in the league: the board asked for a top-${ctx.target} finish` });
    } else if (ctx.row) {
      score += 4;
      lines.push({ tone: 'info', text: `${ordinal(ctx.row.rank)} after ${ctx.row.p} matches, with no league target on file` });
    } else {
      lines.push({ tone: 'info', text: 'The league campaign has not produced a table position yet' });
    }
    const fund = Number(ctx.fundNow || 0);
    if (fund >= ctx.reserve) {
      score += 12;
      lines.push({ tone: 'good', text: `${money(fund)} in the club account: ${money(fund - ctx.reserve)} above the board's reserve` });
    } else {
      score -= 16;
      lines.push({ tone: 'warn', text: `${money(fund)} in the club account: ${money(ctx.reserve - fund)} short of the board's reserve` });
    }
    if (ctx.last.length >= 3) {
      const ratio = ctx.formPoints / (ctx.last.length * 3);
      score += Math.round((ratio - 0.5) * 18);
      lines.push({ tone: ratio >= 0.6 ? 'good' : ratio >= 0.35 ? 'info' : 'warn', text: `${ctx.formPoints} points from the last ${ctx.last.length} matches` });
    } else if (ctx.played.length) {
      lines.push({ tone: 'info', text: `${ctx.played.length} matches played so far` });
    }
    if (ctx.wages > 0) {
      const weeks = ctx.wages ? Math.floor(fund / ctx.wages) : 0;
      if (weeks >= 8) score += 6; else if (weeks < 4) score -= 10;
      lines.push({ tone: weeks >= 8 ? 'good' : weeks >= 4 ? 'info' : 'warn', text: `${money(ctx.wages)} a week in wages: ${weeks} weeks covered by the current balance` });
    }
    score = clamp(score, 5, 96);
    return { score, mood: score >= 70 ? 'pleased' : score >= 50 ? 'steady' : 'concerned', lines: lines.slice(0, 4) };
  }

  function objectives(ctx) {
    const out = [];
    const promise = ctx.promise;
    if (promise) {
      if (promise.answer === 'budget') out.push({ text: `Keep ${money(promise.reserve)} in the club account`, done: (ctx.fundNow || 0) >= promise.reserve, note: `Balance ${money(ctx.fundNow || 0)}` });
      else if (promise.answer === 'academy') out.push({ text: 'Have an under-22 player in the first team', done: ctx.team.some((p) => p.age <= 21), note: `${ctx.team.filter((p) => p.age <= 21).length} in the squad` });
      else out.push({ text: `Finish in the top ${promise.target}`, done: !!(ctx.row && ctx.row.rank <= promise.target), note: ctx.row ? `${ordinal(ctx.row.rank)} as it stands` : 'Season not started' });
    } else if (ctx.target != null) {
      out.push({ text: `Finish in the top ${ctx.target}`, done: !!(ctx.row && ctx.row.rank <= ctx.target), note: ctx.row ? `${ordinal(ctx.row.rank)} as it stands` : 'Season not started' });
    }
    out.push({ text: 'Stay inside the wage bill', done: !ctx.wages || (ctx.fundNow || 0) >= ctx.wages * 4, note: ctx.wages ? `${money(ctx.wages)} a week` : 'No wages on file' });
    out.push({ text: 'Keep the club in the black', done: (ctx.fundNow || 0) > 0, note: (ctx.fundNow || 0) > 0 ? 'Accounts positive' : 'Attention needed' });
    if (ctx.rows.length) out.push({ text: 'Stay in the top half', done: !!(ctx.row && ctx.row.rank <= Math.ceil(ctx.rows.length / 2)), note: ctx.row ? `${ordinal(ctx.row.rank)} of ${ctx.rows.length}` : 'No position yet' });
    else out.push({ text: 'Enter a league', done: false, note: 'No competition entered' });
    return out.slice(0, 4);
  }

  /* ---------- pieces ---------- */
  function initials(name) {
    const words = String(name || '').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return 'FC';
    return (words.length > 1 ? words.slice(0, 3).map((w) => w[0]) : [words[0].slice(0, 2)]).join('').toUpperCase();
  }

  function crest(s, size) {
    const name = s.club?.name || s.name || 'Club';
    let art;
    try { const C = g.TLClubCrest || require('./club-crest'); art = C.svg(name, { ...C.clubOptions(s.club), compact: size !== 'lg', scope: 'club-hub' }); }
    catch { art = `<b>${esc(initials(name))}</b>`; }
    return `<span class="chb-crest${size === 'lg' ? ' is-lg' : ''}" aria-hidden="true">${art}</span>`;
  }
  function cardHead(title, icon, to) {
    return `<header class="chb-card-head"><h3>${ico(icon)}${esc(title)}</h3>${to ? `<button type="button" class="chb-link" data-life="go" data-v="${to}" aria-label="${esc(title)}: open">${ico('chevron')}</button>` : ''}</header>`;
  }
  function bar(pct, segs) {
    if (segs) return `<span class="chb-segs" role="img" aria-label="${Math.round(pct)} percent">${Array.from({ length: 10 }, (_, i) => `<i data-on="${i < Math.round(pct / 10) ? 1 : 0}"></i>`).join('')}</span>`;
    return `<span class="chb-bar" role="img" aria-label="${Math.round(pct)} percent"><i style="width:${clamp(pct, 0, 100)}%"></i></span>`;
  }
  function empty(text, action) {
    return `<p class="chb-none">${esc(text)}</p>${action ? `<button type="button" class="chb-btn is-quiet" data-life="go" data-v="${action[0]}">${esc(action[1])}</button>` : ''}`;
  }

  /* ---------- overview cards ---------- */
  function hero(s, ctx) {
    const art = U().art ? U().art('quayside') : '';
    const status = ctx.club?.owner ? 'Founder-owned club' : 'Board-run club';
    return `<section class="chb-hero" aria-label="${esc(ctx.club?.name || 'Club')}">
      <div class="chb-hero-art" aria-hidden="true">${art}</div>
      <div class="chb-hero-in">
        ${crest(s, 'lg')}
        <div class="chb-hero-text">
          <h2>${esc(ctx.club?.name || 'No club')}</h2>
          <p class="chb-hero-meta">${esc(ctx.nation)}${ctx.club?.identity?.town ? ' · ' + esc(ctx.club.identity.town) : ''}${(ctx.ground?.name || ctx.club?.stadium) ? ' · ' + esc(ctx.ground?.name || ctx.club.stadium) : ''}</p>
          <p class="chb-hero-sub">${esc(ctx.club?.nick || 'The first team')} · ${ctx.club?.founded ? 'Est. ' + esc(ctx.club.founded) : status}</p>
          <div class="chb-hero-chips">
            <span>${esc(ctx.row ? ordinal(ctx.row.rank) + ' in the league' : 'No table position')}</span>
            <span>${ctx.team.length} players</span>
            <span>${money(ctx.fundNow)}</span>
          </div>
        </div>
      </div>
    </section>`;
  }

  function confidenceCard(ctx) {
    const conf = ctx.conf;
    return `<section class="chb-card chb-confidence">
      ${cardHead('Board & Club Confidence', 'shield')}
      <div class="chb-conf-row">${bar(conf.score, true)}<b>${conf.score}%</b></div>
      <ul class="chb-conf-list">${conf.lines.map((l) => `<li data-tone="${l.tone}">${ico(l.tone === 'warn' ? 'dot' : 'check')}${esc(l.text)}</li>`).join('')}</ul>
    </section>`;
  }

  function meetingCard(ctx) {
    const m = ctx.meeting;
    return `<section class="chb-card chb-meeting">
      ${cardHead('Board Meeting', 'calendar', 'vision')}
      ${m ? `<p class="chb-meeting-when">${esc(dayText(m.due))}</p>` : '<p class="chb-meeting-when">None scheduled</p>'}
      <p class="chb-meeting-agenda">${m ? esc({ mandate: 'Agenda: league progress, the bank balance and the squad plan', decision: 'Agenda: a board decision is waiting for you', licence: 'Agenda: licensing and registration', foundersMeeting: 'Agenda: the founders meet' }[m.kind] || 'Agenda: review performance') : 'The board writes when it wants to meet. Progress the calendar and the next review will appear.'}</p>
      <button type="button" class="chb-btn is-quiet" data-life="go" data-v="vision">Open the boardroom</button>
    </section>`;
  }

  function detailsCard(ctx) {
    const r = ctx.row;
    const facts = r ? [
      ['Division', ctx.nation],
      ['Position', `${ordinal(r.rank)} of ${ctx.rows.length}`],
      ['Matches played', `${r.p}`],
      ['W / D / L', `${r.w} / ${r.d} / ${r.l}`],
      ['Goals for', `${r.gs}`],
      ['Goals against', `${r.gc}`],
      ['Goal difference', `${r.gd > 0 ? '+' : ''}${r.gd}`]
    ] : [
      ['Division', ctx.nation],
      ['Squad', `${ctx.team.length}`],
      ['Wage bill', ctx.wages ? `${money(ctx.wages)}/wk` : 'No wages'],
      ['Ground', ctx.ground?.name || ctx.club?.stadium || 'None'],
      ['Founded', ctx.club?.founded ? String(ctx.club.founded) : '·']
    ];
    const form = (r?.form || []).slice(-5);
    return `<section class="chb-card chb-details">
      ${cardHead('Club Details', 'shield', 'league')}
      <dl class="chb-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${form.length ? `<div class="chb-form"><small>Form (last ${form.length})</small>${form.map((f) => `<i data-tone="${f === 'W' ? 'w' : f === 'D' ? 'd' : 'l'}">${f}</i>`).join('')}</div>` : ''}
    </section>`;
  }

  function financeCard(ctx) {
    const fund = ctx.fundNow || 0;
    const parts = [
      ['Wages', ctx.wages, '#c81d29'],
      ['Staff', ctx.staffWages, '#8a1420'],
      ['Ground', ctx.ground && !ctx.ground.owned ? 900 : 0, '#5c3b1e']
    ].filter(([k, v]) => v > 0);
    const total = parts.reduce((n, p) => n + p[1], 0) || 1;
    return `<section class="chb-card chb-finance">
      ${cardHead('Club Finances', 'money', 'finance')}
      <p class="chb-balance"><small>Club balance</small><b>${money(fund)}</b></p>
      <div class="chb-split">
        <div><small>Out each week</small><b>${total ? money(total) : 'Nothing on file'}</b></div>
        <div><small>Board reserve</small><b>${money(ctx.reserve)}</b></div>
      </div>
      <ul class="chb-money-list">${parts.length ? parts.map(([label, value]) => `<li><span>${esc(label)}</span>${bar(value / total * 100)}<b>${Math.round(value / total * 100)}%</b></li>`).join('') : '<li class="chb-none">No wages or ground costs are on file yet.</li>'}</ul>
    </section>`;
  }

  function objectivesCard(ctx) {
    return `<section class="chb-card chb-objectives">
      ${cardHead('Season Objectives', 'target', 'vision')}
      <ul class="chb-objectives-list">${ctx.objectives.map((o) => `<li data-done="${o.done ? 1 : 0}"><span class="chb-tick">${ico(o.done ? 'check' : 'dot')}</span><span class="chb-obj-text">${esc(o.text)}<small>${esc(o.note)}</small></span></li>`).join('')}</ul>
    </section>`;
  }

  function identityCard(s, ctx) {
    const c = colours(s);
    const shirt = (label, fill, ink) => `<figure class="chb-shirt"><svg viewBox="0 0 42 38" aria-hidden="true"><path d="m14 2-8 3-5 9 7 4 3-5-1 22q11 2 22 0l-1-22 3 5 7-4-5-9-8-3q-7 6-14 0Z" fill="${fill}" stroke="${ink}" stroke-width="1.1"/><path d="m15 2 6 6 6-6" fill="none" stroke="${ink}" stroke-width="1.1"/></svg><figcaption>${label}</figcaption></figure>`;
    return `<section class="chb-card chb-identity">
      ${cardHead('Kit & Identity', 'shirt', 'kitOffice')}
      ${ctx.club?.identity ? (g.TLFounderStudio || require('./founder-studio')).collection(ctx.club) : `<div class="chb-shirts">${shirt('Home', c.primary, c.secondary)}${shirt('Away', c.secondary, c.primary)}</div>`}
      <p class="chb-identity-line">${esc(ctx.club?.emblem || '◇')} ${esc(ctx.club?.nick || ctx.club?.name || '')}</p>
      <p class="chb-identity-note">${ctx.lists.length ? `${ctx.lists.length} ${ctx.lists.length === 1 ? 'list' : 'lists'} filed this season` : 'No match list filed yet'}</p>
    </section>`;
  }

  function nextMatchCard(ctx) {
    const next = ctx.ahead[0] || null;
    if (!next) return `<section class="chb-card chb-next">${cardHead('Next Match', 'ball', 'fixtures')}${empty('No fixture is scheduled. Enter a competition or arrange a friendly.', ['fixtures', 'Open fixtures'])}</section>`;
    const home = next.own === 0;
    const opponent = home ? next.host : next.team;
    return `<section class="chb-card chb-next">
      ${cardHead('Next Match', 'ball', 'fixtures')}
      <p class="chb-next-comp">${esc(next.comp || 'Friendly')}${next.matchday ? ' · Matchday ' + esc(next.matchday) : ''}</p>
      <div class="chb-fixture">
        <div class="chb-side"><span class="chb-badge" style="--crest:${colours({ club: { name: ctx.club?.name } }).primary}">${esc((ctx.club?.name || '?').slice(0, 3).toUpperCase())}</span><b>${esc(ctx.club?.name || '')}</b></div>
        <span class="chb-vs">v</span>
        <div class="chb-side"><span class="chb-badge is-away">${esc(opponent.slice(0, 3).toUpperCase())}</span><b>${esc(opponent)}</b></div>
      </div>
      <ul class="chb-next-meta">
        <li>${ico('calendar')}${esc(dayText(next.day))}</li>
        <li>${ico('clock')}${esc(next.kickoff || '15:00')}</li>
        <li>${ico('pin')}${esc(home ? (ctx.ground?.name || ctx.club?.stadium || 'Home') : 'Away at ' + opponent)}</li>
      </ul>
    </section>`;
  }

  function resultsCard(ctx) {
    const rows = ctx.last.slice(0, 5);
    return `<section class="chb-card chb-results">
      ${cardHead('Recent Results', 'trend', 'fixtures')}
      ${rows.length ? `<ul class="chb-result-list">${rows.map((r) => `<li><span class="chb-ha">${r.home ? 'H' : 'A'}</span><span class="chb-opp">${esc(r.opponent)}</span><b class="chb-score">${r.score}</b><i data-tone="${r.tone}">${r.tone.toUpperCase()}</i></li>`).join('')}</ul>`
        : empty('No match has been played yet. The first result lands here.', ['fixtures', 'Open fixtures'])}
    </section>`;
  }

  function fixturesCard(ctx) {
    const rows = ctx.ahead.slice(1, 4);
    return `<section class="chb-card chb-fixtures">
      ${cardHead('Next 3 Fixtures', 'calendar', 'fixtures')}
      ${rows.length ? `<ul class="chb-fixture-list">${rows.map((f) => `<li><span class="chb-ha">${f.own === 0 ? 'H' : 'A'}</span><span class="chb-opp">${esc(f.own === 0 ? f.host : f.team)}</span><span class="chb-when">${esc(dayText(f.day))}<small>${esc(f.kickoff || '15:00')}</small></span></li>`).join('')}</ul>`
        : empty('No fixtures ahead. The calendar is clear.', ['fixtures', 'Open fixtures'])}
    </section>`;
  }

  function overview(s, ctx) {
    return `<div class="chb-grid">
      ${hero(s, ctx)}
      <div class="chb-conf-stack">${confidenceCard(ctx)}${meetingCard(ctx)}</div>
      ${detailsCard(ctx)}
      ${financeCard(ctx)}
      ${objectivesCard(ctx)}
      ${identityCard(s, ctx)}
      ${kitCard(s)}
      ${nextMatchCard(ctx)}
      ${resultsCard(ctx)}
      ${fixturesCard(ctx)}
    </div>`;
  }

  /* ---------- the other rooms ---------- */
  function boardRoom(s, ctx) {
    const minutes = ctx.gov?.minutes || [];
    const gates = ctx.gov?.gates || [];
    return `<div class="chb-grid chb-grid-2">
      ${confidenceCard(ctx)}
      <section class="chb-card">
        ${cardHead('The mandate', 'target', 'vision')}
        ${ctx.promise ? `<dl class="chb-facts">
            <div><dt>Set by</dt><dd>${esc(ctx.promise.maker || 'The board')}</dd></div>
            <div><dt>Set on</dt><dd>${esc(dayText(ctx.promise.day))}</dd></div>
            <div><dt>Priority</dt><dd>${esc({ budget: 'Protect the budget', academy: 'Build through the academy', promotion: 'Compete for the target' }[ctx.promise.answer] || 'League progress')}</dd></div>
            <div><dt>Reserve</dt><dd>${money(ctx.promise.reserve)}</dd></div>
            <div><dt>League target</dt><dd>${ctx.promise.target ? 'Top ' + ctx.promise.target : 'None set'}</dd></div>
          </dl>` : empty('No written mandate. The board reviews the club on results and the accounts.')}
      </section>
      <section class="chb-card">
        ${cardHead('Board minutes', 'shield')}
        ${minutes.length ? `<ul class="chb-minutes">${minutes.slice(0, 6).map((m) => `<li><small>${esc(dayText(m.day))}</small><span>${esc(m.text)}</span>${m.votes?.length ? `<i>${m.votes.filter((v) => v.yes).length} for · ${m.votes.filter((v) => !v.yes).length} against</i>` : ''}</li>`).join('')}</ul>` : empty('No board motion has been recorded in this career.', ['vision', 'Open the boardroom'])}
      </section>
      <section class="chb-card">
        ${cardHead('Gate receipts', 'fleet')}
        ${gates.length ? `<ul class="chb-gates">${gates.slice(0, 5).map((x) => `<li><span>${esc(x.opponent)}</span><b>${Number(x.attendance || 0).toLocaleString('en-GB')} / ${Number(x.capacity || 0).toLocaleString('en-GB')}</b><em>${money(x.net)}</em></li>`).join('')}</ul>` : empty('No home gate has been recorded yet.')}
      </section>
      <section class="chb-card">
        ${cardHead('Directors', 'users', 'vision')}
        ${ctx.gov?.members?.length ? `<ul class="chb-directors">${ctx.gov.members.map((m, i) => `<li><span>${esc(safe(() => g.TLBoardroom.person(s, m.i).name, 'Director ' + (i + 1)))}</span><i>${m.seat ? 'One vote' : 'No vote'}</i></li>`).join('')}</ul>` : empty('The register is held in the boardroom.', ['vision', 'Open the boardroom'])}
      </section>
    </div>`;
  }

  function staffRoom(s, ctx) {
    const members = ctx.staff ? Object.entries(ctx.staff.members || {}) : [];
    const specs = safe(() => g.TLStaffOffice?.specs, []) || [];
    const vacancies = specs.map((spec, i) => ({ spec, i })).filter(({ i }) => !ctx.staff?.members?.[i]);
    return `<div class="chb-grid chb-grid-2">
      <section class="chb-card chb-wide">
        ${cardHead('Backroom team', 'users', 'staff')}
        ${members.length ? `<table class="chb-table"><thead><tr><th scope="col">Staff</th><th scope="col">Role</th><th scope="col">Responsibility</th><th scope="col">Wage</th><th scope="col">Review</th></tr></thead><tbody>
          ${members.map(([i, m]) => {
            const spec = specs[Number(i)] || {};
            return `<tr><th scope="row">${esc(m.name)}</th><td>${esc(spec.name || '')}</td><td>${esc(spec.duties?.[m.duty] || spec.duties?.[0] || '')}</td><td>${money(m.wage)}/wk</td><td>${m.end ? 'Contract to ' + esc(dayText(m.end)) : 'Open'}</td></tr>`;
          }).join('')}</tbody></table>` : empty('No backroom staff are appointed. The work still falls to you until someone is hired.', ['staff', 'Open the staff office'])}
      </section>
      <section class="chb-card">
        ${cardHead('Vacancies', 'users', 'staff')}
        ${vacancies.length ? `<ul class="chb-vacancies">${vacancies.slice(0, 8).map(({ spec }) => `<li>${esc(spec.name)}</li>`).join('')}</ul><p class="chb-note">Every vacant role is work you carry yourself.</p>` : `<p class="chb-note">Every role is filled. ${members.length} staff on the books.</p>`}
      </section>
      <section class="chb-card">
        ${cardHead('Staff costs', 'money', 'finance')}
        <p class="chb-balance"><small>Staff wages</small><b>${money(ctx.staffWages)}<em>/wk</em></b></p>
        <p class="chb-note">${ctx.staffWages ? 'Paid from club funds each week alongside player wages.' : 'Nothing is being paid to staff yet.'}</p>
      </section>
    </div>`;
  }

  function facilitiesRoom(s, ctx) {
    const ground = ctx.ground;
    const works = ctx.gov?.works || null;
    const lease = ctx.gov?.lease || ctx.gov?.ground || null;
    return `<div class="chb-grid chb-grid-2">
      <section class="chb-card">
        ${cardHead('Ground', 'pin', 'vision')}
        <dl class="chb-facts">
          <div><dt>Venue</dt><dd>${esc(ground?.name || ctx.club?.stadium || 'No venue')}</dd></div>
          <div><dt>Capacity</dt><dd>${ground?.capacity ? Number(ground.capacity).toLocaleString('en-GB') : 'Not surveyed'}</dd></div>
          <div><dt>Agreement</dt><dd>${ground?.owned ? 'Owned by the club' : lease?.until ? 'Until ' + dayText(lease.until) : 'Matchday hire'}</dd></div>
          <div><dt>Surface</dt><dd>Grass</dd></div>
        </dl>
        ${ground ? '' : `<p class="chb-note">No ground agreement is active. The board votes on a venue before the club can host.</p><button type="button" class="chb-btn is-quiet" data-life="go" data-v="vision">Ask the board</button>`}
      </section>
      <section class="chb-card">
        ${cardHead('Works in progress', 'stair', 'vision')}
        ${works ? `<dl class="chb-facts"><div><dt>Project</dt><dd>${esc(works.kind)}</dd></div><div><dt>Ready</dt><dd>${esc(dayText(works.due))}</dd></div><div><dt>Cost</dt><dd>${money(works.cost)}</dd></div></dl>` : empty('No building work is under way. Extend the ground in the boardroom.', ['vision', 'Open the boardroom'])}
      </section>
      <section class="chb-card">
        ${cardHead('Gate receipts', 'fleet')}
        ${(ctx.gov?.gates || []).length ? `<ul class="chb-gates">${ctx.gov.gates.slice(0, 5).map((x) => `<li><span>${esc(x.opponent)}</span><b>${Number(x.attendance || 0).toLocaleString('en-GB')}</b><em>${money(x.net)}</em></li>`).join('')}</ul>` : empty('No gate money recorded yet.')}
      </section>
      <section class="chb-card">
        ${cardHead('Matchday')}
        <p class="chb-note">Squad registration, shirt numbers and competition lists are filed at the kit office. A filed list is what makes a player eligible.</p>
        <button type="button" class="chb-btn is-quiet" data-life="go" data-v="kitOffice">Open registration</button>
      </section>
    </div>`;
  }

  function visionRoom(s, ctx) {
    return `<div class="chb-grid chb-grid-2">
      <section class="chb-card">
        ${cardHead('Season objectives', 'target')}
        <ul class="chb-objectives-list">${ctx.objectives.map((o) => `<li data-done="${o.done ? 1 : 0}"><span class="chb-tick">${ico(o.done ? 'check' : 'dot')}</span><span class="chb-obj-text">${esc(o.text)}<small>${esc(o.note)}</small></span></li>`).join('')}</ul>
      </section>
      ${confidenceCard(ctx)}
      ${g.TLFounders?.card?.(s) || ''}
      <section class="chb-card chb-wide">
        ${cardHead('Board report', 'shield')}
        <p class="chb-copy">${esc(ctx.club?.report || 'The board has not written a report yet. Results, the balance sheet and the squad plan all feed its next review.')}</p>
        <div class="chb-actions">
          <button type="button" class="chb-btn" data-life="go" data-v="vision">Open the boardroom</button>
          <button type="button" class="chb-btn is-quiet" data-life="go" data-v="clubPromises">Promises made</button>
          <button type="button" class="chb-btn is-quiet" data-life="go" data-v="finance">Club account</button>
        </div>
      </section>
    </div>`;
  }

  function academyRoom(s, ctx) {
    const young = ctx.team.filter((p) => p.age <= 21).sort((a, b) => a.age - b.age || abilityOf(b) - abilityOf(a));
    return `<div class="chb-grid chb-grid-2">
      <section class="chb-card chb-wide">
        ${cardHead('Under-22 players', 'users', 'development')}
        ${young.length ? `<table class="chb-table"><thead><tr><th scope="col">Player</th><th scope="col">Pos</th><th scope="col">Age</th><th scope="col">Ability</th><th scope="col">Value</th></tr></thead><tbody>
          ${young.map((p) => `<tr><th scope="row">${esc(p.name)}</th><td>${esc(p.pos)}</td><td>${esc(p.age)}</td><td>${abilityOf(p)}</td><td>${money(p.value)}</td></tr>`).join('')}</tbody></table>`
          : empty('No player under 22 is registered. Recruit young players or invite local talent.', ['scouting', 'Open scouting'])}
      </section>
      <section class="chb-card">
        ${cardHead('The pathway', 'stair')}
        <dl class="chb-facts">
          <div><dt>Under-22s</dt><dd>${young.length}</dd></div>
          <div><dt>Youngest</dt><dd>${young.length ? esc(young[0].name) + ' · ' + young[0].age : '·'}</dd></div>
          <div><dt>Average age</dt><dd>${ctx.team.length ? (ctx.team.reduce((n, p) => n + p.age, 0) / ctx.team.length).toFixed(1) : '·'}</dd></div>
        </dl>
        <p class="chb-note">Development plans, loans and training focus live in Player Development.</p>
        <button type="button" class="chb-btn is-quiet" data-life="go" data-v="development">Open development</button>
      </section>
    </div>`;
  }

  function historyRoom(s, ctx) {
    const trophies = honours(s);
    const story = [];
    if (ctx.club?.appointed) story.push([dayText(ctx.club.appointed), ctx.club.owner ? 'Club founded' : 'You took charge']);
    if (s.foundingRival) story.push(['Founding', `${s.foundingRival} were licensed in the same hearing`]);
    const entry = Object.entries(s.entries || {}).find(([, x]) => x?.name === ctx.club?.name);
    if (entry) story.push([`${entry[0]}/${String(Number(entry[0]) + 1).slice(-2)}`, 'League entry filed']);
    for (const m of (ctx.gov?.minutes || []).slice(0, 3)) story.push([dayText(m.day), m.text]);
    const w = ctx.played.filter((e) => {
      const r = result(e, ctx.club?.name);
      return r.tone === 'w';
    }).length;
    return `<div class="chb-grid chb-grid-2">
      <section class="chb-card">
        ${cardHead('Honours', 'trophy', 'succession')}
        ${trophies.length ? `<ul class="chb-honours">${trophies.map((t) => `<li><b>${esc(t.title)}</b><span>${esc(t.season)}${t.level ? ' · ' + esc(t.level) : ''}</span></li>`).join('')}</ul>`
          : empty('The cabinet is empty. The first trophy has not arrived yet.')}
      </section>
      <section class="chb-card">
        ${cardHead('Record', 'trend')}
        <dl class="chb-facts">
          <div><dt>Matches played</dt><dd>${ctx.played.length}</dd></div>
          <div><dt>Won</dt><dd>${w}</dd></div>
          <div><dt>Trophies</dt><dd>${trophies.length}</dd></div>
          <div><dt>Seasons</dt><dd>${(s.seasonBook || []).length || 'First'}</dd></div>
        </dl>
      </section>
      <section class="chb-card chb-wide">
        ${cardHead('League snapshot', 'trend', 'league')}
        ${ctx.rows.length ? `<table class="chb-table chb-table-slim"><caption>${esc(ctx.nation)} · the table around the club</caption><thead><tr><th scope="col">#</th><th scope="col">Club</th><th scope="col">P</th><th scope="col">Pts</th></tr></thead><tbody>${ctx.rows.slice(0, 8).map((r) => `<tr${r.name === ctx.club?.name ? ' style="background:rgba(228,32,46,.14)"' : ''}><td>${r.rank}</td><th scope="row">${esc(r.name)}</th><td>${r.p}</td><td>${r.pts}</td></tr>`).join('')}</tbody></table>`
          : empty('The league table fills once fixtures start. Enter a competition from Competitions when the window opens.', ['league', 'Open competitions'])}
      </section>
      <section class="chb-card">
        ${cardHead('Squad at a glance', 'users', 'squad')}
        ${ctx.team.length ? `<dl class="chb-facts">
          <div><dt>Players</dt><dd>${ctx.team.length}</dd></div>
          <div><dt>Average age</dt><dd>${(ctx.team.reduce((n, p) => n + (p.age || 0), 0) / ctx.team.length).toFixed(1)}</dd></div>
          <div><dt>Average ability</dt><dd>${Math.round(ctx.team.reduce((n, p) => n + abilityOf(p), 0) / ctx.team.length)}/100</dd></div>
          <div><dt>Youngest</dt><dd>${esc([...ctx.team].sort((a, b) => (a.age || 0) - (b.age || 0))[0].name)}</dd></div>
        </dl>` : empty('No players registered. Recruit in Scouting, or invite local players from the district.', ['scouting', 'Open scouting'])}
      </section>
      <section class="chb-card">
        ${cardHead('The club story', 'shield')}
        ${story.length ? `<ol class="chb-story">${story.map(([when, what]) => `<li><small>${esc(when)}</small><span>${esc(what)}</span></li>`).join('')}</ol>` : empty('The story has just begun.')}
        <div class="chb-actions"><button type="button" class="chb-btn is-quiet" data-life="go" data-v="legacy">Career history</button><button type="button" class="chb-btn is-quiet" data-life="go" data-v="league">Competition record</button></div>
      </section>
    </div>`;
  }

  /* ---------- the page ---------- */
  function render(s) {
    if (!s.club) {
      return `<section class="chb" aria-label="Club Hub">
        <div class="chb-scene" aria-hidden="true"></div>
        <div class="chb-in">
          <header class="chb-head"><div class="chb-title"><h1>Club Hub</h1><p>No club yet</p></div></header>
          <div class="chb-grid">
            <section class="chb-card chb-empty-wide">
              <h3>${ico('shield')}No club is registered</h3>
              <p>Found a club through the National FA, or take a managerial appointment, and the club's identity, board, staff and record all open here.</p>
              <div class="chb-actions">
                <button type="button" class="chb-btn" data-life="go" data-v="create">Found a club</button>
                <button type="button" class="chb-btn is-quiet" data-life="go" data-v="jobs">Job market</button>
              </div>
            </section>
          </div>
        </div>
      </section>`;
    }
    const ctx = read(s);
    ctx.fundNow = Number(s.fund) || 0;
    ctx.conf = confidence(ctx);
    ctx.objectives = objectives(ctx);
    const body = view.tab === 'board' ? boardRoom(s, ctx)
      : view.tab === 'staff' ? staffRoom(s, ctx)
        : view.tab === 'facilities' ? facilitiesRoom(s, ctx)
          : view.tab === 'vision' ? visionRoom(s, ctx)
            : view.tab === 'academy' ? academyRoom(s, ctx)
              : view.tab === 'history' ? historyRoom(s, ctx)
                : overview(s, ctx);
    const tabs = TABS.map(([id, label]) => `<button type="button" data-chb-tab="${id}" aria-pressed="${view.tab === id}" aria-current="${view.tab === id ? 'page' : 'false'}">${esc(label)}</button>`).join('');
    return `<section class="chb" aria-label="Club Hub">
      <div class="chb-scene">${U().art ? U().art('floodlights') : ''}</div>
      <div class="chb-in">
        <header class="chb-head">
          <div class="chb-title">
            <h1>Club Hub</h1>
            <p>${esc(ctx.club.name)}</p>
          </div>
          <span class="chb-division">${ico('globe')}${esc(ctx.nation)}</span>
          ${s.club.owner?'<button type="button" class="chb-btn" data-life="go" data-v="create">League entry</button>':''}
          <nav class="chb-tabs" aria-label="Club sections">${tabs}</nav>
        </header>
        ${body}
      </div>
    </section>`;
  }

  function bind(root, change, draw) {
    root.addEventListener('click', (ev) => {
      const b = ev.target.closest && ev.target.closest('[data-chb-tab]');
      if (!b) return;
      view.tab = b.dataset.chbTab;
      draw();
    });
  }

  const api = { render, bind, set, reset, view, colours, kitOf, kitCard };
  g.TLClubHub = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
