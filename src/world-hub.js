/* The Football World — the wide view: the league around the club, the cup
   circuit, the transfer market and the news desks. Everything is read from the
   career; the only thing this page stores is which tab is open. */
(function (g) {
  'use strict';

  const U = () => g.TLClubUI || {};
  const W = () => g.TLManagerLife || {};
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const money = (n) => (W().money ? W().money(Number(n) || 0) : (g.TLCurrency||require('./currency')).format(Math.round(Number(n) || 0)));
  /* A player's value is shown as its source records it — the figure itself, no conversion. */
  const euro = (n) => (g.TLCurrency||require('./currency')).euro(n);
  const dayText = (d) => { try { return W().date(Number(d)); } catch { return String(d); } };
  const safe = (fn, fallback) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };
  const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  const art = (name, alt = '') => (U().art ? U().art(name, alt) : '');
  const TABS = [['overview', 'Overview'], ['leagues', 'Leagues'], ['competitions', 'Competitions'], ['transfers', 'Transfers'], ['clubs', 'Other Clubs'], ['news', 'News & Media']];

  const PATHS = {
    globe: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M3.8 12h16.4M12 3.6c2.4 2.4 3.6 5.2 3.6 8.4s-1.2 6-3.6 8.4c-2.4-2.4-3.6-5.2-3.6-8.4s1.2-6 3.6-8.4Z',
    trophy: 'M8.4 4.4h7.2v3.6a3.6 3.6 0 0 1-7.2 0ZM8.4 5.6H5.6v1.6a3 3 0 0 0 2.8 3M15.6 5.6h2.8v1.6a3 3 0 0 1-2.8 3M12 12.4v4.2M8.6 19.6h6.8',
    cup: 'M6.4 4.6h11.2v3.2a5.6 5.6 0 0 1-11.2 0ZM9.4 14.6v3.2M14.6 14.6v3.2M8 19.6h8M12 10.2V14',
    swap: 'M4.6 8.6h11.2M14 6l2.6 2.6L14 11.2M19.4 15.4H8.2M10 12.8 7.4 15.4 10 18',
    users: 'M9.4 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M2.8 19.6v-1.2a4.6 4.6 0 0 1 4.6-4.6h4a4.6 4.6 0 0 1 4.6 4.6v1.2M16.4 5.2a3.2 3.2 0 0 1 0 6.2M17.6 13.9a4.6 4.6 0 0 1 3.6 4.5v1.2',
    news: 'M4.4 5.4h15.2v13.2H4.4ZM7.4 9h5.4M7.4 12.2h5.4M7.4 15.4h9M16 9h.6M16 12.2h.6',
    chevron: 'M9.4 5.6 15.8 12l-6.4 6.4',
    pin: 'M12 20.6s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10M12 13.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2',
    clock: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 7.6V12l3 1.8',
    trend: 'M3.8 16.4 9 11l3.4 3.4 7.2-7.2M15.4 7.2h4.4v4.4',
    ball: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 8l3.2 2.3-1.2 3.8h-4L8.8 10.3ZM12 3.8v4.2M5.2 9.4l3.6.9M18.8 9.4l-3.6.9M7.4 18.6l2.4-3.2M16.6 18.6l-2.4-3.2',
    shield: 'M12 3.2 19.6 6v5.6c0 4.7-3.2 7.7-7.6 8.9-4.4-1.2-7.6-4.2-7.6-8.9V6Z',
    money: 'M3.8 7.4h13.4a2 2 0 0 1 2 2v7.2a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2ZM6.6 7.4V5.8a1.6 1.6 0 0 1 2-1.6l9 2M10.5 13.1h.02',
    target: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 16.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4M12 13.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    dot: 'M12 18.4a6.4 6.4 0 1 0 0-12.8 6.4 6.4 0 0 0 0 12.8',
    arrow: 'M4.6 12h14M14 7.4 18.6 12 14 16.6'
  };
  const ico = (name, cls) => `<svg class="whb-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] || PATHS.dot}"/></svg>`;

  const view = { tab: 'overview' };
  const set = (patch) => Object.assign(view, patch || {});
  const reset = () => { view.tab = 'overview'; };

  /* ---------- reading the world ---------- */
  function hash(text) {
    let h = 0;
    const str = String(text || '');
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  }
  function initials(name) {
    const words = String(name || '').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return 'FC';
    return (words.length > 1 ? words.slice(0, 3).map((w) => w[0]) : [words[0].slice(0, 2)]).join('').toUpperCase();
  }
  function crest(name, size) {
    let art;
    try { art = (g.TLClubCrest || require('./club-crest')).svg(name, { compact: size !== 'lg' }); }
    catch { art = `<b>${esc(initials(name))}</b>`; }
    return `<i class="whb-crest${size ? ' is-' + size : ''}" aria-hidden="true">${art}</i>`;
  }
  function clubNation(s) {
    const nations = W().nations || {};
    if (s.club?.name) {
      const found = Object.keys(nations).find((k) => (nations[k] || []).includes(s.club.name));
      if (found) return found;
    }
    if (s.club?.owner) return s.club?.promise?.nation || s.profile.nation;
    return s.profile.nation;
  }
  function leagueName(s, nation) {
    const year = safe(() => g.TLTurnover.season(s.day), null);
    const name = safe(() => g.TLFASeason.leagueName(s, nation, year), '');
    return name || 'Premier Division';
  }
  function read(s) {
    const nation = clubNation(s);
    const nations = Object.keys(W().nations || {});
    const rows = safe(() => W().table(nation, s.day), []) || [];
    const pool = W().pool || [];
    const editions = (safe(() => g.TLWorldService.editions(s, 'World'), []) || []).filter((x) => x && x.title && x.text);
    const cups = safe(() => g.TLCups.circuit(s, pool), []) || [];
    const continent = safe(() => (g.TLMeridian.countries.find((c) => c.name === nation) || {}).continent, null);
    const deals = safe(() => g.TLTransferCentre.deals(s), { in: [], out: [], world: [] }) || { in: [], out: [], world: [] };
    const clubName = s.club?.name || '';
    const own = rows.find((r) => r.name === clubName) || null;
    const leader = rows[0] || null;
    const matchday = rows.reduce((n, r) => Math.max(n, r.p || 0), 0);
    const shown = cups.filter((c) => [nation, continent, 'World'].includes(c.scope));
    const clubs = nations.reduce((n, k) => n + ((W().nations[k] || []).length), 0);
    const market = safe(() => g.TLEconomy.market(s, nation), null);
    return { nation, nations, rows, own, leader, matchday, editions, cups: shown, continent, deals, clubName, clubs, pool, market, league: leagueName(s, nation) };
  }
  function cupStatus(s, c) {
    if (c.winner) return `Won by ${c.winner}`;
    if (c.start > s.day) return `Draws ${dayText(c.start)}`;
    return c.rounds?.length ? 'In progress' : 'Awaiting qualifiers';
  }
  function competitions(ctx, s) {
    const out = [{ title: ctx.league, scope: ctx.nation, status: ctx.matchday ? `In progress · Matchday ${ctx.matchday}` : 'Draw soon', icon: 'trophy', to: 'league' }];
    for (const c of ctx.cups) {
      if (c.scope === ctx.nation && /National Cup|League Cup|Super Cup/.test(c.title)) out.push({ title: c.title, scope: c.scope, status: cupStatus(s, c), icon: 'cup', to: 'league' });
    }
    const continental = ctx.cups.find((c) => c.scope === ctx.continent && c.scope !== ctx.nation) || ctx.cups.find((c) => c.scope === 'World');
    if (continental) out.push({ title: continental.title, scope: continental.scope === 'World' ? 'World' : continental.scope, status: cupStatus(s, continental), icon: 'globe', to: 'league' });
    return out;
  }
  function stories(ctx, s) {
    const out = [];
    const a = ctx.leader, b = ctx.rows[1];
    if (a) {
      out.push({
        topic: ctx.league,
        title: `${a.name} set the pace in ${ctx.nation}`,
        text: `${a.name} lead on ${a.pts} points after ${a.p} ${a.p === 1 ? 'match' : 'matches'}${b ? `. ${b.name} ${a.pts === b.pts ? 'are level on points' : `trail by ${a.pts - b.pts}`}${b.gd != null ? ` with a goal difference of ${b.gd > 0 ? '+' : ''}${b.gd}` : ''}.` : '.'}`,
        to: 'league',
        art: 'floodlights'
      });
    }
    const won = ctx.cups.find((c) => c.winner && c.scope === ctx.nation);
    if (won) out.push({ topic: 'Cup football', title: `${won.winner} lift the ${won.title}`, text: `${won.scope} · ${won.title}, decided on the day. The next draw follows the round.`, to: 'league', art: 'silverware' });
    const nextCup = ctx.cups.find((c) => !c.winner && c.start > s.day);
    if (nextCup) out.push({ topic: 'Draw', title: `${nextCup.title} draw lands ${dayText(nextCup.start)}`, text: `${nextCup.scope} · ${nextCup.entries?.length || 0} clubs enter. Ties are single leg and go to penalties.`, to: 'league', art: 'pitch' });
    const played = (safe(() => g.TLMatchesDesk.ledger(s).played, []) || []).slice().sort((a, b) => (a.day || 0) - (b.day || 0));
    const last = played[played.length - 1];
    if (last && last.score) {
      const side = last.own === 0 || last.own === 1 ? last.own : (last.team === ctx.clubName ? 0 : 1);
      const mine = last.score[side], theirs = last.score[1 - side];
      const opponent = side === 0 ? last.host : last.team;
      out.push({
        topic: 'Result',
        title: `${ctx.clubName} ${mine > theirs ? 'beat' : mine === theirs ? 'draw with' : 'lose to'} ${opponent} ${mine}-${theirs}`,
        text: `${last.comp || 'Fixture'} · ${dayText(last.day)}. The result is in the book; the next fixture follows.`,
        to: 'fixtures',
        art: 'terrace'
      });
    }
    const firstDeal = (ctx.deals.world || [])[0];
    if (firstDeal) out.push({ topic: 'Transfers', title: `Transfer wire: ${firstDeal.name || 'a move is agreed'}`, text: `${firstDeal.from || 'Free agent'} to ${firstDeal.to || 'a new club'} · ${firstDeal.status || 'Filed'}.`, to: 'transfers', art: 'dressing' });
    const lead = ctx.own
      ? { topic: ctx.nation, title: `${ctx.own.name} sit ${ordinal(ctx.own.rank)} in the ${ctx.league}`, text: `${ctx.own.w}-${ctx.own.d}-${ctx.own.l} from ${ctx.own.p} matches, ${ctx.own.gs} scored and ${ctx.own.gc} conceded. ${ctx.league} · ${ctx.nation}.`, to: 'league', art: 'terrace' }
      : out[0];
    return { lead: out[0] || lead || null, list: out.slice(1, 4) };
  }
  const NEWS_ART = ['world', 'terrace', 'pressroom', 'supporters', 'quayside', 'club'];
  function newsArt(x) { return NEWS_ART[hash(String(x.topic) + String(x.title)) % NEWS_ART.length]; }
  function newsRows(ctx) {
    return ctx.editions.slice(0, 12).map((x) => ({
      title: x.title,
      text: x.text,
      topic: x.topic,
      nation: x.nation,
      day: x.day,
      id: x.id
    }));
  }
  function transferFeature(ctx) {
    const deal = (ctx.deals.world || [])[0] || (ctx.deals.in || [])[0] || (ctx.deals.out || [])[0];
    if (deal) {
      return {
        name: deal.name || safe(() => (W().pool || []).find((p) => p.id === deal.id)?.name, 'A player'),
        pos: deal.pos || safe(() => (W().pool || []).find((p) => p.id === deal.id)?.pos, ''),
        club: deal.to || deal.from || '',
        ovr: null,
        age: deal.age || null,
        fee: deal.fee != null ? deal.fee : deal.price,
        status: deal.status || deal.type || '',
        to: 'transfers'
      };
    }
    const available = (ctx.pool || []).filter((p) => p.club && p.club !== ctx.clubName && (p.value || 0) > 0).sort((a, b) => (b.value || 0) - (a.value || 0));
    const p = available[0];
    if (!p) return null;
    const ovr = safe(() => g.TLClubProfile.ability(p), null);
    return { name: p.name, pos: p.pos, club: p.club, ovr, age: p.age, fee: p.value, recorded: true, status: 'Available', to: 'transfers' };
  }
  function formDots(form) {
    return `<span class="whb-form">${(form || []).slice(-5).map((f) => `<i data-tone="${String(f).toLowerCase()}">${esc(f)}</i>`).join('') || '<i data-tone="n">–</i>'}</span>`;
  }
  function ago(s, day) {
    const gap = Math.max(0, (s.day || 0) - (day || 0));
    if (!gap) return 'Today';
    if (gap === 1) return 'Yesterday';
    return `${gap} days ago`;
  }
  function empty(text, to, label) {
    return `<p class="whb-none">${esc(text)}</p>${to ? `<div class="whb-actions"><button type="button" class="whb-btn is-quiet" data-life="go" data-v="${to}">${esc(label || 'Open')}</button></div>` : ''}`;
  }
  function cardHead(title, icon, to) {
    return `<header class="whb-card-head"><h3>${ico(icon)}${esc(title)}</h3>${to ? `<button type="button" class="whb-link" data-life="go" data-v="${to}" aria-label="${esc(title)}: open">${ico('chevron')}</button>` : ''}</header>`;
  }

  /* ---------- overview ---------- */
  function heroCard(ctx, story) {
    if (!story) return `<section class="whb-card whb-hero">${cardHead('The Football World', 'globe')}<p class="whb-none">No league table has been drawn yet. The world fills once the season starts.</p></section>`;
    return `<section class="whb-hero" aria-label="Lead story">
      <div class="whb-hero-art" aria-hidden="true">${art(story.art || 'floodlights')}</div>
      <div class="whb-hero-in">
        <span class="whb-chip">${esc(story.topic)}</span>
        <h2>${esc(story.title)}</h2>
        <p>${esc(story.text)}</p>
        <button type="button" class="whb-btn" data-life="go" data-v="${story.to}">Read on ${ico('arrow')}</button>
      </div>
    </section>`;
  }
  function headlinesCard(ctx, list) {
    const extra = newsRows(ctx).slice(0, Math.max(0, 3 - list.length)).map((x) => ({ title: x.title, topic: `${x.nation} · ${x.topic}`, to: 'news', art: 'world' }));
    list = [...list, ...extra].slice(0, 3);
    return `<section class="whb-card whb-headlines">
      ${cardHead('Top Headlines', 'news')}
      ${list.length ? `<ul class="whb-headline-list">${list.map((x) => `<li><button type="button" data-life="go" data-v="${x.to}"><span class="whb-thumb" aria-hidden="true">${art(x.art || 'floodlights')}</span><span class="whb-headline-copy"><b>${esc(x.title)}</b><small>${esc(x.topic)}</small></span></button></li>`).join('')}</ul>`
        : empty('The wire is quiet. Headlines appear as the season moves.', 'social', 'Open news & social')}
    </section>`;
  }
  function tableCard(ctx) {
    const rows = ctx.rows.slice(0, 5);
    return `<section class="whb-card whb-table-card">
      ${cardHead('League Table', 'trophy', 'league')}
      <p class="whb-table-cap">${esc(ctx.league)} · ${esc(ctx.nation)}</p>
      ${rows.length ? `<table class="whb-table" data-tl-table="identity">
        <thead><tr><th scope="col">#</th><th scope="col">Club</th><th scope="col">P</th><th scope="col">W</th><th scope="col">D</th><th scope="col">L</th><th scope="col">GF</th><th scope="col">GA</th><th scope="col">Pts</th></tr></thead>
        <tbody>${rows.map((r) => `<tr${r.name === ctx.clubName ? ' class="is-own"' : ''}><td>${r.rank}</td><th scope="row">${crest(r.name)}<span>${esc(r.name)}</span></th><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gs}</td><td>${r.gc}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody>
      </table>` : empty('The table fills when the first round is played.', 'league', 'Open competitions')}
    </section>`;
  }
  function compsCard(ctx, s) {
    const list = competitions(ctx, s).slice(0, 4);
    return `<section class="whb-card whb-comps">
      ${cardHead('Top Competitions', 'cup', 'league')}
      <ul class="whb-comp-list">${list.map((c) => `<li><button type="button" data-life="go" data-v="${c.to}"><span class="whb-comp-mark">${ico(c.icon)}</span><span class="whb-comp-copy"><b>${esc(c.title)}</b><small>${esc(c.scope)} · ${esc(c.status)}</small></span>${ico('chevron')}</button></li>`).join('')}</ul>
    </section>`;
  }
  function transferCard(ctx) {
    const f = transferFeature(ctx);
    if (!f) return `<section class="whb-card whb-transfer">${cardHead('Transfer Centre', 'swap', 'transfers')}${empty('No player is on the market right now.', 'transfers', 'Open transfers')}</section>`;
    const interested = ctx.rows.filter((r) => r.name !== f.club).slice(0, 3);
    return `<section class="whb-card whb-transfer">
      ${cardHead('Transfer Centre', 'swap', 'transfers')}
      <div class="whb-player">
        <div class="whb-player-art" aria-hidden="true">${art('dressing')}</div>
        <div class="whb-player-body">
          <p class="whb-player-name"><b>${esc(f.name)}</b>${f.pos ? `<span class="whb-pos">${esc(f.pos)}</span>` : ''}</p>
          <p class="whb-player-club">${esc(f.club || 'Between clubs')}</p>
          <div class="whb-player-facts">
            ${f.ovr != null ? `<span><small>OVR</small><b>${f.ovr}</b></span>` : ''}
            ${f.age ? `<span><small>Age</small><b>${f.age}</b></span>` : ''}
            ${f.status ? `<span><small>Status</small><b>${esc(f.status)}</b></span>` : ''}
          </div>
          ${interested.length ? `<p class="whb-interest"><small>Interest</small><span>${interested.map((r) => crest(r.name, 'sm')).join('')}</span></p>` : ''}
          <p class="whb-value"><small>Estimated value</small><b>${f.fee == null ? 'Unpriced' : (f.recorded ? euro(f.fee) : money(f.fee))}</b></p>
        </div>
      </div>
    </section>`;
  }
  function clubsCard(ctx) {
    const list = ctx.rows.slice(0, 3);
    return `<section class="whb-card whb-clubs">
      ${cardHead('Other Clubs in Focus', 'users', 'clubs')}
      ${list.length ? `<ul class="whb-club-list">${list.map((r) => `<li><button type="button" data-world-club="${esc(r.name)}">${crest(r.name)}<span class="whb-club-copy"><b>${esc(r.name)}</b><small>${ordinal(r.rank)} · ${formDots(r.form)}</small></span>${ico('chevron')}</button></li>`).join('')}</ul>`
        : empty('Clubs appear here once the league is registered.', 'atlas', 'Open the atlas')}
    </section>`;
  }
  function newsCard(s, ctx) {
    const list = newsRows(ctx).slice(0, 3);
    return `<section class="whb-card whb-news is-wide">
      ${cardHead('World News', 'globe', 'news')}
      ${list.length ? `<ul class="whb-news-list">${list.map((x) => `<li><button type="button" data-life="go" data-v="news"><span class="whb-thumb" aria-hidden="true">${art(newsArt(x))}</span><span class="whb-news-copy"><b>${esc(x.title)}</b><small>${esc(x.nation)} · ${esc(ago(s, x.day))}</small></span></button></li>`).join('')}</ul>`
        : empty('No world edition has been published yet.', 'social', 'Open news & social')}
    </section>`;
  }
  function overview(s, ctx) {
    const tell = stories(ctx, s);
    return `<div class="whb-grid">
      ${heroCard(ctx, tell.lead)}
      ${headlinesCard(ctx, tell.list)}
      ${tableCard(ctx)}
      ${compsCard(ctx, s)}
      ${transferCard(ctx)}
      ${clubsCard(ctx)}
      ${newsCard(s, ctx)}
    </div>`;
  }

  /* ---------- the rooms ---------- */
  function leaguesRoom(s, ctx) {
    const others = ctx.nations.filter((n) => n !== ctx.nation).slice(0, 8).map((n) => {
      const rows = safe(() => W().table(n, s.day), []) || [];
      return { nation: n, leader: rows[0] || null, rows: rows.length, name: leagueName(s, n) };
    }).filter((x) => x.leader);
    return `<div class="whb-grid whb-grid-2">
      <section class="whb-card whb-wide">
        ${cardHead(ctx.league, 'trophy', 'league')}
        <p class="whb-table-cap">${esc(ctx.nation)} · ${ctx.rows.length} clubs · ${ctx.matchday} ${ctx.matchday === 1 ? 'matchday' : 'matchdays'} played</p>
        ${ctx.rows.length ? `<table class="whb-table whb-table-full is-league" data-tl-table="identity">
          <thead><tr><th scope="col">#</th><th scope="col">Club</th><th scope="col">P</th><th scope="col">W</th><th scope="col">D</th><th scope="col">L</th><th scope="col">GF</th><th scope="col">GA</th><th scope="col">GD</th><th scope="col">Pts</th></tr></thead>
          <tbody>${ctx.rows.map((r) => `<tr${r.name === ctx.clubName ? ' class="is-own"' : ''}><td>${r.rank}</td><th scope="row">${crest(r.name)}<span>${esc(r.name)}</span></th><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gs}</td><td>${r.gc}</td><td>${r.gd > 0 ? '+' : ''}${r.gd}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody>
        </table>` : empty('No table yet. Competitions open the entry window when the season begins.', 'league', 'Open competitions')}
      </section>
      <section class="whb-card">
        ${cardHead('The division', 'trend')}
        <dl class="whb-facts">
          <div><dt>Clubs</dt><dd>${ctx.rows.length}</dd></div>
          <div><dt>Matchdays played</dt><dd>${ctx.matchday}</dd></div>
          <div><dt>Leader</dt><dd>${esc(ctx.leader?.name || 'None yet')}</dd></div>
          <div><dt>Your club</dt><dd>${ctx.own ? `${ordinal(ctx.own.rank)} · ${ctx.own.pts} pts` : 'No club in this table'}</dd></div>
          <div><dt>Nations registered</dt><dd>${ctx.nations.length}</dd></div>
        </dl>
        <div class="whb-actions"><button type="button" class="whb-btn" data-life="go" data-v="league">Competition centre</button><button type="button" class="whb-btn is-quiet" data-life="go" data-v="atlas">Atlas</button></div>
      </section>
      <section class="whb-card">
        ${cardHead('Your club in this table', 'shield', 'club')}
        ${ctx.own ? `<dl class="whb-facts">
          <div><dt>Position</dt><dd>${ordinal(ctx.own.rank)} of ${ctx.rows.length}</dd></div>
          <div><dt>Record</dt><dd>${ctx.own.w}W ${ctx.own.d}D ${ctx.own.l}L</dd></div>
          <div><dt>Goals</dt><dd>${ctx.own.gs} for · ${ctx.own.gc} against</dd></div>
          <div><dt>Points</dt><dd>${ctx.own.pts}</dd></div>
        </dl>${formDots(ctx.own.form)}` : `<p class="whb-none">The club is not entered in this table. Enter a competition to be drawn into the division.</p><div class="whb-actions"><button type="button" class="whb-btn" data-life="go" data-v="league">Open competitions</button></div>`}
      </section>
      <section class="whb-card whb-wide">
        ${cardHead('Other leagues', 'globe')}
        ${others.length ? `<ul class="whb-league-list">${others.map((x) => `<li><span class="whb-league-name"><b>${esc(x.name)}</b><small>${esc(x.nation)} · ${x.rows} clubs</small></span><span class="whb-league-leader">${x.leader ? `${crest(x.leader.name, 'sm')}<b>${esc(x.leader.name)}</b><small>${x.leader.pts} pts</small>` : '<small>No table</small>'}</span></li>`).join('')}</ul>` : empty('Only one league is registered in this world version.', 'atlas', 'Open the atlas')}
      </section>
    </div>`;
  }

  function competitionsRoom(s, ctx) {
    const list = competitions(ctx, s);
    const drawn = ctx.cups.filter((c) => c.rounds?.length || c.groups);
    return `<div class="whb-grid whb-grid-2">
      <section class="whb-card whb-wide">
        ${cardHead('The circuit', 'cup', 'league')}
        <ul class="whb-comp-list is-rows">${list.map((c) => `<li><span class="whb-comp-mark">${ico(c.icon)}</span><span class="whb-comp-copy"><b>${esc(c.title)}</b><small>${esc(c.scope)} · ${esc(c.status)}</small></span><button type="button" class="whb-btn is-quiet" data-life="go" data-v="league">Open</button></li>`).join('')}</ul>
        ${drawn.length ? `<p class="whb-note">${drawn.length} knockout ${drawn.length === 1 ? 'competition is' : 'competitions are'} drawn and running. Single leg, penalties decide a draw.</p>` : ''}
      </section>
      <section class="whb-card">
        ${cardHead('Cup winners', 'trophy')}
        ${ctx.cups.some((c) => c.winner) ? `<ul class="whb-honours">${ctx.cups.filter((c) => c.winner).map((c) => `<li><b>${esc(c.title)}</b><span>${esc(c.winner)} · ${esc(c.scope)}</span></li>`).join('')}</ul>` : empty('No cup has been lifted in this season yet.', 'league', 'Open competitions')}
      </section>
      <section class="whb-card">
        ${cardHead('How the cups run', 'target')}
        <dl class="whb-facts">
          <div><dt>Ties</dt><dd>Single leg</dd></div>
          <div><dt>Level scores</dt><dd>Penalties</dd></div>
          <div><dt>Drawn competitions</dt><dd>${drawn.length}</dd></div>
          <div><dt>Winners decided</dt><dd>${ctx.cups.filter((c) => c.winner).length}</dd></div>
        </dl>
        <p class="whb-note">Byes never count as wins. A watched result overrides the seeded simulation.</p>
      </section>
      <section class="whb-card whb-wide">
        ${cardHead('Around the world', 'globe', 'atlas')}
        <p class="whb-copy">Continental and world competitions fill as domestic leagues finish. The atlas holds every nation, town and founding club in this save.</p>
        <div class="whb-actions"><button type="button" class="whb-btn" data-life="go" data-v="atlas">Open the atlas</button><button type="button" class="whb-btn is-quiet" data-life="go" data-v="worldClub">Club dossiers</button></div>
      </section>
    </div>`;
  }

  function transfersRoom(s, ctx) {
    const sets = ctx.deals;
    const rows = [...(sets.in || []), ...(sets.out || []), ...(sets.world || [])];
    const available = (ctx.pool || []).filter((p) => p.club !== ctx.clubName).sort((a, b) => (b.value || 0) - (a.value || 0)).slice(0, 6);
    return `<div class="whb-grid whb-grid-2">
      <section class="whb-card whb-wide">
        ${cardHead('Transfer wire', 'swap', 'transfers')}
        ${rows.length ? `<table class="whb-table" data-tl-table="identity"><thead><tr><th scope="col">Player</th><th scope="col">Move</th><th scope="col">Type</th><th scope="col">Fee</th><th scope="col">Status</th></tr></thead><tbody>${rows.slice(0, 12).map((r) => {
          const player = safe(() => (ctx.pool || []).find((p) => p.id === r.id), null);
          return `<tr><th scope="row">${esc(r.name || player?.name || 'A player')}</th><td>${esc([r.from, r.to].filter(Boolean).join(' to ') || '·')}</td><td>${esc(r.type || 'Move')}</td><td>${r.fee != null || r.price != null ? money(r.fee != null ? r.fee : r.price) : '·'}</td><td>${esc(r.status || 'Filed')}</td></tr>`;
        }).join('')}</tbody></table>` : empty('No transfer has been filed in this career yet. Business appears here as clubs buy, sell and loan.', 'transfers', 'Open transfers')}
      </section>
      <section class="whb-card">
        ${cardHead('Your business', 'money')}
        <dl class="whb-facts">
          <div><dt>Arrivals</dt><dd>${(sets.in || []).length}</dd></div>
          <div><dt>Departures</dt><dd>${(sets.out || []).length}</dd></div>
          <div><dt>World moves</dt><dd>${(sets.world || []).length}</dd></div>
        </dl>
        <div class="whb-actions"><button type="button" class="whb-btn" data-life="go" data-v="transfers">Open transfers</button><button type="button" class="whb-btn is-quiet" data-life="go" data-v="bids">Transfer talks</button></div>
      </section>
      <section class="whb-card">
        ${cardHead('Market climate', 'trend')}
        ${ctx.market ? `<p class="whb-copy"><b>${esc(ctx.market.name)}</b></p><p class="whb-note">${esc(ctx.market.cause)}</p><dl class="whb-facts">
          <div><dt>Prices</dt><dd>${ctx.market.prices}%</dd></div>
          <div><dt>Transport</dt><dd>${ctx.market.transport}%</dd></div>
          <div><dt>Wages</dt><dd>${ctx.market.wages}%</dd></div>
          <div><dt>Reviewed</dt><dd>${esc(dayText(ctx.market.next))}</dd></div>
        </dl>` : empty('No market report yet.', 'personal', 'Open the economy')}
      </section>
      <section class="whb-card whb-wide">
        ${cardHead('On the market', 'users', 'scouting')}
        ${available.length ? `<table class="whb-table" data-tl-table="identity"><thead><tr><th scope="col">Player</th><th scope="col">Club</th><th scope="col">Pos</th><th scope="col">Age</th><th scope="col">Value</th></tr></thead><tbody>${available.map((p) => `<tr><th scope="row">${esc(p.name)}</th><td>${esc(p.club || 'Unattached')}</td><td>${esc(p.pos)}</td><td>${p.age}</td><td><b>${euro(p.value || 0)}</b></td></tr>`).join('')}</tbody></table>` : empty('The pool is empty in this career.', 'scouting', 'Open scouting')}
      </section>
    </div>`;
  }

  function clubsRoom(s, ctx) {
    return `<div class="whb-grid whb-grid-2">
      <section class="whb-card whb-wide">
        ${cardHead(`${ctx.league} · Every club`, 'users')}
        ${ctx.rows.length ? `<table class="whb-table whb-table-full" data-tl-table="identity"><thead><tr><th scope="col">#</th><th scope="col">Club</th><th scope="col">P</th><th scope="col">GD</th><th scope="col">Pts</th><th scope="col">Form</th></tr></thead><tbody>${ctx.rows.map((r) => `<tr${r.name === ctx.clubName ? ' class="is-own"' : ''}><td>${r.rank}</td><th scope="row"><button type="button" class="whb-club-link" data-world-club="${esc(r.name)}">${crest(r.name)}<span>${esc(r.name)}</span></button></th><td>${r.p}</td><td>${r.gd > 0 ? '+' : ''}${r.gd}</td><td><b>${r.pts}</b></td><td>${formDots(r.form)}</td></tr>`).join('')}</tbody></table>` : empty('No clubs in the table yet.', 'atlas', 'Open the atlas')}
      </section>
      ${ctx.rows.slice(0, 3).map((r) => `<section class="whb-card whb-focus-card">
        ${cardHead(r.name, 'shield')}
        <div class="whb-focus">${crest(r.name, 'lg')}<div><b>${ordinal(r.rank)} in ${esc(ctx.nation)}</b><small>${r.w}W ${r.d}D ${r.l}L · ${r.gs} scored</small></div></div>
        ${formDots(r.form)}
        <div class="whb-actions"><button type="button" class="whb-btn is-quiet" data-world-club="${esc(r.name)}">Open dossier</button></div>
      </section>`).join('')}
    </div>`;
  }

  function newsRoom(s, ctx) {
    const list = newsRows(ctx);
    const topics = safe(() => g.TLWorldService.topics, []) || [];
    const muted = safe(() => g.TLWorldService.prefs(s).muted, []) || [];
    return `<div class="whb-grid whb-grid-2">
      <section class="whb-card whb-wide">
        ${cardHead('World News', 'news', 'social')}
        ${list.length ? `<ul class="whb-news-list is-cards">${list.map((x) => `<li><span class="whb-thumb" aria-hidden="true">${art(newsArt(x))}</span><span class="whb-news-copy"><b>${esc(x.title)}</b><small>${esc(x.nation)} · ${esc(x.topic)} · ${esc(ago({ day: s.day }, x.day))}</small><span class="whb-news-text">${esc(x.text)}</span></span></li>`).join('')}</ul>` : empty('No edition has been published yet. World news arrives with the career economy.', 'social', 'Open news & social')}
      </section>
      <section class="whb-card">
        ${cardHead('The desks', 'globe')}
        <p class="whb-copy">Follow or mute a desk on the social feed. Muting a desk stops its stories appearing in the wire; your inbox and calendar are untouched.</p>
        <div class="whb-desks">${topics.map((t) => `<span class="whb-desk" data-muted="${muted.includes(t)}">${ico(muted.includes(t) ? 'dot' : 'check')}${esc(t)}</span>`).join('')}</div>
        <div class="whb-actions"><button type="button" class="whb-btn" data-life="go" data-v="social">Open news & social</button><button type="button" class="whb-btn is-quiet" data-life="go" data-v="atlas">Atlas</button></div>
      </section>
    </div>`;
  }

  /* ---------- the page ---------- */
  function render(s) {
    const ctx = read(s);
    ctx.comp = competitions(ctx, s);
    const body = view.tab === 'leagues' ? leaguesRoom(s, ctx)
      : view.tab === 'competitions' ? competitionsRoom(s, ctx)
        : view.tab === 'transfers' ? transfersRoom(s, ctx)
          : view.tab === 'clubs' ? clubsRoom(s, ctx)
            : view.tab === 'news' ? newsRoom(s, ctx)
              : overview(s, ctx);
    const tabs = TABS.map(([id, label]) => `<button type="button" data-whb-tab="${id}" aria-pressed="${view.tab === id}" aria-current="${view.tab === id ? 'page' : 'false'}">${esc(label)}</button>`).join('');
    return `<section class="whb" aria-label="The Football World">
      <div class="whb-scene" aria-hidden="true">${art('world')}</div>
      <div class="whb-in">
        <header class="whb-head">
          <div class="whb-title">
            <h2>The Football World</h2>
            <p>Leagues · Competitions · Transfers · News</p>
          </div>
          <div class="whb-head-chips">
            <span>${ico('globe')}${ctx.nations.length} nations</span>
            <span>${ico('shield')}${ctx.clubs} clubs</span>
            <span>${ico('clock')}${esc(dayText(s.day))}</span>
          </div>
          <nav class="whb-tabs" aria-label="World sections">${tabs}</nav>
        </header>
        ${body}
      </div>
    </section>`;
  }
  function bind(root, change, draw) {
    root.addEventListener('click', (ev) => {
      const b = ev.target.closest && ev.target.closest('[data-whb-tab]');
      if (!b) return;
      view.tab = b.dataset.whbTab;
      draw();
    });
  }

  g.TLWorldHub = { render, bind, set, reset, view };
})(window);
