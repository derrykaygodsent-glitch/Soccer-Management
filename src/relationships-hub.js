/* Relationships — the people a career is made of: the household, the family,
   the friends met in the district, the staff at the club and the senior
   contacts who open doors. Every row reads the household file, the family
   file, the district memories, the staff office and the introductions
   notebook. The page stores only its open tab and selected person. */
(function (g) {
  'use strict';

  const U = () => g.TLClubUI || {};
  const W = () => g.TLManagerLife || {};
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const dayText = (d) => { try { return W().date(Number(d)); } catch { return String(d); } };
  const safe = (fn, fallback) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
  const art = (name, alt = '') => (U().art ? U().art(name, alt) : '');
  const TABS = [['overview', 'Overview'], ['family', 'Family'], ['romance', 'Romance'], ['friends', 'Friends'], ['colleagues', 'Colleagues'], ['mentors', 'Mentors']];

  const PATHS = {
    users: 'M9.4 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M2.8 19.6v-1.2a4.6 4.6 0 0 1 4.6-4.6h4a4.6 4.6 0 0 1 4.6 4.6v1.2M16.4 5.2a3.2 3.2 0 0 1 0 6.2M17.6 13.9a4.6 4.6 0 0 1 3.6 4.5v1.2',
    heart: 'M12 20.2C7.6 17.4 3.4 14 3.4 9.9A4.5 4.5 0 0 1 12 7.6a4.5 4.5 0 0 1 8.6 2.3c0 4.1-4.2 7.5-8.6 10.3Z',
    home: 'M4 10.8 12 4l8 6.8V19a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19ZM9.4 20.4v-6h5.2v6',
    clock: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 7.2V12l3.2 2',
    pin: 'M12 20.6s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10M12 13.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2',
    calendar: 'M4.2 6.6h15.6v12.2a1.8 1.8 0 0 1-1.8 1.8H6a1.8 1.8 0 0 1-1.8-1.8ZM4.2 10.4h15.6M8.2 4.2v3.4M15.8 4.2v3.4',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    case: 'M4 8.4h16v10a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 18.4ZM9 8.4V6.6A1.8 1.8 0 0 1 10.8 4.8h2.4A1.8 1.8 0 0 1 15 6.6v1.8M4 13.2h16',
    star: 'M12 4.4l2.4 4.9 5.4.8-3.9 3.8.9 5.3-4.8-2.5-4.8 2.5.9-5.3L4.2 10l5.4-.8Z',
    phone: 'M7.2 4.4h3l1.4 3.4-2 1.4a10.6 10.6 0 0 0 5.2 5.2l1.4-2 3.4 1.4v3a1.8 1.8 0 0 1-2 1.8A15.6 15.6 0 0 1 5.4 6.4a1.8 1.8 0 0 1 1.8-2Z',
    chat: 'M4.2 5.4h15.6v10.2H12l-5.2 3.6v-3.6H4.2Z',
    plus: 'M12 5.6v12.8M5.6 12h12.8',
    dot: 'M12 18.4a6.4 6.4 0 1 0 0-12.8 6.4 6.4 0 0 0 0 12.8',
    chevron: 'M9.4 5.6 15.8 12l-6.4 6.4',
    book: 'M4.4 5.4h6.2a2.4 2.4 0 0 1 2.4 2.4v11a2 2 0 0 0-2-2H4.4ZM19.6 5.4h-5.2a2.4 2.4 0 0 0-2.4 2.4v11a2 2 0 0 1 2-2h5.6Z',
    crown: 'M4.4 8.4 8 11l4-5 4 5 3.6-2.6-1.6 9.2H6Z'
  };
  const ico = (name, cls) => `<svg class="rlh-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] || PATHS.dot}"/></svg>`;

  const view = { tab: 'overview', id: null };
  const set = (patch) => Object.assign(view, patch || {});
  const reset = () => { view.tab = 'overview'; view.id = null; };

  /* ---------- small helpers ---------- */
  const initials = (name) => String(name || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase() || '?';
  const first = (name) => String(name || '').split(/\s+/)[0] || '';
  function hash(str) { let h = 0; const s = String(str || ''); for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function kidAge(s, kid) {
    const born = Number(kid.born);
    if (!Number.isFinite(born)) return '—';
    return Math.max(0, Math.floor(((s.day || 0) - born) / 365));
  }
  function moodOf(trust) {
    const t = Number(trust) || 0;
    if (t >= 8) return 'Very supportive';
    if (t >= 6) return 'Supportive';
    if (t >= 4) return 'Steady';
    if (t >= 2) return 'Distant';
    return 'Strained';
  }
  function moodKey(trust) {
    const t = Number(trust) || 0;
    return t >= 6 ? 'good' : t >= 4 ? 'mid' : 'low';
  }
  function bar(pct, tone) {
    const p = clamp(pct, 0, 100);
    return `<span class="rlh-bar" data-tone="${tone || (p >= 65 ? 'good' : p >= 40 ? 'mid' : 'low')}"><i style="width:${p}%"></i></span>`;
  }
  function chip(text, tone) {
    return `<span class="rlh-chip" data-tone="${tone || 'idle'}">${esc(text)}</span>`;
  }
  function cardHead(title, icon, to, label) {
    return `<header class="rlh-card-head"><h3>${ico(icon)}${esc(title)}</h3>${to ? `<button type="button" class="rlh-link" data-life="go" data-v="${to}">${esc(label || 'View all')}${ico('chevron')}</button>` : ''}</header>`;
  }
  function empty(text, to, label) {
    return `<p class="rlh-none">${esc(text)}</p>${to ? `<div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="${to}">${esc(label || 'Open')}</button></div>` : ''}`;
  }

  /* ---------- reading the relationships ---------- */
  function read(s) {
    const house = safe(() => g.TLHousehold.read(s), { partner: null, contacts: [], stage: 'Single', trust: 0, dates: 0, log: [], former: [] });
    let family = safe(() => g.TLFamilyPaths.read(s), { kids: [], news: [] });
    if (!(family.kids || []).length && (s.profile.children || []).length) family = safe(() => g.TLFamilyPaths.read({ ...s, familyLife: null }), family);
    const circle = safe(() => g.TLDistrictCircle.network(s), { people: [], credibility: 0 });
    const office = safe(() => g.TLStaffOffice.read(s), null);
    const media = s.media || {};
    const people = s.people || {};
    const contacts = house.contacts || [];
    const progress = house.circleProgress || {};
    const list = [];

    if (house.partner) {
      const p = house.partner;
      list.push({
        id: 'partner', name: p.name, role: `${house.stage === 'Married' ? 'Spouse' : 'Partner'} · ${p.work}`,
        group: 'romance', pct: clamp(house.trust * 10, 0, 100), metric: 'Trust', mood: moodOf(house.trust), tone: moodKey(house.trust),
        facts: [['Home', 'Household'], ['Age', `${p.age}`], ['Together', `${house.dates || 0} dates`]],
        bio: `You and ${first(p.name)} share the household. ${house.stage === 'Married' ? 'Married' : house.stage === 'Dating' ? 'Dating exclusively' : 'Still getting to know each other'} · trust ${house.trust} of 10 · ${house.lastTogether === s.day ? 'time together today' : `last together ${dayText(house.lastTogether)}`}.`,
        portrait: p, log: (house.log || []).filter((e) => String(e.text || '').includes(first(p.name)))
      });
    }
    for (const kid of family.kids || []) {
      list.push({
        id: kid.id, name: kid.name, role: `Child · ${kid.interest}`, group: 'family', pct: null, metric: null,
        facts: [['Age', `${kidAge(s, kid)}`], ['Interest', kid.interest], ['Path', kid.path || 'Growing up']],
        bio: `${first(kid.name)} is ${kidAge(s, kid)} and into ${String(kid.interest || 'football').toLowerCase()}. Family support is paid from your wallet once per school year.`,
        log: []
      });
    }
    for (const c of contacts) {
      const level = progress[c.id] && Number(progress[c.id].level) || 0;
      list.push({
        id: c.id, name: c.name, role: `${c.work || 'Local contact'} · met ${dayText(c.metDay)}`, group: 'friends',
        pct: clamp(level * 33, 0, 100), metric: 'Circle', tone: level >= 2 ? 'good' : level >= 1 ? 'mid' : 'low',
        facts: [['Met', dayText(c.metDay)], ['Introduced', `${level} of 3`], ['Work', c.work || 'Local']],
        bio: `Met at the district's social corners. ${level >= 3 ? 'Every introduction through this contact has been made.' : `Household introductions can take this further (${level} of 3 made).`}`,
        portrait: c, log: []
      });
    }
    for (const [id, p] of Object.entries(people)) {
      const trust = Number(p.trust) || 0;
      list.push({
        id, name: p.name || 'Local contact', role: `${p.status || 'In touch'} · ${p.town || 'District'}`, group: 'friends',
        pct: clamp(50 + trust * 8, 0, 100), metric: 'Trust', tone: trust >= 3 ? 'good' : trust >= 0 ? 'mid' : 'low',
        facts: [['Town', p.town || '—'], ['Status', p.status || 'In touch'], ['Place', p.place || '—']],
        bio: trust < 0 ? 'A promise went past its deadline. Trust has to be rebuilt in person.' : 'A local contact kept in the district notebook. Pick the next step up in person.',
        log: (p.log || []).map(([day, text]) => ({ day, text }))
      });
    }
    for (const [idx, m] of Object.entries((office && office.members) || {})) {
      const role = safe(() => g.TLStaffOffice.roles[Number(idx)], 'Staff');
      list.push({
        id: `staff:${idx}`, name: m.name, role, group: 'colleagues',
        pct: clamp(m.grade, 0, 100), metric: 'Grade', tone: m.grade >= 70 ? 'good' : m.grade >= 45 ? 'mid' : 'low',
        facts: [['Role', role], ['Joined', dayText(m.joined)], ['Wage', money(m.wage) + '/wk']],
        bio: `${role} on the club staff. Grade ${m.grade} of 100 · contract to ${dayText(m.end)}.`,
        log: (m.log || []).map((e) => ({ day: e.day || s.day, text: e.text || '' })).filter((e) => e.text)
      });
    }
    if (s.club) {
      list.push({
        id: 'board', name: 'The board', role: s.club.board || 'Elected directors', group: 'colleagues',
        pct: clamp((() => { try { return (g.TLFounders || require('./founders-committee')).boardTrust(s); } catch (err) { return null; } })() ?? (media.boardTrust || 50), 0, 100), metric: 'Confidence', tone: ((() => { try { return (g.TLFounders || require('./founders-committee')).boardTrust(s); } catch (err) { return null; } })() ?? (media.boardTrust || 50)) >= 60 ? 'good' : 'mid',
        facts: [['Board', s.club.owner ? 'Founders’ committee' : (s.club.board || 'Elected directors')], ['Confidence', `${(() => { try { return (g.TLFounders || require('./founders-committee')).boardTrust(s); } catch (err) { return null; } })() ?? (media.boardTrust || 50)} of 100`], ['Mandate', s.club.promise && s.club.promise.answer ? s.club.promise.answer : '—']],
        bio: `The board holds the mandate: ${s.club.promise && s.club.promise.target ? `top ${s.club.promise.target} this season` : 'targets reviewed each month'}. Confidence moves with results and promises kept.`,
        log: []
      });
    }
    for (const c of circle.people || []) {
      list.push({
        id: c.id, name: c.name, role: `${c.role} · ${c.organisation}`, group: 'mentors',
        pct: clamp((Number(c.trust) || 1) * 25, 0, 100), metric: 'Reach', tone: (Number(c.trust) || 1) >= 3 ? 'good' : 'mid',
        facts: [['Circle', c.kind || 'Introduction'], ['Organisation', c.organisation], ['Connected', dayText(c.day)]],
        bio: `${c.role} at ${c.organisation}. ${c.source ? (/^introduced by/i.test(c.source) ? `${c.source}.` : `Introduced by ${c.source}.`) : ''}${c.lastOutcome ? ` Last outcome: ${c.lastOutcome}.` : ''}`,
        log: (c.outcomes || []).map((x) => ({ day: x.day, text: x.text }))
      });
    }

    const board = list.find((p) => p.id === 'board');
    const events = [];
    for (const e of house.log || []) events.push({ day: e.day, text: e.text, who: house.partner ? house.partner.name : 'Household' });
    for (const e of family.news || []) events.push({ day: e.day, text: e.text, who: 'Family' });
    for (const [id, p] of Object.entries(people)) for (const [day, text] of p.log || []) events.push({ day, text, who: p.name || 'Local contact' });
    for (const c of circle.people || []) for (const x of c.outcomes || []) events.push({ day: x.day, text: x.text, who: c.name });
    events.sort((a, b) => (b.day || 0) - (a.day || 0));

    return {
      house, family, circle, office, list, events, board,
      partner: list.find((p) => p.id === 'partner') || null,
      friends: list.filter((p) => p.group === 'friends'),
      colleagues: list.filter((p) => p.group === 'colleagues'),
      mentors: list.filter((p) => p.group === 'mentors'),
      kids: list.filter((p) => p.group === 'family'),
      home: safe(() => g.TLFamilyPaths.titles[family.home], 'Your cousin’s spare room')
    };
  }
  const money = (n) => (W().money ? W().money(Number(n) || 0) : (g.TLCurrency||require('./currency')).format(Math.round(Number(n) || 0)));

  function visible(ctx, tab) {
    if (tab === 'family') return ctx.kids.concat(ctx.partner && ctx.house.stage === 'Married' ? [ctx.partner] : []);
    if (tab === 'romance') return ctx.partner ? [ctx.partner] : [];
    if (tab === 'friends') return ctx.friends;
    if (tab === 'colleagues') return ctx.colleagues;
    if (tab === 'mentors') return ctx.mentors;
    return ctx.list.slice().sort((a, b) => (b.pct == null ? -1 : b.pct) - (a.pct == null ? -1 : a.pct));
  }
  function selected(ctx, tab) {
    const rows = visible(ctx, tab);
    const chosen = rows.find((p) => p.id === view.id);
    return chosen || rows[0] || null;
  }

  /* ---------- portraits ---------- */
  function portraitSVG(s, p, cls, name) {
    const svg = p && p.id ? safe(() => g.TLDistrictCircle.portrait(s, p), '') : '';
    return `<span class="rlh-face ${cls || ''}">${svg || `<b>${esc(initials((p && p.name) || name))}</b>`}</span>`;
  }
  function avatar(s, p, cls) {
    const svg = p.portrait ? safe(() => g.TLDistrictCircle.portrait(s, p.portrait), '') : '';
    const hue = hash(p.id || p.name) % 360;
    return `<span class="rlh-avatar ${cls || ''}" style="--rlh-hue:${hue}" aria-hidden="true">${svg || `<b>${esc(initials(p.name))}</b>`}</span>`;
  }

  /* interactions and the next date that matters */
  function lastEvent(ctx, person) {
    if (!person) return ctx.events[0] || null;
    const own = (person.log || []).slice().sort((a, b) => (b.day || 0) - (a.day || 0))[0];
    if (own) return { day: own.day, text: own.text, who: person.name };
    if (person.group === 'romance') return ctx.events.find((e) => e.who === 'Household') || null;
    return null;
  }
  function nextOpportunity(s, person, ctx) {
    const plans = (s.plans || []).filter((p) => p.due >= s.day);
    const mine = person ? plans.find((p) => (p.partnerId && person.id === 'partner' && p.partnerId === ctx.house.partner?.id) || p.id === person.id) : null;
    if (mine) return { day: mine.due, text: labelOf(mine.kind, mine) };
    const any = person && person.id === 'board' ? plans.find((p) => p.kind === 'mandate') : null;
    if (any) return { day: any.due, text: labelOf(any.kind) };
    if (person && person.id === 'partner' && ctx.house.stage !== 'Married') return { day: s.day, text: 'A table at Supporters’ corner, any day after 09:00' };
    return { day: s.day, text: 'Supporters’ corner · 09:00 to 19:00 · meet someone new' };
  }
  function labelOf(kind, plan) {
    if (kind === 'diary' && plan && plan.id === 'date') return 'Date night together';
    if (kind === 'diary' && plan && plan.id === 'family') return 'Family time together';
    return ({
      diary: 'Booked time together', houseBill: 'Household essentials', promise: 'A promise comes due',
      contactReview: 'A contact gets back to you', mandate: 'Board progress review', familyArrival: 'Family arrival',
      homeRent: 'Rent renewal', training: 'Team practice'
    })[kind] || 'Time in the diary';
  }
  function optionsFor(s, person, ctx) {
    if (!person) return [
      { label: 'Meet someone new', go: 'district', note: 'Supporters’ corner, 09:00 to 19:00', icon: 'plus' },
      { label: 'People & promises', go: 'people', note: 'The district notebook', icon: 'users' },
      { label: 'Open the household', go: 'household', note: 'Home, family money and the journal', icon: 'home' }
    ];
    if (person.id === 'partner') {
      const done = ctx.house.textDay === s.day;
      return [
        { label: done ? 'Checked in today' : 'Have a conversation', cmd: 'houseText', disabled: done, note: done ? 'Once a day · tomorrow is another' : 'Once a day · +1 trust', icon: 'chat' },
        { label: 'Spend time together', go: 'day', note: 'Book a date on the calendar', icon: 'calendar' },
        { label: 'Open the household', go: 'household', note: 'Journal, money and family', icon: 'home' },
        { label: 'Family milestones', go: 'life', note: 'Home, family and health', icon: 'heart' }
      ];
    }
    if (person.group === 'family') {
      const index = String(person.id).match(/:child:(\d+)$/);
      const out = [];
      if (index) {
        out.push({ label: 'Support their football', cmd: 'childSupport', v: `${index[1]}:club`, note: `${money(120)} from your wallet · once per school year`, icon: 'ball' });
        out.push({ label: 'Fund a workshop', cmd: 'childSupport', v: `${index[1]}:learning`, note: `${money(85)} from your wallet · once per school year`, icon: 'star' });
      }
      out.push({ label: 'Open the household', go: 'household', note: 'Family money and news', icon: 'home' });
      out.push({ label: 'Family milestones', go: 'life', note: 'Home, family and health', icon: 'heart' });
      return out;
    }
    if (person.group === 'colleagues') return [
      { label: person.id === 'board' ? 'Open the boardroom' : 'Open the staff office', go: person.id === 'board' ? 'vision' : 'staff', note: person.id === 'board' ? 'Mandate and confidence' : 'Appointments and duties', icon: 'case' },
      { label: 'Squad dynamics', go: 'dynamics', note: 'The dressing room', icon: 'users' },
      { label: 'Club profile', go: 'club', note: 'The club behind the role', icon: 'home' }
    ];
    if (person.group === 'mentors') return [
      { label: 'Open the notebook', go: 'connections', note: 'Introductions and outcomes', icon: 'book' },
      { label: 'The household circle', go: 'household', note: 'Ask for the next introduction', icon: 'users' },
      { label: 'People & promises', go: 'people', note: 'Your district record', icon: 'pin' }
    ];
    return [
      { label: 'Open people', go: 'people', note: 'Status, promises and follow-ups', icon: 'users' },
      { label: 'Visit the district', go: 'district', note: 'Meet them where they are', icon: 'pin' },
      { label: 'Household circle', go: 'household', note: 'Introductions through contacts', icon: 'home' }
    ];
  }

  /* ---------- overview pieces ---------- */
  function peopleList(s, ctx, tab) {
    const all = visible(ctx, tab);
    const rows = tab === 'overview' ? all.slice(0, 8) : all;
    const items = rows.map((p) => {
      const active = selected(ctx, tab) && selected(ctx, tab).id === p.id;
      const metric = p.pct == null
        ? `<span class="rlh-row-chip">Family</span>`
        : `${bar(p.pct, p.tone)}<b>${p.metric === 'Reach' ? `L${Math.round(p.pct / 25)}` : `${p.pct}%`}</b>`;
      return `<li><button type="button" class="rlh-row${active ? ' is-on' : ''}" data-rlh-person="${esc(p.id)}" aria-pressed="${active}">
        ${avatar(s, p)}
        <span class="rlh-row-copy"><b>${esc(p.name)}</b><small>${esc(p.role)}</small></span>
        <span class="rlh-row-metric">${metric}</span>
        ${ico('chevron', 'rlh-row-go')}
      </button></li>`;
    }).join('');
    const title = tab === 'overview' ? 'Key People in Your Life' : TABS.find((t) => t[0] === tab)[1];
    return `<section class="rlh-card rlh-list">
      <header class="rlh-card-head"><h3>${ico('users')}${esc(title)}</h3><span class="rlh-count">${all.length} ${all.length === 1 ? 'person' : 'people'}</span></header>
      ${rows.length ? `<ul class="rlh-people">${items}</ul>` : `<p class="rlh-none">${esc(tab === 'mentors' ? 'No senior contact yet. Introductions start in the household circle.' : tab === 'friends' ? 'No friends on file yet. Meet people in the district at Supporters’ corner.' : tab === 'colleagues' ? 'No staff or board on file yet.' : 'No one on file in this group yet.')}</p>`}
      ${all.length > rows.length ? `<p class="rlh-note">${all.length - rows.length} more ${all.length - rows.length === 1 ? 'person' : 'people'} in the other tabs.</p>` : ''}
      ${all.length < 4 ? `<dl class="rlh-facts rlh-list-facts"><div><dt>Home</dt><dd>${esc(ctx.home)}</dd></div><div><dt>Household trust</dt><dd>${ctx.house.trust} of 10</dd></div><div><dt>Reserve</dt><dd>${money(ctx.house.reserve || 0)}</dd></div></dl>` : ''}
      <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="${tab === 'mentors' ? 'connections' : tab === 'colleagues' ? 'staff' : 'people'}">${tab === 'mentors' ? 'Open the notebook' : tab === 'colleagues' ? 'Open the staff office' : 'People & promises'}</button></div>
    </section>`;
  }
  function focusCard(s, ctx, person) {
    if (!person) {
      return `<article class="rlh-card rlh-focus is-empty">
        <div class="rlh-focus-art" aria-hidden="true">${art('life')}</div>
        <div class="rlh-focus-body">
          <small>RELATIONSHIPS DESK</small>
          <h2>It starts at Supporters’ corner</h2>
          <p class="rlh-focus-bio">The district is where names become relationships. Sit at the café, keep a promise, and the household, the club and the notebook fill in around you.</p>
          <div class="rlh-actions">
            <button type="button" class="rlh-btn" data-life="go" data-v="district">Visit the district</button>
            <button type="button" class="rlh-btn is-quiet" data-life="go" data-v="people">People & promises</button>
          </div>
        </div>
      </article>`;
    }
    const facts = (person.facts || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    const trustRow = person.pct == null
      ? `<p class="rlh-focus-note">Family · support is paid from your wallet, not measured in trust.</p>`
      : `<ul class="rlh-status-list">
          <li><span>${esc(person.metric || 'Trust')}</span>${bar(person.pct, person.tone)}<b>${person.pct}%</b></li>
          ${person.mood ? `<li><span>Mood</span><em data-tone="${person.tone}">${esc(person.mood)}</em></li>` : ''}
        </ul>`;
    return `<article class="rlh-card rlh-focus">
      <div class="rlh-focus-art" aria-hidden="true">${portraitSVG(s, person.portrait || null, 'is-big', person.name)}</div>
      <div class="rlh-focus-body">
        <div class="rlh-focus-head">
          <div><h2>${esc(person.name)}</h2><small>${esc(person.role)}</small></div>
          ${chip(person.group === 'romance' ? (ctx.house.stage === 'Married' ? 'Married' : ctx.house.stage) : person.group, 'open')}
        </div>
        <dl class="rlh-facts">${facts}</dl>
        ${trustRow}
        <p class="rlh-focus-bio">${esc(person.bio)}</p>
      </div>
    </article>`;
  }
  function recentCard(s, ctx, person) {
    const e = lastEvent(ctx, person);
    return `<article class="rlh-card rlh-recent">
      ${cardHead('Recent Interaction', 'clock')}
      ${e ? `<div class="rlh-recent-date"><b>${esc(dayText(e.day))}</b>${chip(e.who || 'Household', 'idle')}</div><p class="rlh-recent-text">${esc(e.text)}</p>` : `<p class="rlh-none">${person ? 'No interaction is on record with this person yet.' : 'Nothing is on record yet. Conversations, dates and introductions are written here.'}</p>`}
      <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="inbox">Open the post</button></div>
    </article>`;
  }
  function nextCard(s, ctx, person) {
    const next = nextOpportunity(s, person, ctx);
    return `<article class="rlh-card rlh-next">
      ${cardHead('Next Opportunity', 'calendar')}
      <div class="rlh-next-when"><b>${esc(dayText(next.day))}</b><span>${next.day === s.day ? 'Today' : `${next.day - s.day} ${next.day - s.day === 1 ? 'day' : 'days'} away`}</span></div>
      <p class="rlh-next-text">${esc(next.text)}</p>
      <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="day">Open the calendar</button></div>
    </article>`;
  }
  function optionsCard(s, ctx, person) {
    const opts = optionsFor(s, person, ctx);
    const rows = opts.map((o) => o.disabled
      ? `<li><span class="rlh-option is-off">${ico(o.icon)}<span><b>${esc(o.label)}</b><small>${esc(o.note)}</small></span></span></li>`
      : `<li><button type="button" class="rlh-option" ${o.cmd ? `data-life="${o.cmd}" data-v="${esc(o.v || '')}"` : `data-life="go" data-v="${o.go}"`}>${ico(o.icon)}<span><b>${esc(o.label)}</b><small>${esc(o.note)}</small></span>${ico('chevron')}</button></li>`).join('');
    return `<aside class="rlh-card rlh-options">
      ${cardHead('Interaction Options', 'chat')}
      <ul class="rlh-option-list">${rows}</ul>
      <p class="rlh-note">Every option opens a real screen or command. Nothing here is a dead end.</p>
    </aside>`;
  }
  function romanceCard(s, ctx) {
    const p = ctx.partner;
    if (!p) {
      return `<article class="rlh-card rlh-romance">
        ${cardHead('Romantic Interest', 'heart', 'household')}
        <p class="rlh-none">No partner right now. Someone can be met at Supporters’ corner during the day.</p>
        <div class="rlh-actions"><button type="button" class="rlh-btn" data-life="go" data-v="district">Meet someone</button></div>
      </article>`;
    }
    return `<article class="rlh-card rlh-romance">
      ${cardHead('Romantic Interest', 'heart', 'household')}
      <div class="rlh-romance-top">
        ${avatar(s, p, 'is-wide')}
        <div><b>${esc(p.name)}</b><small>${esc(p.role)}</small></div>
      </div>
      <ul class="rlh-status-list">
        <li><span>Trust</span>${bar(p.pct, p.tone)}<b>${p.pct}%</b></li>
        <li><span>Dates</span><em data-tone="mid">${ctx.house.dates || 0} shared</em></li>
      </ul>
      <p class="rlh-note">${ctx.house.stage} · last together ${esc(dayText(ctx.house.lastTogether))}</p>
      <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="household">Household</button></div>
    </article>`;
  }
  function friendsCard(s, ctx) {
    const rows = ctx.friends.slice().sort((a, b) => (b.pct || 0) - (a.pct || 0)).slice(0, 3);
    return `<article class="rlh-card rlh-friends">
      ${cardHead('Friendships', 'users', 'people')}
      ${rows.length ? `<div class="rlh-friend-row">${rows.map((p) => `<button type="button" class="rlh-friend" data-rlh-person="${esc(p.id)}">
        ${avatar(s, p)}
        <b>${esc(p.name)}</b>
        <small>${esc(p.role.split(' · ')[0])}</small>
        ${bar(p.pct, p.tone)}
        <em>${p.pct}%</em>
      </button>`).join('')}</div>` : '<p class="rlh-none">No friends on file yet. People met in the district appear here with their trust.</p>'}
      <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="people">People & promises</button></div>
    </article>`;
  }
  function historyCard(ctx) {
    const rows = ctx.events.slice(0, 4).map((e) => `<li><span>${esc(dayText(e.day))}</span><b>${esc(e.text)}</b></li>`).join('');
    return `<article class="rlh-card rlh-history">
      ${cardHead('Relationship History', 'book')}
      ${rows ? `<ul class="rlh-history-list">${rows}</ul>` : '<p class="rlh-none">Nothing in the journal yet. Conversations, dates and introductions are written here with their dates.</p>'}
      <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="household">Household journal</button></div>
    </article>`;
  }

  function overview(s, ctx) {
    const person = selected(ctx, 'overview');
    return `<div class="rlh-top">
      ${peopleList(s, ctx, 'overview')}
      <div class="rlh-mid">
        ${focusCard(s, ctx, person)}
        <div class="rlh-under">${recentCard(s, ctx, person)}${nextCard(s, ctx, person)}</div>
      </div>
      ${optionsCard(s, ctx, person)}
    </div>
    <div class="rlh-bottom">
      ${romanceCard(s, ctx)}
      ${friendsCard(s, ctx)}
      ${historyCard(ctx)}
    </div>`;
  }

  /* ---------- rooms ---------- */
  function familyRoom(s, ctx) {
    const person = selected(ctx, 'family');
    const news = ctx.family.news || [];
    return `<div class="rlh-top">
      ${peopleList(s, ctx, 'family')}
      <div class="rlh-mid">${focusCard(s, ctx, person)}<div class="rlh-under">${recentCard(s, ctx, person)}${nextCard(s, ctx, person)}</div></div>
      ${optionsCard(s, ctx, person)}
    </div>
    <div class="rlh-bottom is-two">
      <article class="rlh-card">
        ${cardHead('Family news', 'book', 'household')}
        ${news.length ? `<ul class="rlh-feed">${news.slice(0, 6).map((n) => `<li><span>${esc(dayText(n.day))}</span><b>${esc(n.text)}</b></li>`).join('')}</ul>` : '<p class="rlh-none">Family news appears here: home moves, school support and arrivals.</p>'}
        <p class="rlh-note">School support is paid once per school year from your personal wallet, never from club funds.</p>
        <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="life">Family milestones</button></div>
      </article>
      <article class="rlh-card">
        ${cardHead('The household', 'home', 'household')}
        <dl class="rlh-facts">
          <div><dt>Home</dt><dd>${esc(ctx.home)}</dd></div>
          <div><dt>Partner</dt><dd>${ctx.house.partner ? esc(ctx.house.partner.name) : 'None on file'}</dd></div>
          <div><dt>Household trust</dt><dd>${ctx.house.trust} of 10</dd></div>
          <div><dt>Reserve</dt><dd>${money(ctx.house.reserve || 0)}</dd></div>
        </dl>
        <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="household">Open the household</button></div>
      </article>
    </div>`;
  }
  function romanceRoom(s, ctx) {
    const person = selected(ctx, 'romance');
    const former = (ctx.house.former || []).slice().reverse();
    return `<div class="rlh-top">
      ${peopleList(s, ctx, 'romance')}
      <div class="rlh-mid">${focusCard(s, ctx, person)}<div class="rlh-under">${recentCard(s, ctx, person)}${nextCard(s, ctx, person)}</div></div>
      ${optionsCard(s, ctx, person)}
    </div>
    <div class="rlh-bottom is-two">
      ${romanceCard(s, ctx)}
      <article class="rlh-card">
        ${cardHead('Past relationships', 'clock')}
        ${former.length ? `<ul class="rlh-feed">${former.slice(0, 4).map((x) => `<li><span>${esc(dayText(x.ended))}</span><b>${esc(x.name)} · ${esc(x.stage || 'Relationship ended')}</b></li>`).join('')}</ul>` : '<p class="rlh-none">No past relationship is on file. The journal keeps them if one ends.</p>'}
      </article>
    </div>`;
  }
  function friendsRoom(s, ctx) {
    const person = selected(ctx, 'friends');
    const people = s.people || {};
    return `<div class="rlh-top">
      ${peopleList(s, ctx, 'friends')}
      <div class="rlh-mid">${focusCard(s, ctx, person)}<div class="rlh-under">${recentCard(s, ctx, person)}${nextCard(s, ctx, person)}</div></div>
      ${optionsCard(s, ctx, person)}
    </div>
    <div class="rlh-bottom is-two">
      ${friendsCard(s, ctx)}
      <article class="rlh-card">
        ${cardHead('Promises and follow-ups', 'check', 'people')}
        ${(() => {
          const rows = (s.plans || []).filter((p) => ['promise', 'contactReview', 'reply'].includes(p.kind)).slice(0, 5);
          return rows.length ? `<ul class="rlh-feed">${rows.map((p) => { const who = people[p.id] && people[p.id].name; return `<li><span>${esc(dayText(p.due))}</span><b>${esc(who ? `${who} · ${labelOf(p.kind).toLowerCase()}` : labelOf(p.kind))}</b></li>`; }).join('')}</ul>` : '<p class="rlh-none">No promise or follow-up is due. New ones appear from district meetings.</p>';
        })()}
      </article>
    </div>`;
  }
  function colleaguesRoom(s, ctx) {
    const person = selected(ctx, 'colleagues');
    const office = ctx.office;
    const staff = ctx.colleagues.filter((p) => p.id !== 'board');
    return `<div class="rlh-top">
      ${peopleList(s, ctx, 'colleagues')}
      <div class="rlh-mid">${focusCard(s, ctx, person)}<div class="rlh-under">${recentCard(s, ctx, person)}${nextCard(s, ctx, person)}</div></div>
      ${optionsCard(s, ctx, person)}
    </div>
    <div class="rlh-bottom is-two">
      <article class="rlh-card">
        ${cardHead('The staff office', 'case', 'staff')}
        ${staff.length ? `<ul class="rlh-feed">${staff.map((m) => `<li><span>${esc(m.facts[1][1])}</span><b>${esc(m.name)} · ${esc(m.role)} · grade ${m.pct} · ${esc(m.facts[2][1])}</b></li>`).join('')}</ul>` : '<p class="rlh-none">No staff appointed yet. The staff office hires the first roles.</p>'}
        <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="staff">Open staff office</button></div>
      </article>
      <article class="rlh-card">
        ${cardHead('Board and dressing room', 'users')}
        <dl class="rlh-facts">
          <div><dt>Board confidence</dt><dd>${safe(() => s.media.boardTrust, 50)} of 100</dd></div>
          <div><dt>Supporter trust</dt><dd>${safe(() => s.media.supporterTrust, 50)} of 100</dd></div>
          <div><dt>Dressing room</dt><dd>${safe(() => s.media.dressingRoom, 50)} of 100</dd></div>
          <div><dt>Staff on file</dt><dd>${office && office.members ? Object.keys(office.members).length : 0}</dd></div>
        </dl>
        <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="dynamics">Squad dynamics</button></div>
      </article>
    </div>`;
  }
  function mentorsRoom(s, ctx) {
    const person = selected(ctx, 'mentors');
    return `<div class="rlh-top">
      ${peopleList(s, ctx, 'mentors')}
      <div class="rlh-mid">${focusCard(s, ctx, person)}<div class="rlh-under">${recentCard(s, ctx, person)}${nextCard(s, ctx, person)}</div></div>
      ${optionsCard(s, ctx, person)}
    </div>
    <div class="rlh-bottom is-two">
      <article class="rlh-card">
        ${cardHead('How introductions work', 'book', 'household')}
        <p class="rlh-copy">Introductions start with a contact in the household circle. Each one is made in person and takes a conversation; senior contacts open scouting leads and press doors.</p>
        <dl class="rlh-facts">
          <div><dt>Circle credibility</dt><dd>${safe(() => ctx.circle.credibility, 0)} of 15</dd></div>
          <div><dt>Senior contacts</dt><dd>${ctx.mentors.length}</dd></div>
        </dl>
        <div class="rlh-actions"><button type="button" class="rlh-btn" data-life="go" data-v="household">Open the household circle</button></div>
      </article>
      <article class="rlh-card">
        ${cardHead('The notebook', 'book', 'connections')}
        <p class="rlh-none">Every introduction is written in the notebook with its organisation, its date and its outcome.</p>
        <div class="rlh-actions"><button type="button" class="rlh-btn is-quiet" data-life="go" data-v="connections">Open connections</button></div>
      </article>
    </div>`;
  }

  function render(s) {
    const ctx = read(s);
    const body = view.tab === 'family' ? familyRoom(s, ctx)
      : view.tab === 'romance' ? romanceRoom(s, ctx)
        : view.tab === 'friends' ? friendsRoom(s, ctx)
          : view.tab === 'colleagues' ? colleaguesRoom(s, ctx)
            : view.tab === 'mentors' ? mentorsRoom(s, ctx)
              : overview(s, ctx);
    const tabs = TABS.map(([id, label]) => `<button type="button" data-rlh-tab="${id}" aria-pressed="${view.tab === id}" aria-current="${view.tab === id ? 'page' : 'false'}">${esc(label)}</button>`).join('');
    const chips = [
      `${ico('users')}${ctx.list.length} ${ctx.list.length === 1 ? 'person' : 'people'}`,
      `${ico('heart')}${ctx.house.partner ? (ctx.house.stage === 'Married' ? 'Married' : ctx.house.stage) : 'Single'}`,
      `${ico('case')}${ctx.colleagues.length} ${ctx.colleagues.length === 1 ? 'colleague' : 'colleagues'}`
    ].join('');
    return `<section class="rlh" aria-label="Relationships">
      <div class="rlh-scene" aria-hidden="true">${art('life')}</div>
      <div class="rlh-in">
        <header class="rlh-head">
          <div class="rlh-title"><h1>Relationships</h1><p>Family · Friends · Romance · Colleagues · Mentors</p></div>
          <div class="rlh-chips">${chips}</div>
          <nav class="rlh-tabs" aria-label="Relationship sections">${tabs}</nav>
        </header>
        ${body}
      </div>
    </section>`;
  }
  function bind(root, change, draw) {
    root.addEventListener('click', (ev) => {
      const t = ev.target.closest && ev.target.closest('[data-rlh-tab]');
      if (t) { view.tab = t.dataset.rlhTab; view.id = null; draw(); return; }
      const p = ev.target.closest && ev.target.closest('[data-rlh-person]');
      if (p) { view.id = p.dataset.rlhPerson; draw(); }
    });
  }

  g.TLRelationshipsHub = { render, bind, set, reset, view, read };
})(window);
