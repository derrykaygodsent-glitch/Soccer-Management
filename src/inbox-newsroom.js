/* The reading room: every kind of post gets its own printed presentation.
   Presentation only — no message state, routing or actions live here.
   Substance comes from TLInboxArticles, which reads the live save. */
(function (g) {
  'use strict';

  const esc = v => g.TLClubUI.esc(v);
  const sentences = text => String(text || '').split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);
  const join = (items, sep = ' · ') => items.filter(Boolean).join(sep);
  const W = () => g.TLManagerLife || {};
  const dayText = (m, H) => (m?.day == null ? '' : H.date(m.day));

  /* The same sentence, twice, with or without its tense ending. */
  const stem = w => w.replace(/(ed|ing|s)$/, '');
  const wordsOf = v => String(v || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).map(stem);
  const sameLine = (a, b) => {
    const x = wordsOf(a), y = wordsOf(b);
    return !!x.length && x.length === y.length && x.every((w, i) => w === y[i]);
  };

  /* The first line of a message is usually the headline. Print it once. */
  function bodyOf(text, title) {
    const parts = sentences(text);
    while (parts.length && title && sameLine(parts[0], title)) parts.shift();
    return parts;
  }

  function prose(lines, H) {
    return lines.filter(Boolean).map(t => `<p>${esc(H.money(t))}</p>`).join('');
  }

  /* A headline is written, not copied: no full stop, present tense. */
  function cleanHead(text) {
    return String(text || '').trim().replace(/\s+/g, ' ')
      .replace(/^(.{3,60}?)\s+(appointed|signed for|renewed with|parted company with|sacked|dismissed)\s+/i,
        (all, who, verb) => `${who} ${{ appointed: 'appoint', 'signed for': 'sign for', 'renewed with': 'renew with', 'parted company with': 'part company with', sacked: 'sack', dismissed: 'dismiss' }[verb.toLowerCase()] || verb} `)
      .replace(/[.;]$/, '');
  }

  function kindOf(m, c, H) {
    if (m.pressConferenceId) return 'press';
    if (m.offerClub) return 'career';
    if (m.report?.score) return 'match';
    if (m.report && ['Match commissioner', 'Match correspondent', 'Preseason', 'Community ground', 'League office', 'Cup office'].includes(m.from)) return 'match';
    if (m.playerId && m.report && /contract decision/i.test(m.report.title || '')) return 'contract';
    if (m.from === 'Scouting notebook') return 'scouting';
    if (m.players?.length) return 'transfer';
    if (m.playerId || m.topic === 'transferBid' || m.from === 'Transfer desk' || m.from === 'Player representative') return 'transfer';
    if (m.topic === 'staff' || c[2] === 'Staff') return 'staff';
    if (['Board secretary', 'Founding members', 'Club directors'].includes(m.from) || /^National FA/.test(m.from) || c[2] === 'Governance' || c[2] === 'Association') return 'board';
    if (m.kit || m.entry || m.from === 'Registration office') return 'registration';
    if (H.isTrial(m)) return 'trial';
    if (c[2] === 'News desk' || ['Touchline Wire', 'Press office', 'Competition office', 'Season office', 'Managers’ desk', 'League office'].includes(m.from) || m.topic === 'Media' || c[2] === 'Season office' || c[2] === 'Competitions' || c[2] === 'Manager market') return 'news';
    return 'document';
  }

  /* One section vocabulary for the feed and the page. */
  const SECTION = {
    press: 'Media', career: 'Appointments', scouting: 'Recruitment', board: 'Club office',
    registration: 'Registration', staff: 'Staff', transfer: 'Transfers', contract: 'Contracts',
    document: 'Correspondence', trial: 'Trials'
  };
  function sectionOf(m, kind, c) {
    if (m.topic === 'expiry') return 'Contracts';
    if (/account/i.test(m.from || '')) return 'Finance';
    if (m.from === 'Managers’ desk') return 'Manager market';
    if (m.topic === 'departure') return 'Departures';
    if (m.preview) return 'Match preview';
    if (m.report?.score) return 'Match report';
    if (m.from === 'Match correspondent') return 'Matchday';
    if (kind === 'news') return c[2] || 'News';
    return SECTION[kind] || c[2] || 'Correspondence';
  }

  const PUBLICATION = {
    'Touchline Wire': 'Touchline Wire', 'Press office': 'The Touchline', 'Competition office': 'Touchline Competitions',
    'League office': 'Touchline Competitions', 'Cup office': 'Touchline Competitions',
    'Season office': 'Touchline Season Desk', 'Managers’ desk': 'The Touchline',
    'Match correspondent': 'The Touchline', 'National FA': 'National Football Association',
    'National FA licensing manager': 'National Football Association',
    'Independent National FA appeals panel': 'National FA · Independent Appeals Panel',
    'National FA disciplinary committee': 'National FA · Disciplinary Committee'
  };
  const BOARDROOM = { 'Board secretary': 'Office of the Board', 'Founding members': 'Founders’ Panel', 'Club directors': 'Board of Directors' };
  const PERSONAL = new Set(['Private life', 'Social', 'Careers', 'Career history', 'Manager’s office', 'Career office']);

  function publication(m, club, cat) {
    if (PUBLICATION[m.from]) return PUBLICATION[m.from];
    if (BOARDROOM[m.from]) return club ? `${club} · ${BOARDROOM[m.from]}` : BOARDROOM[m.from];
    if (/^National FA/.test(m.from)) return 'National Football Association';
    if (/^Terrace|^Supporters Network/.test(m.from)) return 'The Terrace';
    if (PERSONAL.has(cat)) return 'Manager’s Office';
    return club || 'Manager’s Office';
  }
  const clubName = s => s.club?.name || s.profile?.club || '';

  function initials(pub) {
    const words = String(pub || '').replace(/[^A-Za-z ]/g, ' ').split(/\s+/).filter(Boolean);
    if (!words.length) return 'TL';
    return words.slice(0, 2).map(w => w[0].toUpperCase()).join('');
  }

  const TIER = {
    'Touchline Wire': 'wire', 'The Touchline': 'wire', 'The Terrace': 'wire',
    'Touchline Competitions': 'officials', 'Touchline Season Desk': 'officials',
    'National Football Association': 'officials'
  };
  const tierOf = (pub, kind) => TIER[pub] || (['board', 'registration', 'career'].includes(kind) ? 'officials' : 'club');

  /* Picture desks: only pictures that belong to the story. */
  const PHOTO = { match: 'floodlights', scouting: 'training', career: 'job' };

  /* ---------- shared blocks ------------------------------------------------ */

  /* Who wrote in, filed where, and when — one quiet line, no masthead fiction. */
  function brand(opts) {
    const { pub, section, date, pager } = opts;
    return `<header class="nws-mast" data-tier="${esc(tierOf(pub, opts.kind))}">
      <span class="nws-brand-text"><b class="nws-pub">${esc(pub)}</b>${section ? `<small class="nws-cat">${esc(section)}</small>` : ''}</span>
      <span class="nws-mast-meta">${date ? `<time class="nws-mast-date">${esc(date)}</time>` : ''}${pager || ''}</span>
    </header>`;
  }

  function headlineBlock(opts) {
    const { title, standfirst } = opts;
    return `<h1 class="nws-head">${esc(title)}</h1>${standfirst ? `<p class="nws-standfirst">${esc(standfirst)}</p>` : ''}`;
  }

  function figure(key, alt, caption, H, side) {
    if (!key) return '';
    const known = H.hasArt ? H.hasArt(key) : true;
    const art = known ? H.art(key, alt || '') : '';
    if (!art) return '';
    const bar = caption || side
      ? `<figcaption><span>${esc(caption || '')}</span>${side ? `<em>${esc(side)}</em>` : ''}</figcaption>`
      : '';
    return `<figure class="nws-figure">${art}${bar}</figure>`;
  }

  function photo(key, alt, caption, H, side) {
    return figure(key, alt, caption, H, side);
  }

  function clubCard(club, label, H) {
    if (!club) return '';
    return `<div class="nws-clubcard">${H.shield(club)}<div><small>${esc(label)}</small><strong>${esc(club)}</strong></div></div>`;
  }

  function factList(facts, H, label) {
    if (!facts || !facts.length) return '';
    return `<section class="nws-panel"><h2>${esc(label || 'The record')}</h2><dl class="nws-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(H.money(v))}</dd></div>`).join('')}</dl></section>`;
  }

  function standingsPanel(s, H) {
    const ctx = H.standings(s);
    if (!ctx) return '';
    const own = clubName(s);
    const forms = r => (Array.isArray(r.form) ? r.form : String(r.form || '').split('')).slice(-5);
    return `<section class="nws-panel nws-standings"><h2>${esc(ctx.nation)} table</h2>
      <ol class="nws-table">
        ${ctx.rows.map(r => `<li${r.name === own ? ' class="is-own"' : ''}><span class="nws-rank">${r.rank}</span><span class="nws-club">${esc(r.name)}</span><span class="nws-pts">${r.pts ?? ''}</span><span class="nws-form">${forms(r).map(x => `<i data-f="${esc(x)}">${esc(x)}</i>`).join('')}</span></li>`).join('')}
      </ol></section>`;
  }

  const attrLabel = k => {
    const words = String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase().split(' ');
    return words.map((w, i) => (i ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
  };
  function strengths(p) {
    const ranked = Object.entries(p.attrs || {}).sort((a, b) => b[1] - a[1]);
    if (!ranked.length) return '';
    const best = ranked.slice(0, 3).map(([k, v]) => `${attrLabel(k)} ${v}/20`).join(' · ');
    const weak = ranked.slice(-2).reverse().map(([k, v]) => `${attrLabel(k)} ${v}/20`).join(' · ');
    return `<dl class="nws-read"><div><dt>Strengths</dt><dd>${esc(best)}</dd></div><div><dt>To develop</dt><dd>${esc(weak)}</dd></div></dl>`;
  }

  function playerPanel(p, H, opts) {
    if (!p) return '';
    const keys = opts?.attrs || ['passing', 'pace', 'shooting', 'tackling', 'positioning', 'composure'];
    const shown = keys.map(k => [k, Number(p.attrs?.[k] || 0)]);
    const ability = g.TLInboxArticles?.abilityOf?.(p) ?? (g.TLClubProfile?.ability ? g.TLClubProfile.ability(p) : null);
    return `<section class="nws-player">
      <div class="nws-player-id">${H.face(p.id)}<div><strong>${esc(p.name)}</strong><small>${esc(p.pos)} · age ${esc(p.age)} · ${esc(p.nation)}</small><small>${esc(p.club || 'Unattached')}</small></div>
      <div class="nws-player-value"><small>Value</small><b>${esc(H.cash(p.value))}</b>${ability != null ? `<small>Ability</small><b>${ability}/100</b>` : ''}</div></div>
      <ul class="nws-attrs">${shown.map(([k, v]) => `<li><span>${esc(attrLabel(k))}</span><i><b style="width:${Math.max(4, Math.min(100, v * 5))}%"></b></i><em>${v}</em></li>`).join('')}</ul>
      ${opts?.read ? strengths(p) : ''}
    </section>`;
  }

  /* A run of players is a list, not one face. */
  function runPanel(players, H, label) {
    if (!players?.length) return '';
    return `<section class="nws-panel nws-run"><h2>${esc(label)}</h2><ul class="nws-run-list">${players.map(p => {
      const end = p.end ? W().date?.(p.end) : '';
      return `<li><b>${esc(p.name)}</b><span>${p.wage ? `${esc(H.cash(p.wage))} a week` : ''}</span><span>${end ? `to ${esc(end)}` : ''}</span></li>`;
    }).join('')}</ul></section>`;
  }

  /* Where the result leaves the club in the table — the consequence a manager
     reads for, printed from the live rows and nothing else. */
  const ORDINAL = n => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);
  function tableNote(s, H) {
    let ctx = null;
    try { ctx = H.standings(s); } catch { ctx = null; }
    const rows = ctx?.rows || [];
    const own = clubName(s);
    const row = rows.find(r => r.name === own);
    if (!row || !Number.isFinite(row.pts)) return '';
    const above = rows.find(r => r.rank === row.rank - 1) || null;
    const below = rows.find(r => r.rank === row.rank + 1) || null;
    const gap = other => (other && Number.isFinite(other.pts) ? row.pts - other.pts : null);
    if (row.rank === 1) {
      const lead = gap(below);
      return `${own} lead the ${ctx.nation} table on ${row.pts} points${lead ? `, ${lead} clear of ${below.name}` : ''}.`;
    }
    const behind = gap(above);
    const cover = gap(below);
    const chase = behind != null ? `${Math.abs(behind)} behind ${above.name}` : `on ${row.pts} points`;
    const cushion = cover != null && cover > 0 ? `, ${cover} clear of ${below.name}` : '';
    return `${own} sit ${ORDINAL(row.rank)} on ${row.pts} points, ${chase}${cushion}.`;
  }

  /* ---------- the story the engine filed ----------------------------------- */

  /* Two clubs, two columns: a comparison needs a header or it is just numbers. */
  function numbersPanel(story, score) {
    if (!story || !story.numbers?.length) return '';
    return `<section class="nws-panel nws-numbers"><h2>By the numbers</h2>
      <table class="nws-cmp">
        <thead><tr><th scope="col">${esc(score.home)}</th><th scope="col"><span class="nws-sr">Statistic</span></th><th scope="col">${esc(score.away)}</th></tr></thead>
        <tbody>${story.numbers.map(([label, a, b]) => `<tr><td>${esc(String(a))}</td><th scope="row">${esc(label)}</th><td>${esc(String(b))}</td></tr>`).join('')}</tbody>
      </table></section>`;
  }

  const SIDE = ['home', 'away'];
  function momentsPanel(story, score) {
    if (!story || !story.moments?.length) return '';
    const club = i => (i === 0 ? score.home : i === 1 ? score.away : '');
    return `<section class="nws-panel nws-moments"><h2>The match, minute by minute</h2>
      <ol>${story.moments.map(x => `<li data-k="${esc(x.kind)}"${x.side >= 0 ? ` data-side="${SIDE[x.side]}"` : ''}>
        <time>${esc(String(x.minute))}'</time><span>${esc(x.text)}${x.side >= 0 ? `<em>${esc(club(x.side))}</em>` : ''}</span></li>`).join('')}</ol></section>`;
  }

  function ratingsPanel(story, score) {
    if (!story || !story.ratings?.length) return '';
    const club = i => (i === 0 ? score.home : i === 1 ? score.away : '');
    return `<section class="nws-panel nws-ratings"><h2>Player ratings</h2>
      <table class="nws-rates">
        <thead><tr><th scope="col">Player</th><th scope="col" class="nws-rt"><span class="nws-sr">Rating</span></th></tr></thead>
        <tbody>${story.ratings.map(r => `<tr data-side="${SIDE[r.side] || 'home'}"><th scope="row"><i aria-hidden="true"></i>${esc(r.name)}<small>${esc(club(r.side))}${r.goals ? ` · ${r.goals}G` : ''}${r.assists ? ` · ${r.assists}A` : ''}</small></th><td class="nws-rt">${esc(String(r.rating))}</td></tr>`).join('')}</tbody>
      </table></section>`;
  }

  function quoteBlock(story) {
    if (!story?.quote?.text) return '';
    return `<figure class="nws-quote"><blockquote>${esc(story.quote.text)}</blockquote><figcaption>${esc(story.quote.by)}</figcaption></figure>`;
  }

  /* Cross-links name the desk they open; nothing here goes nowhere. */
  function links(list) {
    const kept = (list || []).filter(l => l && (l.desk || l.player));
    if (!kept.length) return '';
    return `<nav class="nws-links" aria-label="Where to read on">${kept.map(l => (l.player
      ? `<button type="button" class="nws-link" data-league-player="${esc(l.player)}">${esc(l.label)}</button>`
      : `<button type="button" class="nws-link" data-life="go" data-v="${esc(l.desk)}">${esc(l.label)}</button>`)).join('')}</nav>`;
  }

  function deskBlocks(s, m, kind) {
    try { return g.TLInboxArticles?.blocks(s, m, kind) || { sections: [] }; } catch { return { sections: [] }; }
  }

  function article(sections, H) {
    if (!sections || !sections.length) return '';
    return sections.filter(sec => (sec.ps || []).filter(Boolean).length).map(sec =>
      `<section class="nws-sec">${sec.h ? `<h2>${esc(sec.h)}</h2>` : ''}${prose(sec.ps || [], H)}</section>`).join('');
  }

  const EDITORIAL = new Set(['news', 'match', 'career']);
  function relatedPanel(it, H) {
    const all = it.others || [];
    if (!all.length) return '';
    const sameSender = all.filter(o => o.from === it.m.from && o.id !== it.id);
    const sameKind = all.filter(o => o.kind === it.kind && EDITORIAL.has(it.kind) && o.from !== it.m.from);
    const cat = it.c?.[2];
    const sameCat = all.filter(o => cat && o.c?.[2] === cat && !sameSender.includes(o) && !sameKind.includes(o));
    const rest = all.filter(o => !sameSender.includes(o) && !sameKind.includes(o) && !sameCat.includes(o));
    const picks = (sameSender.length ? sameSender : sameKind.length ? sameKind : sameCat.length ? sameCat : EDITORIAL.has(it.kind) ? rest : []).slice(0, 3);
    if (!picks.length) return '';
    const head = sameSender.length ? `More from ${it.m.from}`
      : sameKind.length ? 'Also in the bag'
        : sameCat.length ? `More in ${sectionOf(it.m, it.kind, it.c)}`
          : 'Elsewhere in the post bag';
    return `<section class="nws-related"><h2>${esc(head)}</h2><ul>${picks.map(r => `<li><button type="button" data-read-mail="${esc(r.id)}"><small>${esc(r.from)} · ${esc(dayText(r, H))}</small><span>${esc(r.headline)}</span></button></li>`).join('')}</ul></section>`;
  }

  function actions(it) {
    if (!it.actions) return '';
    return `<footer class="nws-actions org-actions">${it.awaits ? '<span class="nws-actions-wait">Needs your reply</span>' : ''}${it.actions}</footer>`;
  }

  function venueFor(s, home, opponent) {
    if (!home) return `${opponent} Stadium`;
    return s.club?.stadium || 'Home ground';
  }

  /* ---------- the presentations -------------------------------------------- */

  function news(s, it, H, kind) {
    const { m, c } = it, title = cleanHead(H.headline(m, c));
    const rest = bodyOf(m.text, title).filter(t => !/^Renew in the player file\.$/.test(t));
    const report = H.report(m);
    const reportBody = (report.body || []).slice();
    const extra = deskBlocks(s, m, kind);
    const deck = rest[0] && rest[0].length <= 96 && (rest.length > 1 || extra.sections?.length);
    const standfirst = deck ? rest.shift() : '';
    const lead = rest.shift() || '';
    const pub = publication(m, clubName(s), c[2]);
    const section = sectionOf(m, kind, c);
    const trophy = /cup|trophy|honours|champions|lift/i.test(`${title} ${c[0]}`);
    const photoKey = trophy ? 'silverware' : '';
    return `${brand({ pub, section, date: dayText(m, H), pager: it.pager, accent: trophy ? 'Honours' : '', kind })}
      ${headlineBlock({ title, standfirst })}
      ${photo(photoKey, title, '', H) || (extra.club ? clubCard(extra.club, /appoint|takes charge/i.test(m.text) ? 'Appointment' : 'Vacancy', H) : '')}
      <div class="nws-body"><div class="nws-prose">
        ${prose([lead, ...rest, ...reportBody], H)}
        ${article(extra.sections, H)}
      </div><aside class="nws-rail">${factList(report.facts, H, 'The detail')}${standingsPanel(s, H)}</aside></div>
      ${actions(it)}${relatedPanel(it, H)}`;
  }

  function fixtureStrip(s, m, H) {
    const f = g.TLInboxArticles?.fixtureOf?.(s, m.preview);
    if (!f) return '';
    const own = clubName(s);
    const home = own === f.host || own === f.team;
    return `<div class="nws-fixture">
      <div class="nws-fixture-row">
        <div class="nws-fixture-side">${H.shield(f.team)}<span>${esc(f.team)}</span></div>
        <div class="nws-fixture-mid"><b>v</b><small>${esc(H.date(f.day))}${f.kickoff ? ` · ${esc(f.kickoff)}` : ''}</small></div>
        <div class="nws-fixture-side nws-fixture-side--away">${H.shield(f.host)}<span>${esc(f.host)}</span></div>
      </div>
      <p class="nws-fixture-note">${esc(venueFor(s, home, own === f.host ? f.team : f.host))}${f.day !== f.original ? ' · rearranged' : ''}</p>
    </div>`;
  }

  function matchReport(s, it, H) {
    const { m, c } = it, report = H.report(m), story = report.story || null;
    const title = cleanHead(report.title || H.headline(m, c));
    const score = report.score;
    /* What the office wrote on the letter itself is a note, not the article:
       with a story in hand, the scoreline line only repeats the scoreline. */
    const notes = bodyOf(m.text, title).filter(t => !/^(full time|final score)\s*[:—]/i.test(t));
    const extra = deskBlocks(s, m, 'match');
    const pub = publication(m, clubName(s), c[2]);
    const section = sectionOf(m, 'match', c);
    /* Both clubs' places in the table, when the table knows them. */
    let ranks = {};
    try {
      const rows = H.standings(s)?.rows || [];
      for (const name of [score?.home, score?.away]) {
        const row = rows.find(r => r.name === name);
        if (row) ranks[name] = row.rank;
      }
    } catch { ranks = {}; }
    const side = (name, away) => `<span class="nws-team${away ? ' nws-team--away' : ''}">${H.shield(name)}<span>${esc(name)}${ranks[name] ? `<em>${ORDINAL(ranks[name])} in the table</em>` : ''}</span></span>`;
    const head = score
      ? `<h1 class="nws-scoreline" aria-label="${esc(`${score.home} ${score.line} ${score.away}`)}">
          ${side(score.home, false)}
          <span class="nws-score"><b>${esc(score.line)}</b><small>Full time</small></span>
          ${side(score.away, true)}
        </h1>`
      : `${fixtureStrip(s, m, H)}<h1 class="nws-head">${esc(title)}</h1>`;
    const caption = score
      ? (report.facts || []).filter(([k]) => /competition|venue/i.test(k)).map(([, v]) => v).join(' · ')
      : '';
    const paras = story && story.paragraphs?.length
      ? [...story.paragraphs]
      : (score ? [...(report.body || [])] : notes.slice(1));
    const tail = story && story.paragraphs?.length ? notes : [];
    const place = score ? tableNote(s, H) : '';
    if (place && !paras.some(p => p.startsWith(place.slice(0, 24)))) paras.push(place);
    const mid = Math.min(3, Math.max(0, paras.length - 1));
    const star = report.star;
    const readOn = [
      star?.id ? { label: `${star.name}'s file`, player: star.id } : null,
      { label: 'The table', desk: 'league' },
      { label: 'Fixtures', desk: 'fixtures' },
      { label: 'Squad', desk: 'squad' }
    ];
    return `${brand({ pub, section, date: dayText(m, H), pager: it.pager, kind: 'match' })}
      ${head}
      ${story?.deck ? `<p class="nws-standfirst">${esc(story.deck)}</p>` : ''}
      ${photo('floodlights', title, caption, H, `Week ${Math.floor((Number(m.day) || 0) / 7) + 1}`)}
      <div class="nws-body"><div class="nws-prose">
        ${prose(paras.slice(0, mid), H)}
        ${quoteBlock(story)}
        ${prose(paras.slice(mid), H)}
        ${tail.length ? `<p class="nws-note">${esc(tail.join(' '))}</p>` : ''}
        ${star ? `<div class="nws-star">${H.face(star.id || star.name)}<div><small>Player of the match</small><strong>${esc(star.name)}</strong><span>${esc(star.rating)} match rating</span></div></div>` : ''}
        ${article(extra.sections, H)}
      </div><aside class="nws-rail">${numbersPanel(story, score || {})}${momentsPanel(story, score || {})}${ratingsPanel(story, score || {})}${factList(report.facts, H, score ? 'Match facts' : 'Before kick-off')}${standingsPanel(s, H)}</aside></div>
      ${links(readOn)}
      ${actions(it)}${relatedPanel(it, H)}`;
  }

  function board(s, it, H) {
    const { m, c } = it, title = cleanHead(H.headline(m, c));
    const report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    const club = clubName(s), outside = /^National FA/.test(m.from);
    const org = outside ? 'National Football Association' : (club || 'Club office');
    const office = outside ? 'Licensing & discipline office' : 'Office of the board';
    return `<article class="nws-doc"><div class="nws-paper">
      <header class="nws-paper-head">${outside ? '' : `<div class="nws-paper-crest">${club ? H.shield(club) : ''}</div>`}<div><strong>${esc(org)}</strong><small>${esc(office)}</small></div><span class="nws-paper-mark">OFFICIAL</span></header>
      <p class="nws-paper-ref">${esc(dayText(m, H))}${m.reference ? ` · Reference ${esc(m.reference)}` : ''}</p>
      <h1 class="nws-paper-subject">${esc(title)}</h1>
      <dl class="nws-paper-meta"><div><dt>From</dt><dd>${esc(m.from)}</dd></div><div><dt>To</dt><dd>${esc(s.profile?.name || 'The manager')}</dd></div><div><dt>Date</dt><dd>${esc(dayText(m, H))}</dd></div><div><dt>Category</dt><dd>${esc(c[2] || 'Club correspondence')}</dd></div></dl>
      <div class="nws-paper-body">${prose(body.length ? body : sentences(m.text), H)}</div>
      <p class="nws-paper-sign">${esc(m.from)}<small>${esc(office)}</small></p>
      ${factList(report.facts, H, 'For the record')}
      ${actions(it)}
    </div></article>`;
  }

  function playerStory(s, it, H, kind, opts) {
    const { m, c } = it, title = cleanHead(H.headline(m, c));
    const p = H.player(m.playerId || m.personId);
    const report = H.report(m);
    const extra = deskBlocks(s, m, kind);
    const rest = bodyOf(m.text, title).filter(t => !/^Renew in the player file\.$/.test(t));
    const standfirst = extra.standfirst || (rest.length > 1 ? rest.shift() : '');
    const pub = publication(m, clubName(s), c[2]);
    return `${brand({ pub, section: opts.section, date: dayText(m, H), pager: it.pager, accent: opts.accent, kind: opts.tier || kind })}
      ${headlineBlock({ title, standfirst })}
      <div class="nws-body"><div class="nws-prose">
        ${m.players?.length > 1 ? runPanel(m.players, H, opts.runLabel) : p ? playerPanel(p, H, opts.panel) : ''}
        ${kind === 'scouting' && extra.verdict ? `<div class="nws-verdict"><b>${esc(extra.verdict.grade)}</b><div><small>Scout’s verdict</small><span>${esc(extra.verdict.note)}</span></div></div>` : ''}
        ${prose(rest, H)}
        ${article(extra.sections, H)}
      </div><aside class="nws-rail">${factList(report.facts, H, opts.factsLabel)}${opts.after || ''}</aside></div>
      ${actions(it)}${relatedPanel(it, H)}`;
  }

  function transfer(s, it, H) {
    const { m } = it;
    const bid = H.bid(s, m);
    const status = bid ? (bid.status === 'open' ? 'Awaiting your reply' : String(bid.status || '')) : null;
    const rail = bid
      ? `<section class="nws-panel nws-status"><h2>Negotiation</h2><dl class="nws-facts"><div><dt>Buying club</dt><dd>${esc(bid.to || '—')}</dd></div><div><dt>Status</dt><dd>${esc(status)}</dd></div></dl></section>`
      : '';
    return playerStory(s, it, H, 'transfer', {
      section: bid ? 'Incoming bid' : m.topic === 'expiry' ? 'Contracts' : m.topic === 'departure' ? 'Departures' : 'Transfers',
      accent: bid ? 'Deal sheet' : m.topic === 'expiry' ? 'Contract memo' : m.topic === 'departure' ? 'Released' : 'Player file',
      factsLabel: 'The terms',
      runLabel: m.topic === 'departure' ? 'Left the club' : 'Contracts ending',
      panel: { attrs: ['pace', 'passing', 'shooting', 'dribbling', 'positioning', 'composure'] },
      after: rail
    });
  }

  function contract(s, it, H) {
    return playerStory(s, it, H, 'contract', {
      section: 'Contract desk', accent: 'Terms on the table', factsLabel: 'The offer',
      panel: { attrs: ['passing', 'pace', 'shooting', 'stamina', 'workRate', 'composure'] },
      after: `<section class="nws-panel"><h2>How it is decided</h2><p class="nws-note">Terms are agreed in the player file. The club pays the wage and the signing bonus; the agent fee is paid once.</p></section>`
    });
  }

  function notebookList(players, H) {
    if (!players.length) return '';
    return `<section class="nws-panel nws-run"><h2>In the notebook</h2><ul class="nws-run-list">${players.map(p =>
      `<li><b>${esc(p.name)}</b><span>${esc(p.pos)} · ${esc(p.age)}</span><span>${esc(p.club || 'Free agent')}</span></li>`).join('')}</ul></section>`;
  }

  /* "Three names from the district trial" beats repeating a semicolon list. */
  function scoutingHead(m, H, c, named) {
    const text = String(m.text || '');
    if (!/;/.test(text)) return cleanHead(H.headline(m, c));
    const label = text.split(':')[0].trim().toLowerCase();
    const n = named.length || text.split(';').length;
    const word = { 1: 'One name', 2: 'Two names', 3: 'Three names', 4: 'Four names' }[n] || `${n} names`;
    return label && label !== text.toLowerCase() ? `${word} from the ${label}` : `${word} for the notebook`;
  }

  function scouting(s, it, H) {
    const { m, c } = it;
    const named = g.TLInboxArticles?.notebookPlayers?.(m) || [];
    const title = scoutingHead(m, H, c, named);
    const best = named.slice().sort((a, b) => (g.TLInboxArticles?.abilityOf?.(b) || 0) - (g.TLInboxArticles?.abilityOf?.(a) || 0))[0];
    const p = named.length ? best : H.player(m.playerId || m.personId);
    const report = H.report(m);
    const extra = deskBlocks(s, m, 'scouting');
    const rest = bodyOf(m.text, title);
    const pub = publication(m, clubName(s), c[2]);
    return `${brand({ pub, section: 'Scouting dossier', date: dayText(m, H), pager: it.pager, accent: 'Confidential · internal', kind: 'scouting' })}
      ${headlineBlock({ title })}
      <div class="nws-body"><div class="nws-prose">
        ${p ? playerPanel(p, H, { read: true, attrs: ['positioning', 'tackling', 'passing', 'pace', 'stamina', 'workRate'] }) : ''}
        ${extra.verdict ? `<div class="nws-verdict"><b>${esc(extra.verdict.grade)}</b><div><small>Scout’s verdict</small><span>${esc(extra.verdict.note)}</span></div></div>` : ''}
        ${notebookList(named.filter(x => x !== p), H)}
        ${prose(rest, H)}
        ${article(extra.sections, H)}
      </div><aside class="nws-rail">${factList(report.facts, H, 'Observation')}</aside></div>
      ${actions(it)}${relatedPanel(it, H)}`;
  }

  function staff(s, it, H) {
    const { m, c } = it, title = cleanHead(H.headline(m, c)), report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    const extra = deskBlocks(s, m, 'staff');
    return `${brand({ pub: publication(m, clubName(s), c[2]), section: 'Internal memo', date: dayText(m, H), pager: it.pager, accent: 'Not for publication', kind: 'document' })}
      ${headlineBlock({ title })}
      <div class="nws-body"><div class="nws-prose"><dl class="nws-memo"><div><dt>From</dt><dd>${esc(m.from)}</dd></div><div><dt>To</dt><dd>${esc(s.profile?.name || 'The manager')}</dd></div><div><dt>Matter</dt><dd>${esc(c[0])}</dd></div></dl>${prose(body, H)}${article(extra.sections, H)}</div><aside class="nws-rail">${factList(report.facts, H)}</aside></div>
      ${actions(it)}${relatedPanel(it, H)}`;
  }

  function career(s, it, H) {
    const { m, c } = it, title = cleanHead(H.headline(m, c)), club = m.offerClub || m.from;
    const report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    const extra = deskBlocks(s, m, 'career');
    const application = (s.jobApplications || []).find(a => a.club === club);
    const status = application ? String(application.status) : 'Offer';
    return `<div class="nws-vacancy">
      ${brand({ pub: 'The Touchline', section: 'Career · Manager market', date: dayText(m, H), pager: it.pager, accent: 'Recruitment notice', kind: 'career' })}
      <div class="nws-clubmark nws-clubmark--post">${H.shield(club)}<div><small>Vacancy</small><strong>${esc(club)}</strong></div><span class="nws-post-mark">${esc(status.toUpperCase())}</span></div>
      ${headlineBlock({ title, standfirst: extra.standfirst || '' })}
      <div class="nws-body"><div class="nws-prose">${prose(body, H)}${article(extra.sections, H)}</div>
      <aside class="nws-rail">${report.facts?.length ? factList(report.facts, H, 'The post') : `<section class="nws-panel"><h2>The offer</h2><dl class="nws-facts"><div><dt>Offered by</dt><dd>${esc(club)}</dd></div><div><dt>For</dt><dd>${esc(s.profile?.name || 'The manager')}</dd></div><div><dt>Received</dt><dd>${esc(dayText(m, H))}</dd></div></dl></section>`}</aside></div>
      ${actions(it)}${relatedPanel(it, H)}</div>`;
  }

  function press(s, it, H) {
    const { m, c } = it, title = cleanHead(H.headline(m, c)).replace(/^Press conference request\s*·\s*/i, '');
    const body = bodyOf(m.text, title);
    const pub = publication(m, clubName(s), c[2]);
    return `${brand({ pub, section: 'Media request', date: dayText(m, H), pager: it.pager, accent: 'Press office', kind: 'press' })}
      ${headlineBlock({ title, standfirst: body[0] || '' })}
      <div class="nws-body"><div class="nws-prose">${prose(body.slice(1), H)}${H.briefing(m)}</div></div>
      ${actions(it)}${relatedPanel(it, H)}`;
  }

  function registration(s, it, H) {
    const { m, c } = it, title = cleanHead(H.headline(m, c)), report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    return `<article class="nws-doc"><div class="nws-paper nws-paper--filing">
      <header class="nws-paper-head"><div><strong>Registration office</strong><small>Competition filings</small></div><span class="nws-paper-mark">FILING</span></header>
      <p class="nws-paper-ref">${esc(dayText(m, H))}${m.kit ? ` · ${esc(m.kit)} list` : ''}${m.club ? ` · ${esc(m.club)}` : ''}</p>
      <h1 class="nws-paper-subject">${esc(title)}</h1>
      <dl class="nws-paper-meta">${m.kit ? `<div><dt>List</dt><dd>${esc(m.kit)}</dd></div>` : ''}<div><dt>Club</dt><dd>${esc(m.club || clubName(s) || '—')}</dd></div>${m.start != null ? `<div><dt>Window</dt><dd>${esc(H.date(m.start))} – ${esc(H.date(m.end))}</dd></div>` : ''}<div><dt>Received</dt><dd>${esc(dayText(m, H))}</dd></div></dl>
      <div class="nws-paper-body">${prose(body.length ? body : sentences(m.text), H)}</div>
      ${factList(report.facts, H, 'The filing')}
      ${actions(it)}
    </div></article>`;
  }

  function trial(s, it, H) {
    const { m, c } = it, title = cleanHead(H.headline(m, c)), target = H.trial(m);
    const body = bodyOf(m.text, title);
    const face = target ? target.app.id : m.applicantId;
    const who = target ? target.app.name : String(title).split('·').pop().trim();
    return `${brand({ pub: publication(m, clubName(s), c[2]), section: 'Trial request', date: dayText(m, H), pager: it.pager, accent: 'Terrace intake', kind: 'document' })}
      ${headlineBlock({ title, standfirst: body[0] || '' })}
      <div class="nws-body"><div class="nws-prose">${face ? `<div class="nws-clubmark">${H.face(face)}<div><small>Trialist</small><strong>${esc(who)}</strong></div></div>` : ''}${prose(body.slice(1), H)}</div><aside class="nws-rail"><section class="nws-panel"><h2>Trial places</h2><p class="nws-note">Invite the players whose role you actually need.</p></section></aside></div>
      ${actions(it)}${relatedPanel(it, H)}`;
  }

  function document(s, it, H) {
    const { m, c } = it, title = cleanHead(H.headline(m, c)), report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    const extra = deskBlocks(s, m, 'document');
    const pub = publication(m, clubName(s), c[2]);
    /* The opening letter is the club-less manager's first look at the district:
       it carries the ground the season will be played on. */
    const opening = !clubName(s) && /^Your (founders|manager)/i.test(String(m.text || ''));
    return `${brand({ pub, section: sectionOf(m, 'document', c), date: dayText(m, H), pager: it.pager, accent: 'Manager’s copy', kind: 'document' })}
      ${headlineBlock({ title })}
      ${opening ? photo('ground', title, 'The district ground', H, `Season ${1 + Math.floor(Number(m.day || 0) / 364)}`) : ''}
      <div class="nws-body"><div class="nws-prose"><dl class="nws-memo"><div><dt>From</dt><dd>${esc(m.from)}</dd></div><div><dt>To</dt><dd>${esc(s.profile?.name || 'The manager')}</dd></div><div><dt>Received</dt><dd>${esc(dayText(m, H))}</dd></div></dl>${prose(body.length ? body : extra.sections.length ? [] : sentences(m.text), H)}${article(extra.sections, H)}</div><aside class="nws-rail">${factList(report.facts, H)}</aside></div>
      ${actions(it)}${relatedPanel(it, H)}`;
  }

  const RENDER = { news, match: matchReport, board, transfer, contract, scouting, staff, career, press, registration, trial, document };

  function render(s, item, H) {
    const kind = kindOf(item.m, item.c, H);
    item.kind = kind;
    item.others = (item.others || []).map(o => ({ ...o, kind: kindOf(o.m, o.c, H), section: sectionOf(o.m, o.kind || kindOf(o.m, o.c, H), o.c) }));
    return `<div class="nws nws--${kind}">${(RENDER[kind] || document)(s, item, H, kind)}</div>`;
  }

  g.TLInboxNewsroom = { render, kind: kindOf, section: sectionOf, publication, initials, head: cleanHead };
})(window);
