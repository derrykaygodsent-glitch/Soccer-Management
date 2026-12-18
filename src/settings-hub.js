/* Settings — the device preferences, the simulation ledger and the career
   files. Every switch here does something: audio levels reach the stadium
   engine, motion and artwork are applied to the document, news topics mute
   real feed entries, and the account actions move real career files. */
(function (g) {
  'use strict';

  const U = () => g.TLClubUI || {};
  const W = () => g.TLManagerLife || {};
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const safe = (fn, fallback) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };
  const art = (name, alt = '') => (U().art ? U().art(name, alt) : '');
  const money = (n) => safe(() => W().money(Math.round(Number(n) || 0)), (g.TLCurrency||require('./currency')).format(Math.round(Number(n) || 0)));
  const prefs = () => safe(() => g.TLPrefs.all(), { master: 90, crowd: 75, motion: 'full', scenes: 'on' });
  const FILES = 'touchline.careers.v2';

  const TABS = [
    ['general', 'General'],
    ['sim', 'Game & Simulation'],
    ['display', 'Display & Graphics'],
    ['audio', 'Audio'],
    ['controls', 'Controls'],
    ['notifications', 'Notifications'],
    ['account', 'Account & Data']
  ];

  const PATHS = {
    gear: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M19.4 13.6a7.6 7.6 0 0 0 0-3.2l2-1.5-2-3.4-2.4 1a7.6 7.6 0 0 0-2.8-1.6L13.8 2h-3.6l-.4 2.9a7.6 7.6 0 0 0-2.8 1.6l-2.4-1-2 3.4 2 1.5a7.6 7.6 0 0 0 0 3.2l-2 1.5 2 3.4 2.4-1a7.6 7.6 0 0 0 2.8 1.6l.4 2.9h3.6l.4-2.9a7.6 7.6 0 0 0 2.8-1.6l2.4 1 2-3.4Z',
    monitor: 'M3.6 5.2h16.8v10.4H3.6ZM9 20.4h6M12 15.6v4.8',
    speaker: 'M4.4 9.8h3.2L12 6.2v11.6l-4.4-3.6H4.4ZM15.6 9.2a4.4 4.4 0 0 1 0 5.6M18 6.8a8 8 0 0 1 0 10.4',
    gamepad: 'M7.4 8.4h9.2a4 4 0 0 1 3.9 5.2l-.6 2.6a1.8 1.8 0 0 1-3 .8l-1.5-1.4H8.6l-1.5 1.4a1.8 1.8 0 0 1-3-.8l-.6-2.6a4 4 0 0 1 3.9-5.2M8.6 11.4v2.4M7.4 12.6h2.4M15.4 11.6h.02M17 13.4h.02',
    bell: 'M6.4 16.4V11a5.6 5.6 0 0 1 11.2 0v5.4l1.6 2H4.8ZM10 19.6a2.2 2.2 0 0 0 4 0',
    user: 'M12 11.6a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6M4.6 20.4v-1a5.6 5.6 0 0 1 5.6-5.6h3.6a5.6 5.6 0 0 1 5.6 5.6v1',
    star: 'm12 3.8 2.6 5.2 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8Z',
    save: 'M5 4.4h11.2L19.6 8v11.6H5ZM8.2 4.4v5.2h7V4.4M8.2 19.6v-5.2h7.6v5.2',
    download: 'M12 4.4v10.4M8 10.8l4 4 4-4M5 19.6h14',
    upload: 'M12 15.2V4.8M8 8.8l4-4 4 4M5 19.6h14',
    cloud: 'M7 18.4a4 4 0 0 1-.4-8 5.6 5.6 0 0 1 10.8-1.2A3.8 3.8 0 0 1 17.4 18.4ZM12 12.4v5.2M9.8 15l2.2-2.2 2.2 2.2',
    shield: 'M12 3.8 19.4 6v5.6c0 4.4-3 7.4-7.4 8.6-4.4-1.2-7.4-4.2-7.4-8.6V6Z',
    lock: 'M6.6 10.4h10.8v8H6.6ZM8.8 10.4V8a3.2 3.2 0 0 1 6.4 0v2.4',
    info: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 11v5.2M12 8.2v.02',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    chevron: 'M9.4 5.6 15.8 12l-6.4 6.4',
    sliders: 'M5 7.2h14M5 12h14M5 16.8h14M9 5.2v4M15.4 10v4M8 14.8v4',
    motion: 'M4.8 9.4h8.4l-1.8-1.8M19.2 14.6h-8.4l1.8 1.8M13.6 6.2l1.4-1.4M6.4 19.2l1.4-1.4',
    brush: 'M6.2 17.8c1-2.8 2-3.6 3.6-3.2M14.8 4.6l4.6 4.6-7.4 7.4-4.6-4.6ZM7.8 16.4a2.6 2.6 0 0 1-2.6 2.6c-.8 0-1.4-.4-1.8-1 1.4-.2 2-1 2.2-2.2Z',
    keyboard: 'M3.4 7.6h17.2v8.8H3.4ZM6.6 10.4h.02M9.8 10.4h.02M13 10.4h.02M16.2 10.4h.02M6.6 13.4h.02M9.8 13.4h.02M13 13.4h.02M16.2 13.4h.02M8.6 15.6h6.8',
    trash: 'M4.8 7.2h14.4M9.4 7.2V4.8h5.2v2.4M6.6 7.2l.9 12.4h9l.9-12.4M10.4 11v5.2M13.6 11v5.2',
    refresh: 'M19 12a7 7 0 1 1-2.2-5.1M19 4.8v4.4h-4.4',
    external: 'M13.4 4.6h6v6M19.4 4.6 11 13M17 15v4.4H4.6V7h4.4',
    search: 'M11 17.6a6.6 6.6 0 1 0 0-13.2 6.6 6.6 0 0 0 0 13.2M15.8 15.8 20 20',
    film: 'M3.8 5.4h16.4v13.2H3.8ZM8 5.4v13.2M16 5.4v13.2M3.8 9.6h4.2M15.8 9.6h4.4M3.8 14.4h4.2M15.8 14.4h4.4',
    trophy: 'M8.2 4.6h7.6v4.2a3.8 3.8 0 0 1-7.6 0ZM8.2 6.2H5.6v1.6a2.6 2.6 0 0 0 2.6 2.6M15.8 6.2h2.6v1.6a2.6 2.6 0 0 1-2.6 2.6M12 12.6v3.4M8.6 19.4h6.8l-.8-2.6H9.4Z',
    home: 'M4 10.8 12 4l8 6.8V19a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19ZM9.4 20.4v-6h5.2v6',
    heart: 'M12 19.6S4.4 15.4 4.4 9.9A4 4 0 0 1 12 7.8a4 4 0 0 1 7.6 2.1c0 5.5-7.6 9.7-7.6 9.7',
    chart: 'M4.6 19.4V4.6M4.6 19.4h15M8.2 16V11.4M12 16V7.6M15.8 16v-3.2',
    spark: 'M12 4.4l1.8 4.6 4.8 1.8-4.8 1.8L12 17.2l-1.8-4.6L5.4 10.8l4.8-1.8ZM18.4 15.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z'
  };
  const ico = (name, cls) => `<svg class="sth-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] || PATHS.info}"/></svg>`;

  const view = { tab: 'general', notice: '' };
  let current = null;
  const set = (patch) => Object.assign(view, patch || {});
  const reset = () => { view.tab = 'general'; view.notice = ''; };

  function read(s) {
    current = s;
    const p = prefs();
    const slots = safe(() => JSON.parse(g.localStorage.getItem(FILES) || '[]'), []);
    const removed = safe(() => g.TLCareerFiles.removed(g.localStorage), null);
    const news = safe(() => g.TLWorldService.prefs(s), { muted: [], hidden: [] });
    const topics = safe(() => g.TLWorldService.topics, []);
    const careers = (Array.isArray(slots) ? slots : []).map((c) => ({
      id: c.id,
      name: (c.profile && c.profile.name) || 'Manager',
      club: (c.club && c.club.name) || 'Unattached',
      day: Number(c.day) || 0,
      job: (c.profile && c.profile.job) || 'Manager',
      current: c.id === s.id
    }));
    const full = safe(() => !!g.document.fullscreenElement, false);
    const screen = {
      w: safe(() => g.innerWidth, 0),
      h: safe(() => g.innerHeight, 0),
      dpr: safe(() => Math.round((g.devicePixelRatio || 1) * 100) / 100, 1),
      full,
      fullAvailable: safe(() => !!g.document.fullscreenEnabled, false)
    };
    return {
      prefs: p, careers, removed: removed ? { id: removed.id, name: (removed.profile && removed.profile.name) || 'Manager', club: (removed.club && removed.club.name) || 'Unattached', day: Number(removed.day) || 0 } : null,
      topics, muted: Array.isArray(news.muted) ? news.muted : [], hidden: Array.isArray(news.hidden) ? news.hidden : [],
      soundMuted: safe(() => !!g.TLAudio.muted, false),
      screen, name: (s.profile && s.profile.name) || 'Manager', job: (s.profile && s.profile.job) || 'Manager',
      club: (s.club && s.club.name) || 'Unattached', day: Number(s.day) || 0,
      cash: Number(s.cash) || 0, fund: Number(s.fund) || 0
    };
  }

  /* ---------- pieces ---------- */
  const head = (title, icon, extra) => `<header class="sth-head"><h3>${ico(icon)}${esc(title)}</h3>${extra || ''}</header>`;
  const chip = (text, tone) => `<span class="sth-chip"${tone ? ` data-tone="${tone}"` : ''}>${esc(text)}</span>`;
  const sw = (on, pref, onValue, offValue, label) => `<button type="button" class="sth-switch" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(label)}" data-sth-pref="${pref}" data-sth-value="${on ? esc(offValue) : esc(onValue)}"><span aria-hidden="true"></span></button>`;
  const btn = (act, label, cls) => `<button type="button" class="sth-btn${cls ? ' ' + cls : ''}" data-sth-act="${act}">${esc(label)}</button>`;
  const line = (icon, label, control, note) => `<div class="sth-line">
    <span class="sth-line-ico">${ico(icon)}</span>
    <span class="sth-line-label">${esc(label)}${note ? `<small>${esc(note)}</small>` : ''}</span>
    <span class="sth-line-ctl">${control}</span>
  </div>`;
  const tabBtn = (id, label, extra) => `<button type="button" class="${extra || 'sth-btn is-quiet'}" data-sth-tab="${id}">${esc(label)}${ico('chevron')}</button>`;

  function slider(key, label, value, note) {
    return `<label class="sth-slider">
      <span class="sth-slider-top"><span>${esc(label)}</span><b data-sth-out="${key}">${value}%</b></span>
      <input type="range" min="0" max="100" step="5" value="${value}" style="--p:${value}%" data-sth-range="${key}" aria-label="${esc(label)}">
      ${note ? `<small>${esc(note)}</small>` : ''}
    </label>`;
  }

  /* ---------- General ---------- */
  function general(s, ctx) {
    const p = ctx.prefs;
    const simRows = [
      ['shield', 'Injuries & recovery', 'Simulated', 'Squad and medical report'],
      ['heart', 'Player morale & form', 'Daily', 'Dynamics and team talks'],
      ['chart', 'Transfers & other clubs', 'Daily', 'Transfer centre and news'],
      ['speaker', 'Media & supporters', 'Around fixtures', 'Inbox, press and social'],
      ['cloud', 'World and district', 'Daily', 'World, district and radio']
    ];
    const prefTopics = ['Football', 'Transfers', 'Rivalries', 'Community', 'Economy'].filter((t) => ctx.topics.includes(t));
    const silence = prefTopics.map((topic) => {
      const on = !ctx.muted.includes(topic);
      return `<div class="sth-topic">
        <span>${esc(topic)}</span>
        <button type="button" class="sth-switch" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(topic)} stories" data-news-topic="${esc(topic)}"><span aria-hidden="true"></span></button>
      </div>`;
    }).join('');
    const exp = [
      ['career', 'Career', 'football first', 'Jobs and boards', 'career', 'trophy'],
      ['life', 'Life & Legacy', 'the fuller life', 'Family and home', 'life', 'heart'],
      ['club', 'Club', 'week to week', 'Squad and ground', 'club', 'shield']
    ];
    return `<div class="sth-top">
      <article class="sth-card sth-hero">
        <div class="sth-hero-art" aria-hidden="true">${art('overlook')}</div>
        <div class="sth-hero-copy">
          <small>Settings <span>·</span> Touchline 26</small>
          <h2>Game<br>Settings</h2>
          <p>Personalise your Touchline 26 experience to match the way you want to play. Everything here is stored on this device.</p>
          <div class="sth-actions">${tabBtn('account', 'Career files')}${btn('fullscreen', ctx.screen.full ? 'Leave full screen' : 'Full screen', 'is-quiet')}</div>
        </div>
      </article>
      <article class="sth-card">
        ${head('Game Preferences', 'sliders', '<span class="sth-tag">This device</span>')}
        <div class="sth-lines">
          ${line('speaker', 'Audio levels', `<b>${p.master}%</b>`, 'Master and crowd')}
          ${line('motion', 'Reduce motion', sw(p.motion === 'reduced', 'motion', 'reduced', 'full', 'Reduce motion'), 'Stops animation and parallax')}
          ${line('brush', 'Background artwork', sw(p.scenes === 'on', 'scenes', 'on', 'off', 'Background artwork'), 'Scene photographs behind the desk')}
          ${line('monitor', 'Full screen', `<b>${ctx.screen.full ? 'On' : 'Off'}</b>${btn('fullscreen', ctx.screen.full ? 'Exit' : 'Enter')}`, 'Uses the whole display')}
        </div>
        <p class="sth-note">Preferences apply immediately and survive a new career. Matchday sound still has its own control on the touchline.</p>
      </article>
      <article class="sth-card">
        ${head('Simulation Options', 'shield')}
        <ul class="sth-sim">${simRows.map(([icon, label, status, note]) => `<li>
          <span class="sth-sim-ico">${ico(icon)}</span>
          <span class="sth-sim-label">${esc(label)}<small>${esc(note)}</small></span>
          ${chip(status, 'on')}
        </li>`).join('')}</ul>
        <p class="sth-note">One simulation model, always running. This build has no difficulty or injury switches; the world moves the same way for every manager.</p>
      </article>
    </div>
    <div class="sth-mid">
      <article class="sth-card sth-display">
        ${head('Display & Graphics', 'monitor', tabBtn('display', 'Open'))}
        <div class="sth-media" aria-hidden="true">${art('pitch')}<span>${ctx.screen.w} × ${ctx.screen.h}</span></div>
        <div class="sth-lines">
          ${line('monitor', 'Screen', `<b>${ctx.screen.w} × ${ctx.screen.h}</b>`)}
          ${line('spark', 'Pixel ratio', `<b>${ctx.screen.dpr.toFixed(2)}</b>`)}
          ${line('monitor', 'Display mode', `<b>${ctx.screen.full ? 'Full screen' : 'Windowed'}</b>${btn('fullscreen', ctx.screen.full ? 'Exit' : 'Enter')}`)}
          ${line('motion', 'Motion', `<b>${p.motion === 'reduced' ? 'Reduced' : 'Full'}</b>`)}
        </div>
      </article>
      <article class="sth-card sth-audio">
        ${head('Audio', 'speaker', tabBtn('audio', 'Open'))}
        <div class="sth-audio-body">
          <div class="sth-audio-art" aria-hidden="true">${art('supporters')}</div>
          <div class="sth-audio-sliders">
            ${slider('master', 'Master volume', p.master)}
            ${slider('crowd', 'Crowd atmosphere', p.crowd)}
          </div>
        </div>
        <div class="sth-actions">${btn('test-sound', 'Test sound', 'is-quiet')}${btn('mute', ctx.soundMuted ? 'Unmute' : 'Mute', 'is-quiet')}</div>
        <p class="sth-note">Procedural stadium sound. There is no music track in this build.</p>
      </article>
      <article class="sth-card sth-controls">
        ${head('Controls', 'gamepad', tabBtn('controls', 'Open'))}
        <div class="sth-keys">${[['Esc', 'Close'], ['Up / Down', 'Move'], ['Enter', 'Open'], ['Tab', 'Focus']].map(([key, action]) => `<div><kbd>${esc(key)}</kbd><span>${esc(action)}</span></div>`).join('')}</div>
        <div class="sth-actions">${btn('search', 'Search the world')}${btn('fullscreen', 'Full screen', 'is-quiet')}</div>
        <p class="sth-note">Pointer and touch work everywhere; the desk also answers to the keyboard.</p>
      </article>
    </div>
    <div class="sth-bottom">
      <article class="sth-card">
        ${head('Notifications', 'bell', tabBtn('notifications', 'Open'))}
        <div class="sth-topics">${silence}</div>
        <p class="sth-note">Muted topics stop appearing in World news. Mail in the inbox is never filtered.</p>
      </article>
      <article class="sth-card">
        ${head('Save & Load', 'save')}
        <div class="sth-lines">
          ${line('check', 'Auto-save', chip('On', 'good'), 'After every action')}
          ${line('save', 'Local careers', `<b>${ctx.careers.length}</b>`, 'In this browser')}
          ${line('cloud', 'Cloud locker', `<b>Optional</b>`, 'Needs a sign-in')}
        </div>
        <div class="sth-actions"><button type="button" class="sth-btn" data-cloud>Cloud locker</button>${btn('export', 'Export file', 'is-quiet')}</div>
      </article>
      <article class="sth-card">
        ${head('Account & Data', 'user', tabBtn('account', 'Open'))}
        <div class="sth-lines">
          ${line('user', ctx.name, `<b>${esc(ctx.job)}</b>`)}
          ${line('home', ctx.club, `<b>Day ${ctx.day}</b>`)}
          ${line('lock', 'Recovery slot', `<b>${ctx.removed ? '1 career' : 'Empty'}</b>`)}
        </div>
        <div class="sth-actions">${btn('export-all', 'Back up now', 'is-quiet')}${btn('reset', 'Reset data', 'is-danger')}</div>
      </article>
      <article class="sth-card">
        ${head('Experience', 'star')}
        <div class="sth-exp">${exp.map(([id, title, tag, note, page, icon]) => `<button type="button" class="sth-exp-card" data-life="go" data-v="${page}">
          <span class="sth-exp-ico">${ico(icon)}</span>
          <b>${esc(title)}</b>
          <small>${esc(tag)}</small>
          <em>${esc(note)}</em>
        </button>`).join('')}</div>
      </article>
    </div>`;
  }

  /* ---------- Simulation ---------- */
  function simRoom(s, ctx) {
    const ledger = [
      ['matchday', 'Matchday', 'Every fixture', 'Event-by-event engine, referee and highlights', 'film'],
      ['training', 'Training & development', 'Daily', 'Workload, sharpness and youth progress', 'trophy'],
      ['transfers', 'Transfer market', 'Every morning', 'Other clubs bid, negotiate and settle', 'chart'],
      ['morale', 'Morale & form', 'Daily', 'Dressing room, talks and results', 'heart'],
      ['finance', 'Finance & wages', 'Weekly and monthly', 'Wages, bills, gate receipts and budgets', 'save'],
      ['world', 'World & district', 'Daily', 'Radio, politics, community and weather', 'cloud']
    ];
    return `<div class="sth-room">
      <div class="sth-room-main">
        <article class="sth-card">
          ${head('Simulation ledger', 'shield')}
          <p class="sth-copy">Touchline 26 runs one model. These systems are simulated whether or not you open their screens, and nothing pauses when you close the desk.</p>
          <ul class="sth-ledger">${ledger.map(([id, label, cadence, note, icon]) => `<li>
            <span class="sth-sim-ico">${ico(icon)}</span>
            <span class="sth-sim-label">${esc(label)}<small>${esc(note)}</small></span>
            <span class="sth-ledger-cadence">${esc(cadence)}</span>
            ${chip('Always on', 'on')}
          </li>`).join('')}</ul>
          <p class="sth-note">The ledger is read-only. It describes what the engine does, not what it could do.</p>
        </article>
        <article class="sth-card">
          ${head('Matchday model', 'film')}
          <div class="sth-mid-grid">
            <div><h4>Event by event</h4><p>Every pass, shot and foul is simulated. Highlights are chosen on the touchline before kick-off.</p></div>
            <div><h4>One referee</h4><p>Cards, penalties and VAR reviews come from the same official model across every competition.</p></div>
            <div><h4>Consequences</h4><p>Injuries, suspensions and fitness carry into the next fixture and the morning after.</p></div>
          </div>
        </article>
      </div>
      <aside class="sth-room-side">
        <article class="sth-card">
          ${head('Not in this build', 'info')}
          <p class="sth-copy">No difficulty switch. No injury or transfer sliders. No custom match length. The world is the same for everyone, so a career means the same thing in every save.</p>
          <div class="sth-actions">${tabBtn('display', 'Display options')}</div>
        </article>
        <article class="sth-card">
          ${head('Where it surfaces', 'search')}
          <div class="sth-lines">
            ${line('home', 'Today', '<b>The desk</b>', 'Morning report and due decisions')}
            ${line('cloud', 'World', '<b>Radio and news</b>', 'Politics, food and city life')}
            ${line('chart', 'Finance', '<b>Ledger</b>', 'Every payment that moved')}
          </div>
          <div class="sth-actions">${tabBtn('general', 'Back to general')}</div>
        </article>
      </aside>
    </div>`;
  }

  /* ---------- Display ---------- */
  function displayRoom(s, ctx) {
    const p = ctx.prefs;
    return `<div class="sth-room">
      <div class="sth-room-main">
        <article class="sth-card">
          ${head('Display & Graphics', 'monitor')}
          <div class="sth-media is-tall" aria-hidden="true">${art('pitch')}<span>${ctx.screen.w} × ${ctx.screen.h} · ${ctx.screen.dpr.toFixed(2)}×</span></div>
          <div class="sth-lines">
            ${line('monitor', 'Screen resolution', `<b>${ctx.screen.w} × ${ctx.screen.h}</b>`, 'The browser window, not a fixed setting')}
            ${line('spark', 'Pixel ratio', `<b>${ctx.screen.dpr.toFixed(2)}</b>`, 'Sharpness of the display')}
            ${line('monitor', 'Display mode', `<b>${ctx.screen.full ? 'Full screen' : 'Windowed'}</b>${btn('fullscreen', ctx.screen.full ? 'Exit' : 'Enter')}`, ctx.screen.fullAvailable ? 'Full screen is available' : 'This browser blocks full screen')}
            ${line('motion', 'Reduce motion', sw(p.motion === 'reduced', 'motion', 'reduced', 'full', 'Reduce motion'), 'Stops transitions and animation')}
            ${line('brush', 'Background artwork', sw(p.scenes === 'on', 'scenes', 'on', 'off', 'Background artwork'), 'Scene photographs behind the desk')}
          </div>
        </article>
        <article class="sth-card">
          ${head('What changes what', 'info')}
          <div class="sth-mid-grid">
            <div><h4>Resolution</h4><p>The desk fills the window at every size. At 860px wide the hub cards stack into one column.</p></div>
            <div><h4>Motion</h4><p>Reduced motion removes transitions on this device. It does not change the match simulation.</p></div>
            <div><h4>Artwork</h4><p>Turning artwork off leaves a plain dark desk with the same information and contrast.</p></div>
          </div>
        </article>
      </div>
      <aside class="sth-room-side">
        <article class="sth-card">
          ${head('Screen facts', 'search')}
          <div class="sth-lines">
            ${line('monitor', 'Viewport', `<b>${ctx.screen.w}px</b>`)}
            ${line('spark', 'Device pixel ratio', `<b>${ctx.screen.dpr.toFixed(2)}</b>`)}
            ${line('gamepad', 'Input', `<b>${safe(() => (g.matchMedia('(pointer: coarse)').matches ? 'Touch' : 'Pointer'), 'Pointer')}</b>`)}
          </div>
        </article>
        <article class="sth-card">
          ${head('Reset to defaults', 'refresh')}
          <p class="sth-copy">Motion and artwork return to full on a fresh device. Reset everything in Account &amp; Data.</p>
          <div class="sth-actions">${tabBtn('account', 'Account & data')}</div>
        </article>
      </aside>
    </div>`;
  }

  /* ---------- Audio ---------- */
  function audioRoom(s, ctx) {
    const p = ctx.prefs;
    return `<div class="sth-room">
      <div class="sth-room-main">
        <article class="sth-card">
          ${head('Audio', 'speaker')}
          <div class="sth-audio-hero" aria-hidden="true">${art('supporters')}</div>
          <div class="sth-audio-sliders is-wide">
            ${slider('master', 'Master volume', p.master, 'Everything the stadium engine plays')}
            ${slider('crowd', 'Crowd atmosphere', p.crowd, 'The crowd bed under whistles and goals')}
          </div>
          <div class="sth-actions">${btn('test-sound', 'Test the whistle')}${btn('mute', ctx.soundMuted ? 'Unmute' : 'Mute now', 'is-quiet')}</div>
          <p class="sth-note">Sound is generated live in the browser, never streamed. It starts after your first click, as browsers require.</p>
        </article>
        <article class="sth-card">
          ${head('What you hear', 'film')}
          <div class="sth-mid-grid">
            <div><h4>Crowd</h4><p>Brown noise through a low-pass filter, with a slow swell and a lift on danger.</p></div>
            <div><h4>Whistle</h4><p>Kick-off, half time, full time and fouls are synthesised with a short tremolo.</p></div>
            <div><h4>No music</h4><p>This build has no soundtrack or menu music. The matchday page has its own mute button.</p></div>
          </div>
        </article>
      </div>
      <aside class="sth-room-side">
        <article class="sth-card">
          ${head('Levels', 'sliders')}
          <div class="sth-lines">
            ${line('speaker', 'Master', `<b>${p.master}%</b>`)}
            ${line('cloud', 'Crowd', `<b>${p.crowd}%</b>`)}
            ${line('film', 'Music', '<b>None</b>')}
          </div>
          <p class="sth-note">Levels apply the next time the engine starts. Muting on the touchline does not change these values.</p>
        </article>
        <article class="sth-card">
          ${head('A quiet desk', 'info')}
          <p class="sth-copy">Set master to zero for a silent desk. The crowd slider alone only removes the ambience, not the whistle.</p>
          <div class="sth-actions">${tabBtn('general', 'Back to general')}</div>
        </article>
      </aside>
    </div>`;
  }

  /* ---------- Controls ---------- */
  function controlsRoom(s, ctx) {
    const shortcuts = [
      ['Escape', 'Close a menu, dialog or search', 'Works on every screen'],
      ['Arrow up / down', 'Move through search results and the navigation palette', 'Focus must be inside the list'],
      ['Enter', 'Open the focused result or confirm the focused control', 'Same as a click'],
      ['Space', 'Activate a focused control or pick an atlas country', 'Standard browser behaviour'],
      ['Tab / Shift+Tab', 'Move focus forward or back', 'Every control is reachable'],
    ];
    return `<div class="sth-room">
      <div class="sth-room-main">
        <article class="sth-card">
          ${head('Keyboard & Mouse', 'keyboard')}
          <div class="sth-shortcuts">${shortcuts.map(([key, what, note]) => `<div class="sth-shortcut">
            <kbd>${esc(key)}</kbd>
            <span><b>${esc(what)}</b><small>${esc(note)}</small></span>
          </div>`).join('')}</div>
          <p class="sth-note">The desk does not rebind keys. These are the bindings the whole game shares.</p>
        </article>
        <article class="sth-card">
          ${head('Pointer and touch', 'gamepad')}
          <div class="sth-mid-grid">
            <div><h4>Click</h4><p>Every card, tab and toggle is a real button with a visible focus ring.</p></div>
            <div><h4>Scroll</h4><p>Long rooms scroll inside the desk frame; the top bar and rail stay put.</p></div>
            <div><h4>Touch</h4><p>At 860px the layout stacks, tabs scroll sideways and targets stay at least 44px tall.</p></div>
          </div>
          <div class="sth-actions">${btn('search', 'Try the search')}${btn('fullscreen', 'Full screen', 'is-quiet')}</div>
        </article>
      </div>
      <aside class="sth-room-side">
        <article class="sth-card">
          ${head('Quick actions', 'spark')}
          <div class="sth-lines">
            ${line('search', 'Search', btn('search', 'Open'))}
            ${line('monitor', 'Full screen', btn('fullscreen', ctx.screen.full ? 'Exit' : 'Enter'))}
            ${line('gear', 'Settings', `<b>This page</b>`)}
          </div>
        </article>
        <article class="sth-card">
          ${head('A note on the shell', 'info')}
          <p class="sth-copy">The rail, top bar and news ticker are fixed parts of the desk. There is no controller mapping or touch layout editor in this build.</p>
        </article>
      </aside>
    </div>`;
  }

  /* ---------- Notifications ---------- */
  function notificationsRoom(s, ctx) {
    return `<div class="sth-room">
      <div class="sth-room-main">
        <article class="sth-card">
          ${head('World news topics', 'bell')}
          <p class="sth-copy">Muted topics disappear from the radio feed in World. The stories are still simulated; you simply stop being shown them.</p>
          <div class="sth-topic-grid">${ctx.topics.map((topic) => {
            const on = !ctx.muted.includes(topic);
            return `<div class="sth-topic is-card">
              <span class="sth-topic-name">${esc(topic)}<small>${on ? 'Shown in the feed' : 'Muted on this career'}</small></span>
              <button type="button" class="sth-switch" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(topic)} stories" data-news-topic="${esc(topic)}"><span aria-hidden="true"></span></button>
            </div>`;
          }).join('')}</div>
          <p class="sth-note">Topic choices belong to this career, not to the device. A new manager starts with everything on.</p>
        </article>
        <article class="sth-card">
          ${head('Hidden stories', 'film')}
          ${ctx.hidden.length ? `<ul class="sth-hidden">${ctx.hidden.map((story) => `<li>
            <span>${esc(story.label || story.title || 'Story')}</span>
            <button type="button" class="sth-btn is-quiet" data-show-story="${esc(story.id)}" data-story-label="${esc(story.label || story.title || '')}">Show again</button>
          </li>`).join('')}</ul>` : `<p class="sth-none">No story has been hidden. Use Hide on a story in World news to keep it out of the feed.</p>`}
          <div class="sth-actions">${btn('go-social', 'Open world news')}</div>
        </article>
      </div>
      <aside class="sth-room-side">
        <article class="sth-card">
          ${head('What cannot be switched off', 'info')}
          <p class="sth-copy">Club mail, board decisions and contract notices always arrive in the inbox. They are decisions, not a feed, so there is no filter for them.</p>
        </article>
        <article class="sth-card">
          ${head('Feed now', 'spark')}
          <div class="sth-lines">
            ${line('bell', 'Topics muted', `<b>${ctx.muted.length} of ${ctx.topics.length}</b>`)}
            ${line('film', 'Stories hidden', `<b>${ctx.hidden.length}</b>`)}
          </div>
          <div class="sth-actions">${tabBtn('general', 'Back to general')}</div>
        </article>
      </aside>
    </div>`;
  }

  /* ---------- Account ---------- */
  function accountRoom(s, ctx) {
    return `<div class="sth-room">
      <div class="sth-room-main">
        <article class="sth-card">
          ${head('Career files on this device', 'save')}
          <p class="sth-copy">Every career is stored in this browser. Cloud saves are optional and never replace the local file unless you ask.</p>
          <ul class="sth-careers">${ctx.careers.length ? ctx.careers.map((c) => `<li>
            <span class="sth-sim-ico">${ico('user')}</span>
            <span class="sth-sim-label">${esc(c.name)}<small>${esc(c.club)} · day ${c.day}</small></span>
            ${c.current ? chip('Playing', 'good') : ''}
            <button type="button" class="sth-btn is-danger is-small" data-sth-act="remove" data-sth-id="${esc(c.id)}">Delete</button>
          </li>`).join('') : '<li class="sth-none">No career file is stored here.</li>'}</ul>
          <div class="sth-actions">${btn('export-all', 'Back up all files')}${btn('main-menu', 'Main menu', 'is-quiet')}</div>
        </article>
        <article class="sth-card">
          ${head('Save & load', 'download')}
          <div class="sth-lines">
            ${line('download', 'Export', btn('export', 'This career'), 'A JSON file you can keep')}
            ${line('upload', 'Import', '<label class="sth-file"><span>Choose file</span><input type="file" accept="application/json,.json" data-sth-import></label>', 'Merges careers by id')}
            ${line('refresh', 'Recovery slot', ctx.removed ? `${esc(ctx.removed.name)} ${btn('restore', 'Restore')}` : '<b>Empty</b>', 'One deleted career can come back')}
          </div>
          <p class="sth-note">Importing replaces a career only when the file has the same id. Nothing is uploaded.</p>
        </article>
        <article class="sth-card">
          ${head('Cloud and account', 'cloud')}
          <div class="sth-lines">
            ${line('cloud', 'Cloud locker', '<button type="button" class="sth-btn" data-cloud>Open</button>', 'Sign in to upload or continue elsewhere')}
            ${line('user', 'Manager', `<b>${esc(ctx.name)}</b>`, `${esc(ctx.job)} · ${esc(ctx.club)}`)}
            ${line('lock', 'Local data', `<b>${ctx.careers.length} ${ctx.careers.length === 1 ? 'career' : 'careers'}</b>`, 'Preferences are separate')}
          </div>
          <div class="sth-actions">${btn('main-menu', 'Return to main menu', 'is-quiet')}</div>
        </article>
      </div>
      <aside class="sth-room-side">
        <article class="sth-card is-danger-card">
          ${head('Reset game data', 'trash')}
          <p class="sth-copy">Removes every career in this browser, the recovery slot and the device preferences. Cloud saves are untouched. This cannot be undone.</p>
          <div class="sth-actions">${btn('reset', 'Reset this device', 'is-danger')}${btn('export-all', 'Back up first', 'is-quiet')}</div>
        </article>
        <article class="sth-card">
          ${head('Current career', 'chart')}
          <div class="sth-lines">
            ${line('home', 'Club', `<b>${esc(ctx.club)}</b>`)}
            ${line('save', 'Day', `<b>${ctx.day}</b>`)}
            ${line('speaker', 'Wallet', `<b>${money(ctx.cash)}</b>`, 'Personal cash')}
            ${line('shield', 'Treasury', `<b>${money(ctx.fund)}</b>`, 'Club funds')}
          </div>
        </article>
      </aside>
    </div>`;
  }

  function render(s) {
    const ctx = read(s);
    const body = view.tab === 'sim' ? simRoom(s, ctx)
      : view.tab === 'display' ? displayRoom(s, ctx)
        : view.tab === 'audio' ? audioRoom(s, ctx)
          : view.tab === 'controls' ? controlsRoom(s, ctx)
            : view.tab === 'notifications' ? notificationsRoom(s, ctx)
              : view.tab === 'account' ? accountRoom(s, ctx)
                : general(s, ctx);
    const tabs = TABS.map(([id, label]) => `<button type="button" data-sth-tab="${id}" aria-pressed="${view.tab === id}" aria-current="${view.tab === id ? 'page' : 'false'}">${esc(label)}</button>`).join('');
    const chips = [
      `${ico('speaker')}${ctx.prefs.master}% audio`,
      `${ico('save')}${ctx.careers.length} ${ctx.careers.length === 1 ? 'career' : 'careers'}`,
      `${ico('monitor')}${ctx.screen.full ? 'Full screen' : `${ctx.screen.w} px`}`
    ].join('');
    return `<section class="sth" aria-label="Settings">
      <div class="sth-scene" aria-hidden="true">${art('hero')}</div>
      <div class="sth-in">
        <header class="sth-page-head">
          <div class="sth-title"><h1>Settings</h1><p>Game Preferences · Save &amp; Load · Experience · Display · Audio · Controls</p></div>
          <div class="sth-chips">${chips}</div>
          <nav class="sth-tabs" aria-label="Settings sections">${tabs}</nav>
        </header>
        ${view.notice ? `<p class="sth-status" role="status">${esc(view.notice)}</p>` : ''}
        ${body}
      </div>
    </section>`;
  }

  /* ---------- actions ---------- */
  function download(name, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const a = g.document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.rel = 'noopener';
    g.document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const stamp = () => new Date().toISOString().slice(0, 10);

  function exportCareer(s) {
    download(`touchline-${(s.profile.name || 'manager').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${stamp()}.json`, JSON.stringify({ format: 2, kind: 'touchline-manager', exported: new Date().toISOString(), career: s }, null, 2));
  }
  function exportAll() {
    const slots = safe(() => JSON.parse(g.localStorage.getItem(FILES) || '[]'), []);
    download(`touchline-careers-${stamp()}.json`, JSON.stringify({ format: 2, kind: 'touchline-careers', exported: new Date().toISOString(), careers: slots }, null, 2));
  }
  function importCareers(text) {
    const data = JSON.parse(text);
    const raw = Array.isArray(data) ? data
      : data && data.kind === 'touchline-careers' ? data.careers
        : data && data.kind === 'touchline-manager' ? [data.career]
          : data && data.career ? [data.career]
            : data && data.id ? [data] : [];
    const list = (Array.isArray(raw) ? raw : []).filter((c) => c && typeof c === 'object' && typeof c.id === 'string' && c.profile && typeof c.day === 'number');
    if (!list.length) throw Error('That file does not contain a Touchline 26 career.');
    const slots = safe(() => JSON.parse(g.localStorage.getItem(FILES) || '[]'), []);
    const byId = new Map((Array.isArray(slots) ? slots : []).map((c) => [c.id, c]));
    for (const career of list) byId.set(career.id, career);
    g.localStorage.setItem(FILES, JSON.stringify([...byId.values()]));
    return list.length;
  }

  async function confirmAction(message, title, accept) {
    if (g.TLCareerFiles && g.TLCareerFiles.confirm) return g.TLCareerFiles.confirm(message, title, accept);
    return g.confirm(message);
  }

  function bind(root, change, draw) {
    root.addEventListener('click', async (ev) => {
      const tab = ev.target.closest && ev.target.closest('[data-sth-tab]');
      if (tab) { view.tab = tab.dataset.sthTab; view.notice = ''; draw(); return; }

      const pref = ev.target.closest && ev.target.closest('[data-sth-pref]');
      if (pref) {
        const key = pref.dataset.sthPref;
        const value = pref.dataset.sthValue;
        safe(() => g.TLPrefs.set(key, key === 'master' || key === 'crowd' ? Number(value) : value));
        draw();
        return;
      }

      const act = ev.target.closest && ev.target.closest('[data-sth-act]');
      if (!act) return;
      const action = act.dataset.sthAct;

      if (action === 'fullscreen') {
        try {
          if (g.document.fullscreenElement) await g.document.exitFullscreen();
          else if (g.document.fullscreenEnabled) await g.document.documentElement.requestFullscreen();
        } catch { view.notice = 'This browser did not allow full screen.'; }
        setTimeout(draw, 120);
        return;
      }
      if (action === 'test-sound') {
        safe(() => { g.TLAudio.init(); g.TLAudio.resume(); g.TLAudio.whistle(false); });
        view.notice = 'Whistle played at the current levels.';
        draw();
        return;
      }
      if (action === 'mute') {
        const wasMuted = safe(() => !!g.TLAudio.muted, false);
        safe(() => { g.TLAudio.init(); g.TLAudio.setMuted(!wasMuted); });
        view.notice = wasMuted ? 'Stadium sound is back on.' : 'Stadium sound muted. The matchday speaker turns it back on too.';
        draw();
        return;
      }
      if (action === 'search') {
        const blob = g.document.querySelector('.hc-global-search');
        const button = blob && blob.querySelector('button');
        if (button) button.click();
        else safe(() => g.document.getElementById('globalEntitySearch').focus());
        return;
      }
      if (action === 'export') { if (current) { exportCareer(current); view.notice = 'Career file exported as JSON.'; draw(); } return; }
      if (action === 'export-all') { exportAll(); view.notice = 'Career files exported as JSON.'; draw(); return; }
      if (action === 'main-menu') { const b = g.document.getElementById('newManager'); if (b) b.click(); else g.location.reload(); return; }
      if (action === 'go-social') { const b = g.document.querySelector('[data-life="go"][data-v="social"]'); if (b) b.click(); return; }
      if (action === 'reset') {
        if (!await confirmAction('Delete every local career, the recovery slot and the device preferences? Cloud saves stay. This cannot be undone.', 'Reset game data', 'Delete everything')) return;
        safe(() => { g.localStorage.removeItem(FILES); g.localStorage.removeItem('touchline.careers.removed.v1'); g.localStorage.removeItem('touchline.recent.v2'); g.localStorage.removeItem('touchline.prefs.v1'); });
        g.location.reload(); return;
      }
      if (action === 'remove') {
        const id = act.dataset.sthId;
        if (!await confirmAction('Delete this career from this browser? Cloud saves stay. It is kept in the recovery slot until another career is deleted.', 'Delete career', 'Delete')) return;
        try { g.TLCareerFiles.remove(g.localStorage, id); g.location.reload(); } catch (err) { view.notice = err.message; draw(); }
        return;
      }
      if (action === 'restore') {
        if (!ctxRemoved()) return;
        const removed = safe(() => g.TLCareerFiles.removed(g.localStorage), null);
        if (!await confirmAction(`Restore ${(removed && removed.profile && removed.profile.name) || 'the deleted career'} to this device?`, 'Restore career', 'Restore')) return;
        try { g.TLCareerFiles.restore(g.localStorage, removed.id); g.location.reload(); } catch (err) { view.notice = err.message; draw(); }
        return;
      }
    });

    function ctxRemoved() { return !!safe(() => g.TLCareerFiles.removed(g.localStorage), null); }

    root.addEventListener('input', (ev) => {
      const range = ev.target.closest && ev.target.closest('[data-sth-range]');
      if (!range) return;
      const key = range.dataset.sthRange;
      const value = Math.max(0, Math.min(100, Number(range.value) || 0));
      safe(() => g.TLPrefs.set(key, value));
      range.style.setProperty('--p', value + '%');
      const out = root.querySelector(`[data-sth-out="${key}"]`);
      if (out) out.textContent = value + '%';
    });

    root.addEventListener('change', async (ev) => {
      if (!ev.target.matches || !ev.target.matches('[data-sth-import]')) return;
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const count = importCareers(text);
        view.notice = `Imported ${count} ${count === 1 ? 'career' : 'careers'}. It is in the career list now.`;
        draw();
      } catch (err) {
        view.notice = 'Import failed: ' + err.message;
        draw();
      }
    });
  }

  g.TLSettingsHub = { render, bind, set, reset, view, read };
})(window);
