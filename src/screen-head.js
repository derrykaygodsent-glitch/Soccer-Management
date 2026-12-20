/* Every destination belongs to one of five hubs and declares one primary action. */
(function (g) {
  'use strict';

  /* 5 hubs · 35 destinations · every id in the old three-group rail is here exactly once. */
  const HUBS = [
    { id: 'today', label: 'Today', items: [
      ['home', 'Overview'], ['inbox', 'Inbox'], ['day', 'Calendar']] },
    { id: 'squad', label: 'Squad', items: [
      ['squad', 'First team'], ['tactics', 'Tactics'], ['training', 'Training'],
      ['dynamics', 'Squad dynamics'], ['medical', 'Medical'], ['development', 'Player development'],
      ['kitOffice', 'Registration & numbers'], ['contracts', 'Contracts'], ['staff', 'Staff']] },
    { id: 'club', label: 'Club', items: [
      ['fixtures', 'Matches'], ['league', 'Competitions'], ['vision', 'Boardroom'],
      ['club', 'Club profile'], ['transfers', 'Transfers'], ['bids', 'Transfer talks'], ['scouting', 'Scouting'],
      ['intelligence', 'Football intelligence'], ['clubPromises', 'Club promises'],
      ['faOffice', 'Governance'], ['create', 'Club founding']] },
    { id: 'world', label: 'World', items: [
      ['world', 'Overview'], ['district', 'Explore district'], ['neighbourhood', 'Community'],
      ['social', 'News & social'], ['pressroom', 'Press room'], ['atlas', 'Atlas']] },
    { id: 'life', label: 'Life', items: [
      ['life', 'Overview'], ['household', 'Household'], ['personal', 'Personal accounts'], ['profile', 'Manager profile'],
      ['legacy', 'Health & legacy']] },
    { id: 'career', label: 'Career', items: [
      ['career', 'Overview'], ['jobs', 'Job market'], ['succession', 'Career history']] },
    { id: 'relationships', label: 'Relationships', items: [
      ['relationships', 'Overview'], ['people', 'People & promises'], ['connections', 'Notebook']] },
    { id: 'finance', label: 'Finance', items: [['finance', 'Overview']] },
    { id: 'assets', label: 'Assets', items: [['assets', 'Overview']] },
    { id: 'settings', label: 'Settings', items: [['settings', 'Overview']] }
  ];

  /* The one dominant next decision on each screen.
     `do` runs a real command; `go` opens the screen where the decision is made.
     Phase 3 replaces the `go` entries with in-place commands as each screen is rebuilt. */
  const NEXT = {
    home: { do: 'continue', label: 'Continue' },
    inbox: { go: 'home', label: 'Open the desk' },
    day: { go: 'jobs', label: 'Find work for today' },
    jobs: { go: 'day', label: 'Open the calendar' },

    squad: { go: 'tactics', label: 'Set the line-up' },
    tactics: { go: 'fixtures', label: 'Open the next match' },
    training: { go: 'day', label: 'Open the calendar' },
    dynamics: { go: 'squad', label: 'Open the squad' },
    medical: { go: 'squad', label: 'Check the squad' },
    development: { go: 'training', label: 'Open training' },
    kitOffice: { go: 'squad', label: 'Check the squad' },
    contracts: { go: 'squad', label: 'Open the squad' },
    squadPlayer: { go: 'squad', label: 'Open the squad' },
    staff: { go: 'squad', label: 'Open the squad' },

    fixtures: { go: 'tactics', label: 'Pick the team' },
    league: { go: 'fixtures', label: 'Open matches' },
    vision: { go: 'club', label: 'Open the club profile' },
    finance: { go: 'personal', label: 'Personal accounts' },
    assets: { go: 'personal', label: 'Personal accounts' },
    settings: { go: 'profile', label: 'Manager profile' },
    club: { go: 'finance', label: 'Open the account' },
    transfers: { go: 'bids', label: 'Open transfer talks' },
    bids: { go: 'transfers', label: 'Open transfers' },
    scouting: { go: 'intelligence', label: 'Open scouting reports' },
    intelligence: { go: 'scouting', label: 'Open scouting' },
    clubPromises: { go: 'vision', label: 'Open the boardroom' },
    faOffice: { go: 'vision', label: 'Open the boardroom' },
    create: { go: 'club', label: 'Open the club profile' },
    succession: { go: 'legacy', label: 'Open legacy' },

    world: { go: 'atlas', label: 'Open the atlas' },
    life: { go: 'household', label: 'Open the household' },
    relationships: { go: 'people', label: 'Open people' },
    connections: { go: 'relationships', label: 'Open relationships' },
    career: { go: 'jobs', label: 'Open the job market' },
    district: { go: 'neighbourhood', label: 'Open the community' },
    neighbourhood: { go: 'people', label: 'Open people' },
    people: { go: 'social', label: 'Open news & social' },
    social: { go: 'neighbourhood', label: 'Open the community' },
    pressroom: { go: 'inbox', label: 'Return to the inbox' },
    atlas: { go: 'scouting', label: 'Open scouting' },

    household: { go: 'personal', label: 'Open personal accounts' },
    personal: { go: 'finance', label: 'Open the club account' },
    profile: { go: 'legacy', label: 'Open legacy' },
    legacy: { go: 'succession', label: 'Open career history' }
  };

  /* Deadlines and queues that are already known to the desk, named instead of counted. */
  const WHY = {
    create: 'Club entry deadline',
    home: 'Board interview',
    kitOffice: 'Registration deadline',
    bids: 'Transfer talks',
    neighbourhood: 'Community invitation'
  };

  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const titles = () => {
    const map = new Map();
    for (const hub of HUBS) for (const [id, label] of hub.items) map.set(id, label);
    return map;
  };
  const TITLES = titles();
  /* The rail calls the squad screen "First team"; the breadcrumb must agree with it. */
  const RAIL_LABEL = { squad: 'First team' };
  /* Screens reached from a row rather than the rail still sit inside a hub, so the breadcrumb
     names their hub instead of printing the raw page id. */
  const HUB_ALIAS = { squadPlayer: { hub: 'squad', label: 'Player profile' }, worldClub: { hub: 'world', label: 'Club dossier', go: 'atlas' }, worldManager: { hub: 'world', label: 'Manager dossier', go: 'atlas' } };
  const hubOf = page => HUBS.find(h => h.items.some(([id]) => id === page));

  /* The rail keeps the shape the desk renderer already knows: [groupLabel, [[id, label], …]] */
  function rail() {
    return HUBS.map(h => [h.label, h.items]);
  }

  function chips(page, ctx) {
    const out = [];
    const unread = Number(ctx && ctx.counts && ctx.counts.inbox) || 0;
    /* the Overview carries the same queue in its portal band, so it is not repeated here */
    if (unread && page !== 'inbox' && page !== 'home') out.push(chip('due', unread + ' unread', 'in Inbox'));
    const due = Number(ctx && ctx.actions && ctx.actions[page]) || 0;
    if (due) out.push(chip('risk', due + ' to review', WHY[page] || 'Action needed'));
    return out.join('');
  }
  const chip = (state, small, words) =>
    `<span class="tl-status" data-tl-status="${state}"><small>${esc(small)}</small>${esc(words)}</span>`;

  /* Sections along the top, each opening a panel. Every destination stays in the document, so
     search, badges and the contract walker can reach it without opening anything. */
  function topbar() {
    const hubs = HUBS.map(h => `<button type="button" class="tl-hub" data-hub="${h.id}" aria-expanded="false" aria-controls="tl-hub-${h.id}"><span>${h.label}</span><small class="desk-badge" hidden></small></button>`).join('');
    const panels = HUBS.map(h => `<div class="tl-hub-panel" id="tl-hub-${h.id}" data-hub-panel="${h.id}" hidden>${h.items.map(([id, label]) => `<button type="button" class="tl-hub-item" data-hc-open="${esc(id)}"><span>${esc(label)}</span><small class="desk-badge" hidden></small></button>`).join('')}</div>`).join('');
    return `<div class="tl-hubs">${hubs}</div><div class="tl-pins" data-tl-pins aria-label="Pinned screens"></div><div class="tl-hub-panels">${panels}</div>`;
  }

  /* The queue a manager lands on. Named reasons, one click each, nothing hidden. */
  const PORTAL_WHY = {
    create: 'Club entry deadline',
    home: 'Board interview',
    kitOffice: 'Registration deadline',
    bids: 'Transfer talks',
    neighbourhood: 'Community invitation'
  };
  const PORTAL_GO = { home: 'interviewDesk' };

  function portal(ctx) {
    const rows = [];
    const unread = Number(ctx && ctx.counts && ctx.counts.inbox) || 0;
    if (unread) rows.push({ state: 'next', small: unread + ' unread', words: 'Inbox', go: 'inbox' });
    for (const [key, value] of Object.entries((ctx && ctx.actions) || {})) {
      if (!value) continue;
      rows.push({ state: 'due', small: value + ' to review', words: PORTAL_WHY[key] || key, go: PORTAL_GO[key] || key });
    }
    if (!rows.length) return '';
    return `<section class="tl-portal" aria-label="Needs you"><h2 class="tl-portal-title">Needs you</h2><ul>${rows.slice(0, 4).map(row => `<li><button type="button" class="tl-portal-row" data-hc-open="${esc(row.go)}"><span class="tl-status" data-tl-status="${row.state}"><small>${esc(row.small)}</small>${esc(row.words)}</span><span class="tl-portal-go">Open</span></button></li>`).join('')}</ul></section>`;
  }

  /* One bar: where you are on the left, what needs doing and the one primary action on the right.
     The screen's own heading carries the title, so this line never repeats it. */
  function html(page, ctx, opts) {
    const alias = HUB_ALIAS[page];
    const hub = hubOf(page) || (alias && HUBS.find(h => h.id === alias.hub));
    const title = RAIL_LABEL[page] || (alias && alias.label) || TITLES.get(page) || String(page || '');
    const next = NEXT[page];
    const walkable = hub && (hub.items.length > 1 || (alias && alias.go));
    const crumbs = walkable
      ? `<span class="tl-crumb-link">${esc(hub.label)}</span><span class="tl-crumb-sep" aria-hidden="true"></span><h1 class="tl-crumb-here" aria-current="page">${esc(title)}</h1>`
      : `<h1 class="tl-crumb-here" aria-current="page">${esc(title)}</h1>`;
    const action = next && !(opts && opts.noPrimary)
      ? `<button type="button" class="tl-primary" data-tl-action="primary" ${next.do ? `data-tl-do="${esc(next.do)}"` : `data-hc-open="${esc(next.go)}"`}>${esc(next.label)}</button>`
      : '';
    return `<section class="tl-head" data-tl-page="${esc(page)}" aria-label="Screen header">
<nav class="tl-crumb" data-tl-breadcrumb aria-label="Breadcrumb">${crumbs}</nav>
<div class="tl-head-side"><button type="button" class="tl-pin-btn" data-tl-pin="${esc(page)}" title="Pin or unpin this screen" aria-label="Pin or unpin this screen">Pin</button>${action}</div>
</section>`;
  }

  /* A trail inside a screen names the world it sits in: World / Nation / Competition, where the
     head crumb names the hub. Each step that is not the current one carries the attributes of the
     control that opens it, so a trail is navigation, not decoration. */
  function trail(items) {
    const steps = (items || []).filter(it => it && it.label);
    if (!steps.length) return '';
    return `<nav class="tl-trail" aria-label="Trail">${steps.map((it, i) => {
      const sep = i ? '<span class="tl-crumb-sep" aria-hidden="true"></span>' : '';
      if (it.here) return `${sep}<span class="tl-trail-here" aria-current="page">${esc(it.label)}</span>`;
      return `${sep}<button type="button" class="tl-trail-link" ${it.attrs || ''}>${esc(it.label)}</button>`;
    }).join('')}</nav>`;
  }

  g.TLScreenHead = { HUBS, NEXT, rail, topbar, html, portal, hubOf, titles: () => new Map(TITLES), trail };
  if (typeof module !== 'undefined') module.exports = g.TLScreenHead;
})(typeof window === 'undefined' ? globalThis : window);
