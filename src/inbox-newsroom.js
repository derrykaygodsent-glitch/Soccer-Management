/* The reading room: every kind of post gets its own printed presentation.
   Presentation only — no message state, routing or actions live here. */
(function (g) {
  'use strict';

  const esc = v => g.TLClubUI.esc(v);
  const sentences = text => String(text || '').split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);

  /* The first line of a message is usually the headline. Print it once. */
  function bodyOf(text, title) {
    const parts = sentences(text);
    if (parts.length && title) {
      const head = parts[0].toLowerCase(), look = String(title).toLowerCase();
      if (head === look || look.startsWith(head.slice(0, 28)) || head.startsWith(look.slice(0, 24))) parts.shift();
    }
    return parts;
  }

  function prose(list, H) {
    return list.filter(Boolean).map(t => `<p>${esc(H.money(t))}</p>`).join('');
  }

  function kindOf(m, c, H) {
    if (m.pressConferenceId) return 'press';
    if (m.offerClub) return 'career';
    if (m.report?.score) return 'match';
    if (m.report && ['Match commissioner', 'Match correspondent', 'Preseason', 'Community ground', 'League office', 'Cup office'].includes(m.from)) return 'match';
    if (m.playerId && m.report && /contract decision/i.test(m.report.title || '')) return 'contract';
    if (m.from === 'Scouting notebook') return 'scouting';
    if (m.playerId || m.topic === 'transferBid' || m.from === 'Transfer desk' || m.from === 'Player representative') return 'transfer';
    if (m.topic === 'staff' || c[2] === 'Staff') return 'staff';
    if (['Board secretary', 'Founding members', 'Club directors'].includes(m.from) || /^National FA/.test(m.from) || c[2] === 'Governance' || c[2] === 'Association') return 'board';
    if (m.kit || m.entry) return 'registration';
    if (H.isTrial(m)) return 'trial';
    if (c[2] === 'News desk' || ['Meridian Wire', 'Press office', 'Competition office', 'Season office', 'Managers’ desk', 'League office'].includes(m.from) || m.topic === 'Media' || c[2] === 'Season office' || c[2] === 'Competitions' || c[2] === 'Manager market') return 'news';
    return 'document';
  }

  const PUBLICATION = {
    'Meridian Wire': 'Meridian Wire',
    'Press office': 'The Touchline',
    'Competition office': 'Touchline Competitions',
    'League office': 'Touchline Competitions',
    'Cup office': 'Touchline Competitions',
    'Season office': 'Touchline Season Desk',
    'Managers’ desk': 'The Touchline',
    'Match correspondent': 'The Touchline',
    'National FA': 'National Football Association',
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

  /* ---------- shared blocks ------------------------------------------------ */

  function masthead(opts) {
    const { pub, cat, date, pager, title, standfirst, byline, from, note } = opts;
    const credit = byline !== undefined ? byline : (note && from && from !== pub ? `By ${esc(from)}` : '');
    return `<header class="nws-mast">
      <div class="nws-mast-row"><span class="nws-pub">${esc(pub)}</span>${cat && !String(pub).toLowerCase().includes(String(cat).toLowerCase()) ? `<span class="nws-cat">${esc(cat)}</span>` : ''}<span class="nws-mast-date">${esc(date)}</span>${pager || ''}</div>
      <h1>${esc(title)}</h1>
      ${standfirst ? `<p class="nws-standfirst">${esc(standfirst)}</p>` : ''}
      ${credit ? `<p class="nws-byline">${credit}</p>` : ''}
    </header>`;
  }

  function figure(key, alt, caption, H) {
    if (!key) return '';
    return `<figure class="nws-figure">${H.art(key, alt || '')}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;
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

  function strengths(p) {
    const ranked = Object.entries(p.attrs || {}).sort((a, b) => b[1] - a[1]);
    if (!ranked.length) return '';
    const label = k => k.replace(/([a-z])([A-Z])/g, '$1 $2');
    const best = ranked.slice(0, 3).map(([k, v]) => `${label(k)} ${v}/20`).join(' · ');
    const weak = ranked.slice(-2).reverse().map(([k, v]) => `${label(k)} ${v}/20`).join(' · ');
    return `<dl class="nws-read"><div><dt>Strengths</dt><dd>${esc(best)}</dd></div><div><dt>To develop</dt><dd>${esc(weak)}</dd></div></dl>`;
  }

  function playerPanel(p, H, opts) {
    if (!p) return '';
    const attrs = Object.entries(p.attrs || {});
    const keys = opts?.attrs || ['passing', 'pace', 'shooting', 'tackling', 'positioning', 'composure'];
    const shown = keys.map(k => [k, Number(p.attrs?.[k] || 0)]);
    const ability = g.TLClubProfile?.ability ? g.TLClubProfile.ability(p) : null;
    return `<section class="nws-player">
      <div class="nws-player-id">${H.face(p.id)}<div><strong>${esc(p.name)}</strong><small>${esc(p.pos)} · age ${esc(p.age)} · ${esc(p.nation)}</small><small>${esc(p.club || 'Unattached')}</small></div>
      <div class="nws-player-value"><small>Value</small><b>${esc(H.cash(p.value))}</b>${ability != null ? `<small>Ability</small><b>${ability}/100</b>` : ''}</div></div>
      <ul class="nws-attrs">${shown.map(([k, v]) => `<li><span>${esc(k.replace(/([a-z])([A-Z])/g, '$1 $2'))}</span><i><b style="width:${Math.max(4, Math.min(100, v * 5))}%"></b></i><em>${v}</em></li>`).join('')}</ul>
      ${opts?.read ? strengths(p) : ''}
      ${opts?.action || ''}
    </section>`;
  }

  const EDITORIAL = new Set(['news', 'match', 'career']);
  function relatedPanel(it, H) {
    const all = it.others || [];
    if (!all.length) return '';
    const sameSender = all.filter(o => o.from === it.m.from && o.id !== it.id);
    const sameKind = all.filter(o => o.kind === it.kind && EDITORIAL.has(it.kind) && o.from !== it.m.from);
    const list = (sameSender.length ? sameSender : sameKind).slice(0, 3);
    if (!list.length) return '';
    return `<section class="nws-related"><h2>${sameSender.length ? 'More from ' + esc(it.m.from) : 'Also on the desk'}</h2><ul>${list.map(r => `<li><button type="button" data-read-mail="${esc(r.id)}"><small>${esc(r.from)} · ${esc(H.date(r.day))}</small><span>${esc(r.headline)}</span></button></li>`).join('')}</ul></section>`;
  }

  /* ---------- the presentations ------------------------------------------- */

  function byline(m, club) {
    const pub = publication(m, club, c[2]);
    return m.from && m.from !== pub ? `By ${esc(m.from)}` : '';
  }

  function news(s, it, H, kind) {
    const { m, c } = it, title = H.headline(m, c);
    const standfirst = bodyOf(m.text, title)[0] || '';
    const body = bodyOf(m.text, title).slice(standfirst ? 1 : 0);
    const report = H.report(m);
    const paragraphs = [...(report.body || []), ...body];
    const lead = paragraphs.shift() || '';
    const hasFigure = !!c[1] && !['briefing'].includes(c[1]);
    return `${masthead({ pub: publication(m, clubName(s), c[2]), cat: c[2] || 'News', date: H.date(m.day), pager: it.pager, from: m.from, note: true, title, standfirst: standfirst === lead ? '' : standfirst })}${hasFigure ? figure(c[1], title, '', H) : ''}<div class="nws-body"><div class="nws-prose">${prose([lead, ...paragraphs], H)}</div><aside class="nws-rail">${factList(report.facts, H, 'The detail')}${standingsPanel(s, H)}</aside></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  function matchReport(s, it, H) {
    const { m, c } = it, report = H.report(m), title = report.title || H.headline(m, c);
    const score = report.score;
    const body = [...(report.body || []), ...bodyOf(m.text, title)];
    return `<header class="nws-mast"><div class="nws-mast-row"><span class="nws-pub">${esc(publication(m, clubName(s), c[2]))}</span><span class="nws-cat">${esc(c[0])}</span><span class="nws-mast-date">${esc(H.date(m.day))}</span>${it.pager || ''}</div>
      <div class="nws-scoreline">${score ? `<div class="nws-team">${H.shield(score.home)}<span>${esc(score.home)}</span></div><div class="nws-score"><b>${esc(score.line)}</b><small>Full time</small></div><div class="nws-team">${H.shield(score.away)}<span>${esc(score.away)}</span></div>` : `<h1>${esc(title)}</h1>`}</div>
      ${score ? `<h2 class="nws-subhead">${esc(title)}</h2>` : ''}
      </header>${figure(c[1] || 'floodlights', title, '', H)}<div class="nws-body"><div class="nws-prose">${prose(body, H)}${report.star ? `<div class="nws-star">${H.face(report.star.id || report.star.name)}<div><small>Player of the match</small><strong>${esc(report.star.name)}</strong><span>${esc(report.star.rating)} match rating</span></div></div>` : ''}</div><aside class="nws-rail">${factList(report.facts, H, 'Match facts')}${standingsPanel(s, H)}</aside></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  function board(s, it, H) {
    const { m, c } = it, title = H.headline(m, c);
    const report = H.report(m);
    /* A letter states its subject, then says everything again in full. */
    const body = [...sentences(m.text), ...(report.body || [])];
    const club = clubName(s), outside = /^National FA/.test(m.from);
    const org = outside ? 'National Football Association' : (club || 'Club office');
    const office = outside ? 'Licensing & discipline office' : 'Office of the board';
    return `<article class="nws-doc"><div class="nws-paper">
      <header class="nws-paper-head">${outside ? '' : `<div class="nws-paper-crest">${club ? H.shield(club) : ''}</div>`}<div><strong>${esc(org)}</strong><small>${esc(office)}</small></div><span class="nws-paper-mark">OFFICIAL</span></header>
      <h1 class="nws-paper-subject">${esc(title)}</h1>
      <dl class="nws-paper-meta"><div><dt>From</dt><dd>${esc(m.from)}</dd></div><div><dt>To</dt><dd>${esc(s.profile?.name || 'The manager')}</dd></div><div><dt>Date</dt><dd>${esc(H.date(m.day))}</dd></div><div><dt>Category</dt><dd>${esc(c[2] || 'Club correspondence')}</dd></div></dl>
      <div class="nws-paper-body">${prose([...body], H)}</div>
      <p class="nws-paper-sign">${esc(m.from)}<small>${esc((publication(m, club, c[2]) || '').replace(club + ' · ', '') || 'Club office')}</small></p>
      ${factList(report.facts, H, 'For the record')}
      <footer class="nws-actions org-actions">${it.actions}</footer>
    </div></article>`;
  }

  function transfer(s, it, H) {
    const { m, c } = it, title = H.headline(m, c), p = H.player(m.playerId);
    const report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    const bid = H.bid(s, m);
    return `${masthead({ pub: publication(m, clubName(s), c[2]), cat: bid ? 'Incoming bid' : (c[2] || 'Transfers'), date: H.date(m.day), pager: it.pager, from: m.from, title, standfirst: body.shift() || '' })}<div class="nws-body"><div class="nws-prose">${p ? playerPanel(p, H, { attrs: ['pace', 'passing', 'shooting', 'dribbling', 'positioning', 'composure'] }) : ''}${prose(body, H)}</div><aside class="nws-rail">${factList(report.facts, H, 'The terms')}${bid ? `<section class="nws-panel"><h2>Negotiation</h2><dl class="nws-facts"><div><dt>Player</dt><dd>${esc(bid.name)}</dd></div><div><dt>Buying club</dt><dd>${esc(bid.to || '—')}</dd></div><div><dt>Status</dt><dd>${esc(bid.status === 'open' ? 'Awaiting your reply' : String(bid.status || ''))}</dd></div></dl></section>` : ''}</aside></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  function contract(s, it, H) {
    const { m, c } = it, title = H.headline(m, c), p = H.player(m.playerId), report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    return `${masthead({ pub: publication(m, clubName(s), c[2]), cat: 'Contract offer', date: H.date(m.day), pager: it.pager, from: m.from, title })}<div class="nws-body"><div class="nws-prose">${p ? playerPanel(p, H, { attrs: ['passing', 'pace', 'shooting', 'stamina', 'workRate', 'composure'] }) : ''}${prose(body, H)}</div><aside class="nws-rail">${factList(report.facts, H, 'The offer')}<section class="nws-panel"><h2>How it is decided</h2><p class="nws-note">Terms are agreed in the player file. The club pays the wage and the signing bonus; the agent fee is paid once.</p></section></aside></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  function scouting(s, it, H) {
    const { m, c } = it, title = H.headline(m, c), p = H.player(m.playerId || m.personId), report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    return `${masthead({ pub: publication(m, clubName(s), c[2]), cat: 'Scouting report', date: H.date(m.day), pager: it.pager, from: m.from,  title, standfirst: body.shift() || '' })}${figure('training', title, '', H)}<div class="nws-body"><div class="nws-prose">${p ? playerPanel(p, H, { read: true, attrs: ['positioning', 'tackling', 'passing', 'pace', 'stamina', 'workRate'] }) : ''}${prose(body, H)}</div><aside class="nws-rail">${factList(report.facts, H, 'Observation')}</aside></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  function staff(s, it, H) {
    const { m, c } = it, title = H.headline(m, c), report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    return `${masthead({ pub: publication(m, clubName(s), c[2]), cat: 'Internal memo · Staff', date: H.date(m.day), pager: it.pager, from: m.from, title })}<div class="nws-body"><div class="nws-prose"><dl class="nws-memo"><div><dt>From</dt><dd>${esc(m.from)}</dd></div><div><dt>To</dt><dd>${esc(s.profile?.name || 'The manager')}</dd></div><div><dt>Matter</dt><dd>${esc(c[0])}</dd></div></dl>${prose(body, H)}</div><aside class="nws-rail">${factList(report.facts, H)}</aside></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  function career(s, it, H) {
    const { m, c } = it, title = H.headline(m, c), club = m.offerClub || m.from;
    const report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    return `${masthead({ pub: 'The Touchline', cat: 'Career · Manager market', date: H.date(m.day), pager: it.pager, title, standfirst: body.shift() || '' })}<div class="nws-clubmark">${H.shield(club)}<div><small>Offered by</small><strong>${esc(club)}</strong></div></div>${figure('job', title, '', H)}<div class="nws-body"><div class="nws-prose">${prose(body, H)}</div><aside class="nws-rail">${report.facts?.length ? factList(report.facts, H, 'The post') : `<section class="nws-panel"><h2>The offer</h2><dl class="nws-facts"><div><dt>Offered by</dt><dd>${esc(club)}</dd></div><div><dt>For</dt><dd>${esc(s.profile?.name || 'The manager')}</dd></div><div><dt>Received</dt><dd>${esc(H.date(m.day))}</dd></div></dl></section>`}</aside></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  function press(s, it, H) {
    const { m, c } = it, title = H.headline(m, c);
    const body = bodyOf(m.text, title);
    return `${masthead({ pub: publication(m, clubName(s), c[2]), cat: 'Press office', date: H.date(m.day), pager: it.pager, title })}<div class="nws-body"><div class="nws-prose">${prose(body, H)}${H.briefing(m)}</div></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  function registration(s, it, H) {
    const { m, c } = it, title = H.headline(m, c), report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    return `${masthead({ pub: publication(m, clubName(s), c[2]), cat: 'Registration', date: H.date(m.day), pager: it.pager, from: m.from, title })}<div class="nws-body"><div class="nws-prose">${prose(body, H)}</div><aside class="nws-rail">${factList(report.facts, H, 'The filing')}</aside></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  function trial(s, it, H) {
    const { m, c } = it, title = H.headline(m, c), target = H.trial(m);
    const body = bodyOf(m.text, title);
    const face = target ? target.app.id : m.applicantId;
    const who = target ? target.app.name : String(title).split('·').pop().trim();
    return `${masthead({ pub: publication(m, clubName(s), c[2]), cat: 'Trial request', date: H.date(m.day), pager: it.pager, title })}<div class="nws-body"><div class="nws-prose">${face ? `<div class="nws-clubmark">${H.face(face)}<div><small>Trialist</small><strong>${esc(who)}</strong></div></div>` : ''}${prose(body, H)}</div><aside class="nws-rail"><section class="nws-panel"><h2>Trial places</h2><p class="nws-note">Invite the players whose role you actually need.</p></section></aside></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  function document(s, it, H) {
    const { m, c } = it, title = H.headline(m, c), report = H.report(m);
    const body = [...bodyOf(m.text, title), ...(report.body || [])];
    return `${masthead({ pub: publication(m, clubName(s), c[2]), cat: c[2] || 'Correspondence', date: H.date(m.day), pager: it.pager, title })}<div class="nws-body"><div class="nws-prose"><dl class="nws-memo"><div><dt>From</dt><dd>${esc(m.from)}</dd></div><div><dt>To</dt><dd>${esc(s.profile?.name || 'The manager')}</dd></div></dl>${prose(body, H)}</div><aside class="nws-rail">${factList(report.facts, H)}</aside></div>${relatedPanel(it, H)}<footer class="nws-actions org-actions">${it.actions}</footer>`;
  }

  const RENDER = {
    news, match: matchReport, board, transfer, contract, scouting, staff, career, press, registration, trial, document
  };

  function render(s, item, H) {
    const kind = kindOf(item.m, item.c, H);
    item.kind = kind;
    item.others = (item.others || []).map(o => ({ ...o, kind: kindOf(o.m, o.c, H) }));
    const html = (RENDER[kind] || document)(s, item, H, kind).replace(/<aside class="nws-rail"><\/aside>/g, '');
    return `<div class="nws nws--${kind}">${html}</div>`;
  }

  g.TLInboxNewsroom = { render, kind: kindOf };
})(window);
