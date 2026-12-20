/* The Manager's Office — the page a manager lands on after the journey.
   One scene: a lit office at dusk, a rail of rooms, the next fixture, what needs doing
   today, the money, and the news wire. Everything is drawn from the live career. */
(function (g) {
  'use strict';

  const U = () => g.TLClubUI || {};
  const W = () => g.TLManagerLife;
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  /* ---------- drawn marks: no emoji, one stroke weight ---------- */
  const PATHS = {
    home: 'M3.6 10.4 12 3.6l8.4 6.8V19a1.6 1.6 0 0 1-1.6 1.6h-4v-6H9.2v6h-4A1.6 1.6 0 0 1 3.6 19Z',
    users: 'M9.4 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M2.8 19.6v-1.2a4.6 4.6 0 0 1 4.6-4.6h4a4.6 4.6 0 0 1 4.6 4.6v1.2M16.4 5.2a3.2 3.2 0 0 1 0 6.2M17.6 13.9a4.6 4.6 0 0 1 3.6 4.5v1.2',
    team: 'M8.2 10.6a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2.6 19.8v-1.4a4.4 4.4 0 0 1 4.4-4.4h2.4a4.4 4.4 0 0 1 4.4 4.4v1.4M16 4.8a3 3 0 0 1 0 5.8M17 14.2a4.4 4.4 0 0 1 4.4 4.4v1.2',
    shield: 'M12 3.2 19.6 6v5.6c0 4.7-3.2 7.7-7.6 8.9-4.4-1.2-7.6-4.2-7.6-8.9V6Z',
    globe: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M3.8 12h16.4M12 3.6c2.2 2.3 3.4 5.2 3.4 8.4s-1.2 6.1-3.4 8.4c-2.2-2.3-3.4-5.2-3.4-8.4S8.8 6 12 3.6',
    heart: 'M12 20s-7.6-4.6-7.6-9.6A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7.6 3.2C19.6 15.4 12 20 12 20Z',
    case: 'M4 8.4h16v10a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 18.4ZM9 8.4V6.6A1.8 1.8 0 0 1 10.8 4.8h2.4A1.8 1.8 0 0 1 15 6.6v1.8M4 13.2h16',
    card: 'M3.6 7.6h16.8v9.6a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8ZM3.6 11h16.8M7 15h3.4',
    money: 'M3.8 7.4h13.4a2 2 0 0 1 2 2v7.2a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2ZM6.6 7.4V5.8a1.6 1.6 0 0 1 2-1.6l9 2M10.5 13.1h.02',
    gear: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M19.2 12a7.2 7.2 0 0 0-.12-1.3l1.8-1.4-1.7-3-2.2.8a7.2 7.2 0 0 0-2.2-1.3L14.4 3.4h-3.4L10.6 6a7.2 7.2 0 0 0-2.2 1.3l-2.2-.8-1.7 3 1.8 1.4a7.2 7.2 0 0 0 0 2.6l-1.8 1.4 1.7 3 2.2-.8a7.2 7.2 0 0 0 2.2 1.3l.4 2.6h3.4l.4-2.6a7.2 7.2 0 0 0 2.2-1.3l2.2.8 1.7-3-1.8-1.4c.08-.42.12-.86.12-1.3',
    search: 'M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6M15.8 15.8 20.4 20.4',
    mail: 'M3.6 7.2h16.8v9.6a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8ZM3.8 7.6 12 13.4l8.2-5.8',
    bell: 'M6.4 16.8V11a5.6 5.6 0 0 1 11.2 0v5.8l1.6 2H4.8ZM10 20.4a2.2 2.2 0 0 0 4 0',
    chevron: 'M9.4 5.6 15.8 12l-6.4 6.4',
    back: 'M14.6 5.6 8.2 12l6.4 6.4',
    calendar: 'M4.2 6.6h15.6v12.2a1.8 1.8 0 0 1-1.8 1.8H6a1.8 1.8 0 0 1-1.8-1.8ZM4.2 10.4h15.6M8.2 4.2v3.4M15.8 4.2v3.4',
    clock: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 7.2V12l3.2 2',
    stadium: 'M3.6 9.2c0-1.7 3.8-3 8.4-3s8.4 1.3 8.4 3v6.4c0 1.7-3.8 3-8.4 3s-8.4-1.3-8.4-3ZM3.6 9.2v2.4c0 1.7 3.8 3 8.4 3s8.4-1.3 8.4-3V9.2M8 19.6v-2.4M16 19.6v-2.4',
    trophy: 'M8.2 4.2h7.6v4.6a3.8 3.8 0 0 1-7.6 0ZM8.2 5.6H5.4v1.6a3.4 3.4 0 0 0 2.8 3.3M15.8 5.6h2.8v1.6a3.4 3.4 0 0 1-2.8 3.3M12 12.6v3.6M8.4 20h7.2M9.6 16.2h4.8l.6 3.8H9Z',
    plan: 'M6.2 4.6h11.6a1.4 1.4 0 0 1 1.4 1.4v13a1.4 1.4 0 0 1-1.4 1.4H6.2a1.4 1.4 0 0 1-1.4-1.4V6a1.4 1.4 0 0 1 1.4-1.4M9 4.6V3h6v1.6M8.4 10.2h7.2M8.4 13.8h7.2M8.4 17.4h4.2',
    up: 'M12 19V6M6.4 11.4 12 5.6l5.6 5.8',
    warn: 'M12 4.4 21 19.6H3ZM12 9.6v4.2M12 16.6h.02',
    news: 'M4 5.6h12.4v13.2a1.6 1.6 0 0 0 1.6 1.6H5.6A1.6 1.6 0 0 1 4 18.8ZM16.4 9.4h2a1.6 1.6 0 0 1 1.6 1.6v6.6a1.6 1.6 0 0 1-1.6 1.6M6.8 9h6.6M6.8 12.2h6.6M6.8 15.4h4.2',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    ball: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 8l3.2 2.3-1.2 3.8h-4L8.8 10.3ZM12 3.8v4.2M5.2 9.4l3.6.9M18.8 9.4l-3.6.9M7.4 18.6l2.4-3.2M16.6 18.6l-2.4-3.2',
    pin: 'M12 20.6s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10ZM12 13.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2',
    weather: 'M12 4.6v2M6.8 6.8l1.4 1.4M17.2 6.8l-1.4 1.4M7.8 17.4h8.6a3.4 3.4 0 0 0 .2-6.8 4.8 4.8 0 0 0-9.2 1.2 2.9 2.9 0 0 0 .4 5.6Z',
    plus: 'M12 5.6v12.8M5.6 12h12.8',
    lock: 'M5.5 10.5h13v9h-13zM8 10.5V7a4 4 0 0 1 8 0v3.5M12 14v2',
    unlock: 'M5.5 10.5h13v9h-13zM8 10.5V7a4 4 0 0 1 7.5-2M12 14v2',
    close: 'M6.4 6.4 17.6 17.6M17.6 6.4 6.4 17.6'
  };
  function ico(name, cls) {
    const p = PATHS[name] || PATHS.ball;
    return `<svg class="mof-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${p}"/></svg>`;
  }

  /* ---------- small facts ---------- */
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const FULLWD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function isoOf(d) {
    try { return W().iso(d); } catch { return '2026-10-12'; }
  }
  function dateOf(d) {
    const dt = new Date(isoOf(d) + 'T12:00:00Z');
    return Number.isNaN(dt.getTime()) ? new Date('2026-10-12T12:00:00Z') : dt;
  }
  function stamp(d) {
    const dt = dateOf(d);
    return `${WD[dt.getUTCDay()]}, ${dt.getUTCDate()} ${MO[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
  }
  function longDay(d) { return FULLWD[dateOf(d).getUTCDay()]; }
  function weekOf(s) { return Math.floor((Number(s.day) || 0) / 7) + 1; }
  function seasonOf(s) { return 1 + Math.floor((Number(s.day) || 0) / 364); }
  function hourOf(s) {
    try { return Number(g.TLDistrictLife.state(s).hour) || 9; } catch { return 9; }
  }
  function clockText(s) { return String(hourOf(s)).padStart(2, '0') + ':00'; }
  function greet(s) {
    const h = hourOf(s);
    return h < 12 ? 'Good Morning' : h < 18 ? 'Good Afternoon' : 'Good Evening';
  }
  function temperature(s) {
    const h = hourOf(s), base = h < 7 ? 21 : h < 10 ? 24 : h < 13 ? 28 : h < 16 ? 31 : h < 19 ? 29 : h < 22 ? 26 : 23;
    const wobble = (String(s.id || '').length + (Number(s.day) || 0)) % 3;
    return base + wobble - 1;
  }
  /* 12-hour clock from a "15:00" kickoff. */
  function kickoff(v) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || ''));
    if (!m) return '3:00 PM';
    let h = Number(m[1]);
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m[2]} ${suffix}`;
  }
  const money = (n) => {
    let text = (g.TLCurrency||require('./currency')).format(0);
    try { text = String(W().money(Number(n) || 0)); } catch { text = (g.TLCurrency||require('./currency')).format(Math.round(Number(n) || 0)); }
    return text;
  };

  /* ---------- badges ---------- */
  const CREST = [
    ['#7d1b22', '#f2e3cf', '#3d0d11'],
    ['#15335f', '#eaf0f8', '#0b1c36'],
    ['#1c4a37', '#f0e2b4', '#0d2a1e'],
    ['#3a2a5c', '#e4d6f6', '#1c1233'],
    ['#6d3c12', '#f6e6c8', '#3a1d06'],
    ['#0e3f49', '#d3e8ec', '#06232a']
  ];
  function hash(text) { let h = 0; const str = String(text || 'x'); for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; }
  function initials(name) {
    const words = String(name || '?').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
    return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || '?').slice(0, 2)).toUpperCase();
  }
  /* A club's arms: the crest generator draws heraldry from the name and colours, so the same
     club always wears the same shield. The glyph, when a club has one, becomes the charge. */
  function crest(name, glyph, club) {
    const mark = glyph && String(glyph).length <= 2 ? String(glyph) : null;
    try {
      const C = g.TLClubCrest || require('./club-crest');
      return `<span class="mof-crest" aria-hidden="true">${C.svg(name, { ...(club?.identity ? C.clubOptions(club) : mark ? {glyph:mark} : {}), scope:'manager-office' })}</span>`;
    } catch {
      const h = hash(name), [base, ink, dark] = CREST[h % CREST.length];
      return `<span class="mof-crest"><svg viewBox="0 0 64 72" aria-hidden="true"><path d="M32 2 60 11v27c0 16-12.5 26-28 32C16.5 64 4 54 4 38V11Z" fill="${base}" stroke="${ink}" stroke-opacity=".55" stroke-width="2.2"/><text x="32" y="42" text-anchor="middle" font-family="Barlow Condensed, Inter, sans-serif" font-weight="700" font-size="22" fill="${ink}">${esc(mark ? mark.toUpperCase() : initials(name))}</text></svg></span>`;
    }
  }
  function avatar(p, career) {
    try {
      const cl = safe(() => { const k = (g.TLClubHub || require('./club-hub')).kitOf(career || {}); return k ? { club: k } : undefined; }, undefined);
      const svg = g.TLCareerEntry.portrait(p, 'head', cl);
      return `<span class="mof-avatar">${svg}</span>`;
    } catch { return `<span class="mof-avatar mof-avatar-empty">${esc(initials(p?.name))}</span>`; }
  }

  /* ---------- the fixture ahead ---------- */
  function nextFixture(s) {
    const ahead = (() => {
      try { return g.TLMatchesDesk.ledger(s).ahead || []; } catch { return []; }
    })();
    /* A pre-season friendly can be nearer than the league opener, and it is the thing
       the manager should be preparing for; the league date takes over once it is nearer. */
    try {
      const pre = (g.TLPreSeason || require('./pre-season')).next(s);
      if (pre && (!ahead.length || pre.day <= ahead[0].day)) {
        return { kind: 'friendly', comp: 'Pre-season friendly', day: pre.day, team: s.club?.name || '', host: pre.host, kickoff: '' };
      }
    } catch { /* no pre-season desk in this save */ }
    if (ahead.length) return ahead[0];
    const f = s.friendly && !s.friendly.result ? s.friendly : null;
    if (f) return { kind: 'friendly', comp: 'Friendly', day: f.day, team: f.team, host: f.host, kickoff: f.kickoff || '' };
    return null;
  }
  function groundName(s, home, opponent) {
    if (home) {
      try { const v = g.TLEstate?.venue?.(s); if (v?.name) return v.name; } catch { /* ignore */ }
      return s.club?.stadium || `${s.club?.name || 'Home'} Park`;
    }
    return `${opponent} Stadium`;
  }
  function matchCard(s) {
    const club = s.club;
    const f = club ? nextFixture(s) : null;
    if (!f) {
      const line = club ? 'No fixture in the diary yet.' : 'No club yet. Your name is on the market.';
      return `<section class="mof-card mof-next mof-next-empty">
        <header class="mof-card-head"><span class="mof-chip">${ico('trophy')}</span><div><h2>Next Match</h2><p>${esc(club ? 'Pre-season' : 'Unattached')}</p></div></header>
        <p class="mof-next-note">${esc(line)}</p>
        <div class="mof-next-foot"><button type="button" class="mof-link" data-hc-open="${club ? 'fixtures' : 'jobs'}">${club ? 'Arrange a friendly' : 'Open the job market'} ${ico('chevron')}</button></div>
      </section>`;
    }
    const home = f.host === club?.name;
    const opponent = home ? f.team : f.host;
    const comp = f.comp || (f.kind === 'cup' ? 'Cup' : f.kind === 'friendly' ? 'Friendly' : 'Premier Division');
    const round = f.matchday ? ` · Matchday ${f.matchday}` : f.stage ? ` · ${f.stage}` : '';
    const stadium = groundName(s, home, opponent);
    return `<section class="mof-card mof-next">
      <div class="mof-next-art" aria-hidden="true">${U().art ? U().art('floodlights') : ''}</div>
      <header class="mof-card-head"><span class="mof-chip">${ico('trophy')}</span><div><h2>Next Match</h2><p>${esc(comp)}${esc(round)} · ${home ? 'Home' : 'Away'}</p></div><button type="button" class="mof-primary" data-hc-open="tactics">Set the team</button></header>
      <div class="mof-versus">
        <div class="mof-side">${crest(club.name, club.emblem, club)}<b>${esc(club.name)}</b></div>
        <span class="mof-vs">VS</span>
        <div class="mof-side">${crest(opponent)}<b>${esc(opponent)}</b></div>
      </div>
      <footer class="mof-next-foot">
        <span>${ico('calendar')}${esc(stamp(f.day))}</span>
        <span>${ico('clock')}${esc(kickoff(f.kickoff))}</span>
        <span>${ico('stadium')}${esc(stadium)}</span>
      </footer>
    </section>`;
  }

  /* ---------- to-do ---------- */
  function toDo(s) {
    const club = s.club, rows = [], seen = new Set();
    const add = (label, page, why) => {
      if (!label || seen.has(label)) return;
      seen.add(label);
      rows.push({ label, page, why: why || '' });
    };
    let urgent = null;
    try { urgent = g.TLGuide.decision(s, g.TLCareerClock?.matchday); } catch { urgent = null; }
    if (urgent) add(urgent[1], urgent[3], urgent[2]);
    if (!club && s.profile?.path === 'found') {
      const move=s.founderTravel;
      add(move && move.status !== 'arrived' ? 'Check your founding relocation' : 'Explore club founding at home or abroad', 'create', 'See local rules and plan a move');
    } else if(club?.owner&&g.TLFASeason?.windowInfo&&g.TLTurnover?.season){
      const year=g.TLTurnover.season(s.day),entry=g.TLFASeason.windowInfo(s,s.profile.nation);
      if(s.entries?.[year]?.name!==club.name&&s.entries?.[entry.year]?.name!==club.name&&s.entryFiled?.year!==entry.year&&!g.TLFASeason.renews?.(s,s.profile.nation,entry.year)){
        add('Review league entry', 'create', 'Check the application window and squad requirements');
      }
    }
    try {
      const counts = g.TLDeskAttention.badges(s, 'home').counts || {};
      if (counts.inbox) add(`Read the board's mail (${counts.inbox})`, 'inbox', 'Unread in the office inbox');
    } catch { /* badges are optional */ }
    const expiring = Object.values(s.contracts || {}).filter((c) => c && c.end - (Number(s.day) || 0) <= 30).length;
    if (expiring) add(`Renew ${expiring} expiring contract${expiring > 1 ? 's' : ''}`, 'contracts', 'Deals end inside a month');
    if (club && s.trained !== s.day) add("Set today's training", 'training', 'No session planned yet');
    const hurt = (s.roster || []).map((id) => (W().pool || []).find((p) => p.id === id)).filter((p) => p && (p.injury || p.condition === 'Injured'));
    if (club && hurt.length) add(`Check on ${hurt.length} injured player${hurt.length > 1 ? 's' : ''}`, 'medical', 'Treatment room');
    if (club) add('Set the team for the next match', 'tactics', 'Pick the eleven');
    add('Plan the week', 'day', 'Shift times and free days');
    if (!club) add('Apply for your first job', 'jobs', 'Three boards are reading files');
    add('Look in on the family', 'household', 'Life outside the ground');
    return rows.slice(0, 4);
  }

  /* ---------- life ---------- */
  function lifeRows(s) {
    const rows = [];
    let house = null;
    try { house = g.TLHousehold.read(s); } catch { house = null; }
    const bill = (s.plans || []).find((plan) => plan.kind === 'houseBill');
    const due = bill ? bill.due : house && house.billDay;
    if (due != null) {
      const days = Number(due) - (Number(s.day) || 0);
      rows.push({
        icon: 'money',
        label: 'Household bills',
        note: days <= 0 ? 'today' : `in ${days}d`,
        page: 'household',
        alert: days <= 1,
        why: days <= 0 ? 'Due today' : `Due in ${days} day${days === 1 ? '' : 's'}`
      });
    } else {
      rows.push({ icon: 'money', label: 'Pay the household bills', note: '', page: 'household', alert: false, why: 'Weekly essentials' });
    }
    const partner = house && house.partner;
    rows.push({ icon: 'heart', label: partner ? `Call ${partner.name.split(' ')[0]}` : 'Call the family', note: '', page: 'household', alert: false, why: partner ? 'She is waiting to hear about the game' : 'Someone at home' });
    rows.push({ icon: 'calendar', label: 'Plan the weekend', note: '', page: 'day', alert: false, why: 'Two days free' });
    return rows;
  }

  /* ---------- the four tiles ---------- */
  function leagueRow(s) {
    if (!s.club) return null;
    try {
      const nation = g.TLClubProfile?.clubNation ? g.TLClubProfile.clubNation(s) : s.profile.nation;
      const rows = W().table(nation, s.day) || [];
      return rows.find((r) => r.name === s.club.name) || null;
    } catch { return null; }
  }
  function lastResult(s) {
    try { const played = g.TLMatchesDesk.ledger(s).played || []; return played[0] || null; } catch { return null; }
  }
  function won(s) {
    const r = lastResult(s);
    if (!r || !r.score) return null;
    const mine = r.own === 0 ? r.score[0] : r.score[1], theirs = r.own === 0 ? r.score[1] : r.score[0];
    if (typeof mine !== 'number' || typeof theirs !== 'number') return null;
    return mine > theirs ? 'up' : mine < theirs ? 'down' : 'flat';
  }
  function ordinal(n) {
    const v = Number(n) || 0;
    const tail = v % 100 >= 11 && v % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][v % 10] || 'th';
    return v + tail;
  }
  function stats(s) {
    const row = leagueRow(s);
    const pos = row?.rank || row?.position || null;
    const form = won(s);
    const status = s.club ? (pos ? `${ordinal(pos)} in League` : 'Pre-season') : 'Unattached';
    const board = s.club ? (form === 'down' ? 'Wavering' : form === 'up' ? 'Behind you' : 'Stable') : 'No board yet';
    const bars = s.club ? (form === 'down' ? 2 : form === 'up' ? 5 : 4) : 0;
    return `<div class="mof-stats">
      <button type="button" class="mof-stat" data-hc-open="${s.club ? 'league' : 'jobs'}">
        <span class="mof-chip">${ico('shield')}</span>
        <small>Club Status</small>
        <b>${esc(status)}${form === 'up' ? `<i class="mof-trend up">${ico('up')}</i>` : form === 'down' ? `<i class="mof-trend down">${ico('up')}</i>` : ''}</b>
      </button>
      <button type="button" class="mof-stat" data-hc-open="vision">
        <span class="mof-chip">${ico('team')}</span>
        <small>Board Confidence</small>
        <b>${esc(board)}</b>
        ${bars ? `<span class="mof-meter" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map((n) => `<i class="${n <= bars ? 'on' : ''}"></i>`).join('')}</span>` : ''}
      </button>
      <button type="button" class="mof-stat" data-hc-open="finance">
        <span class="mof-chip">${ico('money')}</span>
        <small>Finances (Club)</small>
        <b>${esc(money(s.fund))}</b>
      </button>
      <button type="button" class="mof-stat" data-hc-open="personal">
        <span class="mof-chip">${ico('card')}</span>
        <small>Personal Money</small>
        <b>${esc(money(s.cash))}</b>
      </button>
    </div>`;
  }

  /* ---------- the one thing worth a nudge ---------- */
  function opportunity(s) {
    let title = 'A New Opportunity?', body = '', go = 'jobs', kicker = 'The wire';
    if (s.club) {
      let vacancy = null;
      try {
        const rows = typeof g.TLGuide.managerJobs === 'function' ? g.TLGuide.managerJobs(s) : '';
        if (rows) vacancy = rows;
      } catch { vacancy = null; }
      title = 'A New Opportunity?';
      body = 'A nearby club is reportedly looking for a manager. Do you want to learn more?';
      go = 'jobs';
      if (typeof vacancy === 'string' && /offer/i.test(vacancy)) {
        body = 'A board has put an offer in front of you. Read it before the week turns.';
        go = 'inbox';
      }
    } else {
      body = 'Three boards are reading manager files this week. Yours is on the desk.';
      go = 'jobs';
    }
    return `<button type="button" class="mof-card mof-open" data-hc-open="${go}">
      <span class="mof-open-art" aria-hidden="true">${U().art ? U().art('overlook') : ''}</span>
      <span class="mof-open-copy"><b>${esc(title)}</b><span>${esc(body)}</span></span>
      <span class="mof-open-go">${ico('chevron')}</span>
    </button>`;
  }

  /* ---------- the wire ---------- */
  /* a ticker line is one breath, not a paragraph */
  function clip(text, max = 88) {
    const clean = String(text || '').replace(/\s+/g, ' ').replace(/\.$/, '').trim();
    if (clean.length <= max) return clean;
    const cut = clean.slice(0, max);
    const space = cut.lastIndexOf(' ');
    return (space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[,;:]$/, '') + '\u2026';
  }
  function headlines(s) {
    const out = [];
    const r = lastResult(s);
    if (r && r.score) {
      const mine = r.own === 0 ? r.score[0] : r.score[1];
      const theirs = r.own === 0 ? r.score[1] : r.score[0];
      const opponent = r.own === 0 ? r.host : r.team;
      out.push(`${s.club?.name || 'The club'} ${mine}\u2013${theirs} ${opponent}`);
    }
    let comp = '';
    try { comp = (g.TLMatchesDesk.ledger(s).ahead[0] || {}).comp || ''; } catch { comp = ''; }
    if (comp && comp !== 'Friendly') {
      try {
        const nation = g.TLClubProfile?.clubNation ? g.TLClubProfile.clubNation(s) : s.profile.nation;
        const leader = (W().table(nation, s.day) || [])[0];
        const points = leader?.points ?? leader?.pts;
        if (leader?.name && points) out.push(`${leader.name} lead ${comp} with ${points} points`);
      } catch { /* no table yet */ }
    }
    try {
      const wire = (s.transferWire || [])[0];
      if (wire?.text) out.push(clip(wire.text));
    } catch { /* ignore */ }
    if (out.length < 3) {
      try {
        const edition = (g.TLWorldService.editions(s, 'World') || [])[0];
        for (const item of (edition?.stories || edition?.items || [])) if (item?.title) out.push(item.title);
        if (!out.length && edition?.title) out.push(edition.title);
      } catch { /* no wire */ }
    }
    try {
      const mail = (s.mail || []).find((m) => m.text && m.text.length > 24);
      if (mail && out.length < 3) out.push(clip(mail.text));
    } catch { /* ignore */ }
    while (out.length < 3) {
      out.push(['Premier Division: the title race tightens after the weekend round', 'Transfer talk heats up as clubs line up moves', 'Local youth talents impress in the Regional Cup'][out.length]);
    }
    return out.filter(Boolean).slice(0, 3);
  }

  /* ---------- the shell: one chrome for every room ---------- */
  /* The game and the manager's life are two flat directories. Keep route names in the hub map. */
  const PANELS = {
    football: { label: 'Football', icon: 'ball', groups: ['today', 'squad', 'club', 'career', 'finance'] },
    life: { label: 'Social & Life', icon: 'heart', groups: ['life', 'relationships', 'world', 'assets', 'settings'] }
  };
  const QUICK = {
    football: [['home', 'Overview'], ['tactics', 'Tactics'], ['fixtures', 'Matches'], ['transfers', 'Transfers']],
    life: [['household', 'Household'], ['people', 'People & Promises'], ['social', 'News & Social']]
  };
  const SIDES = Object.keys(PANELS);
  const LOCKS_KEY = 'touchline.side-panels.v1';
  const restoredLocks = (() => { try { return JSON.parse(g.localStorage.getItem(LOCKS_KEY)) || []; } catch { return []; } })();
  const panels = Object.fromEntries(SIDES.map(side => [side, {
    mode: '', locked: Array.isArray(restoredLocks) && restoredLocks.includes(side), timer: 0, suppressPeek: false
  }]));

  function railInner(s, page, side) {
    const hubs = g.TLScreenHead?.HUBS || [];
    const unread = (() => { try { return g.TLDeskAttention.badges(s, 'home').counts.inbox || 0; } catch { return 0; } })();
    const link = (id, label) => `<button type="button" class="mof-rail-go" data-hc-open="${esc(id)}"${id === page ? ' aria-current="page"' : ''}><span>${esc(label)}</span>${id === 'inbox' && unread ? `<small>${unread > 9 ? '9+' : unread}</small>` : ''}</button>`;
    const entries = PANELS[side].groups.map(id => hubs.find(hub => hub.id === id)).filter(Boolean);
    const grouped = entries.filter(hub => hub.items.length > 1);
    const direct = entries.filter(hub => hub.items.length === 1).map(hub => link(hub.items[0][0], hub.label));
    const matchRoutes = new Set(['fixtures', 'league']);
    const matchLinks = entries.find(hub => hub.id === 'club')?.items.filter(([id]) => matchRoutes.has(id)) || [];
    return grouped.map(hub => {
      const label = { today: 'Matchday', life: 'Personal' }[hub.id] || hub.label;
      const items = hub.id === 'today' ? [...hub.items, ...matchLinks]
        : hub.id === 'club' ? hub.items.filter(([id]) => !matchRoutes.has(id)) : hub.items;
      return `<div class="mof-rail-group"><h3>${esc(label)}</h3>${items.map(([id, label]) => link(id, label)).join('')}</div>`;
    }).join('') +
      `<div class="mof-rail-group"><h3>${side === 'life' ? 'Other' : 'Club office'}</h3>${direct.join('')}
        ${side === 'life' ? `<button type="button" class="mof-rail-go" data-cloud>Cloud saves</button>
          <button type="button" class="mof-rail-go" data-fullscreen>Full screen</button>
          <button type="button" class="mof-rail-go" data-rail-main-menu>Main menu</button>` : ''}</div>`;
  }

  /* the club this manager answers to, pinned at the foot of the rail */
  function clubTile(s) {
    const club = s.club;
    if (!club) {
      return `<button type="button" class="mof-club-tile is-open" data-hc-open="jobs" data-jm-route="football">
        <span class="mof-club-mark">${ico('shield')}</span>
        <span class="mof-club-text"><b>Unattached</b><small>Find a club</small></span>
      </button>`;
    }
    let line = 'Pre-season';
    try {
      const nation = g.TLClubProfile?.clubNation ? g.TLClubProfile.clubNation(s) : s.profile.nation;
      const rows = W().table(nation, s.day) || [];
      const row = rows.find((r) => r.name === club.name);
      const pos = row?.rank || row?.position;
      if (pos) line = `${pos}${pos % 100 >= 11 && pos % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][pos % 10] || 'th'} in the league`;
    } catch { /* pre-season */ }
    return `<button type="button" class="mof-club-tile" data-hc-open="club">
      <span class="mof-club-mark">${crest(club.name, club.emblem, club)}</span>
      <span class="mof-club-text"><b>${esc(club.name)}</b><small>${esc(line)}</small></span>
    </button>`;
  }

  /* ---------- top bar ---------- */
  function historyControls(position) {
    const button = (id, hook, label, icon) => `<button type="button" ${hook} aria-label="${label}" title="${label}"${g.document?.getElementById(id)?.disabled !== false ? ' disabled' : ''}>${ico(icon)}<span>${label}</span></button>`;
    return `<div class="mof-history mof-history-${position}" role="group" aria-label="Navigation history">${button('homeBack','data-shell-back','Back','back')}${button('homeForward','data-shell-fwd','Forward','chevron')}</div>`;
  }

  function topBar(s, page) {
    const p = s.profile || {};
    const club = s.club;
    const unread = (() => { try { return g.TLDeskAttention.badges(s, 'home').counts.inbox || 0; } catch { return 0; } })();
    const bell = (() => { try { return Object.values(g.TLDeskAttention.badges(s, 'home').actions || {}).filter(Boolean).length; } catch { return 0; } })();
    const dot = (n) => (n ? `<i class="mof-dot">${n > 9 ? '9+' : n}</i>` : '');
    const place = [p.place || club?.town, p.nation].filter(Boolean).join(', ');
    const wallet = (() => { try { return W().money(s.cash); } catch { return ''; } })();
    return `<header class="mof-top">
      <button type="button" class="mof-brand" data-hc-open="home" aria-label="Touchline 26 home">
        <span class="mof-wordmark">TOUCHLINE <em>26</em></span>
        <small>FOOTBALL · LIFE · LEGACY</small>
      </button>
      ${historyControls('mobile')}
      <div class="mof-strip">
        <button type="button" class="mof-stamp" data-hc-open="day" aria-label="Calendar, ${esc(stamp(s.day))}">
          ${ico('calendar')}
          <span><b>${esc(stamp(s.day))}</b><small>Week ${weekOf(s)}, Season ${seasonOf(s)}</small></span>
        </button>
        <span class="mof-where">${ico('pin')}${esc(place || 'The district')}</span>
        <span class="mof-weather">${ico('weather')}${temperature(s)}°C</span>
        <span class="mof-tools">
          <button type="button" class="mof-tool" data-rail-search aria-label="Find a page" title="Find a page (Ctrl K)">${ico('search')}</button>
          <button type="button" class="mof-tool" data-hc-open="inbox" aria-label="Office mail${unread ? `, ${unread} unread` : ''}" title="Mail">${ico('mail')}${dot(unread)}</button>
          <button type="button" class="mof-tool" data-hc-open="inbox" aria-label="Notifications${bell ? `, ${bell} to review` : ''}" title="Notifications">${ico('bell')}${dot(bell)}</button>
        </span>
        <button type="button" class="mof-wallet" data-hc-open="finance" title="Personal wallet, open the accounts">${ico('money')}<span>${esc(wallet)}</span></button>
        <button type="button" class="mof-continue" data-rail-continue>Continue ${ico('chevron')}</button>
        <button type="button" class="mof-manager" data-hc-open="profile">
          ${avatar(p, s)}
          <span><b>${esc(p.name || 'Manager')}</b><small>${esc(p.job && p.job !== 'Unemployed' ? p.job : 'Manager')}</small></span>
          ${ico('chevron', 'mof-i-turn')}
        </button>
      </div>
    </header>`;
  }

  /* ---------- the news wire ---------- */
  function wire(s) {
    const news = headlines(s);
    return `<footer class="mof-wire">
      <span class="mof-wire-mark">${ico('news')}</span>
      <b>Touchline News</b>
      <span class="mof-wire-rule" aria-hidden="true"></span>
      <div class="mof-wire-lines">${news.map((n, i) => `<span>${esc(n)}</span>${i < news.length - 1 ? '<i aria-hidden="true">·</i>' : ''}`).join('')}</div>
      <button type="button" class="mof-wire-go" data-hc-open="social" aria-label="Open the news desk">${ico('chevron')}</button>
    </footer>`;
  }

  function quickLinks(page) {
    const groups = SIDES.map(side => {
      const links = QUICK[side].map(([id, label]) => `<button type="button" data-hc-open="${esc(id)}"${id === page ? ' aria-current="page"' : ''}>${esc(label)}</button>`).join('');
      const menu = side === 'life' ? '<button type="button" data-rail-main-menu>Main Menu</button>' : '';
      return `<div class="mof-quick-group" data-quick-side="${side}" role="group" aria-label="${esc(PANELS[side].label)} shortcuts">${links}${menu}</div>`;
    });
    return `<nav class="mof-quick" aria-label="Quick links">${groups[0]}${historyControls('desktop')}${groups[1]}</nav>`;
  }

  function sidePanel(s, page, side) {
    const {label, icon} = PANELS[side];
    return `<div class="mof-panel-side mof-panel-${side}" data-panel-side="${side}">
      <button type="button" class="mof-rail-toggle" data-rail-toggle aria-expanded="false" aria-controls="mofRail-${side}">${ico(icon)}<span>${esc(label)}</span></button>
      <nav class="mof-rail" id="mofRail-${side}" aria-labelledby="mofRailTitle-${side}" inert>
        <div class="mof-rail-head">
          <h2 id="mofRailTitle-${side}">${esc(label)}</h2>
          <button type="button" class="mof-rail-step mof-rail-lock" data-rail-lock data-locked="false" aria-label="Lock ${esc(label)} panel">${ico('lock')}<span>Lock</span></button>
          <button type="button" class="mof-rail-step" data-rail-close aria-label="Close ${esc(label)} panel">${ico('close')}</button>
        </div>
        <div class="mof-rail-list">${railInner(s, page, side)}</div>
        ${side === 'football' ? `<div class="mof-rail-foot">
          ${clubTile(s)}
        </div>` : ''}
      </nav>
    </div>`;
  }

  function chrome(s, page) {
    return `<div class="mof-shelf" aria-hidden="true"></div>${topBar(s, page)}
      ${quickLinks(page)}
      ${SIDES.map(side => sidePanel(s, page, side)).join('')}
      ${wire(s)}`;
  }

  function frame() { return document.getElementById('mofFrame'); }
  const desktopRail = () => g.matchMedia('(min-width: 901px)').matches;
  const panelZone = target => target?.closest?.('[data-panel-side]');

  function paintPanel(side) {
    const zone = frame()?.querySelector(`[data-panel-side="${side}"]`);
    if (!zone) return;
    const {mode, locked} = panels[side];
    const pinned = locked && desktopRail();
    const open = pinned || Boolean(mode);
    zone.classList.toggle('is-rail-open', open);
    zone.querySelector('.mof-rail').inert = !open;
    zone.querySelector('[data-rail-toggle]').setAttribute('aria-expanded', String(open));
    const lock = zone.querySelector('[data-rail-lock]');
    lock.dataset.locked = String(pinned);
    lock.setAttribute('aria-label', `${pinned ? 'Unlock' : 'Lock'} ${PANELS[side].label} panel`);
    lock.innerHTML = `${ico(pinned ? 'unlock' : 'lock')}<span>${pinned ? 'Unlock' : 'Lock'}</span>`;
  }

  function setPanel(side, mode, {focus = false, restore = false} = {}) {
    const zone = frame()?.querySelector(`[data-panel-side="${side}"]`);
    if (!zone) return;
    clearTimeout(panels[side].timer);
    panels[side].mode = mode;
    paintPanel(side);
    if (restore) zone.querySelector('[data-rail-toggle]').focus({preventScroll: true});
    else if (focus) { const go = zone.querySelector('.mof-rail-go'); if (go) { void go.offsetWidth; go.focus({preventScroll: true}); } }
  }

  function lockPanel(side, locked) {
    panels[side].locked = locked;
    try { g.localStorage.setItem(LOCKS_KEY, JSON.stringify(SIDES.filter(id => panels[id].locked))); } catch { /* optional preference */ }
  }

  function hidePanel(side, restore = false) {
    // A click must stay closed even if the mouse is still over the hover target.
    panels[side].suppressPeek = Boolean(frame()?.querySelector(`[data-panel-side="${side}"]:hover`));
    setPanel(side, '', {restore});
  }

  function dismissPanel(side, restore = false) {
    if (desktopRail() && panels[side].locked) lockPanel(side, false);
    hidePanel(side, restore);
  }

  function onFrame(event) {
    const hit = event.target;
    const zone = panelZone(hit), side = zone?.dataset.panelSide;
    if (side && hit.closest('[data-rail-toggle]')) {
      if ((desktopRail() && panels[side].locked) || panels[side].mode === 'open') dismissPanel(side, true);
      else {
        if (!desktopRail()) for (const other of SIDES) if (other !== side) setPanel(other, '');
        setPanel(side, 'open', {focus: event.detail === 0});
      }
      return;
    }
    if (side && hit.closest('[data-rail-lock]')) {
      const locked = !panels[side].locked;
      lockPanel(side, locked);
      if (locked) setPanel(side, '');
      else hidePanel(side, true);
      return;
    }
    if (side && hit.closest('[data-rail-close]')) { dismissPanel(side, true); return; }
    if (hit.closest('[data-rail-search]')) { g.TLShellNav?.openPalette?.(); return; }
    if (hit.closest('[data-rail-continue]')) { document.getElementById('homeContinue')?.click(); return; }
    const history = hit.closest('[data-shell-back], [data-shell-fwd]');
    if (history) {
      document.getElementById(history.hasAttribute('data-shell-back') ? 'homeBack' : 'homeForward')?.click();
      return;
    }
    if (hit.closest('[data-rail-main-menu]')) { if (side) setPanel(side, ''); document.getElementById('newManager')?.click(); return; }
    if ((side || hit.closest('.mof-quick')) && hit.closest('[data-hc-open]')) {
      if (side) setPanel(side, '');
      // The manager desk handles the route on the same click. Focus its new content after rendering.
      queueMicrotask(() => {
        const room = document.getElementById('clubPage');
        if (room) { room.tabIndex = -1; room.focus({preventScroll: true}); }
      });
    }
  }

  function onRailPointer(event) {
    if (!desktopRail() || event.pointerType !== 'mouse') return;
    const zone = panelZone(event.target), side = zone?.dataset.panelSide;
    if (!side) return;
    const panel = panels[side];
    if (event.type === 'pointermove') {
      clearTimeout(panel.timer);
      if (!panel.suppressPeek && !panel.locked && !panel.mode) setPanel(side, 'peek');
    } else if (zone !== panelZone(event.relatedTarget)) {
      panel.suppressPeek = false;
      if (panel.mode !== 'peek') return;
      clearTimeout(panel.timer);
      panel.timer = setTimeout(() => {
        const focused = document.activeElement;
        if (zone.contains(focused) && focused.matches(':focus-visible')) return;
        setPanel(side, '');
      }, 180);
    }
  }

  function onRailDismiss(event) {
    const box = frame();
    if (!box || box.closest('[hidden]')) return;
    if (event.type === 'keydown' && event.key === 'Escape') {
      const focused = panelZone(document.activeElement)?.dataset.panelSide;
      if (focused && panels[focused].mode) hidePanel(focused, true);
      for (const side of SIDES) if (panels[side].mode) hidePanel(side);
    } else if (event.type === 'pointerdown' && !panelZone(event.target)) {
      for (const side of SIDES) if (panels[side].mode) hidePanel(side);
    }
  }

  /* the bar belongs to the overview. Every other page gets the whole window, and
     the bar slides back when the pointer touches the top edge or focus enters it,
     so search, mail and Continue stay one gesture away. */
  function showTop(open) {
    const box = frame();
    if (!box) return;
    box.classList.toggle('is-top-open', Boolean(open));
  }
  function onFramePointer(event) {
    const shelf = event.target.closest?.('.mof-shelf');
    const bar = event.target.closest?.('.mof-top') || (frame()?.classList.contains('is-top-open') && event.target.closest?.('.mof-quick'));
    if (event.type === 'pointermove') {
      /* a move, not merely appearing under a resting pointer: the bar comes
         back when the hand goes to the top edge and not before */
      if (shelf || bar) showTop(true);
      return;
    }
    if (!shelf && !bar) return;
    const to = event.relatedTarget;
    if (to?.closest?.('.mof-top, .mof-shelf, .mof-quick')) return;
    showTop(false);
  }
  function onFrameFocus(event) {
    if (!event.target.closest?.('.mof-top') && !(frame()?.classList.contains('is-top-open') && event.target.closest?.('.mof-quick'))) return;
    if (event.type === 'focusin') { showTop(true); return; }
    const to = event.relatedTarget;
    if (to?.closest?.('.mof-top, .mof-shelf, .mof-quick')) return;
    showTop(false);
  }

  function mount(s, page) {
    const screen = document.getElementById('homeScreen');
    if (!screen || !s) return;
    screen.classList.add('mof-on');
    screen.dataset.mofPage = page;
    let box = frame();
    if (!box) {
      box = document.createElement('div');
      box.id = 'mofFrame';
      box.className = 'mof-frame mof-skin';
      box.addEventListener('click', onFrame);
      box.addEventListener('pointermove', onFramePointer);
      box.addEventListener('pointermove', onRailPointer);
      box.addEventListener('pointerout', onRailPointer);
      box.addEventListener('focusout', event => {
        const zone = panelZone(event.target), side = zone?.dataset.panelSide;
        if (side && panels[side].mode === 'peek' && panelZone(event.relatedTarget) !== zone && !zone.matches(':hover')) setPanel(side, '');
      });
      document.addEventListener('keydown', onRailDismiss);
      document.addEventListener('pointerdown', onRailDismiss);
      box.addEventListener('pointerout', onFramePointer);
      box.addEventListener('focusin', onFrameFocus);
      box.addEventListener('focusout', onFrameFocus);
      g.matchMedia('(min-width: 901px)').addEventListener('change', () => SIDES.forEach(side => setPanel(side, '')));
      screen.appendChild(box);
    }
    if (page === 'home') box.classList.remove('is-top-open');
    const quickScroll = box.querySelector('.mof-quick')?.scrollLeft || 0;
    const positions = SIDES.map(side => box.querySelector(`[data-panel-side="${side}"] .mof-rail-list`)?.scrollTop || 0);
    const focused = document.activeElement?.closest('.mof-history button');
    const group = focused?.closest('.mof-history-mobile') ? '.mof-history-mobile' : '.mof-history-desktop';
    const direction = focused?.hasAttribute('data-shell-back') ? 'data-shell-back' : 'data-shell-fwd';
    box.innerHTML = chrome(s, page);
    if(focused) (box.querySelector(`${group} [${direction}]:enabled`) || box.querySelector(`${group} button:enabled`))?.focus({preventScroll:true});
    box.querySelector('.mof-quick').scrollLeft = quickScroll;
    SIDES.forEach((side, index) => {
      panels[side].suppressPeek = false;
      setPanel(side, '');
      if (panels[side].locked && desktopRail()) box.querySelector(`[data-panel-side="${side}"] .mof-rail-list`).scrollTop = positions[index];
    });
  }

  /* ---------- the page ---------- */
  function render(s) {
    const p = s.profile || {};
    const club = s.club;
    const todos = toDo(s), life = lifeRows(s);

    return `<section class="mof mof-home" aria-label="Manager's Office">
      <div class="mof-scene" aria-hidden="true">${U().art ? U().art('officeDusk') : ''}</div>
      <div class="mof-body">
        <div class="mof-hero">
          <p class="mof-kicker">Manager's Office</p>
          <h1>Today <em>Overview</em></h1>
          <span class="mof-rule" aria-hidden="true"></span>
          <h2>${esc(greet(s))}, ${esc((p.name || 'Manager').split(' ')[0])}</h2>
          <p>A new week in your Touchline journey.<br>Here's what's ahead.</p>
        </div>
        <div class="mof-column">
          ${matchCard(s)}
          <div class="mof-pair">
            <section class="mof-card mof-todo">
              <header class="mof-card-head"><span class="mof-chip">${ico('plan')}</span><h2>Your To-Do</h2><button type="button" class="mof-link" data-hc-open="inbox">View All ${ico('chevron')}</button></header>
              <ul>${todos.map((t) => `<li><button type="button" data-hc-open="${esc(t.page)}" title="${esc(t.why)}"><span class="mof-box" aria-hidden="true"></span>${esc(t.label)}</button></li>`).join('')}</ul>
            </section>
            <section class="mof-card mof-life">
              <header class="mof-card-head"><span class="mof-chip">${ico('heart')}</span><h2>Life &amp; Personal</h2><button type="button" class="mof-link" data-hc-open="household" aria-label="Open the household">${ico('chevron')}</button></header>
              <div class="mof-life-body">
                <span class="mof-life-art" aria-hidden="true">${U().art ? U().art('household') : ''}</span>
                <ul>${life.map((r) => `<li><button type="button" data-hc-open="${esc(r.page)}"><span class="mof-life-row" title="${esc(r.why)}">${ico(r.icon)}<span class="mof-life-text">${esc(r.label)}</span>${r.alert ? `<i class="mof-alert" title="${esc(r.why)}">!</i>` : ''}</span></button></li>`).join('')}</ul>
              </div>
            </section>
          </div>
          ${stats(s)}
          ${helpersCard(s)}
          ${pathCard(s)}
          ${opportunity(s)}
        </div>
      </div>
    </section>`;
  }

  /* ---------- who is helping you this week ----------
     One strip, drawn entirely from state other desks already keep: the house, the committee, the
     paper, the shops on the corner, the people you know and the street you live on. Nothing here
     is invented and nothing is hidden: a row appears when there is something to say, and every
     row opens the desk where it can be answered. */
  function helpers(s) {
    const rows = [];
    const push = (icon, label, note, page, why) => rows.push({ icon, label, note, page, why });
    let house = null;
    try { house = (g.TLHousehold || require('./household')).strain(s); } catch { house = null; }
    if (house) {
      const partner = s.household && s.household.partner;
      push('heart', partner ? `${partner.name.split(' ')[0]} at home` : 'Your own place',
        house.level ? `costing you ${house.sharpness} this week` : 'nothing in the way',
        'household', house.level ? house.factors.map(f => f.label).join(' · ') : 'The house is steady.');
    }
    let committee = null;
    try { committee = (g.TLFounders || require('./founders-committee')); } catch { committee = null; }
    if (committee && committee.state(s)) {
      const plan = committee.pending(s);
      const next = plan && plan.due >= (Number(s.day) || 0) ? ` · sit ${g.TLManagerLife ? g.TLManagerLife.date(plan.due) : plan.due}` : '';
      push('shield', 'The founders’ committee', `${committee.trust(s)}/100${next}`, 'vision', 'Their trust is the club’s board confidence. Turn up.');
    }
    const contacts = (s.connections && s.connections.people) || [];
    if (contacts.length) {
      const recent = contacts.slice().sort((a, b) => (b.lastContact || 0) - (a.lastContact || 0))[0];
      push('team', recent.name, recent.club ? `training ground at ${recent.club}` : recent.role || 'in your notebook', 'connections', recent.lastOutcome || recent.source || 'A name you kept.');
    }
    let deal = null, shopRow = null;
    try {
      const C = g.TLCommercial || require('./commercial');
      deal = C.deal(s);
      if (deal) shopRow = deal;
      else if (s.club) {
        const best = C.shops(s).map(shop => ({ shop, st: C.standing(s, shop) })).sort((a, b) => b.st - a.st)[0];
        if (best && best.st >= 4) shopRow = { shop: best.shop.name, weekly: null, st: best.st };
      }
    } catch { shopRow = null; }
    if (shopRow) push('money', shopRow.shop, deal ? `${(g.TLLuma || require('./luma')).format(deal.weekly)} a week on the shirts` : 'would take the shirts', 'clubCommercial', deal ? `Shirt deal to ${g.TLManagerLife ? g.TLManagerLife.date(deal.end) : deal.end}.` : 'Local trust is enough to ask.');
    let mood = null;
    try { mood = (g.TLFootballPress || require('./football-press')).narrative(s); } catch { mood = null; }
    if (mood && mood.known) push('news', 'The paper', `${mood.label} · ${mood.score > 0 ? '+' : ''}${mood.score}`, 'social', 'How a bad run gets written.');
    const trust = Number(s.districtLife && s.districtLife.trust) || 0;
    if (trust) push('pin', 'The street', `local trust ${trust}`, 'district', 'Every point here opens a door on the corner.');
    return rows.slice(0, 6);
  }
  function helpersCard(s) {
    const rows = helpers(s);
    if (!rows.length) return '';
    return `<section class="mof-card mof-helpers" aria-label="Who is helping you this week">
      <header class="mof-card-head"><span class="mof-chip">${ico('team')}</span><h2>Who is helping you this week</h2></header>
      <ul>${rows.map(r => `<li><button type="button" data-hc-open="${esc(r.page)}" title="${esc(r.why)}"><span class="mof-helpers-icon">${ico(r.icon)}</span><span class="mof-helpers-text"><b>${esc(r.label)}</b><small>${esc(r.note)}</small></span></button></li>`).join('')}</ul>
    </section>`;
  }

  /* The career file: the board's demand (if you answer to one), what you have chosen to
     chase, and the questions the situation is asking this week. Nothing is pre-written. */
  function pathCard(s) {
    try {
      const P = g.TLCareerPath || require('./career-path');
      const goals = (s.pathGoals || []);
      const board = P.boardDemand(s), owner = P.isOwner(s);
      const offers = goals.length >= P.MAX ? [] : P.offer(s).filter(o => !goals.some(x => x.id === o.id)).slice(0, 3);
      const rows = goals.map(o => `<li${o.done ? ' class="is-done"' : ''}><span class="mof-box" aria-hidden="true"></span><span>${esc(o.label)}</span><b>${o.value}/${o.target}</b><button type="button" class="mof-path-drop" data-life="pathDrop" data-v="${esc(o.id)}" aria-label="Drop ${esc(o.label)}">×</button></li>`).join('');
      const picks = offers.map(o => `<button type="button" class="mof-path-pick" data-life="pathGoal" data-v="${esc(o.id)}"><b>${esc(o.label)}</b><small>${esc(o.why || '')}</small></button>`).join('');
      const head = board ? 'The Board’s Demand' : owner ? 'Your Club, Your Targets' : 'Your Goals';
      const demand = board
        ? `<p class="mof-path-demand ${esc(board.state)}">${esc(board.text)}${board.rank ? ` You are ${esc(P.ordinal(board.rank))}.` : ''}</p>`
        : owner ? '<p class="mof-path-demand inside">Nobody sets your targets. The club answers to you.</p>' : '';
      return `<section class="mof-card mof-path" data-path="${esc(P.familyOf(s))}">
        <header class="mof-card-head"><span class="mof-chip">${ico('book')}</span><h2>${esc(head)}</h2><span class="mof-path-count">${goals.filter(o => !o.done).length}/${P.MAX}</span></header>
        ${demand}
        ${goals.length ? `<ul>${rows}</ul>` : '<p class="mof-path-note">Nothing chosen yet. Pick what you are chasing.</p>'}
        ${picks ? `<div class="mof-path-offers"><small>On the table this week</small>${picks}</div>` : ''}
      </section>${eventsCard(s)}`;
    } catch { return ''; }
  }

  /* What happened to this career, and what is waiting for an answer. The occurrences are drawn
     per career by TLEvents, so this card is the one part of the office no other manager sees. */
  function eventsCard(s) {
    try { return (g.TLEvents || require('./event-deck')).card(s) || ''; } catch { return ''; }
  }

  const api = { render, mount, chrome, crest, initials, stamp, kickoff, toDo, lifeRows, headlines, nextFixture, pathCard, eventsCard, helpers, helpersCard };
  g.TLManagersOffice = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
