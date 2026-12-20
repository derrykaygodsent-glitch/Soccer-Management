/* The Squad room — the first-team register as it looks on the manager's desk:
   a scrollable roster with the numbers that decide selection, one player opened beside it,
   and the four facts a manager checks before a match. */
(function (g) {
  'use strict';

  const W = () => g.TLManagerLife;
  const U = () => g.TLClubUI || {};
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const PATHS = {
    users: 'M9.4 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M2.8 19.6v-1.2a4.6 4.6 0 0 1 4.6-4.6h4a4.6 4.6 0 0 1 4.6 4.6v1.2M16.4 5.2a3.2 3.2 0 0 1 0 6.2M17.6 13.9a4.6 4.6 0 0 1 3.6 4.5v1.2',
    team: 'M8.2 10.6a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2.6 19.8v-1.4a4.4 4.4 0 0 1 4.4-4.4h2.4a4.4 4.4 0 0 1 4.4 4.4v1.4M16 4.8a3 3 0 0 1 0 5.8M17 14.2a4.4 4.4 0 0 1 4.4 4.4v1.2',
    ball: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 8l3.2 2.3-1.2 3.8h-4L8.8 10.3ZM12 3.8v4.2M5.2 9.4l3.6.9M18.8 9.4l-3.6.9M7.4 18.6l2.4-3.2M16.6 18.6l-2.4-3.2',
    shield: 'M12 3.2 19.6 6v5.6c0 4.7-3.2 7.7-7.6 8.9-4.4-1.2-7.6-4.2-7.6-8.9V6Z',
    calendar: 'M4.2 6.6h15.6v12.2a1.8 1.8 0 0 1-1.8 1.8H6a1.8 1.8 0 0 1-1.8-1.8ZM4.2 10.4h15.6M8.2 4.2v3.4M15.8 4.2v3.4',
    chevron: 'M9.4 5.6 15.8 12l-6.4 6.4',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    warn: 'M12 4.4 21 19.6H3ZM12 9.6v4.2M12 16.6h.02',
    money: 'M3.8 7.4h13.4a2 2 0 0 1 2 2v7.2a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2ZM6.6 7.4V5.8a1.6 1.6 0 0 1 2-1.6l9 2M10.5 13.1h.02',
    up: 'M12 19V6M6.4 11.4 12 5.6l5.6 5.8',
    flag: 'M6 20.4V4.2h11.2l-2.4 4.2 2.4 4.2H6',
    pulse: 'M3.6 12.4h3.2l2-5.2 3.2 10 2.2-5.4h4.2',
    star: 'M12 4.4l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 10l5.4-.8Z'
  };
  function ico(name, cls) {
    return `<svg class="sqd-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] || PATHS.ball}"/></svg>`;
  }

  /* ---------- reading the career ---------- */
  const FILTERS = [
    ['all', 'All Players', null],
    ['gk', 'Goalkeepers', ['GK']],
    ['def', 'Defenders', ['DC', 'FB']],
    ['mid', 'Midfielders', ['DM', 'CM', 'AM']],
    ['fwd', 'Forwards', ['W', 'ST']]
  ];

  const view = { filter: 'all', pick: '', tab: 'overview' };
  function set(patch) { Object.assign(view, patch || {}); }
  function reset() { view.filter = 'all'; view.pick = ''; view.tab = 'overview'; }

  const roster = (s) => (s.roster || []).map((id) => W().pool.find((p) => p.id === id)).filter(Boolean);
  function dyn(s, p) { try { return (g.TLDynamics || g.TLTeamDynamics).state(s, p) || {}; } catch { return {}; } }
  function mind(p) { try { return g.TLPlayerMind.read(p); } catch { return { ratings: {}, hidden: {}, traits: [] }; } }
  function ovr(p) {
    const D = g.TLData;
    if (D?.overall) return D.overall(p.pos, p.attrs);
    const k = p.pos === 'CB' ? 'DC' : p.pos, w = D?.ROLE_WEIGHTS?.[k];
    if (!w) return Math.round(Object.values(p.attrs || {}).reduce((a, b) => a + b, 0) / Math.max(1, Object.keys(p.attrs || {}).length) * 5);
    const max = new Proxy({}, { get: () => 20 });
    return Math.max(1, Math.min(99, Math.round((100 * w(p.attrs || {})) / w(max))));
  }
  const contractOf = (s, p) => (s.contracts || {})[p.id] || null;
  const wageOf = (s, p) => { const c = contractOf(s, p); return c ? Number(c.wage) || 0 : 0; };
  function termOf(s, p) {
    const c = contractOf(s, p);
    if (!c || !c.end) return 'No terms';
    const d = new Date(W().iso(c.end) + 'T12:00:00Z');
    return Number.isNaN(d.getTime()) ? 'No terms' : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  function captainOf(list) {
    let best = null;
    for (const p of list) {
      const lead = mind(p).hidden?.leadership || 0;
      if (!best || lead > best.lead || (lead === best.lead && p.age > best.p.age)) best = { p, lead };
    }
    return best?.p || null;
  }
  function morale(v) {
    const m = Number(v?.mood);
    if (!Number.isFinite(m)) return { tone: 'flat', label: 'Settling', mark: 'flat' };
    if (m >= 85) return { tone: 'high', label: 'Very High', mark: 'up' };
    if (m >= 70) return { tone: 'high', label: 'High', mark: 'up' };
    if (m >= 55) return { tone: 'flat', label: 'Stable', mark: 'flat' };
    if (m >= 40) return { tone: 'low', label: 'Low', mark: 'down' };
    return { tone: 'low', label: 'Very Low', mark: 'down' };
  }
  const fit = (v) => Math.max(0, Math.min(5, Math.round((Number(v?.fitness) || 0) / 20)));
  const posName = (pos) => g.TLScoutCentre?.names?.[pos] || pos;
  const money = (n) => (Number(n) ? W().money(n) : W().money(0));
  /* Player values are written exactly as their source records them — no conversion. */
  const euro = (n) => (g.TLCurrency || require('./currency')).euro(n);
  const refDate = day => day && new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const refAmount = r => euro(r.eur);
  const valueNote = p => p.marketReference ? `${refAmount(p.marketReference)} public estimate · ${p.marketReference.asOf ? 'valued '+refDate(p.marketReference.asOf) : 'checked '+refDate(p.marketReference.checked)} · not a transfer fee` : 'In-game estimate · no published value used';
  const slug = (v) => String(v || '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();

  /* ---------- the header ---------- */
  function head(s, list) {
    const value = list.reduce((n, p) => n + (Number(p.value) || 0), 0);
    const bill = list.reduce((n, p) => n + wageOf(s, p), 0);
    const version=g.TLWorldVersion, review=version?.squadReview(s,s.club?.name);
    const latest=review||version?.squadReview({rosterEdition:version.rosterEdition()},s.club?.name);
    const reviewDate=review&&refDate(review.checked);
    const publication=review?.published?`published ${refDate(review.published)} · `:'';
    const worldFootball=review?.sources?.squad?.startsWith('https://www.worldfootball.net/');
    const provider=({flashscore:'Flashscore','premier-league':'Premier League',laliga:'LaLiga','serie-a':'Flashscore',bundesliga:'Bundesliga','ligue-1':'FotMob','liga-portugal':worldFootball?'WorldFootball':'FotMob',netherlands:worldFootball?'WorldFootball':'Club squad'})[review?.method]||'';
    const source=review?`${review.season}${review.competition?` ${review.competition}`:''} starting squad · ${provider?`${provider} snapshot · listed players only · `:''}${publication}checked ${reviewDate}`:latest?'Older starting squad · the reviewed roster is available in new careers.':s.club&&!s.club.owner?'Starting squad not yet reviewed':'';
    return `<header class="sqd-head">
      <div class="sqd-title">
        <h2>Squad</h2>
        <p>First Team · <b>${list.length}</b> ${list.length === 1 ? 'Player' : 'Players'}</p>
        ${source?`<small class="sqd-roster-source">${esc(source)}</small>${provider?` <a class="sqd-roster-source" href="${esc(review.sources.squad)}" target="_blank" rel="noopener noreferrer">${esc(provider)} source</a>${review.sources.officialSquad?` <a class="sqd-roster-source" href="${esc(review.sources.officialSquad)}" target="_blank" rel="noopener noreferrer">Official squad</a>`:''}${review.matchDate?` <a class="sqd-roster-source" href="${esc(review.sources.matchSheet)}" target="_blank" rel="noopener noreferrer">Match check (${esc(refDate(review.matchDate))})</a>`:''}`:''}`:''}
      </div>
      <nav class="sqd-filters" aria-label="Filter the squad">
        ${FILTERS.map(([id, label]) => `<button type="button" data-sqd-filter="${id}" aria-pressed="${view.filter === id}">${esc(label)}</button>`).join('')}
      </nav>
      <div class="sqd-vitals">
        <div><small title="Total of public and in-game estimates, not guaranteed transfer fees">Squad Value</small><b>${esc(euro(value))}</b></div>
        <div><small>Wage Bill</small><b>${bill ? esc(money(bill)) : 'No wages'}</b></div>
      </div>
    </header>`;
  }

  /* ---------- the roster table ---------- */
  function rows(s, list, captain) {
    const pick = view.pick || list[0]?.id;
    const order = { GK: 0, DC: 1, FB: 2, DM: 3, CM: 4, AM: 5, W: 6, ST: 7 };
    return list.slice().sort((a, b) => (a.num ?? 99) - (b.num ?? 99) || (order[a.pos] ?? 9) - (order[b.pos] ?? 9) || a.name.localeCompare(b.name)).map((p) => {
      const v = dyn(s, p), mo = morale(v), bars = fit(v), injured = v.knock || (v.injuredUntil || 0) > s.day;
      const on = p.id === pick;
      return `<tr data-sqd-pick="${esc(p.id)}"${on ? ' aria-selected="true"' : ''} tabindex="0">
        <td class="sqd-num">${p.num ?? '–'}</td>
        <th scope="row" class="sqd-player">
          <span class="sqd-face">${g.TLScoutCentre?.face ? g.TLScoutCentre.face(p) : ''}</span>
          <span class="sqd-name">${esc(p.name)}${captain && captain.id === p.id ? '<i class="sqd-cap" title="Captain">C</i>' : ''}</span>
          ${injured ? '<i class="sqd-hurt" title="In recovery">+</i>' : ''}
        </th>
        <td><span class="sqd-pos" data-p="${esc(slug(p.pos))}">${esc(p.pos)}</span></td>
        <td class="sqd-age">${p.age}</td>
        <td class="sqd-ovr"><b>${ovr(p)}</b></td>
        <td><span class="sqd-fit" data-bars="${bars}" title="Fitness ${Math.round(Number(v.fitness) || 0)}%">${'<i></i>'.repeat(5)}</span></td>
        <td><span class="sqd-mood" data-tone="${mo.tone}" title="Morale ${Number.isFinite(Number(v.mood)) ? Math.round(v.mood) + '%' : 'not recorded'}"><i data-m="${mo.mark}"></i>${esc(mo.label)}</span></td>
        <td class="sqd-term">${esc(termOf(s, p))}</td>
        <td class="sqd-value" title="${esc(valueNote(p))}">${esc(euro(p.value))}<small class="sqd-value-basis">${p.marketReference ? 'Public est.' : 'Game est.'}</small></td>
      </tr>`;
    }).join('');
  }

  function table(s, list, captain) {
    if (!list.length) {
      return `<div class="sqd-empty"><b>No players in this part of the squad.</b><p>Try another filter, or invite a player from scouting.</p>
        <button type="button" class="sqd-btn" data-hc-open="scouting">Open scouting</button></div>`;
    }
    return `<div class="sqd-scroll"><table class="sqd-table" data-tl-table="identity">
      <thead><tr>
        <th scope="col" class="sqd-num">#</th><th scope="col">Player</th><th scope="col">Pos</th><th scope="col">Age</th>
        <th scope="col">OVR</th><th scope="col">Fitness</th><th scope="col">Morale</th><th scope="col">Contract</th><th scope="col">Value</th>
      </tr></thead>
      <tbody>${rows(s, list, captain)}</tbody>
    </table></div>
    <p class="sqd-list-foot"><span>${list.length} player${list.length === 1 ? '' : 's'}${view.filter === 'all' ? ' in the first team' : ' in this part of the squad'}</span>
      <span class="sqd-elsewhere"><button type="button" data-hc-open="dynamics">Availability</button><button type="button" data-hc-open="kitOffice">Registration</button><button type="button" data-hc-open="development">Development</button><button type="button" data-hc-open="contracts">Contracts</button></span></p>`;
  }

  /* ---------- the opened player ---------- */
  const KEY_ATTRS = {
    GK: ['handling', 'reflexes', 'commandOfArea', 'kicking', 'oneOnOnes', 'rushingOut'],
    DC: ['tackling', 'marking', 'strength', 'heading', 'positioning', 'bravery'],
    FB: ['marking', 'tackling', 'stamina', 'crossing', 'workRate', 'positioning'],
    DM: ['positioning', 'tackling', 'concentration', 'passing', 'vision', 'workRate'],
    CM: ['passing', 'workRate', 'stamina', 'vision', 'technique', 'teamwork'],
    AM: ['passing', 'dribbling', 'vision', 'technique', 'finishing', 'composure'],
    W: ['crossing', 'pace', 'dribbling', 'acceleration', 'technique', 'offTheBall'],
    ST: ['finishing', 'offTheBall', 'acceleration', 'anticipation', 'composure', 'heading']
  };
  const ATTR_LABEL = {
    workRate: 'Work Rate', offTheBall: 'Off The Ball', firstTouch: 'First Touch', longShots: 'Long Shots',
    commandOfArea: 'Command Of Area', oneOnOnes: 'One On Ones', rushingOut: 'Rushing Out', jumpingReach: 'Jumping Reach',
    naturalFitness: 'Natural Fitness', anticipation: 'Anticipation', concentration: 'Concentration', technique: 'Technique',
    teamwork: 'Teamwork', vision: 'Vision', decisions: 'Decisions', positioning: 'Positioning', passing: 'Passing',
    tackling: 'Tackling', marking: 'Marking', strength: 'Strength', heading: 'Heading', bravery: 'Bravery',
    stamina: 'Stamina', crossing: 'Crossing', pace: 'Pace', dribbling: 'Dribbling', finishing: 'Finishing',
    acceleration: 'Acceleration', composure: 'Composure', handling: 'Handling', reflexes: 'Reflexes', kicking: 'Kicking'
  };
  const label = (k) => ATTR_LABEL[k] || k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

  function attitude(hidden) {
    const p = Number(hidden?.professionalism) || 10;
    if (p >= 16) return 'Professional';
    if (p >= 12) return 'Balanced';
    if (p >= 8) return 'Casual';
    return 'Unreliable';
  }

  function scoutNote(p, ratings, keys) {
    const best = keys.slice().sort((a, b) => (ratings[b] || 0) - (ratings[a] || 0))[0];
    const traits = mind(p).traits || [];
    const lead = best ? `${label(best)} is the strongest part of his game.` : 'A squad player.';
    return `${lead}${traits.length ? ' ' + traits.join(', ') + '.' : ''}`;
  }

  function panels(s, p, m) {
    const ratings = m.ratings || {}, hidden = m.hidden || {};
    const keys = KEY_ATTRS[p.pos] || KEY_ATTRS.CM;
    const v = dyn(s, p), mo = morale(v);
    const c = contractOf(s, p);
    if (view.tab === 'attributes') {
      const groups = g.TLPlayerMind?.groups || {};
      return `<div class="sqd-attrs">${Object.entries(groups).map(([group, list]) => {
        if (group === 'Goalkeeping' && p.pos !== 'GK') return '';
        const items = list.split(' ').filter((k) => ratings[k] != null);
        if (!items.length) return '';
        return `<section class="sqd-attr-group"><small>${esc(group)}</small>${items.map((k) => {
          const v = Math.round(ratings[k]), band = v >= 14 ? 'high' : v >= 9 ? 'mid' : 'low';
          return `<div class="sqd-attr" data-band="${band}"><span>${esc(label(k))}</span><b>${v}</b><i><i style="width:${Math.round((v / 20) * 100)}%"></i></i></div>`;
        }).join('')}</section>`;
      }).join('')}</div>`;
    }
    if (view.tab === 'contract') {
      return `<dl class="sqd-facts">
        ${[['Weekly wage', c ? money(c.wage) : 'No agreed terms'], ['Contract expires', termOf(s, p)], ['Signing bonus', c && c.bonus ? money(c.bonus) : '·'],
          ['Agreed term', c && c.term ? `${c.term} days` : '·'], ['In arrears', c && c.arrears ? money(c.arrears) : 'Clear'],
          ['Status', c ? (c.arrears ? 'Payment due' : 'Paid up to date') : 'On trial terms']]
          .map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join('')}
      </dl>
      <div class="sqd-card-actions"><button type="button" class="sqd-btn" data-hc-open="contracts">Open contracts</button><button type="button" class="sqd-btn" data-hc-open="squadPlayer">Full player file</button></div>`;
    }
    if (view.tab === 'history') {
      const practice = (s.practices || []).filter((r) => (r.xi || []).includes(p.id)).length;
      const played = (s.practices || []).length;
      const growth = Object.entries(p.change || {}).filter(([, v2]) => Number(v2)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4);
      return `<dl class="sqd-facts">
        ${[['Practice XIs', `${practice} of ${played}`], ['Season at the club', String(p.age ? Math.max(1, 2027 - (2027 - (p.joinedAge || p.age))) : 1)],
          ['Attribute movement', growth.length ? growth.map(([k, n]) => `${label(k)} ${n > 0 ? '+' : ''}${n}`).join(' · ') : 'No movement recorded'],
          ['Squad number', p.num ? `#${p.num}` : 'Not filed']].map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join('')}
      </dl>
      <div class="sqd-card-actions"><button type="button" class="sqd-btn" data-hc-open="development">Open development</button><button type="button" class="sqd-btn" data-hc-open="squadPlayer">Full player file</button></div>`;
    }
    return `<dl class="sqd-facts">
      ${[['Personality', attitude(hidden)], ['Age', String(p.age)], ['Value', euro(p.value)],
        ['Wage', c ? money(c.wage) : 'No agreed terms'], ['Contract expires', termOf(s, p)]]
        .map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join('')}
    </dl>
    <p class="sqd-value-note">${esc(valueNote(p))}${p.marketReference ? ` · <a href="${esc(p.marketReference.url)}" target="_blank" rel="noopener noreferrer">Source</a>` : ''}</p>
    <div class="sqd-keys">
      <small>Key Attributes</small>
      ${keys.slice(0, 5).map((k) => `<div><span>${esc(label(k))}</span><b data-v="${Math.round(ratings[k] || 0)}">${Math.round(ratings[k] || 0)}</b></div>`).join('')}
    </div>
    <blockquote class="sqd-note"><b>Scout Note</b><p>${esc(scoutNote(p, ratings, keys))}</p></blockquote>`;
  }

  function card(s, p, captain) {
    if (!p) return '';
    const m = mind(p), v = dyn(s, p), mo = morale(v), c = contractOf(s, p);
    const tabs = [['overview', 'Overview'], ['attributes', 'Attributes'], ['contract', 'Contract'], ['history', 'History']];
    return `<aside class="sqd-card" aria-label="${esc(p.name)}">
      <header class="sqd-card-head">
        <div class="sqd-card-art" aria-hidden="true">${g.TLScoutCentre?.face ? g.TLScoutCentre.face(p) : ''}</div>
        <div class="sqd-card-name">
          <h2>${esc(p.name)}${captain && captain.id === p.id ? '<i class="sqd-cap" title="Captain">C</i>' : ''}</h2>
          <p>${esc(posName(p.pos))} (${esc(p.pos)})</p>
          <p class="sqd-card-meta"><i class="sqd-nation" aria-hidden="true"></i>${esc(p.nation)} · Age ${p.age} · ${esc(mo.label)}</p>
        </div>
        <div class="sqd-ovr-badge"><b>${ovr(p)}</b><small>OVR</small></div>
      </header>
      <nav class="sqd-card-tabs" aria-label="Player detail">
        ${tabs.map(([id, lab]) => `<button type="button" data-sqd-tab="${id}" aria-pressed="${view.tab === id}">${esc(lab)}</button>`).join('')}
      </nav>
      <div class="sqd-card-body">${panels(s, p, m)}</div>
    </aside>`;
  }

  /* ---------- the four facts under the roster ---------- */
  function teamPanel(list) {
    const ratings = list.map(ovr);
    const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '0.0';
    const age = list.length ? (list.reduce((n, p) => n + p.age, 0) / list.length).toFixed(1) : '0.0';
    return `<section class="sqd-panel">
      <h3>Team Overview</h3>
      <div class="sqd-fact"><span>${ico('star')}Average Rating</span><b data-tone="good">${avg}</b></div>
      <div class="sqd-fact"><span>${ico('users')}Average Age</span><b>${age}</b></div>
      <div class="sqd-fact"><span>${ico('team')}Squad Size</span><b>${list.length}</b></div>
      <div class="sqd-fact"><span>${ico('warn')}Injured / Unavailable</span><b>${list.filter((p) => { const v = dyn(null, p); return v.knock; }).length || 0}</b></div>
    </section>`;
  }

  function seasonPanel(s) {
    let rows = [];
    try { rows = g.TLMatchesDesk.ledger(s).played || []; } catch { rows = []; }
    let w = 0, d = 0, l = 0, gf = 0, ga = 0;
    for (const r of rows) {
      if (!r.score) continue;
      const mine = r.own === 0 ? r.score[0] : r.score[1], theirs = r.own === 0 ? r.score[1] : r.score[0];
      if (typeof mine !== 'number' || typeof theirs !== 'number') continue;
      gf += mine; ga += theirs;
      if (mine > theirs) w += 1; else if (mine === theirs) d += 1; else l += 1;
    }
    const diff = gf - ga;
    return `<section class="sqd-panel">
      <h3>Season Summary</h3>
      <div class="sqd-fact"><span>${ico('calendar')}Matches Played</span><b>${rows.length}</b></div>
      <div class="sqd-fact"><span><i class="sqd-wdl" data-k="w">W</i>Won</span><b data-tone="good">${w}</b></div>
      <div class="sqd-fact"><span><i class="sqd-wdl" data-k="d">D</i>Drawn</span><b>${d}</b></div>
      <div class="sqd-fact"><span><i class="sqd-wdl" data-k="l">L</i>Lost</span><b data-tone="bad">${l}</b></div>
      <div class="sqd-fact"><span>${ico('ball')}Goals For</span><b>${gf}</b></div>
      <div class="sqd-fact"><span>${ico('ball')}Goals Against</span><b>${ga}</b></div>
      <div class="sqd-fact"><span>${ico('pulse')}Goal Difference</span><b data-tone="${diff >= 0 ? 'good' : 'bad'}">${diff > 0 ? '+' : ''}${diff}</b></div>
    </section>`;
  }

  function nextPanel(s) {
    const club = s.club;
    let ahead = [];
    try { ahead = (g.TLMatchesDesk.ledger(s).ahead || []).slice(0, 3); } catch { ahead = []; }
    if (!ahead.length && s.friendly) ahead = [{ ...s.friendly, comp: 'Friendly' }];
    return `<section class="sqd-panel">
      <h3>Next 3 Matches</h3>
      ${ahead.length ? ahead.map((f) => {
        const home = f.host === club?.name;
        const opponent = home ? f.team : (f.host || 'Opponent');
        const when = new Date(W().iso(f.day) + 'T12:00:00Z');
        const date = Number.isNaN(when.getTime()) ? '' : when.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
        return `<button type="button" class="sqd-fixture" data-hc-open="fixtures">
          <span class="sqd-fixture-crest">${g.TLManagersOffice?.crest ? g.TLManagersOffice.crest(opponent) : ico('shield')}</span>
          <span class="sqd-fixture-text"><b>${esc(opponent)} (${home ? 'H' : 'A'})</b><small>${esc(f.comp || 'Premier Division')} · ${esc(date)}${f.kickoff ? ' · ' + esc(f.kickoff) : ''}</small></span>
          ${ico('chevron', 'sqd-i-turn')}
        </button>`;
      }).join('') : '<p class="sqd-muted">No fixtures in the diary yet.</p>'}
    </section>`;
  }

  /* ---------- the page ---------- */
  function render(s) {
    const list = roster(s);
    const filter = FILTERS.find(([id]) => id === view.filter)?.[2];
    const shown = filter ? list.filter((p) => filter.includes(p.pos)) : list;
    const captain = captainOf(list);
    if (!view.pick || !shown.some((p) => p.id === view.pick)) view.pick = shown[0]?.id || '';
    const picked = shown.find((p) => p.id === view.pick) || null;

    const art = U().art ? U().art('floodlights') : '';
    return `<section class="sqd" aria-label="Squad">
      <div class="sqd-scene" aria-hidden="true">${art}</div>
      <div class="sqd-in">
        ${head(s, list)}
        ${g.TLSquadDepth?.render(s,list)||''}
        ${list.length ? `<div class="sqd-main">
          <section class="sqd-list" aria-label="First team roster">${table(s, shown, captain)}</section>
          ${card(s, picked, captain)}
        </div>
        <div class="sqd-foot">${teamPanel(list)}${seasonPanel(s)}${nextPanel(s)}</div>`
          : `<div class="sqd-empty sqd-empty-wide"><b>The first shirt is still open.</b><p>Invite a player from scouting and the register will fill in here.</p>
             <button type="button" class="sqd-btn" data-hc-open="scouting">Open scouting</button></div>`}
      </div>
    </section>`;
  }

  const api = { render, set, reset, view };
  g.TLManagersSquad = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
