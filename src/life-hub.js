/* My Life — home, family, health, activities and the manager's own goals.
   Every card reads a real system: the household, the family file, the district
   day, the calendar and the career record. The page stores only its open tab. */
(function (g) {
  'use strict';

  const U = () => g.TLClubUI || {};
  const W = () => g.TLManagerLife || {};
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const money = (n) => (W().money ? W().money(Number(n) || 0) : (g.TLCurrency||require('./currency')).format(Math.round(Number(n) || 0)));
  const dayText = (d) => { try { return W().date(Number(d)); } catch { return String(d); } };
  const safe = (fn, fallback) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const art = (name, alt = '') => (U().art ? U().art(name, alt) : '');
  const TABS = [['overview', 'Overview'], ['home', 'Home'], ['family', 'Family'], ['relationships', 'Relationships'], ['health', 'Health'], ['activities', 'Activities'], ['goals', 'Goals']];
  const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const PATHS = {
    heart: 'M12 20.2C7.6 17.4 3.4 14 3.4 9.9A4.5 4.5 0 0 1 12 7.6a4.5 4.5 0 0 1 8.6 2.3c0 4.1-4.2 7.5-8.6 10.3Z',
    home: 'M4 10.8 12 4l8 6.8V19a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19ZM9.4 20.4v-6h5.2v6',
    users: 'M9.4 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M2.8 19.6v-1.2a4.6 4.6 0 0 1 4.6-4.6h4a4.6 4.6 0 0 1 4.6 4.6v1.2M16.4 5.2a3.2 3.2 0 0 1 0 6.2M17.6 13.9a4.6 4.6 0 0 1 3.6 4.5v1.2',
    pulse: 'M3.4 12.6h3.4l2.2-5.4 3.4 9.6 2.2-4.2h5.6',
    target: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 16.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4M12 13.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8',
    calendar: 'M4.2 6.6h15.6v12.2a1.8 1.8 0 0 1-1.8 1.8H6a1.8 1.8 0 0 1-1.8-1.8ZM4.2 10.4h15.6M8.2 4.2v3.4M15.8 4.2v3.4',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    clock: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 7.6V12l3 1.8',
    pin: 'M12 20.6s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10M12 13.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2',
    book: 'M4.4 5.4h6.2a2.4 2.4 0 0 1 2.4 2.4v11a2 2 0 0 0-2-2H4.4ZM19.6 5.4h-5.2a2.4 2.4 0 0 0-2.4 2.4v11a2 2 0 0 1 2-2h5.6Z',
    chevron: 'M9.4 5.6 15.8 12l-6.4 6.4',
    trend: 'M3.8 16.4 9 11l3.4 3.4 7.2-7.2M15.4 7.2h4.4v4.4',
    money: 'M3.8 7.4h13.4a2 2 0 0 1 2 2v7.2a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2ZM6.6 7.4V5.8a1.6 1.6 0 0 1 2-1.6l9 2M10.5 13.1h.02',
    cup: 'M6.4 4.6h11.2v3.2a5.6 5.6 0 0 1-11.2 0ZM9.4 14.6v3.2M14.6 14.6v3.2M8 19.6h8M12 10.2V14',
    compass: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M15.4 8.6l-2 4.8-4.8 2 2-4.8Z',
    dot: 'M12 18.4a6.4 6.4 0 1 0 0-12.8 6.4 6.4 0 0 0 0 12.8',
    lock: 'M6.4 10.6h11.2v8.6H6.4ZM9 10.6V8a3 3 0 0 1 6 0v2.6'
  };
  const ico = (name, cls) => `<svg class="lhb-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] || PATHS.dot}"/></svg>`;

  const view = { tab: 'overview' };
  const set = (patch) => Object.assign(view, patch || {});
  const reset = () => { view.tab = 'overview'; };

  /* ---------- reading the life ---------- */
  function isoOf(day) { return safe(() => W().iso(day), null); }
  function weekdayIndex(day) {
    const iso = isoOf(day);
    const d = iso ? new Date(iso + 'T12:00:00Z') : null;
    const js = d && !Number.isNaN(d.getTime()) ? d.getUTCDay() : 0;
    return (js + 6) % 7;
  }
  function weekStart(day) { return day - weekdayIndex(day); }
  function homeTitle(f) { return safe(() => g.TLFamilyPaths.titles[f.home], null) || (f.home === 'owned' ? 'Your own home' : 'Your cousin’s spare room'); }
  function kindLabel(kind) {
    return ({
      familyArrival: 'Family arrival', homeRent: 'Rent renewal', homeBuild: 'House handover', houseBill: 'Household essentials',
      promise: 'Promise deadline', contactReview: 'Contact follow-up', reply: 'Scouting reply', decision: 'Board decision',
      director: 'Director negotiation', mandate: 'Board progress review', foundersMeeting: 'Founders’ meeting', training: 'Team practice',
      staffApplication: 'Staff application', staffAssignment: 'Staff assignment',
      diary: 'Diary plan', friendlyReply: 'Friendly reply', loanReturn: 'Loan return', stadiumWorks: 'Works due', stadiumLease: 'Ground lease',
      marketDeal: 'Transfer registration', interview: 'Board interview', licence: 'Licensing'
    })[kind] || String(kind || 'Plan').replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).trim();
  }
  function read(s) {
    const district = safe(() => g.TLDistrictLife.state(s), { energy: 85, hour: 8, place: 'home', trust: 0, done: [], history: [] });
    const family = safe(() => g.TLFamilyPaths.read(s), { home: 'cousin', owned: null, building: null, kids: [], news: [] });
    const house = safe(() => g.TLHousehold.read(s), { partner: null, trust: 0, stage: null, reserve: 0, log: [] });
    const legacy = safe(() => g.TLLegacy.read(s), { status: 'Active', history: [], until: 0 });
    const plans = s.plans || [];
    const start = weekStart(s.day);
    const days = Array.from({ length: 7 }, (_, i) => start + i);
    const appointments = safe(() => g.TLOfficePlanner.entries(s), []) || [];
    const fixtures = (safe(() => g.TLMatchesDesk.ledger(s), { ahead: [], played: [] }) || { ahead: [], played: [] }).ahead || [];
    const week = days.map((day, i) => {
      const entries = [];
      for (const p of plans) if (p.due === day) entries.push({ label: kindLabel(p.kind), kind: p.kind });
      for (const a of appointments) if (a.day === day) entries.push({ label: a.label || a.id || 'Appointment', kind: 'appointment', time: a.hour });
      for (const f of fixtures) if (f.day === day) entries.push({ label: `Matchday · ${f.own === 0 ? f.host : f.team}`, kind: 'fixture', time: f.kickoff });
      return { day, index: i, entries, today: day === s.day };
    });
    const people = Object.entries(s.people || {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => (b.trust || 0) - (a.trust || 0));
    const homeNews = (family.news || []).slice(0, 6);
    const milestones = [];
    if (s.startDay != null) milestones.push({ day: s.startDay, title: 'The career begins', text: `You took the manager’s file on ${dayText(s.startDay)}.`, tone: 'done' });
    if (s.club?.appointed != null) milestones.push({ day: s.club.appointed, title: s.club.owner ? 'Club founded' : 'Took charge', text: `${s.club.name} · ${s.profile.nation}`, tone: 'done' });
    if (family.home && family.home !== 'cousin') milestones.push({ day: s.day, title: homeTitle(family), text: 'A place of your own to come back to.', tone: 'done' });
    for (const n of homeNews) milestones.push({ day: n.day, title: 'Family', text: n.text, tone: 'done' });
    for (const h of (legacy.history || []).slice(-4)) if (h && h.text) milestones.push({ day: h.day, title: 'Career', text: h.text, tone: 'done' });
    const nextPlan = plans.filter((p) => p.due > s.day).sort((a, b) => a.due - b.due)[0];
    if (nextPlan) milestones.push({ day: nextPlan.due, title: kindLabel(nextPlan.kind), text: `Booked for ${dayText(nextPlan.due)}.`, tone: 'next' });
    milestones.sort((a, b) => (b.day || 0) - (a.day || 0));
    const trained = s.trained != null && s.trained >= start;
    const weekFixtures = week.filter((d) => d.entries.some((e) => e.kind === 'fixture')).length;
    const familyTime = week.some((d) => d.entries.some((e) => e.kind === 'diary' || e.kind === 'familyArrival'));
    const energy = clamp(Number(district.energy) || 0, 0, 100);
    return { district, family, house, legacy, plans, week, days, people, milestones, energy, trained, weekFixtures, familyTime, homeNews, start };
  }
  function goals(s, ctx) {
    const out = [];
    const p = s.club?.promise;
    if (p) {
      const rank = safe(() => (W().table(p.nation, s.day) || []).find((r) => r.name === s.club.name)?.rank, 0);
      const young = (s.roster || []).filter((id) => (W().pool || []).find((x) => x.id === id && x.age <= 21)).length;
      const done = p.answer === 'budget' ? (s.fund || 0) >= (p.reserve || 0) : p.answer === 'academy' ? young > 0 && s.trained >= (p.day || 0) : rank > 0 && rank <= (p.target || 0);
      out.push({ title: p.answer === 'budget' ? 'Build the club reserve' : p.answer === 'academy' ? 'Bring young players through' : `Finish in the top ${p.target}`, note: p.answer === 'budget' ? `${money(s.fund || 0)} of ${money(p.reserve || 0)}` : p.answer === 'academy' ? `${young} under-22 players · training ${done ? 'done' : 'still due'}` : rank ? `Currently ${rank} of the division` : 'No table position yet', done, to: 'vision' });
    }
    out.push({ title: 'Put a roof over the family', note: ctx.family.owned ? `${ctx.family.owned}` : ctx.family.building ? `Handover ${dayText(ctx.family.building)}` : `Renting · ${homeTitle(ctx.family)}`, done: !!ctx.family.owned, to: 'household' });
    out.push({ title: 'Build a personal reserve', note: `${money(s.cash || 0)} of ${money(Math.max(5000, (ctx.family.home === 'flat' ? 2720 : 1400)))}`, done: (s.cash || 0) >= 5000, to: 'personal' });
    if (ctx.house.partner) out.push({ title: `Keep trust with ${ctx.house.partner.name}`, note: `${ctx.house.stage || 'Dating'} · trust ${ctx.house.trust || 0} of 10`, done: (ctx.house.trust || 0) >= 8, to: 'household' });
    else out.push({ title: 'Find someone to share it with', note: 'The household desk opens when you meet someone.', done: false, to: 'household' });
    return out.filter(Boolean);
  }
  function formBar(pct, tone) {
    const p = clamp(Math.round(pct), 0, 100);
    return `<span class="lhb-bar" data-tone="${tone || 'good'}"><i style="width:${p}%"></i></span><b class="lhb-pct">${p}%</b>`;
  }
  function cardHead(title, icon, to) {
    return `<header class="lhb-card-head"><h3>${ico(icon)}${esc(title)}</h3>${to ? `<button type="button" class="lhb-link" data-life="go" data-v="${to}" aria-label="${esc(title)} — open">${ico('chevron')}</button>` : ''}</header>`;
  }
  function empty(text, to, label) {
    return `<p class="lhb-none">${esc(text)}</p>${to ? `<div class="lhb-actions"><button type="button" class="lhb-btn is-quiet" data-life="go" data-v="${to}">${esc(label || 'Open')}</button></div>` : ''}`;
  }
  function ago(s, day) {
    const gap = Math.max(0, (s.day || 0) - (day || 0));
    if (!gap) return 'Today';
    if (gap === 1) return 'Yesterday';
    return `${gap} days ago`;
  }

  /* ---------- overview ---------- */
  function heroCard(s, ctx) {
    const place = safe(() => g.TLDistrictLife.state(s).place, 'home');
    const placeName = safe(() => ({ home: 'home', market: 'the market', cafe: 'Supporters’ corner', ground: 'the community ground', office: 'the association office' }[place]), 'home');
    return `<section class="lhb-hero" aria-label="A moment to reflect">
      <div class="lhb-hero-art" aria-hidden="true">${art('career')}</div>
      <div class="lhb-hero-in">
        <span class="lhb-chip">${esc(s.profile.nation)} · ${esc(s.profile.startCity || s.profile.place || s.profile.district || 'Your town')}</span>
        <h2>A moment to reflect</h2>
        <p>${esc(dayText(s.day))}. You are at ${esc(placeName)} with ${ctx.energy} in the tank. ${ctx.weekFixtures ? `${ctx.weekFixtures} match${ctx.weekFixtures === 1 ? '' : 'es'} this week.` : 'No match this week.'} Rest, family and the work share the same calendar.</p>
        <button type="button" class="lhb-btn" data-life="go" data-v="district">Open the day ${ico('chevron')}</button>
      </div>
    </section>`;
  }
  function homeCard(ctx) {
    const f = ctx.family;
    return `<section class="lhb-card lhb-home-card">
      <div class="lhb-photo" aria-hidden="true">${art('household')}</div>
      <div class="lhb-home-in">
        <h3>My Home</h3>
        <p class="lhb-home-place">${esc(safe(() => homeTitle(f), 'Home'))}${f.owned ? '' : ' · ' + (f.building ? 'building' : 'rented')}</p>
        <p class="lhb-note">${f.building ? `Handover ${esc(dayText(f.building))}` : f.owned ? 'Owned outright' : 'A roof for now'}</p>
      </div>
      <button type="button" class="lhb-link" data-life="go" data-v="household" aria-label="Open home and household">${ico('chevron')}</button>
    </section>`;
  }
  function familyCard(ctx) {
    const partner = ctx.house.partner;
    const kids = ctx.family.kids || [];
    return `<section class="lhb-card lhb-family-card">
      <div class="lhb-photo is-tall" aria-hidden="true">${art('life')}</div>
      <div class="lhb-home-in">
        <h3>Family</h3>
        <p class="lhb-home-place">${partner ? esc(partner.name) : kids.length ? `${kids.length} ${kids.length === 1 ? 'child' : 'children'}` : 'No family file yet'}</p>
        <p class="lhb-note">${partner ? `${esc(ctx.house.stage || 'Together')} · trust ${ctx.house.trust || 0} of 10` : kids.length ? kids.map((k) => esc(k.name)).slice(0, 2).join(' · ') : 'Your biggest supporter is still to come.'}</p>
      </div>
      <button type="button" class="lhb-link" data-life="go" data-v="household" aria-label="Open family">${ico('chevron')}</button>
    </section>`;
  }
  function healthCard(s, ctx) {
    const rows = [
      ['Training completed this week', ctx.trained],
      ['Rest and recovery', ctx.energy >= 70],
      ['Time booked with family', ctx.familyTime]
    ];
    return `<section class="lhb-card lhb-health">
      ${cardHead('Health & Wellbeing', 'pulse', 'health')}
      <div class="lhb-energy"><span>Energy</span>${formBar(ctx.energy, ctx.energy >= 60 ? 'good' : ctx.energy >= 35 ? 'warn' : 'bad')}</div>
      <ul class="lhb-check-list">${rows.map(([label, on]) => `<li data-done="${on ? 1 : 0}"><span class="lhb-tick">${ico(on ? 'check' : 'dot')}</span><span>${esc(label)}</span></li>`).join('')}</ul>
      <p class="lhb-note">${ctx.legacy.until > s.day ? `Recovery break until ${esc(dayText(ctx.legacy.until))}` : 'Full weeks and short weeks both leave a mark.'}</p>
      <dl class="lhb-facts">
        <div><dt>Matches this week</dt><dd>${ctx.weekFixtures}</dd></div>
        <div><dt>Team practice</dt><dd>${ctx.trained ? 'Done' : 'Due'}</dd></div>
        <div><dt>Career status</dt><dd>${esc(ctx.legacy.status || 'Active')}</dd></div>
      </dl>
    </section>`;
  }
  function goalsCard(s, ctx) {
    const list = goals(s, ctx);
    return `<section class="lhb-card lhb-goals">
      ${cardHead('Personal Goals', 'target', 'goals')}
      <p class="lhb-note">${list.filter((x) => !x.done).length} active · read from the career</p>
      <ul class="lhb-goal-list is-notes">${list.slice(0, 4).map((x) => `<li data-done="${x.done ? 1 : 0}"><span class="lhb-tick">${ico(x.done ? 'check' : 'dot')}</span><span class="lhb-goal-copy"><b>${esc(x.title)}</b><small>${esc(x.note)}</small></span></li>`).join('')}</ul>
      <div class="lhb-actions"><button type="button" class="lhb-btn is-quiet" data-life="go" data-v="goals">Open goals</button></div>
    </section>`;
  }
  function weekCard(s, ctx) {
    return `<section class="lhb-card lhb-week">
      <header class="lhb-card-head"><h3>${ico('calendar')}This Week’s Life Plan</h3><button type="button" class="lhb-link-text" data-life="go" data-v="day">View calendar ${ico('chevron')}</button></header>
      <ul class="lhb-week-list">${ctx.week.map((d) => `<li${d.today ? ' data-today="1"' : ''}><span class="lhb-week-day"><b>${WEEKDAYS[d.index]}</b><small>${esc(dayText(d.day).replace(/ \d{4}$/, ''))}</small></span><span class="lhb-week-what">${d.entries.length ? d.entries.slice(0, 2).map((e) => `${e.time ? esc(String(e.time).padStart(2, '0') + ':00 · ') : ''}${esc(e.label)}`).join(' · ') : 'Nothing booked'}</span><span class="lhb-week-dot" data-on="${d.entries.length ? 1 : 0}" aria-hidden="true"></span></li>`).join('')}</ul>
    </section>`;
  }
  function activitiesCard(ctx) {
    const tiles = [
      { art: 'quayside', label: 'Market', to: 'district' },
      { art: 'supporters', label: 'Café', to: 'district' },
      { art: 'training', label: 'Ground', to: 'district' },
      { art: 'pressroom', label: 'Office', to: 'district' }
    ];
    return `<section class="lhb-card lhb-activities">
      ${cardHead('Activities', 'compass', 'activities')}
      <p class="lhb-note">A balanced life outside the pitch</p>
      <p class="lhb-note">Today · ${esc(String(ctx.district.hour || 0).padStart(2, '0'))}:00 at ${esc(ctx.district.place || 'home')}</p>
      <div class="lhb-tiles">${tiles.map((t) => `<button type="button" class="lhb-tile" data-life="go" data-v="${t.to}"><span class="lhb-tile-art" aria-hidden="true">${art(t.art)}</span><span class="lhb-tile-name">${esc(t.label)}</span></button>`).join('')}</div>
    </section>`;
  }
  function relationsCard(ctx) {
    const partner = ctx.house.partner;
    const rows = [];
    if (partner) rows.push({ name: partner.name, role: `${ctx.house.stage || 'Partner'} · personal`, pct: clamp((ctx.house.trust || 0) * 10, 0, 100), to: 'household' });
    for (const p of ctx.people.slice(0, 3)) rows.push({ name: p.name, role: `${p.status || 'In touch'} · ${p.town || 'the district'}`, pct: clamp(50 + (p.trust || 0) * 10, 0, 100), to: 'people' });
    return `<section class="lhb-card lhb-relations">
      ${cardHead('Relationships', 'users', 'relationships')}
      <p class="lhb-note">Key people in your life</p>
      ${rows.length ? `<ul class="lhb-rel-list">${rows.map((r) => `<li><span class="lhb-avatar" aria-hidden="true">${esc(r.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join(''))}</span><span class="lhb-rel-copy"><b>${esc(r.name)}</b><small>${esc(r.role)}</small><span class="lhb-rel-bar">${formBar(r.pct, r.pct >= 60 ? 'good' : r.pct >= 35 ? 'warn' : 'bad')}</span></span><button type="button" class="lhb-link" data-life="go" data-v="${r.to}" aria-label="Open ${esc(r.name)}">${ico('chevron')}</button></li>`).join('')}</ul>`
        : empty('No one is on file yet. Meet people in the district and keep your promises.', 'people', 'Open people')}
      <div class="lhb-actions"><button type="button" class="lhb-btn is-quiet" data-life="go" data-v="relationships">All relationships</button></div>
    </section>`;
  }
  function storyCard(s, ctx) {
    const shown = ctx.milestones.slice(0, 5);
    return `<section class="lhb-card lhb-story-card">
      ${cardHead('Life Story', 'book')}
      <p class="lhb-note">Key moments in your journey</p>
      ${shown.length ? `<div class="lhb-story-row">${shown.map((m) => `<button type="button" class="lhb-story" data-tone="${m.tone}" data-life="go" data-v="succession"><span class="lhb-story-art" aria-hidden="true">${art(m.tone === 'next' ? 'floodlights' : 'terrace')}</span><span class="lhb-story-copy"><b>${esc(m.title)}</b><small>${esc(m.text)}</small><span class="lhb-story-when">${esc(dayText(m.day))}</span></span><span class="lhb-story-mark">${ico(m.tone === 'next' ? 'clock' : 'check')}</span></button>`).join('')}</div>`
        : empty('The story starts with your first day in the job.', 'succession', 'Career history')}
    </section>`;
  }
  function overview(s, ctx) {
    return `<div class="lhb-grid">
      ${heroCard(s, ctx)}
      <div class="lhb-stack">
        ${homeCard(ctx)}
        ${familyCard(ctx)}
      </div>
      ${healthCard(s, ctx)}
      ${goalsCard(s, ctx)}
      ${weekCard(s, ctx)}
      ${activitiesCard(ctx)}
      ${relationsCard(ctx)}
      ${storyCard(s, ctx)}
    </div>`;
  }

  /* ---------- the rooms ---------- */
  function homeRoom(s, ctx) {
    const f = ctx.family;
    const rent = (s.plans || []).find((p) => p.kind === 'homeRent');
    const bills = (s.plans || []).filter((p) => ['houseBill', 'homeRent', 'homeBuild'].includes(p.kind));
    return `<div class="lhb-grid lhb-grid-2">
      <section class="lhb-card lhb-wide">
        ${cardHead('My Home', 'home', 'household')}
        <div class="lhb-focus-row is-home">
          <div class="lhb-photo is-wide" aria-hidden="true">${art('household')}</div>
          <div>
            <p class="lhb-strong">${esc(homeTitle(f))}</p>
            <p class="lhb-note">${f.owned ? 'Owned outright.' : f.building ? `Construction underway · handover ${esc(dayText(f.building))}` : 'Rented. Rent renews every 28 days from your wallet.'}</p>
            <p class="lhb-copy">The housing office moves you between a cousin's room, a studio and a family flat, and sells or builds the house you finish in.</p>
            <div class="lhb-actions"><button type="button" class="lhb-btn" data-life="go" data-v="household">Housing office</button><button type="button" class="lhb-btn is-quiet" data-life="go" data-v="personal">Personal accounts</button></div>
          </div>
          <dl class="lhb-facts">
            <div><dt>Next rent</dt><dd>${rent ? esc(dayText(rent.due)) : 'No lease'}</dd></div>
            <div><dt>Household reserve</dt><dd>${money(ctx.house.reserve || 0)}</dd></div>
            <div><dt>Family news</dt><dd>${ctx.homeNews.length}</dd></div>
            <div><dt>Wallet</dt><dd>${money(s.cash || 0)}</dd></div>
          </dl>
        </div>
      </section>
      <section class="lhb-card">
        ${cardHead('Household bills', 'money', 'personal')}
        ${bills.length ? `<ul class="lhb-line-list">${bills.map((b) => `<li><span>${esc(kindLabel(b.kind))}</span><b>${esc(dayText(b.due))}</b></li>`).join('')}</ul>` : empty('Nothing is due on the household account.', 'personal', 'Open accounts')}
      </section>
      <section class="lhb-card">
        ${cardHead('Family milestones', 'calendar')}
        ${ctx.homeNews.length ? `<ul class="lhb-line-list">${ctx.homeNews.map((n) => `<li><span>${esc(n.text)}</span><b>${esc(ago(s, n.day))}</b></li>`).join('')}</ul>` : empty('No family milestone has been recorded yet.', 'household', 'Open family')}
      </section>
    </div>`;
  }
  function familyRoom(s, ctx) {
    const partner = ctx.house.partner;
    const kids = ctx.family.kids || [];
    return `<div class="lhb-grid lhb-grid-2">
      <section class="lhb-card">
        ${cardHead('Partner', 'heart', 'household')}
        ${partner ? `<div class="lhb-focus-row"><span class="lhb-avatar is-lg" aria-hidden="true">${esc(partner.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join(''))}</span><div><p class="lhb-strong">${esc(partner.name)}</p><p class="lhb-note">${esc(partner.work || 'Your partner')} · ${esc(ctx.house.stage || 'Together')}</p><span class="lhb-rel-bar">${formBar(clamp((ctx.house.trust || 0) * 10, 0, 100))}</span></div></div><dl class="lhb-facts"><div><dt>Dates</dt><dd>${ctx.house.dates || 0}</dd></div><div><dt>Last together</dt><dd>${ctx.house.lastTogether != null ? esc(ago(s, ctx.house.lastTogether)) : 'Not recorded'}</dd></div></dl>` : empty('No partner yet. The household desk opens when you meet someone.', 'household', 'Open the household')}
      </section>
      <section class="lhb-card">
        ${cardHead('Children', 'users', 'household')}
        ${kids.length ? `<ul class="lhb-line-list">${kids.map((k) => `<li><span>${esc(k.name)} · age ${safe(() => g.TLFamilyPaths.age(k, s.day), '—')}</span><b>${esc(k.path || 'Growing up')}</b></li>`).join('')}</ul>` : empty('No children in this household yet.', 'household', 'Open family paths')}
      </section>
      <section class="lhb-card lhb-wide">
        ${cardHead('This week together', 'calendar', 'day')}
        ${ctx.week.some((d) => d.entries.some((e) => e.kind === 'diary' || e.kind === 'familyArrival')) ? `<ul class="lhb-line-list">${ctx.week.filter((d) => d.entries.length).map((d) => `<li><span>${esc(dayText(d.day))}</span><b>${esc(d.entries.map((e) => e.label).join(' · '))}</b></li>`).join('')}</ul>` : empty('No family time is booked this week. Book a date or a diary plan from the calendar.', 'day', 'Open the calendar')}
      </section>
    </div>`;
  }
  function relationshipsRoom(s, ctx) {
    const rows = [];
    if (ctx.house.partner) rows.push({ name: ctx.house.partner.name, role: `${ctx.house.stage || 'Partner'} · household`, pct: clamp((ctx.house.trust || 0) * 10, 0, 100), to: 'household' });
    for (const p of ctx.people) rows.push({ name: p.name, role: `${p.status || 'In touch'} · ${p.town || 'the district'}`, pct: clamp(50 + (p.trust || 0) * 10, 0, 100), to: 'people' });
    return `<div class="lhb-grid lhb-grid-2">
      <section class="lhb-card lhb-wide">
        ${cardHead('Key people', 'users', 'people')}
        ${rows.length ? `<ul class="lhb-rel-list is-rows">${rows.map((r) => `<li><span class="lhb-avatar" aria-hidden="true">${esc(r.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join(''))}</span><span class="lhb-rel-copy"><b>${esc(r.name)}</b><small>${esc(r.role)}</small><span class="lhb-rel-bar">${formBar(r.pct, r.pct >= 60 ? 'good' : r.pct >= 35 ? 'warn' : 'bad')}</span></span><button type="button" class="lhb-btn is-quiet" data-life="go" data-v="${r.to}">Open</button></li>`).join('')}</ul>` : empty('No one is on file yet. The district is where names are made.', 'people', 'Open people')}
      </section>
      <section class="lhb-card">
        ${cardHead('Contacts', 'book', 'connections')}
        <p class="lhb-copy">People you have met, promises you have kept and the notebook that remembers both.</p>
        <div class="lhb-actions"><button type="button" class="lhb-btn" data-life="go" data-v="connections">Open the notebook</button><button type="button" class="lhb-btn is-quiet" data-life="go" data-v="district">Explore the district</button></div>
      </section>
    </div>`;
  }
  function healthRoom(s, ctx) {
    const rows = [
      ['Training completed this week', ctx.trained, ctx.trained ? `Team practice on ${dayText(s.trained)}` : 'No team practice logged this week'],
      ['Rest and recovery', ctx.energy >= 70, ctx.legacy.until > s.day ? `Recovery break until ${dayText(ctx.legacy.until)}` : 'Energy is where the district day leaves it'],
      ['Time booked with family', ctx.familyTime, ctx.familyTime ? 'A diary plan or family arrival is on the calendar' : 'Nothing booked this week']
    ];
    return `<div class="lhb-grid lhb-grid-2">
      <section class="lhb-card lhb-wide">
        ${cardHead('Energy', 'pulse')}
        <div class="lhb-energy is-large"><span>Energy</span>${formBar(ctx.energy, ctx.energy >= 60 ? 'good' : ctx.energy >= 35 ? 'warn' : 'bad')}</div>
        <p class="lhb-copy">Energy is spent moving around the district and working. Rest at home or take a recovery break to bring it back.</p>
        <div class="lhb-actions"><button type="button" class="lhb-btn" data-life="go" data-v="district">Rest and travel</button><button type="button" class="lhb-btn is-quiet" data-life="go" data-v="legacy">Health &amp; legacy</button></div>
      </section>
      <section class="lhb-card">
        ${cardHead('This week', 'check')}
        <ul class="lhb-check-list is-rows">${rows.map(([label, on, note]) => `<li data-done="${on ? 1 : 0}"><span class="lhb-tick">${ico(on ? 'check' : 'dot')}</span><span><b>${esc(label)}</b><small>${esc(note)}</small></span></li>`).join('')}</ul>
      </section>
      <section class="lhb-card">
        ${cardHead('Workload', 'calendar', 'fixtures')}
        <dl class="lhb-facts">
          <div><dt>Matches this week</dt><dd>${ctx.weekFixtures}</dd></div>
          <div><dt>Calendar entries</dt><dd>${ctx.week.reduce((n, d) => n + d.entries.length, 0)}</dd></div>
          <div><dt>Career status</dt><dd>${esc(ctx.legacy.status || 'Active')}</dd></div>
        </dl>
      </section>
    </div>`;
  }
  function activitiesRoom(s, ctx) {
    const tiles = [
      { art: 'quayside', label: 'Market exchange', note: 'Shifts, errands and the price of everything.', to: 'district' },
      { art: 'supporters', label: 'Supporters’ corner', note: 'The café where the town talks football.', to: 'district' },
      { art: 'training', label: 'Community ground', note: 'Practices, clinics and local trialists.', to: 'district' },
      { art: 'pressroom', label: 'Association office', note: 'Fixture clerk work and broadcast shoots.', to: 'district' },
      { art: 'household', label: 'Time at home', note: 'Rest, family and the household reserve.', to: 'household' },
      { art: 'floodlights', label: 'Diary plans', note: 'Book a date, a family day or a shift.', to: 'day' }
    ];
    return `<div class="lhb-grid lhb-grid-2">
      <section class="lhb-card lhb-wide">
        ${cardHead('Activities', 'compass', 'district')}
        <p class="lhb-note">The real things you can do in a day, all in the district.</p>
        <div class="lhb-tiles is-grid">${tiles.map((t) => `<button type="button" class="lhb-tile is-large" data-life="go" data-v="${t.to}"><span class="lhb-tile-art" aria-hidden="true">${art(t.art)}</span><span class="lhb-tile-name">${esc(t.label)}</span><span class="lhb-tile-note">${esc(t.note)}</span></button>`).join('')}</div>
      </section>
      <section class="lhb-card">
        ${cardHead('Today', 'clock', 'district')}
        <dl class="lhb-facts">
          <div><dt>Hour</dt><dd>${String(ctx.district.hour || 0).padStart(2, '0')}:00</dd></div>
          <div><dt>Place</dt><dd>${esc(ctx.district.place || 'home')}</dd></div>
          <div><dt>Energy</dt><dd>${ctx.energy}/100</dd></div>
          <div><dt>Local trust</dt><dd>${ctx.district.trust || 0}</dd></div>
        </dl>
      </section>
      <section class="lhb-card">
        ${cardHead('Booked', 'calendar', 'day')}
        ${(s.plans || []).filter((p) => p.due >= s.day).length ? `<ul class="lhb-line-list">${(s.plans || []).filter((p) => p.due >= s.day).sort((a, b) => a.due - b.due).slice(0, 6).map((p) => `<li><span>${esc(kindLabel(p.kind))}</span><b>${esc(dayText(p.due))}</b></li>`).join('')}</ul>` : empty('Nothing is booked ahead.', 'day', 'Open the calendar')}
      </section>
    </div>`;
  }
  function goalsRoom(s, ctx) {
    const list = goals(s, ctx);
    return `<div class="lhb-grid lhb-grid-2">
      <section class="lhb-card lhb-wide">
        ${cardHead('Personal Goals', 'target')}
        <p class="lhb-note">Targets read from your own record — the board's promise, your home, your reserve and your household. Nothing here is invented.</p>
        <ul class="lhb-goal-list is-rows">${list.map((x) => `<li data-done="${x.done ? 1 : 0}"><span class="lhb-tick">${ico(x.done ? 'check' : 'dot')}</span><span class="lhb-goal-copy"><b>${esc(x.title)}</b><small>${esc(x.note)}</small></span><button type="button" class="lhb-btn is-quiet" data-life="go" data-v="${x.to}">Open</button></li>`).join('')}</ul>
      </section>
      <section class="lhb-card">
        ${cardHead('Where this comes from', 'book')}
        <p class="lhb-copy">The career keeps no separate goal list. These read the live record: the board's promise in the boardroom, the home file, the personal wallet and the household trust you have built.</p>
        <div class="lhb-actions"><button type="button" class="lhb-btn" data-life="go" data-v="vision">Boardroom</button><button type="button" class="lhb-btn is-quiet" data-life="go" data-v="household">Household</button></div>
      </section>
    </div>`;
  }

  /* ---------- the page ---------- */
  function render(s) {
    const ctx = read(s);
    const body = view.tab === 'home' ? homeRoom(s, ctx)
      : view.tab === 'family' ? familyRoom(s, ctx)
        : view.tab === 'relationships' ? relationshipsRoom(s, ctx)
          : view.tab === 'health' ? healthRoom(s, ctx)
            : view.tab === 'activities' ? activitiesRoom(s, ctx)
              : view.tab === 'goals' ? goalsRoom(s, ctx)
                : overview(s, ctx);
    const tabs = TABS.map(([id, label]) => `<button type="button" data-lhb-tab="${id}" aria-pressed="${view.tab === id}" aria-current="${view.tab === id ? 'page' : 'false'}">${esc(label)}</button>`).join('');
    return `<section class="lhb" aria-label="My Life">
      <div class="lhb-scene" aria-hidden="true">${art('household')}</div>
      <div class="lhb-in">
        <header class="lhb-head">
          <div class="lhb-title">
            <h1>My Life</h1>
            <p>Home · Family · Health · Activities · Personal Goals</p>
          </div>
          <div class="lhb-head-chips">
            <span>${ico('heart')}${esc(s.profile.marital || 'Single')}</span>
            <span>${ico('home')}${esc(homeTitle(ctx.family))}</span>
            <span>${ico('pulse')}${ctx.energy}/100</span>
          </div>
          <nav class="lhb-tabs" aria-label="Life sections">${tabs}</nav>
        </header>
        ${body}
      </div>
    </section>`;
  }
  function bind(root, change, draw) {
    root.addEventListener('click', (ev) => {
      const b = ev.target.closest && ev.target.closest('[data-lhb-tab]');
      if (!b) return;
      view.tab = b.dataset.lhbTab;
      draw();
    });
  }

  g.TLLifeHub = { render, bind, set, reset, view };
})(window);
