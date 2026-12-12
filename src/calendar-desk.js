/* Touchline 26 · the manager's calendar: one diary for the football, the career and the home.
   Every entry is read from the save that already owns it. The planner books through
   TLOfficePlanner, so travel, fares, energy and conflicts stay exactly where they were. */
(function (g) {
  'use strict';
  const W = g.TLManagerLife, U = g.TLClubUI;
  const esc = U.esc;
  const MS = 864e5, EPOCH = Date.UTC(2026, 9, 26);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MONTH3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DAY_START = 6, DAY_END = 22;

  const clock = h => String(h).padStart(2, '0') + ':00';
  const at = n => new Date(W.iso(n) + 'T00:00:00Z');
  const idx = d => Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - EPOCH) / MS);
  const dow = n => (at(n).getUTCDay() + 6) % 7;                 // Monday = 0
  const monday = n => n - dow(n);
  const monthStart = n => { const d = at(n); return idx(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))); };
  const monthEnd = n => { const d = at(n); return idx(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))); };
  const long = n => `${WEEKDAY[at(n).getUTCDay()]} ${at(n).getUTCDate()} ${MONTHS[at(n).getUTCMonth()]} ${at(n).getUTCFullYear()}`;
  const shortDate = n => `${SHORT[at(n).getUTCDay()]} ${at(n).getUTCDate()} ${MONTH3[at(n).getUTCMonth()]}`;
  const rel = n => n < 0 ? `${-n} days ago` : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`;
  const span = (a, b) => `${clock(a)}–${clock(b)}`;
  const money = n => W.money(n);
  const hourOf = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? Number(m[1]) : null; };

  /* ---------- categories ------------------------------------------------------------- */
  const CATS = [
    ['football', 'Football'], ['club', 'Club'], ['transfers', 'Transfers'], ['scouting', 'Scouting'],
    ['career', 'Career'], ['personal', 'Personal'], ['work', 'Work'], ['finance', 'Finance'],
    ['social', 'Social'], ['community', 'Community']
  ];
  const CATLABEL = Object.fromEntries(CATS);

  const DESK_CAT = {
    training: 'football', tactics: 'football', squad: 'football', planner: 'football', dynamics: 'football',
    medical: 'football', development: 'football', fixtures: 'football',
    vision: 'club', staff: 'club', kitOffice: 'club', clubPromises: 'club', club: 'club', league: 'club',
    scouting: 'scouting', atlas: 'scouting',
    transfers: 'transfers', bids: 'transfers',
    interviewDesk: 'career', jobs: 'career', succession: 'career', profile: 'career', create: 'career',
    household: 'personal', legacy: 'personal', people: 'personal',
    finance: 'finance',
    social: 'social', neighbourhood: 'community', district: 'community',
    inbox: 'club'
  };

  const PLAN = {
    training: ['football', 'Team practice', 'Squad session', 'scheduled'],
    footballReview: ['football', 'Playing-time review', 'A player wants to talk about minutes', 'scheduled'],
    stadiumWorks: ['club', 'Stadium handover', 'Ground works complete', 'scheduled'],
    stadiumLease: ['club', 'Ground lease ends', 'The lease on your ground runs out', 'deadline'],
    pressReview: ['career', 'Reporter follow-up', 'A journalist expects a line from you', 'scheduled'],
    loanBill: ['finance', 'Personal loan payment', 'A repayment leaves your wallet', 'deadline'],
    marketDeal: ['transfers', 'Transfer registration', 'The signing is registered today', 'deadline'],
    loanReturn: ['transfers', 'Loan return', 'A loan spell ends', 'scheduled'],
    contractTalk: ['transfers', 'Contract decision', 'A player answers your offer', 'deadline'],
    familyArrival: ['personal', 'Family arrival', 'A change at home', 'scheduled'],
    homeRent: ['finance', 'Rent renewal', 'The next rent period falls due', 'deadline'],
    homeBuild: ['personal', 'House handover', 'The builders finish', 'scheduled'],
    houseBill: ['finance', 'Household essentials', 'The household bills fall due', 'deadline'],
    promise: ['club', 'Promise deadline', 'A promise you made comes due', 'deadline'],
    contactReview: ['scouting', 'Contact follow-up', 'Someone you met expects a call', 'scheduled'],
    reply: ['scouting', 'Scouting reply', 'A player answers your approach', 'scheduled'],
    application: ['career', 'Application review', 'A board reviews your application', 'scheduled'],
    decision: ['career', 'Board decision', 'A board announces its choice', 'deadline'],
    director: ['club', 'Director negotiation reply', 'The board answers your request', 'scheduled'],
    mandate: ['club', 'Board progress review', 'The board measures your season', 'scheduled'],
    foundersMeeting: ['club', 'Founders’ meeting', 'The founders panel sits', 'scheduled'],
    licence: ['club', 'FA founding review', 'The association reviews your club', 'scheduled'],
    founding: ['club', 'FA founding review', 'The association reviews your club', 'scheduled'],
    pressConference: ['career', 'Press conference', 'The media room expects you', 'scheduled'],
    flightHome: ['scouting', 'Return flight', 'You fly home from the scouting trip', 'scheduled'],
    friendlyReply: ['football', 'Friendly reply', 'A club answers your friendly request', 'scheduled']
  };

  const IMPORTANCE = { pending: 95, fixture: 90, deadline: 80, booked: 60, scheduled: 35, played: 0 };

  function planMeta(s, p) {
    if (p.kind === 'diary') {
      const id = String(p.id);
      if (id === 'shift') return ['work', 'Paid shift', 'A full day of paid work', 'booked'];
      if (id === 'family') return ['personal', 'Family time', 'A day set aside for family and friends', 'booked'];
      if (id === 'date') return ['personal', 'Date night', 'An evening out · the L20 is already paid', 'booked'];
      return ['personal', 'Diary booking', id, 'booked'];
    }
    const base = PLAN[p.kind];
    if (!base) return ['personal', String(p.kind).replace(/([A-Z])/g, ' $1').trim(), 'Scheduled activity', 'scheduled'];
    let sub = base[2];
    const who = p.id && (s.people?.[p.id]?.name || W.pool.find(x => x.id === p.id)?.name);
    if (who) sub = who;
    else if (['application', 'decision', 'founding', 'licence', 'mandate', 'foundersMeeting', 'director'].includes(p.kind))
      sub = String(p.id || '').split('|')[0] || sub;
    else if (p.kind === 'flightHome' && p.id) sub = `Back from ${p.id}`;
    return [base[0], base[1], sub, base[3]];
  }

  /* ---------- the diary -------------------------------------------------------------- */
  function events(s) {
    const out = [];
    const push = e => {
      if (!Number.isFinite(e.day)) return;
      const item = { dur: null, start: null, end: null, status: 'scheduled', sub: '', kind: 'plan', ...e };
      item.id = [item.day, item.kind, item.cat, String(item.title).replace(/\s+/g, '_')].join(':');
      out.push(item);
    };
    let task = null;
    try { task = g.TLGuide?.decision?.(s, g.TLCareerClock?.matchday) || null; } catch { task = null; }
    const taskKind = task ? String(task[0]) : '';
    const club = s.club?.name;
    const nation = club
      ? (s.club.owner ? s.profile.nation : Object.keys(W.nations || {}).find(n => (W.nations[n] || []).includes(club)) || s.profile.nation)
      : s.profile?.nation;

    for (const p of s.plans || []) {
      const m = planMeta(s, p);
      if (m) push({ day: p.due, cat: m[0], title: m[1], sub: m[2], status: m[3], kind: 'plan' });
    }

    for (const a of s.appointments || []) {
      const o = g.TLOfficePlanner.option(a.id);
      if (!o) continue;
      const shift = String(a.id).startsWith('shift:');
      push({
        day: a.day, start: a.hour, end: a.hour + o.duration, dur: o.duration,
        cat: shift ? 'work' : (DESK_CAT[a.id] || 'club'), title: o.label,
        sub: shift ? `${g.TLDistrictLife.places[o.place][0]} · ${clock(o.start)}–${clock(o.end)} start window` : 'Desk visit · one hour',
        place: o.place ? g.TLDistrictLife.places[o.place][0] : null,
        status: 'booked', kind: 'booking', appt: a
      });
    }

    if (club && !s.legacy?.exit) {
      const season = g.TLTurnover.season(s.day);
      for (const y of [season, season + 1]) {
        for (const f of g.TLFASeason.fixtures(s, nation, y)) {
          if (![f.team, f.host].includes(club)) continue;
          if (f.day < s.day - 21) continue;
          const played = !!s.leagueScores?.[f.key];
          const home = f.host === club;
          push({
            day: f.day, cat: 'football',
            title: `${f.team} v ${f.host}`,
            sub: `${g.TLFASeason.leagueName(s, nation, y)} · ${home ? 'Home' : 'Away'}`,
            start: hourOf(f.kickoff), status: played ? 'played' : 'fixture', kind: 'fixture',
            detail: {
              competition: g.TLFASeason.leagueName(s, nation, y), venue: venueFor(s, home, home ? f.team : f.host),
              home, kickoff: f.kickoff || null, played, score: played ? s.leagueScores[f.key] : null
            }
          });
        }
      }
      for (const c of g.TLCups.circuit(s, W.pool)) {
        for (const round of c.rounds) {
          for (const f of round) {
            if (!f.team || !f.host || ![f.team, f.host].includes(club)) continue;
            if (f.day < s.day - 21) continue;
            const played = !!f.result;
            const home = f.host === club;
            push({
              day: f.day, cat: 'football', title: `${f.team} v ${f.host}`, sub: `${c.title} · ${home ? 'Home' : 'Away'}`,
              start: hourOf(f.kickoff), status: played ? 'played' : 'fixture', kind: 'fixture', cupKey: f.key,
              detail: { competition: c.title, venue: venueFor(s, home, home ? f.team : f.host), home, kickoff: f.kickoff || null, played, score: played ? f.result.score : null }
            });
          }
        }
      }
      if (s.friendly?.day && [s.friendly.team, s.friendly.host].includes(club)) {
        push({
          day: s.friendly.day, cat: 'football', title: `${s.friendly.team} v ${s.friendly.host}`, sub: 'Preseason friendly',
          start: hourOf(s.friendly.kickoff), status: 'fixture', kind: 'fixture',
          detail: { competition: 'Preseason friendly', venue: venueFor(s, s.friendly.host === club, s.friendly.host === club ? s.friendly.team : s.friendly.host), home: s.friendly.host === club, kickoff: s.friendly.kickoff || null, played: false }
        });
      }
      if (nation) {
        const info = g.TLFASeason.windowInfo(s, nation);
        if (info.lock >= s.day) push({ day: info.lock, cat: 'club', title: 'FA squad-list deadline', sub: 'One goalkeeper and ten outfield players', status: 'deadline', kind: 'deadline' });
        if (info.open >= s.day) push({ day: info.open, cat: 'transfers', title: 'League entry opens', sub: 'File your application before the squad-list deadline', status: 'deadline', kind: 'deadline' });
      }
      for (const c of Object.values(s.contracts || {})) {
        if (!Number.isFinite(c?.end) || c.end < s.day) continue;
        push({ day: c.end, cat: 'club', title: 'Contract expires', sub: `${c.name} · renewal needed`, status: 'deadline', kind: 'deadline' });
      }
    }

    for (const r of s.practices || []) {
      push({ day: r.day, cat: 'football', title: 'District practice', sub: `${r.home} ${(r.goals || []).join('·')} ${r.away}`, status: 'played', kind: 'practice' });
    }

    if (s.trip && Number.isFinite(s.trip.start)) {
      push({ day: s.trip.start, cat: 'scouting', title: 'Scouting trip begins', sub: `${s.trip.n} · back ${W.date(s.trip.end)}`, status: 'scheduled', kind: 'trip' });
      push({ day: s.trip.end, cat: 'scouting', title: 'Return flight', sub: `Home from ${s.trip.n}`, status: 'scheduled', kind: 'trip' });
    }

    if (!taskKind.startsWith('bid:')) for (const b of Object.values(s.bids || {})) {
      if (b.status !== 'open' || !b.name) continue;
      push({ day: s.day, cat: 'transfers', title: `Transfer offer · ${b.name}`, sub: `${b.to || 'A club'} is waiting for your reply`, status: 'pending', kind: 'bid' });
    }
    if (!taskKind.startsWith('press:')) for (const c of s.pressConferences || []) {
      if (c.status !== 'invited') continue;
      push({ day: s.day, cat: 'career', title: 'Press conference request', sub: `${c.outlet || 'A reporter'} · ${c.title || 'Media request'}`, status: 'pending', kind: 'press' });
    }
    if (s.interview && taskKind !== 'interview') push({ day: s.day, cat: 'career', title: 'Board interview', sub: `${s.interview} · answer the board`, status: 'pending', kind: 'interview' });
    if (s.neighbourhood?.invite && !s.neighbourhood.invite.choice) {
      push({ day: s.neighbourhood.invite.due, cat: 'community', title: 'Community event', sub: s.neighbourhood.invite.cause || 'A local event needs a host', status: 'pending', kind: 'invite' });
    }
    const p = s.enterprise || {};
    if (p.deposit?.due >= s.day) push({ day: p.deposit.due, cat: 'finance', title: 'Bank deposit matures', sub: `${money(p.deposit.principal)} returns to your wallet`, status: 'scheduled', kind: 'enterprise' });
    if (p.shares?.due >= s.day) push({ day: p.shares.due, cat: 'finance', title: 'Shares mature', sub: `${money(p.shares.principal)} invested`, status: 'scheduled', kind: 'enterprise' });
    if (p.venture?.next >= s.day) push({ day: p.venture.next, cat: 'finance', title: 'Venture payout', sub: 'Weekly takings from your local venture', status: 'scheduled', kind: 'enterprise' });
    if (p.stall?.next >= s.day) push({ day: p.stall.next, cat: 'finance', title: 'Stall takings', sub: 'Weekly net takings from the kit stall', status: 'scheduled', kind: 'enterprise' });

    if (task && taskKind === 'match') {
      /* the fixture is already on the diary: mark it as the thing that needs you */
      for (const e of out) if (e.day === s.day && e.kind === 'fixture' && e.status === 'fixture') { e.status = 'pending'; e.page = task[3]; }
    } else if (task) {
      push({ day: s.day, cat: taskKind === 'practice' ? 'football' : 'career', title: task[1], sub: task[2], status: 'pending', kind: 'decision', page: task[3] });
    }

    out.sort((a, b) => a.day - b.day || (a.start ?? 24) - (b.start ?? 24) || (IMPORTANCE[b.status] || 0) - (IMPORTANCE[a.status] || 0));
    return out;
  }

  function byDay(list) {
    const map = new Map();
    for (const e of list) { if (!map.has(e.day)) map.set(e.day, []); map.get(e.day).push(e); }
    return map;
  }

  /* Ground for a fixture, following the same naming the rest of the club uses. */
  function venueFor(s, home, opponent) {
    if (!home) return `${opponent} Stadium`;
    try { const v = g.TLEstate?.venue?.(s); if (v?.name) return v.name; } catch { /* no ground yet */ }
    return s.club?.stadium || 'Home ground';
  }

  /* Travel already attached to a booking. The planner validated the journey when the
     booking was made, so this only reads the same route from the place the day leaves you in. */
  function bookingTravel(s, a) {
    const o = g.TLOfficePlanner.option(a?.id);
    if (!o || !o.place || a.day < s.day) return null;
    const earlier = (s.appointments || []).filter(p => p.day === a.day && p.hour < a.hour)
      .sort((x, y) => y.hour - x.hour)[0];
    const place = earlier ? (g.TLOfficePlanner.option(earlier.id)?.place || 'home')
      : (a.day === s.day ? g.TLDistrictLife.state(s).place : 'home');
    if (place === o.place) return null;
    try {
      const trip = g.TLDistrictLife.route({ ...s, day: a.day, districtLife: { ...g.TLDistrictLife.state(s), place } }, o.place);
      return trip.hours ? { ...trip, depart: a.hour - trip.hours } : null;
    } catch { return null; }
  }

  function timeline(s, day, evs) {
    const rows = [];
    for (const e of evs) {
      if (!Number.isFinite(e.start)) continue;
      const dur = e.dur || (e.kind === 'fixture' ? 2 : e.end ? e.end - e.start : 1);
      rows.push({ ...e, end: e.end || e.start + dur, dur });
      if (e.kind === 'booking') {
        const t = bookingTravel(s, e.appt);
        if (t) rows.push({ day, cat: 'travel', kind: 'travel', title: `Travel to ${e.place || 'the venue'}`, start: t.depart, end: e.start, dur: t.hours, sub: `${t.hours}h · ${t.fare ? money(t.fare) : 'free'} · ${t.energy} energy`, travel: t });
      }
    }
    rows.sort((a, b) => a.start - b.start);
    return rows;
  }

  function occupancy(rows) {
    const busy = new Map();
    for (const r of rows) for (let h = Math.max(DAY_START, r.start); h < Math.min(DAY_END, r.end || r.start + 1); h++) busy.set(h, (busy.get(h) || 0) + 1);
    return busy;
  }

  /* ---------- small pieces ------------------------------------------------------------ */
  const dot = cat => `<i class="cd-dot" data-cat="${esc(cat)}" aria-hidden="true"></i>`;
  const catName = cat => CATLABEL[cat] || (cat === 'travel' ? 'Travel' : 'Diary');
  const statusWord = st => ({ fixture: 'Fixture', booked: 'Confirmed', deadline: 'Deadline', pending: 'Needs you', scheduled: 'Scheduled', played: 'Played' }[st] || 'Scheduled');
  const isOpen = e => e.status !== 'played';

  function eventRow(e, s, opts = {}) {
    const time = Number.isFinite(e.start) ? clock(e.start) : '—';
    const dur = e.dur || (e.kind === 'fixture' ? 2 : 1);
    return `<li class="cd-row" data-cat="${esc(e.cat)}" data-status="${esc(e.status)}">
      <time class="cd-row-time">${Number.isFinite(e.start) ? esc(time) : '<span class="cd-row-any">All day</span>'}</time>
      <button type="button" class="cd-row-main" data-cal-event="${esc(e.id)}" aria-pressed="${opts.selected === e.id}">
        <span class="cd-row-title">${dot(e.cat)}<b>${esc(e.title)}</b></span>
        <span class="cd-row-sub">${esc(catName(e.cat))}${e.sub ? ' · ' + esc(e.sub) : ''}${Number.isFinite(e.start) ? ' · ' + dur + 'h' : ''}</span>
        ${e.status === 'pending' || e.status === 'deadline' ? `<span class="cd-flag" data-flag="${esc(e.status)}">${statusWord(e.status)}</span>` : ''}
      </button>
      ${opts.tail || ''}
    </li>`;
  }

  /* ---------- head -------------------------------------------------------------------- */
  function head(s, ui, sel, view, scope) {
    const d = at(sel);
    const title = view === 'month' ? `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
      : view === 'week' ? weekRange(sel) : `${WEEKDAY[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
    const step = view === 'month'
      ? (delta => idx(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + delta, 1))))
      : (delta => sel + delta * (view === 'week' ? 7 : 1));
    const season = g.TLTurnover.season(s.day);
    const pending = scope.filter(e => e.status === 'pending').length;
    const next = scope.find(e => e.day >= s.day && ['fixture', 'deadline', 'pending'].includes(e.status));
    const views = [['month', 'Month'], ['week', 'Week'], ['day', 'Day']]
      .map(([id, label]) => `<button type="button" data-cal-view="${id}" aria-pressed="${view === id}">${label}</button>`).join('');
    return `<header class="cd-head">
      <div class="cd-title">
        <small>CALENDAR　/　SEASON ${season}/${String(season + 1).slice(-2)}　·　WEEK ${Math.floor(s.day / 7) + 1}</small>
        <h2>${esc(title)}</h2>
        <p>${scope.filter(isOpen).length} ${scope.filter(isOpen).length === 1 ? 'entry' : 'entries'} in view${pending ? ` · <b>${pending} need${pending === 1 ? 's' : ''} you</b>` : ''}${next ? ` · next: ${esc(next.title)} ${esc(rel(next.day - s.day).toLowerCase())}` : ''}</p>
      </div>
      <div class="cd-tools">
        <div class="cd-views" role="group" aria-label="Calendar view">${views}</div>
        <div class="cd-nav"><button type="button" data-cal="${step(-1)}" aria-label="Previous ${view}">Previous</button><button type="button" data-cal="today">Today</button><button type="button" data-cal="${step(1)}" aria-label="Next ${view}">Next</button></div>
        <button type="button" class="cd-continue" data-tl-do="continue">Continue</button>
      </div>
    </header>`;
  }

  function weekRange(sel) {
    const a = monday(sel), b = a + 6;
    const A = at(a), B = at(b);
    if (A.getUTCMonth() === B.getUTCMonth()) return `${A.getUTCDate()}–${B.getUTCDate()} ${MONTHS[A.getUTCMonth()]} ${A.getUTCFullYear()}`;
    return `${A.getUTCDate()} ${MONTH3[A.getUTCMonth()]} – ${B.getUTCDate()} ${MONTH3[B.getUTCMonth()]} ${B.getUTCFullYear()}`;
  }

  function filters(ui, scope) {
    const counts = new Map();
    for (const e of scope) counts.set(e.cat, (counts.get(e.cat) || 0) + 1);
    const active = ui.calCat || '';
    return `<nav class="cd-filters" aria-label="Filter by category">
      <button type="button" data-cal-cat="" aria-pressed="${!active}">All<b>${scope.filter(isOpen).length}</b></button>
      ${CATS.map(([id, label]) => `<button type="button" data-cal-cat="${id}" aria-pressed="${active === id}"${counts.get(id) ? '' : ' data-empty="true"'}>${dot(id)}${label}<b>${counts.get(id) || 0}</b></button>`).join('')}
    </nav>`;
  }

  /* One chip per thing: two contracts expiring on a date read as one line, not two. */
  function tidy(list) {
    const seen = new Set();
    return list.filter(e => {
      const key = `${e.title}|${Number.isFinite(e.start) ? e.start : 'all'}`;
      if (seen.has(key)) return false;
      seen.add(key); return true;
    });
  }

  /* ---------- month ------------------------------------------------------------------- */
  function monthBoard(s, sel, map, ui, weekday) {
    const first = monthStart(sel), last = monthEnd(sel);
    const start = first - dow(first), end = last + (6 - dow(last));
    const cells = [];
    for (let d = start; d <= end; d++) {
      const list = tidy((map.get(d) || []).filter(isOpen));
      const pending = list.some(e => e.status === 'pending');
      const labels = list.slice(0, 2);
      cells.push(`<button type="button" class="cd-cell${d < first || d > last ? ' is-out' : ''}${d === s.day ? ' is-today' : ''}${d === sel ? ' is-sel' : ''}${pending ? ' has-pending' : ''}" data-cal="${d}" aria-pressed="${d === sel}" aria-label="${esc(long(d))}, ${list.length} ${list.length === 1 ? 'entry' : 'entries'}"${d === s.day ? ' aria-current="date"' : ''}>
        <span class="cd-num">${at(d).getUTCDate()}</span>
        <span class="cd-dots">${list.slice(0, 4).map(e => dot(e.cat)).join('')}</span>
        <span class="cd-labels">${labels.map(e => `<span class="cd-label" data-cat="${esc(e.cat)}">${esc(e.title)}</span>`).join('')}${list.length > 2 ? `<span class="cd-more">+${list.length - 2}</span>` : ''}</span>
      </button>`);
    }
    return `<section class="cd-month">
      <div class="cd-weekdays">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(w => `<b>${w}</b>`).join('')}</div>
      <div class="cd-grid">${cells.join('')}</div>
      <p class="cd-month-foot">${ui.calCat ? `Showing <b>${catName(ui.calCat)}</b> only · <button type="button" class="cd-link" data-cal-cat="">show every category</button>` : `Every booking, deadline and fixture in ${MONTHS[at(sel).getUTCMonth()]}.`}</p>
    </section>`;
  }

  /* ---------- week -------------------------------------------------------------------- */
  function weekBoard(s, sel, map, ui) {
    const start = monday(sel);
    const cols = [];
    for (let i = 0; i < 7; i++) {
      const d = start + i, list = tidy((map.get(d) || []).filter(isOpen));
      const bookings = list.filter(e => e.kind === 'booking');
      const booked = bookings.reduce((n, e) => n + (e.dur || 1), 0);
      cols.push(`<section class="cd-wcol${d === s.day ? ' is-today' : ''}${d === sel ? ' is-sel' : ''}">
        <button type="button" class="cd-whead" data-cal="${d}" aria-pressed="${d === sel}"><b>${SHORT[at(d).getUTCDay()]}</b><span>${at(d).getUTCDate()}</span><small>${booked ? booked + 'h booked' : 'free'}</small></button>
        <div class="cd-wbody">${list.length ? list.map(e => `<button type="button" class="cd-chip" data-cal-event="${esc(e.id)}" data-cal="${d}" data-cat="${esc(e.cat)}" data-status="${esc(e.status)}"><time>${Number.isFinite(e.start) ? clock(e.start) : 'All day'}</time><span>${esc(e.title)}</span></button>`).join('') : `<p class="cd-wfree">Nothing booked</p>`}</div>
      </section>`);
    }
    return `<section class="cd-week">${cols.join('')}</section>`;
  }

  /* ---------- day --------------------------------------------------------------------- */
  function dayBoard(s, sel, map, ui) {
    const list = (map.get(sel) || []).filter(isOpen);
    const rows = timeline(s, sel, list);
    const busy = occupancy(rows);
    const now = sel === s.day ? g.TLDistrictLife.state(s).hour : null;
    const untimed = list.filter(e => !Number.isFinite(e.start));
    const freeRun = h => { let n = 0; for (let x = h; x < DAY_END && !busy.get(x); x++) n++; return n; };
    const hours = [];
    for (let h = DAY_START; h < DAY_END; h++) {
      const starting = rows.filter(r => r.start === h);
      const covered = rows.filter(r => r.start < h && (r.end || r.start + 1) > h);
      hours.push(`<div class="cd-hour${busy.get(h) ? ' is-busy' : ' is-free'}${now === h ? ' is-now' : ''}">
        <b>${clock(h)}</b>
        <div class="cd-hour-body">
          ${starting.map(r => `<article class="cd-block" data-cat="${esc(r.cat)}" data-status="${esc(r.status || '')}">
            <span class="cd-block-cat">${esc(catName(r.cat))}${r.dur ? ' · ' + r.dur + 'h' : ''}${r.place ? ' · ' + esc(r.place) : ''}</span>
            <b>${esc(r.title)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}
          </article>`).join('') || (covered.length ? `<p class="cd-cont">${covered.map(r => esc(r.title)).join(' · ')} <span>continues</span></p>` : (busy.get(h) ? '' : (() => { if (h > DAY_START && busy.get(h - 1)) { /* first free hour after an entry */ } else if (h > DAY_START) return ''; const n = freeRun(h); return n ? `<p class="cd-emptyslot">Free${n > 1 ? ` · ${n}h` : ''}</p>` : ''; })()))}
        </div>
      </div>`);
    }
    return `<section class="cd-day">
      ${untimed.length ? `<div class="cd-allday"><small>ALL DAY</small>${untimed.map(e => `<button type="button" class="cd-flag-row" data-cal-event="${esc(e.id)}" data-cat="${esc(e.cat)}">${dot(e.cat)}${esc(e.title)}</button>`).join('')}</div>` : ''}
      <div class="cd-hours">${hours.join('')}</div>
    </section>`;
  }

  /* ---------- rail -------------------------------------------------------------------- */
  function clockRail(s, evs, sel, decision) {
    const season = g.TLTurnover.season(s.day);
    const seen = new Set(), stops = [];
    for (const e of evs.filter(x => x.day >= s.day && ['fixture', 'deadline', 'pending', 'booked'].includes(x.status))
      .sort((a, b) => a.day - b.day || (IMPORTANCE[b.status] || 0) - (IMPORTANCE[a.status] || 0))) {
      const key = e.title;
      if (seen.has(key)) continue;
      seen.add(key); stops.push(e);
      if (stops.length === 4) break;
    }
    const d = at(s.day);
    return `<section class="cd-clock">
      <header><small>SEASON CLOCK</small><b>Week ${Math.floor(s.day / 7) + 1}</b></header>
      <p class="cd-clock-day"><strong>${esc(WEEKDAY[d.getUTCDay()])}</strong><span>${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}</span></p>
      <p class="cd-clock-season">Season ${season}/${String(season + 1).slice(-2)} · matchday ${clock(g.TLDistrictLife.state(s).hour)} · energy ${g.TLDistrictLife.state(s).energy}<span>/100</span></p>
      ${stops.length ? `<ol class="cd-stops">${stops.map(e => `<li data-cat="${esc(e.cat)}"><button type="button" data-cal="${e.day}"><span>${esc(shortDate(e.day))}</span><b>${esc(e.title)}</b><small>${esc(rel(e.day - s.day))}</small></button></li>`).join('')}</ol>` : '<p class="cd-clock-quiet">Nothing scheduled ahead.</p>'}
      <div class="cd-clock-foot">
        ${decision ? (decision[0] === 'match'
          ? `<button type="button" class="cd-decision" data-life="leagueMatch">Complete the match</button>`
          : `<button type="button" class="cd-decision" data-life="go" data-v="${esc(decision[3])}">${esc(decision[1])}</button>`) : ''}
        <p>Continue stops on matchdays, bookings, deadlines and decisions. It will not skip them.</p>
      </div>
    </section>`;
  }

  function upcoming(evs, s, ui) {
    const list = evs.filter(e => e.day >= s.day && isOpen(e) && e.status !== 'scheduled')
      .map(e => ({ ...e, score: (IMPORTANCE[e.status] || 20) - Math.max(0, e.day - s.day) * 0.8 }))
      .sort((a, b) => b.score - a.score).slice(0, 6);
    const later = evs.filter(e => e.day >= s.day && isOpen(e) && e.status === 'scheduled')
      .sort((a, b) => a.day - b.day).slice(0, 2);
    const rows = [...list, ...later.filter(x => !list.some(y => y.id === x.id))].sort((a, b) => a.day - b.day || (IMPORTANCE[b.status] || 0) - (IMPORTANCE[a.status] || 0)).slice(0, 7);
    return `<section class="cd-upcoming">
      <header><small>UPCOMING</small><b>${rows.length}</b></header>
      ${rows.length ? `<ol>${rows.map(e => `<li data-cat="${esc(e.cat)}" data-status="${esc(e.status)}"><button type="button" data-cal="${e.day}">
        <span class="cd-up-date">${at(e.day).getUTCDate()}<small>${MONTH3[at(e.day).getUTCMonth()]}</small></span>
        <span class="cd-up-body"><b>${esc(e.title)}</b><small>${esc(rel(e.day - s.day))}${e.sub ? ' · ' + esc(e.sub) : ''}</small></span>
        ${e.status === 'pending' || e.status === 'deadline' ? `<span class="cd-up-flag">${statusWord(e.status)}</span>` : ''}
      </button></li>`).join('')}</ol>` : '<p class="cd-quiet">Nothing on the horizon.</p>'}
    </section>`;
  }

  /* ---------- agenda ------------------------------------------------------------------ */
  function detailCard(e, s) {
    if (!e) return '';
    const rows = [];
    const add = (k, v) => { if (v) rows.push(`<div><dt>${k}</dt><dd>${v}</dd></div>`); };
    add('Category', esc(catName(e.cat)));
    add('Date', esc(long(e.day)));
    if (Number.isFinite(e.start)) add(e.kind === 'fixture' ? 'Kick-off' : 'Starts', `${clock(e.start)}${e.dur ? ` · ${e.dur}h` : ''}`);
    if (Number.isFinite(e.start) && e.end) add('Ends', clock(e.end));
    if (e.place) add('Location', esc(e.place));
    if (e.detail) {
      add('Competition', esc(e.detail.competition));
      add('Venue', esc(e.detail.venue));
      add('Status', e.detail.played ? `Played${e.detail.score ? ` · ${e.detail.score.join('–')}` : ''}` : (e.day === s.day ? 'Awaiting kick-off' : 'To be played'));
    } else {
      add('Status', esc(statusWord(e.status)));
    }
    if (e.sub) add('Detail', esc(e.sub));
    const travel = e.kind === 'booking' && e.appt ? bookingTravel(s, e.appt) : null;
    if (travel) add('Travel', `Leave ${clock(travel.depart)} · ${travel.hours}h · ${travel.fare ? money(travel.fare) + ' fare' : 'no fare'} · ${travel.energy} energy`);
    const actions = [];
    if (e.kind === 'booking') {
      const o = g.TLOfficePlanner.option(e.appt.id);
      actions.push(`<button type="button" data-unbook="${e.appt.hour}">Remove booking</button>`);
      if (e.day === s.day && g.TLDistrictLife.state(s).hour >= e.appt.hour) actions.push(`<button type="button" data-attend="${e.appt.hour}">${o?.place ? 'Take shift' : 'Open desk'}</button>`);
    }
    if (e.kind === 'fixture' && !e.detail?.played && e.day === s.day) actions.push(`<button type="button" class="cd-detail-primary" data-life="leagueMatch">Complete the match</button>`);
    if (e.kind === 'fixture') actions.push(`<button type="button" data-life="go" data-v="fixtures">Match preparation</button>`);
    if (e.kind === 'fixture' && e.detail?.played) actions.push(`<button type="button" data-life="go" data-v="fixtures">Match report</button>`);
    if (e.kind === 'deadline') actions.push(`<button type="button" data-life="go" data-v="${e.title.includes('squad-list') || e.title.includes('League entry') ? 'create' : 'contracts'}">Open the desk</button>`);
    if (e.kind === 'bid') actions.push(`<button type="button" data-life="go" data-v="bids">Open negotiation table</button>`);
    if (e.kind === 'press' || e.kind === 'interview' || e.kind === 'decision' && e.page === 'interviewDesk') actions.push(`<button type="button" data-life="go" data-v="${esc(e.page || 'interviewDesk')}">Open the media room</button>`);
    if (e.kind === 'plan') actions.push(`<button type="button" data-life="go" data-v="inbox">Read the correspondence</button>`);
    if (e.kind === 'invite') actions.push(`<button type="button" data-life="go" data-v="neighbourhood">Community desk</button>`);
    return `<article class="cd-detail" data-cat="${esc(e.cat)}">
      <header><div>${dot(e.cat)}<small>${esc(catName(e.cat))} · ${esc(statusWord(e.status))}</small><h4>${esc(e.title)}</h4></div><button type="button" class="cd-detail-close" data-cal-event="${esc(e.id)}" aria-label="Close the detail">Close</button></header>
      <dl>${rows.join('')}</dl>
      ${actions.length ? `<div class="cd-detail-actions">${actions.join('')}</div>` : ''}
    </article>`;
  }

  function agenda(s, sel, map, ui, allEvs) {
    const everything = (map.get(sel) || []).slice();
    const rows = everything.filter(isOpen);
    const hidden = ui.calCat ? everything.filter(e => e.cat !== ui.calCat && isOpen(e)).length : 0;
    const shown = ui.calCat ? rows.filter(e => e.cat === ui.calCat) : rows;
    const bookings = shown.filter(e => e.kind === 'booking');
    const booked = bookings.reduce((n, e) => n + (e.dur || 1), 0);
    const free = Math.max(0, (DAY_END - DAY_START) - booked);
    const selected = ui.ev && shown.concat(rows).find(e => e.id === ui.ev);
    const isFuture = sel > s.day;
    const pending = shown.find(e => e.status === 'pending');
    return `<section class="cd-agenda" id="calendar-agenda">
      <header class="cd-agenda-head">
        <div><small>DAY AGENDA</small><h3>${esc(long(sel))}</h3>
          <p>${shown.length ? `${shown.length} ${shown.length === 1 ? 'entry' : 'entries'} · ${booked}h booked · ${free}h free` : 'Nothing booked'}</p></div>
        <div class="cd-agenda-tools">
          ${pending ? `<button type="button" class="cd-flag-btn" data-life="go" data-v="${esc(pending.page || (pending.kind === 'bid' ? 'bids' : pending.kind === 'press' || pending.kind === 'interview' ? 'interviewDesk' : 'day'))}">Resolve: ${esc(pending.title)}</button>` : ''}
          ${isFuture ? `<button type="button" data-book="family">Family time</button><button type="button" data-book="date">Date night · L20</button>` : ''}
          <button type="button" data-life="advance">Advance one day</button>
        </div>
      </header>
      ${shown.length ? `<ol class="cd-rows">${shown.map(e => eventRow(e, s, { selected: ui.ev })).join('')}</ol>` : `<div class="cd-free">
        <b>${ui.calCat ? `No ${catName(ui.calCat).toLowerCase()} entries` : 'The day is free'}</b>
        <p>${ui.calCat ? `${hidden} other ${hidden === 1 ? 'entry is' : 'entries are'} hidden by the filter. <button type="button" class="cd-link" data-cal-cat="">Show every category</button>` : 'Nothing is booked. Fill the day with work, a desk visit or time at home.'}</p>
        ${ui.calCat ? '' : `<div class="cd-free-actions">
          <button type="button" data-cal-pick="shift:porter">Book a shift</button>
          <button type="button" data-cal-pick="scouting">Scout players</button>
          <button type="button" data-cal-pick="tactics">Tactics session</button>
          <button type="button" data-cal-pick="household">Household plans</button>
          <button type="button" data-cal-pick="finance">Review accounts</button>
        </div>`}
      </div>`}
      ${hidden && shown.length ? `<p class="cd-hidden-note">${hidden} more ${hidden === 1 ? 'entry' : 'entries'} hidden by the category filter · <button type="button" class="cd-link" data-cal-cat="">show all</button></p>` : ''}
      ${detailCard(selected, s)}
    </section>`;
  }

  /* ---------- planner ---------------------------------------------------------------- */
  const GROUPS = [
    ['work', 'Work opportunities'],
    ['football', 'Football & club'],
    ['club', 'Club & board'],
    ['transfers', 'Scouting & transfers'],
    ['career', 'Career & job market'],
    ['personal', 'Personal life'],
    ['finance', 'Finance'],
    ['social', 'Social & community'],
    ['admin', 'Administration']
  ];
  const GROUP_OF = {};
  GROUPS.forEach(([group]) => { GROUP_OF[group] = group; });
  Object.assign(GROUP_OF, {
    training: 'football', tactics: 'football', squad: 'football', planner: 'football', dynamics: 'football',
    medical: 'football', development: 'football', fixtures: 'football',
    vision: 'club', staff: 'club', clubPromises: 'club', club: 'club', league: 'club',
    scouting: 'transfers', transfers: 'transfers', bids: 'transfers', atlas: 'transfers',
    interviewDesk: 'career', jobs: 'career', succession: 'career', profile: 'career', create: 'career',
    household: 'personal', legacy: 'personal', people: 'personal',
    finance: 'finance',
    social: 'social', neighbourhood: 'social', district: 'social',
    inbox: 'admin', kitOffice: 'admin'
  });

  function groupOf(id) {
    if (String(id).startsWith('shift:')) return 'work';
    return GROUP_OF[id] || 'club';
  }

  function rowFacts(s, o) {
    if (String(o.id).startsWith('shift:')) {
      const job = g.TLDistrictLife.jobs[o.id.slice(6)];
      if (job) return [`${job[3]}h`, g.TLDistrictLife.places[job[1]][0], money(g.TLFASeason.rate(s, s.profile.nation, job[2], 'wages')), `${job[4]} energy`];
      return [`${o.duration}h`];
    }
    return [`${o.duration}h`, 'At your desk', `${clock(o.start)}–${clock(o.end)}`];
  }

  function activityFacts(s, o) {
    const out = [];
    if (String(o.id).startsWith('shift:')) {
      const key = o.id.slice(6), job = g.TLDistrictLife.jobs[key];
      if (job) {
        const [, place, base, hours, energy] = job;
        out.push(`${hours}h`);
        out.push(`${clock(o.start)}–${clock(o.end)} start window`);
        out.push(g.TLDistrictLife.places[place][0]);
        out.push(`${energy} energy`);
        out.push(`${money(g.TLFASeason.rate(s, s.profile.nation, base, 'wages'))} wage`);
      }
    } else {
      out.push(`${o.duration}h`, 'At your desk', `${clock(o.start)}–${clock(o.end)}`);
    }
    return out;
  }

  function planner(s, sel, ui) {
    const past = sel < s.day;
    const group = ui.planCat || 'work';
    const choices = g.TLOfficePlanner.choices();
    const counts = new Map();
    for (const c of choices) {
      const k = groupOf(c.id);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    const items = choices.filter(c => groupOf(c.id) === group);
    const pick = ui.pick ? g.TLOfficePlanner.option(ui.pick) : null;
    const slots = pick && !past ? g.TLOfficePlanner.slots(s, sel, pick.id) : [];
    const chosen = pick && Number.isInteger(ui.slot) ? slots.find(x => x.hour === ui.slot) : null;
    const state = g.TLDistrictLife.state(s);
    const travelFor = pick && String(pick.id).startsWith('shift:') && pick.place
      ? g.TLDistrictLife.route(s, pick.place) : null;
    const wallet = s.cash;

    /* chosen activity brief */
    let brief = '<p class="cd-quiet">Pick an activity to see its hours, travel and cost.</p>';
    if (pick) {
      const facts = activityFacts(s, pick);
      brief = `<article class="cd-brief" data-kind="${esc(group)}">
        <small>SELECTED ACTIVITY</small>
        <h4>${esc(pick.label)}</h4>
        <ul class="cd-facts">${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
        ${travelFor ? `<p class="cd-travel-note">${travelFor.hours ? `Travel ${travelFor.hours}h from where you are now · ${travelFor.fare ? money(travelFor.fare) + ' fare' : 'free'} · ${travelFor.energy} energy` : 'No journey needed from where you are now'}.</p>` : '<p class="cd-travel-note">No travel: the desk comes to you.</p>'}
        <p class="cd-energy">Energy ${state.energy}<span>/100</span>${String(pick.id).startsWith('shift:') ? ` · the shift itself needs ${g.TLDistrictLife.jobs[pick.id.slice(6)]?.[4] ?? 0}` : ''}</p>
      </article>`;
    }

    /* slots */
    let slotBlock = '';
    if (pick) {
      if (past) slotBlock = `<p class="cd-slot-empty">That date has passed. Choose today or a later day to book.</p>`;
      else if (!slots.length) slotBlock = `<p class="cd-slot-empty">No reachable slot on ${esc(shortDate(sel))}. Every hour is taken, or the journey does not fit. Try another day.</p>`;
      else slotBlock = `<div class="cd-slot-grid" role="group" aria-label="Available start times">${slots.map(x => `<button type="button" class="cd-slot" data-cal-slot="${x.hour}" aria-pressed="${ui.slot === x.hour}">
        <b>${clock(x.hour)}</b><span>to ${clock(x.end)}</span>${x.trip?.hours ? `<small>Leave ${clock(x.depart)} · ${x.trip.hours}h${x.trip.fare ? ' · ' + money(x.trip.fare) : ''}</small>` : '<small>No travel</small>'}
      </button>`).join('')}</div>`;
    }

    /* review + confirm */
    let review = '<p class="cd-quiet">Choose a start time to review the booking.</p>';
    if (pick && chosen) {
      const fare = chosen.trip?.fare || 0;
      review = `<article class="cd-review">
        <small>BOOKING REVIEW</small>
        <h4>${esc(pick.label)}</h4>
        <dl>
          <div><dt>Date</dt><dd>${esc(shortDate(sel))}</dd></div>
          <div><dt>Time</dt><dd>${span(chosen.hour, chosen.end)} · ${pick.duration}h</dd></div>
          <div><dt>Journey</dt><dd>${chosen.trip?.hours ? `Leave ${clock(chosen.depart)} · ${chosen.trip.hours}h · ${chosen.trip.energy} energy` : 'No travel needed'}</dd></div>
          <div><dt>Fare</dt><dd>${fare ? money(fare) + ` of ${money(wallet)} in your wallet` : 'Free'}</dd></div>
          <div><dt>Energy</dt><dd>${state.energy} now, ${Math.max(0, state.energy - (chosen.trip?.energy || 0))} after the journey</dd></div>
        </dl>
        <form data-appointment>
          <input type="hidden" name="id" value="${esc(pick.id)}">
          <input type="hidden" name="hour" value="${chosen.hour}">
          <button type="submit" class="cd-confirm">Confirm booking</button>
        </form>
        <p class="cd-review-note">Continue performs the journey, pays the fare and deducts the energy. A clash is refused before it is saved.</p>
      </article>`;
    }

    const booked = ui.booked && (s.appointments || []).find(a => a.day === sel && a.hour === ui.booked.hour && a.id === ui.booked.id);
    const bookedOpt = booked ? g.TLOfficePlanner.option(booked.id) : null;
    return `<section class="cd-planner" id="calendar-planner">
      <header class="cd-planner-head">
        <div><small>BOOK TIME</small><h3>${esc(past ? shortDate(sel) : 'Plan ' + shortDate(sel))}</h3>
          <p>${past ? 'This date has passed. Booking is closed.' : `${Math.max(0, (DAY_END - DAY_START) - (s.appointments || []).filter(a => a.day === sel).reduce((n, a) => n + ((g.TLOfficePlanner.option(a.id)?.duration) || 1), 0))} free hours · wallet ${money(wallet)} · energy ${state.energy}`}</p></div>
        <span class="cd-planner-day">${esc(rel(sel - s.day))}</span>
      </header>
      ${booked ? `<div class="cd-booked" role="status"><b>${esc(bookedOpt?.label || 'Booking')} booked</b><span>${esc(shortDate(sel))} · ${span(booked.hour, booked.hour + (bookedOpt?.duration || 1))}${bookedOpt?.place ? ' · ' + esc(g.TLDistrictLife.places[bookedOpt.place][0]) : ''}</span><button type="button" data-cal-booked-clear>Book another</button></div>` : ''}
      <nav class="cd-groups" aria-label="Activity categories">${GROUPS.map(([id, label]) => `<button type="button" data-cal-plan-cat="${id}" aria-pressed="${group === id}"${counts.get(id) ? '' : ' data-empty="true"'}>${label}<b>${counts.get(id) || 0}</b></button>`).join('')}</nav>
      <div class="cd-planner-body">
        <ul class="cd-acts">${items.map(o => `<li><button type="button" data-cal-pick="${esc(o.id)}" aria-pressed="${ui.pick === o.id}">
          <span class="cd-act-name">${esc(o.label)}</span>
          <span class="cd-act-meta">${rowFacts(s, o).map(esc).join(' · ')}</span>
        </button></li>`).join('')}</ul>
        <div class="cd-pick">${brief}<div class="cd-slots">${slotBlock}</div></div>
        <div class="cd-review-wrap">${review}</div>
      </div>
    </section>`;
  }

  /* ---------- render ------------------------------------------------------------------ */
  function render(s, ui = {}) {
    const sel = Number.isInteger(ui.day) ? ui.day : s.day;
    const view = ['month', 'week', 'day'].includes(ui.calView) ? ui.calView : 'month';
    const all = events(s);
    const map = byDay(all);
    const scopeDays = view === 'month' ? [monthStart(sel), monthEnd(sel)] : view === 'week' ? [monday(sel), monday(sel) + 6] : [sel, sel];
    const scope = all.filter(e => e.day >= scopeDays[0] && e.day <= scopeDays[1]);
    if (ui.calCat && !CATLABEL[ui.calCat]) ui.calCat = '';
    const filtered = ui.calCat ? scope.filter(e => e.cat === ui.calCat) : scope;
    const filteredMap = ui.calCat ? byDay(filtered) : map;
    let decision = null;
    try { decision = g.TLGuide?.decision?.(s, g.TLCareerClock?.matchday) || null; } catch { decision = null; }
    const board = view === 'month' ? monthBoard(s, sel, filteredMap, ui)
      : view === 'week' ? weekBoard(s, sel, filteredMap, ui)
        : dayBoard(s, sel, filteredMap, ui);
    return `<section class="cdesk" data-view="${view}" data-club="${s.club ? 'yes' : 'no'}">
      ${head(s, ui, sel, view, scope)}
      ${filters(ui, scope)}
      <div class="cdesk-main">
        <div class="cdesk-board">${board}</div>
        <aside class="cdesk-rail">${clockRail(s, all, sel, decision)}${upcoming(all, s, ui)}</aside>
        ${agenda(s, sel, map, ui, all)}
        ${planner(s, sel, ui)}
      </div>
    </section>`;
  }

  const api = { render, events, categories: CATS, groupOf, groups: GROUPS, planMeta };
  g.TLCalendarDesk = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
