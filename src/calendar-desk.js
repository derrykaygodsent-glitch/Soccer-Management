/* Touchline 26 · the manager's calendar: one diary for the football, the career and the home.
   Every entry is read from the save that already owns it. The planner books through
   TLOfficePlanner, so travel, fares, energy and conflicts stay exactly where they were. */
(function (g) {
  'use strict';
  const W = g.TLManagerLife, U = g.TLClubUI;
  const esc = U.esc;
  const MS = 864e5, EPOCH = Date.UTC(2026, 6, 1);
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

  /* ---------- what sort of appointment is this ---------------------------------------
     The category says which part of the manager's life an entry belongs to; the type says
     what kind of day it asks for. A matchday, a practice, a registration deadline and a
     board review all reach the same diary, so the type has to read at a glance. */
  const KIND_LABEL = {
    fixture: 'Matchday', deadline: 'Deadline', booking: 'Booking', bid: 'Transfer',
    press: 'Media', interview: 'Interview', invite: 'Community', trip: 'Scouting',
    practice: 'Practice', enterprise: 'Money', travel: 'Travel', decision: 'Needs you'
  };
  const PLAN_TAG = {
    'Team practice': 'Training',
    'Playing-time review': 'Squad',
    'Press conference': 'Media',
    'Reporter follow-up': 'Media',
    'Application review': 'Career',
    'Board decision': 'Board',
    'Board progress review': 'Board',
    'Founders’ meeting': 'Board',
    'Director negotiation reply': 'Board',
    'FA founding review': 'Registration',
    'FA squad-list deadline': 'Registration',
    'League entry opens': 'Registration',
    'Transfer registration': 'Registration',
    'Contract decision': 'Contracts',
    'Contract expires': 'Contracts',
    'Ground lease ends': 'Ground',
    'Stadium handover': 'Ground',
    'Promise deadline': 'Promise',
    'Personal loan payment': 'Money',
    'Bank deposit matures': 'Money',
    'Venture payout': 'Money',
    'Stall takings': 'Money',
    'Rent renewal': 'Home',
    'Household essentials': 'Home',
    'Family arrival': 'Home',
    'House handover': 'Home',
    'Date night': 'Home',
    'Family time': 'Home',
    'Paid shift': 'Shift',
    'Scouting reply': 'Scouting',
    'Contact follow-up': 'Scouting',
    'Scouting trip begins': 'Scouting',
    'Return flight': 'Travel',
    'Preseason friendly': 'Friendly'
  };
  function tagOf(e) {
    if (e.kind === 'plan') return PLAN_TAG[e.title] || catName(e.cat);
    if (e.kind === 'booking') return String(e.appt?.id || '').startsWith('shift:') ? 'Shift' : 'Desk';
    return KIND_LABEL[e.kind] || catName(e.cat);
  }

  const needsYou = e => e.status === 'pending';
  const rank = e => (IMPORTANCE[e.status] ?? 20);
  const order = list => list.slice().sort((a, b) => rank(b) - rank(a) || (a.start ?? 24) - (b.start ?? 24) || String(a.title).localeCompare(String(b.title)));

  const endOf = r => (Number.isFinite(r.end) ? r.end : r.start + (r.dur || 1));

  /* The agenda reads down the clock: all-day commitments first, then the day in order. */
  const agendaOrder = list => list.slice().sort((a, b) => {
    const x = Number.isFinite(a.start) ? a.start : -1, y = Number.isFinite(b.start) ? b.start : -1;
    return x - y || rank(b) - rank(a) || String(a.title).localeCompare(String(b.title));
  });

  /* Two appointments in the same hour, or a journey that someone forgot to leave room for. */
  function conflicts(rows) {
    const timed = rows.filter(r => Number.isFinite(r.start)).sort((a, b) => a.start - b.start);
    const hits = [];
    for (let i = 0; i < timed.length; i++) {
      for (let j = i + 1; j < timed.length; j++) {
        const a = timed[i], b = timed[j];
        if (b.start >= endOf(a)) break;
        if (b.start < endOf(a)) hits.push([a, b]);
      }
    }
    return hits;
  }

  /* Side-by-side tracks for anything that overlaps, so two appointments stay visible. */
  function lanes(rows) {
    const sorted = rows.slice().sort((a, b) => a.start - b.start || endOf(b) - endOf(a));
    let group = [], groupEnd = -1;
    const flush = () => {
      const ends = [];
      for (const b of group) {
        let lane = ends.findIndex(end => end <= b.start);
        if (lane < 0) { lane = ends.length; ends.push(0); }
        ends[lane] = endOf(b);
        b.lane = lane;
      }
      for (const b of group) b.lanes = Math.max(1, ends.length);
      group = []; groupEnd = -1;
    };
    for (const b of sorted) {
      if (group.length && b.start >= groupEnd) flush();
      group.push(b); groupEnd = Math.max(groupEnd, endOf(b));
    }
    if (group.length) flush();
    for (const [a, b] of conflicts(sorted)) { a.clash = true; b.clash = true; }
    return sorted;
  }

  /* Time spent, counted once: two things at ten o'clock are still one hour of the day. */
  function busyHours(rows) {
    const spans = rows.filter(r => Number.isFinite(r.start)).map(r => [Math.max(DAY_START, r.start), Math.min(DAY_END, endOf(r))]).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
    let total = 0, cursor = DAY_START;
    for (const [a, b] of spans) { const from = Math.max(a, cursor); if (b > from) total += b - from; cursor = Math.max(cursor, b); }
    return total;
  }

  /* The open stretches of a day, in order, so nothing looks booked when it is not. */
  function freeRuns(rows) {
    const spans = rows.filter(r => Number.isFinite(r.start)).map(r => [Math.max(DAY_START, r.start), Math.min(DAY_END, endOf(r))]).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
    const out = [];
    let cursor = DAY_START;
    for (const [a, b] of spans) {
      if (a > cursor) out.push([cursor, a]);
      cursor = Math.max(cursor, b);
    }
    if (cursor < DAY_END) out.push([cursor, DAY_END]);
    return out.filter(([a, b]) => b - a >= 1);
  }

  const laneStyle = r => (r.lanes > 1
    ? ` style="margin-left:${((r.lane * 100) / r.lanes).toFixed(1)}%;margin-right:${(((r.lanes - 1 - r.lane) * 100) / r.lanes).toFixed(1)}%"`
    : '');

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
    staffApplication: ['case', 'Staff application', 'A department answers your application', 'deadline'],
    staffAssignment: ['case', 'Staff assignment', 'A piece of work is due on your desk', 'scheduled'],
    licence: ['club', 'FA founding review', 'The association reviews your club', 'scheduled'],
    founding: ['club', 'FA founding review', 'The association reviews your club', 'scheduled'],
    pressConference: ['career', 'Press conference', 'The media room expects you', 'scheduled'],
    founderClearance: ['career', 'Travel paperwork decision', 'Check your founding relocation file', 'scheduled'],
    founderDepart: ['career', 'Departure for new home', 'Airport check-in and passport control', 'booked'],
    founderArrive: ['career', 'Arrival in new country', 'Collect luggage and reach your accommodation', 'booked'],
    foundingPapers: ['club', 'Founding paperwork ready', 'Your local documents are ready for filing', 'scheduled'],
    flightHome: ['scouting', 'Return flight', 'You fly home from the scouting trip', 'scheduled'],
    friendlyReply: ['football', 'Friendly reply', 'A club answers your friendly request', 'scheduled']
  };

  const IMPORTANCE = { pending: 95, fixture: 90, deadline: 80, booked: 60, scheduled: 35, played: 0 };

  function planMeta(s, p) {
    if (p.kind === 'diary') {
      const id = String(p.id);
      if (id === 'shift') return ['work', 'Paid shift', 'A full day of paid work', 'booked'];
      if (id === 'family') return ['personal', 'Family time', 'A day set aside for family and friends', 'booked'];
      if (id === 'date') return ['personal', 'Date night', `An evening out · the ${(g.TLCurrency||require('./currency')).format(20)} is already paid`, 'booked'];
      return ['personal', 'Diary booking', id, 'booked'];
    }
    const base = PLAN[p.kind];
    if (!base) return ['personal', String(p.kind).replace(/([A-Z])/g, ' $1').trim(), 'Scheduled activity', 'scheduled'];
    let sub = base[2];
    const who = p.id && (s.people?.[p.id]?.name || W.pool.find(x => x.id === p.id)?.name);
    if (who) sub = who;
    else if (['application', 'decision', 'founding', 'licence', 'mandate', 'foundersMeeting', 'director'].includes(p.kind))
      sub = String(p.id || '').split('|')[0] || sub;
    else if (p.kind === 'founderDepart' && s.founderTravel?.depart) sub = g.TLFounderTravel.local(s.founderTravel.depart,s.founderTravel.from)+' local time';
    else if (p.kind === 'founderArrive' && s.founderTravel?.land) sub = g.TLFounderTravel.local(s.founderTravel.land,s.founderTravel.to)+' local time';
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
        if (t) rows.push({
          id: `travel:${day}:${t.depart}:${e.place || 'venue'}`, day, cat: 'travel', kind: 'travel',
          title: `Travel to ${e.place || 'the venue'}`, start: t.depart, end: e.start, dur: t.hours,
          place: e.place || null, sub: `${t.fare ? money(t.fare) : 'no fare'} · ${t.energy} energy`, travel: t
        });
      }
    }
    rows.sort((a, b) => a.start - b.start);
    return rows;
  }

  /* ---------- small pieces ------------------------------------------------------------ */
  const dot = cat => `<i class="cd-dot" data-cat="${esc(cat)}" aria-hidden="true"></i>`;
  const catName = cat => CATLABEL[cat] || (cat === 'travel' ? 'Travel' : 'Diary');
  const statusWord = st => ({ fixture: 'Fixture', booked: 'Confirmed', deadline: 'Deadline', pending: 'Needs you', scheduled: 'Scheduled', played: 'Played' }[st] || 'Scheduled');
  const isOpen = e => e.status !== 'played';

  function eventRow(e, s, opts = {}) {
    const dur = e.dur || (e.kind === 'fixture' ? 2 : 1);
    const when = Number.isFinite(e.start)
      ? `${clock(e.start)}–${clock(endOf({ ...e, dur }))} · ${dur}h`
      : 'All day';
    const travel = e.kind === 'booking' && e.appt ? bookingTravel(s, e.appt) : null;
    return `<li class="cd-row" data-cat="${esc(e.cat)}" data-status="${esc(e.status)}" data-kind="${esc(e.kind)}">
      <time class="cd-row-time">${Number.isFinite(e.start) ? esc(clock(e.start)) : '<span class="cd-row-any">All day</span>'}</time>
      <button type="button" class="cd-row-main" data-cal-event="${esc(e.id)}" aria-pressed="${opts.selected === e.id}">
        <span class="cd-row-title">${dot(e.cat)}${tagOf(e) === statusWord(e.status) ? '' : `<i class="cd-tag">${esc(tagOf(e))}</i>`}<b>${esc(e.title)}</b></span>
        <span class="cd-row-sub">${esc(when)}${e.sub ? ' · ' + esc(e.sub) : ''}</span>
        ${travel ? `<span class="cd-row-travel">Journey ${clock(travel.depart)} · ${travel.hours}h${travel.fare ? ' · ' + money(travel.fare) : ''} · ${travel.energy} energy</span>` : ''}
        ${e.clash ? '<span class="cd-row-clash">Clashes with another appointment</span>' : ''}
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
      const list = order(tidy((map.get(d) || []).filter(isOpen)));
      const pending = list.some(needsYou);
      const matchday = list.find(e => e.kind === 'fixture' && e.status !== 'played') || null;
      const deadline = list.some(e => e.status === 'deadline');
      const labels = list.slice(0, 3);
      const rest = list.length - labels.length;
      const label = (e) => `<span class="cd-label" data-cat="${esc(e.cat)}" data-kind="${esc(e.kind)}" data-status="${esc(e.status)}"${Number.isFinite(e.start) ? '' : ' data-any="1"'}>
          ${Number.isFinite(e.start) ? `<i class="cd-time">${clock(e.start)}</i>` : ''}<span class="cd-name">${esc(e.title)}</span>
        </span>`;
      const say = [`${long(d)}`, `${list.length} ${list.length === 1 ? 'entry' : 'entries'}`, pending ? 'needs you' : '', matchday ? `matchday ${matchday.title}` : '', deadline ? 'deadline' : ''].filter(Boolean).join(', ');
      cells.push(`<button type="button" class="cd-cell${d < first || d > last ? ' is-out' : ''}${d === s.day ? ' is-today' : ''}${d === sel ? ' is-sel' : ''}${pending ? ' has-pending' : ''}${matchday ? ' has-match' : ''}" data-cal="${d}" aria-pressed="${d === sel}" aria-label="${esc(say)}"${d === s.day ? ' aria-current="date"' : ''}>
        <span class="cd-cell-head"><span class="cd-num">${at(d).getUTCDate()}</span>${list.length > 1 ? `<span class="cd-count">${list.length}</span>` : ''}</span>
        <span class="cd-dots">${list.slice(0, 4).map(e => dot(e.cat)).join('')}</span>
        <span class="cd-labels">${labels.map(label).join('')}${rest ? `<span class="cd-more">+${rest} more</span>` : ''}</span>
      </button>`);
    }
    return `<section class="cd-month">
      <div class="cd-weekdays">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(w => `<b>${w}</b>`).join('')}</div>
      <div class="cd-grid">${cells.join('')}</div>
      <p class="cd-month-foot">${ui.calCat ? `Showing <b>${catName(ui.calCat)}</b> only · <button type="button" class="cd-link" data-cal-cat="">show every category</button>` : `Matchdays, deadlines, bookings and commitments in ${MONTHS[at(sel).getUTCMonth()]} · select a date to read its agenda.`}</p>
    </section>`;
  }

  /* One week block. Height is the duration; a clash keeps both appointments side by side. */
  function weekBlock(s, d, r) {
    const dur = Math.max(1, Math.round((endOf(r) - r.start) * 10) / 10);
    const when = `${clock(r.start)} · ${dur}h`;
    const pickable = r.kind === 'travel' ? '' : ` data-cal-event="${esc(r.id)}"`;
    const meta = r.kind === 'travel' ? `${when} · journey`
      : r.kind === 'fixture' ? `${when} · ${r.detail?.home ? 'home' : 'away'}`
      : `${when} · ${tagOf(r)}${r.place ? ' · ' + r.place : ''}`;
    return `<button type="button" class="cd-wblk" data-cat="${esc(r.cat)}" data-kind="${esc(r.kind || 'plan')}" data-status="${esc(r.status || '')}"${r.clash ? ' data-clash="1"' : ''} data-span="${Math.max(1, Math.ceil(endOf(r)) - Math.floor(r.start))}"${pickable} data-cal="${d}"${laneStyle(r)} aria-label="${esc(`${when} ${tagOf(r)} ${r.title}`)}">
      <b>${esc(r.title)}</b>
      <span>${esc(meta)}</span>
    </button>`;
  }

  /* ---------- week -------------------------------------------------------------------- */
  function weekBoard(s, sel, map, ui) {
    const start = monday(sel);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = start + i;
      const list = tidy((map.get(d) || []).filter(isOpen));
      const rows = timeline(s, d, list.filter(e => Number.isFinite(e.start)));
      const allDay = order(list.filter(e => !Number.isFinite(e.start)));
      const busy = busyHours(rows);
      const clashes = conflicts(rows);
      days.push({ d, list, rows: lanes(rows), allDay, busy, clashes, free: Math.max(0, (DAY_END - DAY_START) - busy) });
    }
    const hourRows = [];
    for (let h = DAY_START; h < DAY_END; h++) hourRows.push(`<span class="cd-wline" style="grid-column:2 / -1;grid-row:${h - DAY_START + 3}" aria-hidden="true"></span><span class="cd-whour" style="grid-column:1;grid-row:${h - DAY_START + 3}" aria-hidden="true">${clock(h)}</span>`);
    const tracks = days.map((c, i) => `<span class="cd-wcol${c.d === s.day ? ' is-today' : ''}${c.d === sel ? ' is-sel' : ''}" style="grid-column:${i + 2};grid-row:3 / -1" aria-hidden="true"></span>`).join('');
    const heads = days.map((c, i) => `<button type="button" class="cd-whead${c.d === s.day ? ' is-today' : ''}${c.d === sel ? ' is-sel' : ''}" data-cal="${c.d}" style="grid-column:${i + 2};grid-row:1" aria-pressed="${c.d === sel}">
        <span class="cd-whead-day">${SHORT[at(c.d).getUTCDay()]} ${at(c.d).getUTCDate()}</span>
        <span class="cd-whead-load">${c.busy ? `${c.busy}h booked` : 'Free'}</span>
        ${c.clashes.length ? `<span class="cd-whead-clash">${c.clashes.length} clash${c.clashes.length === 1 ? '' : 'es'}</span>` : (c.busy ? `<span class="cd-whead-free">${c.free}h free</span>` : '')}
      </button>`).join('');
    const lane = days.map((c, i) => `<div class="cd-wlane" style="grid-column:${i + 2};grid-row:2">
        ${c.allDay.length ? c.allDay.map(e => `<button type="button" class="cd-chip" data-cal-event="${esc(e.id)}" data-cal="${c.d}" data-cat="${esc(e.cat)}" data-kind="${esc(e.kind)}" data-status="${esc(e.status)}"><i>${esc(tagOf(e))}</i><b>${esc(e.title)}</b></button>`).join('') : ''}
      </div>`).join('');
    const blocks = days.map((c, i) => c.rows.map(r => `<span class="cd-wcell" style="grid-column:${i + 2};grid-row:${Math.max(1, Math.floor(r.start) - DAY_START + 3)} / span ${Math.max(1, Math.min(DAY_END - DAY_START, Math.ceil(endOf(r)) - Math.floor(r.start)))}">${weekBlock(s, c.d, r)}</span>`).join('')).join('');
    const catalog = days.map((c, i) => `<span class="cd-wcol-foot" style="grid-column:${i + 2};grid-row:${DAY_END - DAY_START + 3}">${c.list.length ? `${c.list.length} ${c.list.length === 1 ? 'entry' : 'entries'}` : 'Nothing booked'}</span>`).join('');
    return `<section class="cd-week">
      <div class="cd-wk" style="grid-template-rows:auto auto repeat(${DAY_END - DAY_START}, var(--cd-wrow, 26px)) auto">
        <div class="cd-wcorner" style="grid-column:1;grid-row:1"><small>WEEK ${Math.floor(sel / 7) + 1}</small></div>
        ${heads}
        <div class="cd-wanylabel" style="grid-column:1;grid-row:2">All day</div>
        ${lane}
        ${hourRows.join('')}
        ${tracks}
        ${blocks}
        ${catalog}
      </div>
      <p class="cd-week-foot">${days.reduce((n, c) => n + c.busy, 0)}h committed across the week${ui.calCat ? ` · <i class="cd-filtered">filtered to ${esc(catName(ui.calCat))}</i>` : ''}${days.some(c => c.clashes.length) ? (() => { const n = days.reduce((k, c) => k + c.clashes.length, 0); return ` · <b>${n} ${n === 1 ? 'appointment overlaps' : 'appointments overlap'}</b>`; })() : ''} · bar height is the time an appointment takes, dashed bars are journeys.</p>
    </section>`;
  }

  /* ---------- day --------------------------------------------------------------------- */
  function dayBoard(s, sel, map, ui) {
    const list = (map.get(sel) || []).filter(isOpen);
    const rows = lanes(timeline(s, sel, list.filter(e => Number.isFinite(e.start))));
    const busy = busyHours(rows);
    const now = sel === s.day ? g.TLDistrictLife.state(s).hour : null;
    const untimed = order(list.filter(e => !Number.isFinite(e.start)));
    const clashes = conflicts(rows);
    const free = freeRuns(rows);
    const travel = rows.filter(r => r.kind === 'travel').reduce((n, r) => n + (endOf(r) - r.start), 0);

    const hourLines = [];
    for (let h = DAY_START; h < DAY_END; h++) {
      hourLines.push(`<span class="cd-dline" style="grid-row:${h - DAY_START + 1}" aria-hidden="true"></span><b class="cd-dhour${now === h ? ' is-now' : ''}" style="grid-row:${h - DAY_START + 1}">${clock(h)}</b>`);
    }
    const gaps = free.map(([a, b]) => `<span class="cd-gap" style="grid-row:${a - DAY_START + 1} / span ${Math.max(1, b - a)}"><i>Free</i>${b - a}h <span>${clock(a)}–${clock(b)}</span></span>`).join('');
    const blocks = rows.map(r => `<span class="cd-dslot" style="grid-row:${Math.max(1, Math.floor(r.start) - DAY_START + 1)} / span ${Math.max(1, Math.min(DAY_END - DAY_START, Math.ceil(endOf(r)) - Math.floor(r.start)))}">${dayBlock(s, sel, r)}</span>`).join('');
    const nowLine = now !== null && now >= DAY_START && now < DAY_END
      ? `<span class="cd-nowline" style="grid-row:${now - DAY_START + 1}" aria-hidden="true"><i>now ${clock(now)}</i></span>` : '';
    return `<section class="cd-day">
      <p class="cd-day-strip"><b>${busy}h</b> committed${travel ? ` (${travel}h of it travelling)` : ''}<span>·</span><b>${Math.max(0, (DAY_END - DAY_START) - busy)}h</b> free${clashes.length ? `<span>·</span><em>${clashes.length} overlap${clashes.length === 1 ? '' : 's'}</em>` : ''}${ui.calCat ? `<span>·</span><i class="cd-filtered">filtered to ${esc(catName(ui.calCat))}</i>` : ''}</p>
      ${untimed.length ? `<div class="cd-allday"><small>ALL DAY</small>${untimed.map(e => `<button type="button" class="cd-flag-row" data-cat="${esc(e.cat)}" data-kind="${esc(e.kind)}" data-cal-event="${esc(e.id)}">${dot(e.cat)}<i>${esc(tagOf(e))}</i>${esc(e.title)}</button>`).join('')}</div>` : ''}
      <div class="cd-tl">${hourLines.join('')}${gaps}${blocks}${nowLine}</div>
    </section>`;
  }

  function dayBlock(s, sel, r) {
    const dur = Math.max(1, Math.round((endOf(r) - r.start) * 10) / 10);
    const span = Math.max(1, Math.min(DAY_END - DAY_START, Math.ceil(endOf(r)) - Math.floor(r.start)));
    const travelRow = r.kind === 'travel';
    if (travelRow) {
      return `<button type="button" class="cd-block" data-cat="travel" data-kind="travel" data-span="${span}" data-cal="${sel}"${laneStyle(r)}>
        <span class="cd-block-cat">Journey${r.sub ? ' · ' + esc(r.sub) : ''}</span>
        <b>${esc(r.title)}</b>
      </button>`;
    }
    const meta = r.kind === 'fixture'
      ? `${clock(r.start)}–${clock(endOf(r))} · ${dur}h · ${r.detail?.home ? 'Home' : 'Away'}`
      : [clock(r.start) + '–' + clock(endOf(r)), `${dur}h`, r.place || ''].filter(Boolean).join(' · ');
    const prep = r.kind === 'fixture' && r.status !== 'played' ? '<small class="cd-block-prep">Team sheet and tactics before kick-off</small>' : '';
    const pickable = r.kind === 'travel' ? '' : ` data-cal-event="${esc(r.id)}"`;
    return `<button type="button" class="cd-block" data-cat="${esc(r.cat)}" data-kind="${esc(r.kind || 'plan')}" data-status="${esc(r.status || '')}"${r.clash ? ' data-clash="1"' : ''} data-span="${span}"${pickable} data-cal="${sel}"${laneStyle(r)}>
      <span class="cd-block-cat">${esc(tagOf(r))}${travelRow && r.sub ? ' · ' + esc(r.sub) : ''}</span>
      <b>${esc(r.title)}</b>
      <span class="cd-block-meta">${esc(meta)}</span>${prep}
    </button>`;
  }

  /* ---------- rail -------------------------------------------------------------------- */
  /* The FA's own calendar: two dates every manager has to hit, whatever else is in the diary. */
  function faFacts(s) {
    if (!s.club?.name || s.legacy?.exit) return [];
    const nation = s.club.owner ? s.profile?.nation
      : Object.keys(W.nations || {}).find(n => (W.nations[n] || []).includes(s.club.name)) || s.profile?.nation;
    if (!nation) return [];
    try {
      const info = g.TLFASeason.windowInfo(s, nation);
      const out = [];
      if (info.open >= s.day) out.push(['League entry opens', info.open, 'File the application before the squad list is due']);
      if (info.lock >= s.day) out.push(['Squad list due', info.lock, 'One goalkeeper and ten outfield players']);
      if (info.opening >= s.day) out.push(['Season opens', info.opening, `${g.TLFASeason.leagueName(s, nation, info.year)} starts`]);
      return out;
    } catch { return []; }
  }

  function clockRail(s, evs, sel, decision) {
    const season = g.TLTurnover.season(s.day);
    const facts = faFacts(s);
    const held = new Set(facts.map(f => f[0]));
    const seen = new Set(), stops = [];
    for (const e of evs.filter(x => x.day >= s.day && ['fixture', 'deadline', 'pending', 'booked'].includes(x.status))
      .filter(x => !held.has(x.title))
      .sort((a, b) => a.day - b.day || rank(b) - rank(a))) {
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
      ${stops.length ? `<ol class="cd-stops">${stops.map(e => `<li data-cat="${esc(e.cat)}" data-kind="${esc(e.kind)}"><button type="button" data-cal="${e.day}">
        <span>${esc(shortDate(e.day))} · ${esc(tagOf(e))}</span><b>${esc(e.title)}</b><small>${esc(rel(e.day - s.day))}${e.sub ? ' · ' + esc(e.sub) : ''}</small>
      </button></li>`).join('')}</ol>` : '<p class="cd-clock-quiet">Nothing scheduled ahead.</p>'}
      ${facts.length ? `<div class="cd-facts-block"><small>REGISTRATION &amp; SEASON</small><ul>${facts.map(([name, day, note]) => `<li><button type="button" data-cal="${day}"><span>${esc(shortDate(day))}</span><b>${esc(name)}</b><small>${esc(note)}</small></button></li>`).join('')}</ul></div>` : ''}
      <div class="cd-clock-foot">
        ${decision ? (decision[0] === 'match'
          ? `<button type="button" class="cd-decision" data-life="leagueMatch">Complete the match</button>`
          : `<button type="button" class="cd-decision" data-life="go" data-v="${esc(decision[3])}">${esc(decision[1])}</button>`) : ''}
        <p>Continue stops on matchdays, bookings, deadlines and decisions. It will not skip them.</p>
      </div>
    </section>`;
  }

  function upcoming(evs, s, ui) {
    const ahead = evs.filter(e => e.day >= s.day && isOpen(e));
    const scored = ahead.map(e => ({ ...e, score: rank(e) - Math.max(0, e.day - s.day) * 0.9 })).sort((a, b) => b.score - a.score);
    const picked = [], seen = new Set();
    for (const e of scored) {
      const key = `${e.day}:${e.title}`;
      if (seen.has(key)) continue;
      seen.add(key); picked.push(e);
      if (picked.length === 8) break;
    }
    const rows = picked.sort((a, b) => a.day - b.day || rank(b) - rank(a));
    const urgent = rows.filter(needsYou).length, due = rows.filter(e => e.status === 'deadline').length;
    return `<section class="cd-upcoming">
      <header><small>UPCOMING</small><b>${urgent ? `${urgent} ${urgent === 1 ? 'needs' : 'need'} you` : due ? `${due} deadline${due === 1 ? '' : 's'}` : `${rows.length} ahead`}</b></header>
      ${rows.length ? `<ol>${rows.map(e => `<li data-cat="${esc(e.cat)}" data-status="${esc(e.status)}" data-kind="${esc(e.kind)}"><button type="button" data-cal="${e.day}">
        <span class="cd-up-date">${at(e.day).getUTCDate()}<small>${MONTH3[at(e.day).getUTCMonth()]}</small></span>
        <span class="cd-up-body"><b>${esc(e.title)}</b><small><i>${esc(rel(e.day - s.day))}</i> · ${esc(tagOf(e))}${e.sub ? ' · ' + esc(e.sub) : ''}</small></span>
        ${e.status === 'pending' || e.status === 'deadline' ? `<span class="cd-up-flag">${statusWord(e.status)}</span>` : ''}
      </button></li>`).join('')}</ol>` : '<p class="cd-quiet">Nothing ahead in the diary yet.</p>'}
      ${rows.length ? `<p class="cd-upcoming-foot">${rows.filter(e => e.kind === 'fixture').length} matchday${rows.filter(e => e.kind === 'fixture').length === 1 ? '' : 's'} in the list · ordered by what matters first, then by date.</p>` : ''}
    </section>`;
  }

  /* ---------- agenda ------------------------------------------------------------------ */
  const DEADLINE_DESK = {
    'FA squad-list deadline': ['squad', 'Squad list'],
    'League entry opens': ['create', 'Registration'],
    'Contract expires': ['contracts', 'Contracts'],
    'Contract decision': ['contracts', 'Contracts'],
    'Transfer registration': ['transfers', 'Transfers'],
    'Ground lease ends': ['legacy', 'Ground'],
    'Personal loan payment': ['finance', 'Accounts'],
    'Bank deposit matures': ['finance', 'Accounts'],
    'Shares mature': ['finance', 'Accounts'],
    'Rent renewal': ['household', 'Household'],
    'Household essentials': ['household', 'Household'],
    'Promise deadline': ['clubPromises', 'Promises']
  };
  const cap = w => String(w || '').replace(/^./, c => c.toUpperCase());

  function detailCard(e, s) {
    if (!e) return '';
    const rows = [];
    const seen = new Set();
    const add = (k, v, key) => {
      if (!v) return;
      const sig = String(v).replace(/<[^>]+>/g, '');
      if (seen.has(sig)) return;
      seen.add(sig);
      rows.push(`<div><dt>${k}</dt><dd>${v}</dd></div>`);
    };
    const dur = e.dur || (e.kind === 'fixture' ? 2 : 1);
    add('Type', `${esc(tagOf(e))} · ${esc(catName(e.cat))}`);
    add('Date', `${esc(long(e.day))} · ${esc(rel(e.day - s.day))}`);
    const actions = [];

    if (e.kind === 'fixture' && e.detail) {
      const opp = String(e.title).split(' v ').find(x => x !== s.club?.name) || '';
      add('Kick-off', Number.isFinite(e.start) ? `${clock(e.start)} · ${dur}h` : null);
      add('Competition', esc(e.detail.competition));
      add('Opponent', `${esc(opp)}${e.detail.home ? ' · at home' : ' · away'}`);
      add('Venue', esc(e.detail.venue));
      add('Status', e.detail.played
        ? `Played${e.detail.score ? ` · ${e.detail.score.join('–')}` : ''}`
        : e.day === s.day ? 'Awaiting kick-off today' : 'To be played');
      if (!e.detail.played) add('Preparation', 'Team sheet and tactics in the fixture desk · the squad is locked at kick-off');
      if (e.detail.played) actions.push('<button type="button" data-life="go" data-v="fixtures">Match report</button>');
      else if (e.day === s.day) actions.push('<button type="button" class="cd-detail-primary" data-life="leagueMatch">Complete the match</button>');
      actions.push('<button type="button" data-life="go" data-v="fixtures">Match preparation</button>');
    } else if (e.kind === 'booking' && e.appt) {
      const o = g.TLOfficePlanner.option(e.appt.id);
      const shift = String(e.appt.id).startsWith('shift:');
      const job = shift ? g.TLDistrictLife.jobs[String(e.appt.id).slice(6)] : null;
      add('Booked', `${clock(e.appt.hour)}–${clock(e.appt.hour + (o?.duration || dur))} · ${o?.duration || dur}h`);
      add('Place', o?.place ? esc(g.TLDistrictLife.places[o.place][0]) : 'Your desk');
      if (shift && job) add('Wage', `${money(g.TLFASeason.rate(s, s.profile.nation, job[2], 'wages'))} for the shift · ${job[4]} energy`);
      const t = bookingTravel(s, e.appt);
      add('Journey', t
        ? `Leave ${clock(t.depart)} · ${t.hours}h${t.fare ? ` · ${money(t.fare)} fare` : ' · no fare'} · ${t.energy} energy`
        : 'No journey from where the day leaves you');
      if (e.sub) add('Detail', esc(e.sub));
      actions.push(`<button type="button" data-unbook="${e.appt.hour}">Remove booking</button>`);
      if (e.day === s.day && g.TLDistrictLife.state(s).hour >= e.appt.hour) actions.push(`<button type="button" data-attend="${e.appt.hour}">${o?.place ? 'Take shift' : 'Open desk'}</button>`);
    } else {
      if (Number.isFinite(e.start)) add(e.kind === 'travel' ? 'Leaves' : 'Starts', `${clock(e.start)}–${clock(endOf({ ...e, dur }))} · ${dur}h`);
      if (e.place) add('Location', esc(e.place));
      add('Status', esc(statusWord(e.status)));
      add('Detail', esc(e.sub));
      if (e.kind === 'deadline' || e.status === 'deadline') {
        add('Due', e.day < s.day ? 'Overdue' : rel(e.day - s.day));
        if (e.title === 'FA squad-list deadline') add('Requirement', 'One goalkeeper and ten outfield players on the list');
        if (e.title === 'League entry opens') add('Requirement', 'File the league application for the new season');
      }
      const career = e.kind === 'interview' || e.kind === 'press'
        || (e.kind === 'decision' && e.page === 'interviewDesk')
        || e.title === 'Application review' || e.title === 'Board decision';
      if (career) {
        const org = e.kind === 'interview' ? s.interview : String(e.sub || '').split(' · ')[0];
        const app = org ? (s.jobApplications || []).find(a => a.club === org) : null;
        add('Organisation', esc(org || 'The club'));
        if (app) {
          add('Applied', W.date(app.appliedDay));
          add('Application', `${cap(app.status)} · the board answers ${app.status === 'offer' ? 'in the inbox' : `on ${W.date(e.day)}`}`);
        } else if (e.kind === 'press') {
          add('Media', 'Answer the room in the interview desk');
        }
      }
      if (e.kind === 'plan' && e.title === 'Team practice') add('Preparation', 'Squad session at the training ground · pick the group in the training desk');
      if (e.kind === 'plan' && /contract/i.test(e.title)) add('Contract', 'Renew or release in the contracts desk');
    }

    if (e.kind === 'deadline') {
      const [desk, name] = DEADLINE_DESK[e.title] || ['inbox', 'Correspondence'];
      actions.push(`<button type="button" data-life="go" data-v="${esc(desk)}">Open ${esc(name.toLowerCase())}</button>`);
    }
    if (e.kind === 'bid') actions.push('<button type="button" data-life="go" data-v="bids">Open negotiation table</button>');
    if (e.kind === 'press' || e.kind === 'interview') actions.push(`<button type="button" data-life="go" data-v="interviewDesk">Open the media room</button>`);
    if (e.title === 'Application review' || e.title === 'Board decision') actions.push('<button type="button" data-life="go" data-v="jobs">Job applications</button>');
    if (e.kind === 'invite') actions.push('<button type="button" data-life="go" data-v="neighbourhood">Community desk</button>');
    if (e.kind === 'plan' && !actions.length) actions.push('<button type="button" data-life="go" data-v="inbox">Read the correspondence</button>');
    if (e.kind === 'decision' && !actions.length) actions.push(`<button type="button" class="cd-detail-primary" data-life="go" data-v="${esc(e.page || 'day')}">Deal with it</button>`);
    return `<article class="cd-detail" data-cat="${esc(e.cat)}" data-kind="${esc(e.kind)}">
      <header><div><small>${esc(statusWord(e.status))} · ${esc(tagOf(e))}</small><h4>${esc(e.title)}</h4></div><button type="button" class="cd-detail-close" data-cal-event="${esc(e.id)}" aria-label="Close the detail">Close</button></header>
      <dl>${rows.join('')}</dl>
      ${actions.length ? `<div class="cd-detail-actions">${actions.join('')}</div>` : ''}
    </article>`;
  }

  function agenda(s, sel, map, ui, allEvs) {
    const everything = (map.get(sel) || []).slice();
    const rows = everything.filter(isOpen);
    const hidden = ui.calCat ? everything.filter(e => e.cat !== ui.calCat && isOpen(e)).length : 0;
    const shown = agendaOrder(ui.calCat ? rows.filter(e => e.cat === ui.calCat) : rows);
    for (const [a, b] of conflicts(shown)) { a.clash = true; b.clash = true; }
    const timed = timeline(s, sel, shown);
    const booked = busyHours(timed);
    const free = Math.max(0, (DAY_END - DAY_START) - booked);
    const selected = ui.ev && rows.find(e => e.id === ui.ev);
    const isFuture = sel > s.day;
    const pending = shown.find(needsYou);
    return `<section class="cd-agenda" id="calendar-agenda">
      <header class="cd-agenda-head">
        <div><small>DAY AGENDA</small><h3>${esc(long(sel))}</h3>
          <p>${shown.length ? `${shown.length} ${shown.length === 1 ? 'entry' : 'entries'} · ${booked}h committed · ${free}h free` : 'Nothing booked'}</p></div>
        <div class="cd-agenda-tools">
          ${pending ? `<button type="button" class="cd-flag-btn" data-life="go" data-v="${esc(pending.page || (pending.kind === 'bid' ? 'bids' : pending.kind === 'press' || pending.kind === 'interview' ? 'interviewDesk' : 'day'))}">Resolve: ${esc(pending.title)}</button>` : ''}
          ${isFuture ? `<button type="button" data-book="family">Family time</button><button type="button" data-book="date">Date night · ${(g.TLCurrency||require('./currency')).format(20)}</button>` : ''}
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

  function planner(s, sel, ui, load = 0) {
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

    /* chosen activity brief: what it is, where it lands, what it costs and what it earns */
    let brief = '<p class="cd-quiet">Pick an activity to see what it involves, what it costs and how it fits the day.</p>';
    if (pick) {
      const shift = String(pick.id).startsWith('shift:');
      const job = shift ? g.TLDistrictLife.jobs[pick.id.slice(6)] : null;
      const groupName = (GROUPS.find(x => x[0] === groupOf(pick.id)) || [, 'Diary'])[1];
      const wage = job ? g.TLFASeason.rate(s, s.profile.nation, job[2], 'wages') : 0;
      const facts = activityFacts(s, pick);
      brief = `<article class="cd-brief" data-kind="${esc(group)}">
        <small>SELECTED ACTIVITY · ${esc(groupName)}</small>
        <h4>${esc(pick.label)}</h4>
        <ul class="cd-facts">${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
        <dl class="cd-brief-rows">
          <div><dt>What it is</dt><dd>${shift && job
            ? `A ${pick.duration}h shift at ${esc(g.TLDistrictLife.places[job[1]][0])}, starting between ${clock(pick.start)} and ${clock(pick.end)}`
            : `One hour at your desk opening the ${esc(groupName.toLowerCase())} work, starting between ${clock(pick.start)} and ${clock(pick.end)}`}</dd></div>
          <div><dt>Why it is here</dt><dd>${shift && job
            ? `${money(wage)} for the shift · wallet ${money(wallet)} · the shift itself spends ${job[4]} energy`
            : `Desk time is charged to the day, not the wallet · wallet ${money(wallet)}`}</dd></div>
          <div><dt>Journey</dt><dd>${travelFor
            ? (travelFor.hours ? `${travelFor.hours}h from where you are now · ${travelFor.fare ? money(travelFor.fare) + ' fare' : 'no fare'} · ${travelFor.energy} energy` : 'No journey needed from where you are now')
            : 'No journey: a desk can be used where you are'}</dd></div>
          <div><dt>The day</dt><dd>${pick.duration}h${travelFor?.hours ? ` plus ${travelFor.hours}h travel` : ''} of the ${DAY_END - DAY_START}h day · energy ${state.energy}/100 before you set out</dd></div>
        </dl>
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
          <div><dt>Fare</dt><dd>${fare ? money(fare) + ` of ${money(wallet)} in your wallet` : 'No fare'}</dd></div>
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
          <p>${past ? 'This date has passed. Booking is closed.' : `${Math.max(0, (DAY_END - DAY_START) - load)} free hours · wallet ${money(wallet)} · energy ${state.energy}`}</p></div>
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
    const all = events(s);
    let sel = Number.isInteger(ui.day) ? ui.day : s.day;
    /* Opening an entry from another day's column brings that day's agenda with it. */
    if (ui.ev) {
      const hit = all.find(e => e.id === ui.ev);
      if (hit && hit.day !== sel) sel = hit.day;
    }
    const view = ['month', 'week', 'day'].includes(ui.calView) ? ui.calView : 'month';
    const map = byDay(all);
    const scopeDays = view === 'month' ? [monthStart(sel), monthEnd(sel)] : view === 'week' ? [monday(sel), monday(sel) + 6] : [sel, sel];
    const scope = all.filter(e => e.day >= scopeDays[0] && e.day <= scopeDays[1]);
    if (ui.calCat && !CATLABEL[ui.calCat]) ui.calCat = '';
    const filtered = ui.calCat ? scope.filter(e => e.cat === ui.calCat) : scope;
    const filteredMap = ui.calCat ? byDay(filtered) : map;
    let decision = null;
    try { decision = g.TLGuide?.decision?.(s, g.TLCareerClock?.matchday) || null; } catch { decision = null; }
    const dayLoad = busyHours(timeline(s, sel, tidy((map.get(sel) || []).filter(isOpen)).filter(e => Number.isFinite(e.start))));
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
        ${planner(s, sel, ui, dayLoad)}
      </div>
    </section>`;
  }

  const api = { render, events, categories: CATS, groupOf, groups: GROUPS, planMeta };
  g.TLCalendarDesk = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
