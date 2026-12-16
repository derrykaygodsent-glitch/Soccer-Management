/* My Career — the manager's own record: the role, the path, the market,
   the qualifications, the skills index and the season's work.
   Every row is read from the live career: club promise, licence file, FA
   records, vacancy boards, application tracker, match ledger and dressing room.
   The page stores only its open tab. */
(function (g) {
  'use strict';

  const U = () => g.TLClubUI || {};
  const W = () => g.TLManagerLife || {};
  /* The league a founder has not earned yet: the job market says so rather than failing on click. */
  const P = () => g.TLCareerPath || {};
  const founderGate = (s) => (P().leagueGate ? P().leagueGate(s) : null);
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const money = (n) => (W().money ? W().money(Number(n) || 0) : (g.TLCurrency||require('./currency')).format(Math.round(Number(n) || 0)));
  const dayText = (d) => { try { return W().date(Number(d)); } catch { return String(d); } };
  const safe = (fn, fallback) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
  const art = (name, alt = '') => (U().art ? U().art(name, alt) : '');
  const TABS = [
    ['overview', 'Overview'], ['jobs', 'Job Opportunities'], ['applications', 'Applications'],
    ['qualifications', 'Qualifications'], ['skills', 'Skills & Development'], ['history', 'History']
  ];

  const PATHS = {
    case: 'M4 8.4h16v10a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 18.4ZM9 8.4V6.6A1.8 1.8 0 0 1 10.8 4.8h2.4A1.8 1.8 0 0 1 15 6.6v1.8M4 13.2h16',
    search: 'M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6M15.8 15.8 20.4 20.4',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    clock: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 7.2V12l3.2 2',
    lock: 'M6.4 10.6h11.2v8.6H6.4ZM9 10.6V8a3 3 0 0 1 6 0v2.6',
    pulse: 'M3.4 12.6h3.4l2.2-5.4 3.4 9.6 2.2-4.2h5.6',
    trophy: 'M8.2 4.2h7.6v4.6a3.8 3.8 0 0 1-7.6 0ZM8.2 5.6H5.4v1.6a3.4 3.4 0 0 0 2.8 3.3M15.8 5.6h2.8v1.6a3.4 3.4 0 0 1-2.8 3.3M12 12.6v3.6M8.4 20h7.2M9.6 16.2h4.8l.6 3.8H9Z',
    plan: 'M6.2 4.6h11.6a1.4 1.4 0 0 1 1.4 1.4v13a1.4 1.4 0 0 1-1.4 1.4H6.2a1.4 1.4 0 0 1-1.4-1.4V6a1.4 1.4 0 0 1 1.4-1.4M9 4.6V3h6v1.6M8.4 10.2h7.2M8.4 13.8h7.2M8.4 17.4h4.2',
    up: 'M12 19V6M6.4 11.4 12 5.6l5.6 5.8',
    users: 'M9.4 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M2.8 19.6v-1.2a4.6 4.6 0 0 1 4.6-4.6h4a4.6 4.6 0 0 1 4.6 4.6v1.2M16.4 5.2a3.2 3.2 0 0 1 0 6.2M17.6 13.9a4.6 4.6 0 0 1 3.6 4.5v1.2',
    ball: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 8l3.2 2.3-1.2 3.8h-4L8.8 10.3ZM12 3.8v4.2M5.2 9.4l3.6.9M18.8 9.4l-3.6.9M7.4 18.6l2.4-3.2M16.6 18.6l-2.4-3.2',
    pin: 'M12 20.6s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10M12 13.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2',
    chevron: 'M9.4 5.6 15.8 12l-6.4 6.4',
    dot: 'M12 18.4a6.4 6.4 0 1 0 0-12.8 6.4 6.4 0 0 0 0 12.8',
    book: 'M4.4 5.4h6.2a2.4 2.4 0 0 1 2.4 2.4v11a2 2 0 0 0-2-2H4.4ZM19.6 5.4h-5.2a2.4 2.4 0 0 0-2.4 2.4v11a2 2 0 0 1 2-2h5.6Z'
  };
  const ico = (name, cls) => `<svg class="crh-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] || PATHS.dot}"/></svg>`;

  const view = { tab: 'overview' };
  const set = (patch) => Object.assign(view, patch || {});
  const reset = () => { view.tab = 'overview'; };

  /* ---------- reading the career ---------- */
  const STATUS = {
    submitted: 'Awaiting shortlist', interview: 'Interview invitation', decision: 'Board decision pending',
    offer: 'Offer received', rejected: 'Unsuccessful', withdrawn: 'Withdrawn', appointed: 'Appointed'
  };
  const stateTone = { submitted: 'open', interview: 'open', decision: 'open', offer: 'good', rejected: 'stop', withdrawn: 'idle', appointed: 'good' };
  const FOCUS = {
    budget: 'Protect the club reserve', academy: 'Build through the academy',
    promotion: 'Compete for the board’s league target', private: 'Private board mandate'
  };

  function seasonOf(day) { return safe(() => g.TLTurnover.season(day), null); }
  function nationOf(s) {
    const club = s.club && s.club.name;
    if (!club) return s.profile && s.profile.nation;
    if (s.club.owner) return s.profile.nation;
    return safe(() => Object.keys(W().nations || {}).find((n) => (W().nations[n] || []).includes(club)), null) || s.profile.nation;
  }
  function office(s) {
    const nation = nationOf(s);
    const list = safe(() => W().nations[nation], []);
    return safe(() => g.TLTechnical.office(s, s.club.name, nation, list), null);
  }
  function career(s) {
    const spells = (s.careerSpells || []).slice().sort((a, b) => (a.from || 0) - (b.from || 0));
    return {
      spells,
      seasons: (s.seasonBook || []).length,
      clubs: spells.length + (s.club ? 1 : 0)
    };
  }
  function vacancies(s) {
    return safe(() => {
      const out = [];
      for (const [nation, list] of Object.entries(W().nations || {})) {
        for (const club of list || []) {
          if (s.draft) continue;
          const offerPending = (s.mail || []).some((m) => m.offerClub === club && !m.offerHandled);
          if (offerPending) continue;
          const cooling = s.applications && s.applications[club] > s.day && !(s.mail || []).some((m) => m.offerClub === club && m.offerClub && m.offerHandled === 'declined');
          if (cooling) continue;
          const taken = s.worldVersion ? safe(() => g.TLTechnical.office(s, club, nation, list).coach, null) : club !== (list || [])[0];
          if (taken) continue;
          const offer = safe(() => g.TLTechnical.office(s, club, nation, list), null);
          out.push({ club, nation, offer });
        }
      }
      return out;
    }, []);
  }
  function applications(s) {
    const rows = (s.jobApplications || []).slice().sort((a, b) => (b.appliedDay || 0) - (a.appliedDay || 0));
    const active = rows.filter((a) => ['submitted', 'interview', 'decision', 'offer'].includes(a.status));
    return { rows, active };
  }
  function development(s) {
    const ids = new Set(s.roster || []);
    const rows = safe(() => W().developmentRecord(s, ids), {});
    const list = Object.values(rows || {});
    const coached = list.filter((r) => (r.sessions || 0) > 0 || (r.coached || 0) > 0 || (r.appearances || 0) > 0).length;
    return { coached, total: list.length };
  }
  function objectives(s, ctx) {
    if (!s.club) return { met: 0, total: 0, rows: [] };
    const promise = s.club.promise || {};
    const line = safe(() => W().table(ctx.nation, s.day).find((r) => r.name === s.club.name), null);
    const venue = safe(() => g.TLEstate.venue(s), null);
    const rows = [
      { label: 'League target', met: !!(line && line.rank && promise.target && line.rank <= promise.target), note: line && line.rank ? `${line.rank}${line.rank === 1 ? 'st' : line.rank === 2 ? 'nd' : line.rank === 3 ? 'rd' : 'th'} · board target top ${promise.target || '·'}` : 'Awaiting league entry' },
      { label: 'Club reserve', met: (s.fund || 0) >= (promise.reserve || 0), note: `${money(s.fund || 0)} of ${money(promise.reserve || 0)} promised` },
      { label: 'Squad size', met: (s.roster || []).length >= 11, note: `${(s.roster || []).length} registered players` },
      { label: 'Home ground', met: !!venue, note: venue ? venue.name : 'No ground on file' }
    ];
    return { met: rows.filter((r) => r.met).length, total: rows.length, rows };
  }
  function practices(s) {
    const all = (s.practices || []).filter((p) => p && typeof p.day === 'number');
    const season = seasonOf(s.day);
    const inSeason = all.filter((p) => seasonOf(p.day) === season);
    return { total: all.length, season: all.length ? inSeason.length : 0 };
  }
  function ledger(s) {
    const l = safe(() => g.TLMatchesDesk.ledger(s), { played: [], ahead: [] });
    const played = (l.played || []).slice().sort((a, b) => (a.day || 0) - (b.day || 0));
    const season = seasonOf(s.day);
    const scoped = played.filter((f) => seasonOf(f.day) === season);
    const list = scoped.length ? scoped : played;
    const out = { all: played, season: list, ahead: l.ahead || [], wins: 0, draws: 0, losses: 0 };
    for (const f of list) {
      if (!f.score) continue;
      const forG = Number(f.score[f.own]) || 0;
      const against = Number(f.score[1 - f.own]) || 0;
      if (forG > against) out.wins += 1;
      else if (forG === against) out.draws += 1;
      else out.losses += 1;
    }
    out.record = `${out.wins}-${out.draws}-${out.losses}`;
    return out;
  }
  function reputation(s) {
    const rep = safe(() => g.TLDistrictCircle.reputation(s), null);
    const score = safe(() => (s.media || {}).reputation, 50) || 50;
    return {
      score,
      /* The words come from the background the manager began with, not from a local circle tier:
         an unknown, a district coach, a name from a playing career, a name the game knows. */
      tier: safe(() => (g.TLManagerStanding ? g.TLManagerStanding.bandOf(score).label : g.TLDistrictCircle.tier(score)), 'Building a reputation'),
      followers: rep ? rep.followers : 0,
      honours: rep ? rep.honours : 0
    };
  }
  function skills(s, ctx) {
    const media = s.media || {};
    const p = practices(s);
    const dev = development(s);
    const squad = (s.roster || []).length;
    const coachedShare = squad ? dev.coached / squad : 0;
    const signings = Object.keys(s.amateurOrigins || {}).length;
    const shortlist = (s.shortlist || []).length;
    const played = ctx.ledger.season.length;
    const rows = [
      { label: 'Training design', value: clamp(30 + p.total * 4, 30, 96), note: `${p.total} ${p.total === 1 ? 'session' : 'sessions'} logged` },
      { label: 'Match preparation', value: clamp(32 + played * 3, 32, 95), note: `${played} ${played === 1 ? 'match' : 'matches'} managed this season` },
      { label: 'Player development', value: clamp(25 + coachedShare * 65, 25, 95), note: `${dev.coached} of ${squad} players worked with` },
      { label: 'Squad management', value: clamp(media.dressingRoom || 50, 5, 99), note: 'Dressing-room reading' },
      { label: 'Recruitment', value: clamp(30 + signings * 4 + shortlist * 2, 30, 95), note: `${signings} signings · ${shortlist} shortlisted` },
      { label: 'Media & board', value: clamp(media.reputation || 50, 5, 99), note: 'Media reputation' }
    ];
    const overall = Math.round(rows.reduce((n, r) => n + r.value, 0) / rows.length);
    return { rows, overall };
  }
  function qualifications(s) {
    const rows = [];
    rows.push({
      mark: 'check', tone: 'done', title: 'Manager licence',
      note: `Issued with your profile · ${dayText(s.startDay || 0)}`, state: 'Completed'
    });
    const lic = s.licence, app = s.licenceApplication;
    if (lic && lic.validUntil > s.day) {
      rows.push({ mark: 'check', tone: 'done', title: 'National FA club licence', note: `${esc(lic.club)} · valid until ${dayText(lic.validUntil)}`, state: 'Current' });
    } else if (app && app.status === 'pending') {
      rows.push({ mark: 'clock', tone: 'open', title: 'National FA club licence', note: `${esc(app.club)} · decision on ${dayText(app.decisionDay)}`, state: 'In review' });
    } else if (app && app.status === 'refused') {
      rows.push({ mark: 'lock', tone: 'stop', title: 'National FA club licence', note: app.appealUntil && s.day <= app.appealUntil ? `Refused · appeal open until ${dayText(app.appealUntil)}` : 'Refused · reapply from Licensing & discipline', state: 'Refused' });
    } else {
      rows.push({ mark: 'dot', tone: 'idle', title: 'National FA club licence', note: 'Apply from Licensing & discipline', state: 'Not started' });
    }
    const owner = !!(s.club && s.club.owner);
    const founded = safe(() => (s.faRecords || []).some((r) => (r.approved || []).includes(s.club && s.club.name)), false);
    rows.push({
      mark: owner || founded ? 'check' : s.draft ? 'clock' : 'dot',
      tone: owner || founded ? 'done' : s.draft ? 'open' : 'idle',
      title: 'Club founding charter',
      note: owner ? `${esc(s.club.name)} · founded ${s.club.founded || '·'}` : founded ? 'Approved by the national FA' : s.draft ? `${esc(s.draft.name)} · hearing pending` : 'No founding file on record',
      state: owner || founded ? 'Completed' : s.draft ? 'In review' : 'Not started'
    });
    const venue = safe(() => g.TLEstate.venue(s), null);
    rows.push({
      mark: venue ? 'check' : 'dot', tone: venue ? 'done' : 'idle', title: 'Ground tenure',
      note: venue ? `${esc(venue.name)}${venue.until ? ` · until ${dayText(venue.until)}` : ''}` : 'A lease or owned ground is needed',
      state: venue ? 'Completed' : 'Not started'
    });
    return rows;
  }
  function buildPath(s) {
    const rows = [];
    rows.push({ name: 'Manager licence', meta: 'Issued with your profile', from: s.startDay || 0, state: 'done' });
    for (const sp of (s.careerSpells || []).slice().sort((a, b) => (a.from || 0) - (b.from || 0))) {
      rows.push({ name: sp.founder ? 'Founder-manager' : 'Manager', club: sp.club, meta: sp.nation, from: sp.from, until: sp.until, state: 'done' });
    }
    if (s.club) {
      rows.push({ name: s.club.owner ? 'Founder-manager' : 'Manager', club: s.club.name, meta: nationOf(s), from: s.club.appointed ?? s.startDay ?? 0, state: 'current' });
    } else if (s.draft) {
      rows.push({ name: 'Founding application', meta: s.draft.name, from: s.draft.day, state: 'open' });
    } else {
      rows.push({ name: 'Unattached manager', meta: 'Between clubs', state: 'current' });
    }
    return rows;
  }
  function nextStep(s, ctx) {
    if (s.interview) return `Interview invitation at ${s.interview}`;
    if (ctx.apps.active.length) return `${ctx.apps.active.length} ${ctx.apps.active.length === 1 ? 'application' : 'applications'} with boards`;
    if (s.club) return s.club.promise && s.club.promise.target ? `Board target: top ${s.club.promise.target}` : 'Board mandate review due';
    if (s.draft) return 'Founding hearing pending';
    if (founderGate(s)) return 'Found a club of your own';
    return 'Apply to an open vacancy';
  }
  function read(s) {
    const nation = nationOf(s);
    const car = career(s);
    return {
      nation,
      career: car,
      office: office(s),
      apps: applications(s),
      ledger: ledger(s),
      practices: practices(s),
      dev: development(s),
      rep: reputation(s),
      skills: null,
      quals: qualifications(s),
      path: buildPath(s),
      vacancies: vacancies(s),
      objectives: null
    };
  }

  /* ---------- small drawing helpers ---------- */
  function cardHead(title, icon, to, label) {
    return `<header class="crh-card-head"><h3>${ico(icon)}${esc(title)}</h3>${to ? `<button type="button" class="crh-link" data-life="go" data-v="${to}">${esc(label || 'View all')}${ico('chevron')}</button>` : ''}</header>`;
  }
  function bar(pct, tone) {
    const p = clamp(pct, 0, 100);
    return `<span class="crh-bar" data-tone="${tone || 'good'}"><i style="width:${p}%"></i></span>`;
  }
  function crest(c) {
    const name = c?.name ? String(c.name) : 'Club';
    const glyph = c?.emblem && String(c.emblem).length <= 2 ? String(c.emblem) : null;
    let art;
    try { art = (g.TLClubCrest || require('./club-crest')).svg(name, glyph ? { glyph, compact: true } : { compact: true }); }
    catch { art = esc((glyph || name.slice(0, 2)).toUpperCase()); }
    return `<span class="crh-crest" aria-hidden="true">${art}</span>`;
  }
  function chip(text, tone) {
    return `<span class="crh-chip" data-tone="${tone || 'idle'}">${esc(text)}</span>`;
  }
  function empty(text, to, label) {
    return `<p class="crh-none">${esc(text)}</p>${to ? `<div class="crh-actions"><button type="button" class="crh-btn is-quiet" data-life="go" data-v="${to}">${esc(label || 'Open')}</button></div>` : ''}`;
  }
  const roleName = (s) => (s.club ? (s.club.owner ? 'Founder-manager' : 'Manager') : 'Unattached manager');
  const roleStatus = (s) => (s.legacy && s.legacy.status === 'Retired' ? 'Retired' : s.club ? 'Active' : s.draft ? 'Founding' : 'Seeking a club');

  /* The staff game, beside the manager's market: a desk in football while the boards decide. */
  function staffCard(s) {
    const S = g.TLStaffCareer;
    if (!S || typeof S.render !== 'function') return '';
    try { return S.render(s); } catch { return ''; }
  }

  /* ---------- overview ---------- */
  function heroCard(s, ctx) {
    const line = `${ctx.career.clubs} ${ctx.career.clubs === 1 ? 'club' : 'clubs'} · ${ctx.career.seasons} ${ctx.career.seasons === 1 ? 'season' : 'seasons'} finished · ${esc(ctx.rep.tier)}`;
    return `<article class="crh-card crh-hero">
      <div class="crh-hero-art" aria-hidden="true">${art('career')}</div>
      <div class="crh-hero-in">
        <small>Career desk · ${esc(ctx.nation)}</small>
        <h2>Building a coaching legacy</h2>
        <p>${line}</p>
        <div class="crh-actions">
          <button type="button" class="crh-btn" data-life="go" data-v="jobs" data-jm-route="football">Open the job market</button>
          <button type="button" class="crh-btn is-quiet" data-life="go" data-v="succession">Career history</button>
        </div>
      </div>
    </article>`;
  }
  function roleCard(s, ctx) {
    const o = ctx.office;
    const promise = (s.club && s.club.promise) || {};
    const facts = s.club
      ? [
        ['Since', dayText(s.club.appointed ?? s.startDay ?? 0)],
        ['Role focus', FOCUS[promise.answer] || 'Read from the board mandate'],
        ['Reports to', s.club.owner ? `${s.profile.name} · owner` : (s.club.board || 'Elected directors')],
        ['Days in post', String(s.day - (s.club.appointed ?? s.startDay ?? s.day) + 1)]
      ]
      : [
        ['Licence', 'Manager licence on file'],
        ['Applications', String(ctx.apps.active.length)],
        ['Last club', ctx.career.spells.length ? ctx.career.spells[ctx.career.spells.length - 1].club : 'None yet'],
        ['Reputation', `${ctx.rep.score} · ${ctx.rep.tier}`]
      ];
    return `<article class="crh-card crh-role">
      ${cardHead('Current Role', 'case', 'succession', 'History')}
      <div class="crh-role-top">
        ${crest(s.club)}
        <div>
          <h4>${esc(roleName(s))}</h4>
          <p>${esc(s.club ? s.club.name : 'No club at present')}${s.club ? `<span>${esc(ctx.nation)}</span>` : ''}</p>
        </div>
        ${chip(roleStatus(s), roleStatus(s) === 'Active' ? 'good' : roleStatus(s) === 'Retired' ? 'idle' : 'open')}
      </div>
      <p class="crh-role-line">${s.club ? `In post since ${dayText(s.club.appointed ?? s.startDay ?? 0)}${o && o.target ? ` · board target top ${o.target}` : ''} · club treasury ${money(s.fund || 0)}` : 'Boards review applications from the job market. A founding file runs alongside them.'}</p>
      <dl class="crh-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    </article>`;
  }
  function pathCard(s, ctx) {
    const rows = ctx.path.map((r) => {
      const mark = r.state === 'done' ? 'check' : r.state === 'open' ? 'clock' : '';
      const when = r.state === 'done'
        ? `${r.from !== undefined ? dayText(r.from) : ''}${r.until !== undefined ? ` – ${dayText(r.until)}` : ''}`
        : r.from !== undefined ? dayText(r.from) : 'Now';
      return `<li data-state="${r.state}">
        <span class="crh-path-mark">${r.state === 'current' ? '<i></i>' : ico(mark || 'dot')}</span>
        <span class="crh-path-copy"><b>${esc(r.name)}</b><small>${r.club ? esc(r.club) + ' · ' : ''}${esc(r.meta || '')}</small></span>
        <span class="crh-path-when">${esc(when)}</span>
      </li>`;
    }).join('');
    return `<article class="crh-card crh-path">
      ${cardHead('Career Path', 'up')}
      <ul class="crh-path">${rows}</ul>
      <p class="crh-path-next"><span>Next</span>${esc(nextStep(s, ctx))}</p>
      <div class="crh-actions"><button type="button" class="crh-btn is-quiet" data-life="go" data-v="succession">Full career history</button></div>
    </article>`;
  }
  function jobsCard(s, ctx) {
    const list = ctx.vacancies.slice(0, 3);
    const rows = list.length
      ? list.map((v) => `<li>
          ${crest({ name: v.club })}
          <span class="crh-job-copy"><b>${esc(v.club)}</b><small>${esc(v.nation)} · ${v.offer ? `top ${v.offer.target} · ${money(v.offer.budget)} budget` : 'Board reviewing'}</small></span>
          ${s.club ? chip('Open', 'idle') : founderGate(s) ? chip('Found first', 'idle') : `<button type="button" class="crh-mini" data-life="apply" data-v="${esc(v.club)}">Apply</button>`}
        </li>`).join('')
      : '<li class="crh-job-none">No vacancies are open right now.</li>';
    return `<article class="crh-card crh-jobs">
      ${cardHead('Job Opportunities', 'search', 'jobs')}
      ${s.club ? `<p class="crh-note">In post at ${esc(s.club.name)}. These boards stay open until you leave.</p>` : ''}
      <ul class="crh-job-list">${rows}</ul>
      <div class="crh-actions"><button type="button" class="crh-btn is-quiet" data-life="go" data-v="jobs" data-jm-route="football">Open the job market</button></div>
    </article>`;
  }
  function qualsCard(ctx) {
    return `<article class="crh-card crh-quals">
      ${cardHead('Qualifications', 'check', 'qualifications')}
      <ul class="crh-qual-list">${ctx.quals.map((q) => `<li data-tone="${q.tone}">
        <span class="crh-qual-mark">${ico(q.mark)}</span>
        <span class="crh-qual-copy"><b>${esc(q.title)}</b><small>${esc(q.note)}</small></span>
        ${chip(q.state, q.tone)}
      </li>`).join('')}</ul>
    </article>`;
  }
  function skillsCard(s, ctx) {
    const sk = skills(s, ctx);
    ctx.skills = sk;
    return `<article class="crh-card crh-skills">
      ${cardHead('Skills & Development', 'pulse', 'skills', 'Open')}
      <div class="crh-skills-top"><span>Overall</span><b>${sk.overall}</b></div>
      <ul class="crh-skill-list">${sk.rows.map((r) => `<li>
        <span class="crh-skill-name">${esc(r.label)}</span>
        ${bar(r.value, r.value >= 70 ? 'good' : r.value >= 45 ? 'mid' : 'low')}
        <b>${r.value}</b>
      </li>`).join('')}</ul>
      <p class="crh-note">Each index is read from the count under it. No hidden attributes.</p>
    </article>`;
  }
  function repCard(s, ctx) {
    const media = s.media || {};
    const rows = [
      ['Board confidence', (() => { try { return (g.TLFounders || require('./founders-committee')).boardTrust(s); } catch (err) { return null; } })() ?? (media.boardTrust || 50)],
      ['Supporter trust', media.supporterTrust || 50],
      ['Dressing room', media.dressingRoom || 50],
      ['Media reputation', media.reputation || 50]
    ];
    return `<article class="crh-card crh-rep">
      ${cardHead('Reputation & Standing', 'trophy')}
      <div class="crh-rep-top">
        <div><small>Reputation</small><b>${ctx.rep.score}</b><span>${esc(ctx.rep.tier)}</span></div>
        <div class="crh-rep-sub"><small>Terrace following</small><b>${ctx.rep.followers.toLocaleString('en-GB')}</b><span>${ctx.rep.honours} ${ctx.rep.honours === 1 ? 'honour' : 'honours'}</span></div>
      </div>
      <ul class="crh-rep-list">${rows.map(([label, v]) => `<li><span>${esc(label)}</span>${bar(v, v >= 60 ? 'good' : v >= 35 ? 'mid' : 'low')}<b>${v}</b></li>`).join('')}</ul>
      <p class="crh-note">Read from the board, the terrace, the dressing room and the press. Reputation moves with results, press handling and honours.</p>
      <div class="crh-actions"><button type="button" class="crh-btn is-quiet" data-life="go" data-v="social">News & social</button></div>
    </article>`;
  }
  function perfCard(s, ctx) {
    const o = objectives(s, ctx);
    const useClub = !!s.club;
    const tiles = useClub
      ? [
        ['Matches', ctx.ledger.season.length, 'this season'],
        ['Record', ctx.ledger.record, 'W-D-L'],
        ['Training', ctx.practices.season, 'sessions'],
        ['Objectives', `${o.met}/${o.total}`, 'met']
      ]
      : [
        ['Applications', ctx.apps.rows.length, 'on file'],
        ['Interviews', ctx.apps.rows.filter((a) => ['interview', 'decision', 'offer'].includes(a.status)).length, 'reached'],
        ['Seasons', ctx.career.seasons, 'finished'],
        ['Reputation', ctx.rep.score, 'of 100']
      ];
    return `<article class="crh-card crh-perf">
      ${cardHead(useClub ? 'Performance (This Season)' : 'Performance (Career)', 'plan')}
      <div class="crh-perf-grid">${tiles.map(([label, value, note]) => `<div class="crh-perf-tile"><small>${esc(label)}</small><b>${esc(value)}</b><span>${esc(note)}</span></div>`).join('')}</div>
      <p class="crh-note">${useClub ? 'Objectives are read from the board mandate, club funds, squad size and ground.' : 'No club mandate yet, so the file records the search itself.'}</p>
      <ul class="crh-obj">${o.rows.length ? o.rows.map((r) => `<li data-met="${R(r.met)}">${ico(r.met ? 'check' : 'dot')}<span>${esc(r.label)}</span><small>${esc(r.note)}</small></li>`).join('') : `<li data-met="0">${ico('dot')}<span>Board mandate</span><small>${s.draft ? 'Founding file under review' : 'Apply for a manager vacancy to open the season record'}</small></li>`}</ul>
    </article>`;
  }
  const R = (v) => (v ? '1' : '0');
  /* The world ladder: the one public board a career writes to on save. The card shows the
     copy this device already holds; reading it is a daily, explicit act, never a blank panel. */
  function worldCard(s, ctx) {
    const L = g.TLWorldLadder;
    const body = L ? L.render(s, { refresh: true }) : '<p class="crh-note">The ladder cache is unavailable in this build. Local saves still work.</p>';
    return `<article class="crh-card crh-world" data-ladder-card data-ladder-me="${esc((s.profile && s.profile.name) || '')}">
      ${cardHead('World Ladder', 'trophy')}
      ${body}
    </article>`;
  }

  function historyCard(s, ctx) {
    const spells = ctx.career.spells.slice().reverse();
    const rows = spells.slice(0, 2).map((sp) => `<li><span class="crh-hist-copy"><b>${esc(sp.club)}</b><small>${esc(dayText(sp.from))} – ${esc(dayText(sp.until))} · ${esc(sp.nation)}${sp.founder ? ' · Founder' : ''}</small></span>${chip('Completed', 'good')}</li>`);
    if (s.club) rows.unshift(`<li><span class="crh-hist-copy"><b>${esc(s.club.name)}</b><small>Since ${esc(dayText(s.club.appointed ?? s.startDay ?? 0))} · ${esc(ctx.nation)}</small></span>${chip('Current', 'open')}</li>`);
    return `<article class="crh-card crh-history">
      ${cardHead('Career History', 'clock', 'succession', 'Full history')}
      ${rows.length ? `<ul class="crh-hist">${rows.join('')}</ul>` : '<p class="crh-none">No managerial spells on file yet. The first appointment is written here with its dates.</p>'}
      <dl class="crh-facts">
        <div><dt>Clubs managed</dt><dd>${ctx.career.clubs}</dd></div>
        <div><dt>Seasons filed</dt><dd>${ctx.career.seasons}</dd></div>
      </dl>
      <div class="crh-actions"><button type="button" class="crh-btn is-quiet" data-life="go" data-v="succession">Spells, honours and squads</button></div>
    </article>`;
  }

  function overview(s, ctx) {
    return `<div class="crh-grid">
      ${heroCard(s, ctx)}
      ${roleCard(s, ctx)}
      ${pathCard(s, ctx)}
      ${staffCard(s)}
      ${jobsCard(s, ctx)}
      ${qualsCard(ctx)}
      ${skillsCard(s, ctx)}
      ${repCard(s, ctx)}
      ${perfCard(s, ctx)}
      ${historyCard(s, ctx)}
      ${worldCard(s, ctx)}
    </div>`;
  }

  /* ---------- rooms ---------- */
  function jobsRoom(s, ctx) {
    const all = ctx.vacancies;
    const list = all.slice(0, 10);
    const rows = list.map((v) => `<li class="crh-vacancy">
      ${crest({ name: v.club })}
      <div class="crh-vacancy-copy">
        <b>${esc(v.club)}</b>
        <small>${esc(v.nation)} · board target top ${v.offer ? v.offer.target : '·'} · appointment budget ${v.offer ? money(v.offer.budget) : '·'}</small>
      </div>
      ${s.club ? chip('In post', 'idle') : founderGate(s) ? chip('Found first', 'idle') : `<button type="button" class="crh-btn" data-life="apply" data-v="${esc(v.club)}">Apply</button>`}
    </li>`).join('');
    return `<div class="crh-room">
      <article class="crh-card crh-wide">
        ${cardHead('Open manager vacancies', 'search')}
        <p class="crh-note">${s.club ? `You are in post at ${esc(s.club.name)}. Applying elsewhere opens when you leave this job.` : s.draft ? 'Your founding application is under review, so boards are not taking applications yet.' : founderGate(s) ? esc(founderGate(s)) : 'Apply to more than one club. Each board reviews its own application and may invite you to interview.'}</p>
        ${s.interview ? `<div class="crh-interview"><b>Interview invitation · ${esc(s.interview)}</b><span>The board wants to hear how you would lead the club. Answer them on the job market desk.</span><button type="button" class="crh-btn" data-life="go" data-v="jobs" data-jm-route="football">Answer the board</button></div>` : ''}
        ${list.length ? `<ul class="crh-vacancy-list">${rows}</ul>${all.length > list.length ? `<p class="crh-note">Showing ${list.length} of ${all.length} boards. The job market desk lists every vacancy with its filter.</p>` : ''}` : empty('No manager vacancies are open right now. Boards reopen them after the next round of changes.', 'jobs', 'Open the job market')}
      </article>
      ${staffCard(s)}
      <article class="crh-card crh-side">
        ${cardHead('Your search', 'case', 'applications', 'Applications')}
        <dl class="crh-facts">
          <div><dt>Active applications</dt><dd>${ctx.apps.active.length}</dd></div>
          <div><dt>Open interview</dt><dd>${s.interview ? esc(s.interview) : 'None'}</dd></div>
          <div><dt>Boards hiring</dt><dd>${all.length}</dd></div>
          <div><dt>Reputation</dt><dd>${ctx.rep.score} · ${esc(ctx.rep.tier)}</dd></div>
        </dl>
        <div class="crh-actions">
          <button type="button" class="crh-btn" data-life="go" data-v="jobs" data-jm-route="football">Job market desk</button>
          <button type="button" class="crh-btn is-quiet" data-life="go" data-v="applications">Applications</button>
        </div>
      </article>
    </div>`;
  }
  function applicationsRoom(s, ctx) {
    const rows = ctx.apps.rows;
    const list = rows.length ? rows.map((a) => `<li class="crh-app" data-tone="${stateTone[a.status] || 'idle'}">
      <div class="crh-app-copy">
        <b>${esc(a.club)}</b>
        <small>${esc(a.nation || '')} · applied ${esc(dayText(a.appliedDay))}</small>
      </div>
      ${chip(STATUS[a.status] || a.status, stateTone[a.status] || 'idle')}
      ${['submitted', 'interview', 'decision'].includes(a.status) && !s.club
        ? `<button type="button" class="crh-mini is-quiet" data-life="withdrawApplication" data-v="${esc(a.id)}">Withdraw</button>`
        : ''}
    </li>`).join('') : '';
    const wait = Object.entries(s.applications || {}).filter(([, until]) => until > s.day).slice(0, 4);
    return `<div class="crh-room">
      <article class="crh-card crh-wide">
        ${cardHead('Applications', 'book')}
        <p class="crh-note">${s.interview ? `The board at ${esc(s.interview)} has invited you to interview. Answer the board on the job market desk.` : 'Applications stay on file. A rejected or withdrawn application is not deleted; it is part of the record.'}</p>
        ${list ? `<ul class="crh-app-list">${list}</ul>` : empty('You have not applied for a manager vacancy yet.', 'jobs', 'Open the job market')}
        ${s.interview ? `<div class="crh-actions"><button type="button" class="crh-btn" data-life="go" data-v="jobs" data-jm-route="football">Answer the board</button></div>` : ''}
        <ol class="crh-steps">
          <li><b>Apply</b><span>A board takes two days to read the file. The same club will not look twice inside a fortnight.</span></li>
          <li><b>Interview</b><span>An invitation is not an offer. The board asks about your priorities and whether you are talking to other clubs.</span></li>
          <li><b>Decision</b><span>The appointment is made the day after the interview. Accept the offer from your inbox.</span></li>
        </ol>
      </article>
      <article class="crh-card crh-side">
        ${cardHead('Cooling-off', 'clock')}
        ${wait.length ? `<ul class="crh-wait">${wait.map(([club, until]) => `<li><span>${esc(club)}</span><small>Can apply again ${esc(dayText(until))}</small></li>`).join('')}</ul>` : '<p class="crh-none">No club is cooling off on you.</p>'}
        <dl class="crh-facts">
          <div><dt>Applications on file</dt><dd>${rows.length}</dd></div>
          <div><dt>Active</dt><dd>${ctx.apps.active.length}</dd></div>
          <div><dt>Offers</dt><dd>${rows.filter((a) => a.status === 'offer').length}</dd></div>
        </dl>
      </article>
    </div>`;
  }
  function qualificationsRoom(s, ctx) {
    const rows = ctx.quals.map((q) => `<li class="crh-qual" data-tone="${q.tone}">
      <span class="crh-qual-mark">${ico(q.mark)}</span>
      <div class="crh-qual-copy"><b>${esc(q.title)}</b><small>${esc(q.note)}</small></div>
      ${chip(q.state, q.tone)}
    </li>`).join('');
    return `<div class="crh-room">
      <article class="crh-card crh-wide">
        ${cardHead('Qualifications & licensing', 'check')}
        <p class="crh-note">Each row is a real file: the licence issued with your profile, the club licence held by the national FA, the founding charter and the ground tenure that goes with it.</p>
        <ul class="crh-qual-list is-room">${rows}</ul>
      </article>
      <article class="crh-card crh-side">
        ${cardHead('Next qualification', 'book')}
        <p class="crh-copy">The club licence runs for a year and is assessed on ground access, governance and club funds. The assistant’s notebook points to the licensing office when a renewal is due.</p>
        <div class="crh-actions">
          ${s.club ? '<button type="button" class="crh-btn" data-fa-action="licence">Apply for the club licence</button>' : ''}
          <button type="button" class="crh-btn is-quiet" data-life="go" data-v="faOffice">Licensing & discipline</button>
        </div>
      </article>
    </div>`;
  }
  function skillsRoom(s, ctx) {
    const sk = skills(s, ctx);
    ctx.skills = sk;
    return `<div class="crh-room">
      <article class="crh-card crh-wide">
        ${cardHead('Skills & Development', 'pulse')}
        <div class="crh-skills-top is-room"><span>Overall index</span><b>${sk.overall}</b><small>read from the record below</small></div>
        <ul class="crh-skill-list is-room">${sk.rows.map((r) => `<li>
          <span class="crh-skill-name">${esc(r.label)}</span>
          ${bar(r.value, r.value >= 70 ? 'good' : r.value >= 45 ? 'mid' : 'low')}
          <b>${r.value}</b>
          <small>${esc(r.note)}</small>
        </li>`).join('')}</ul>
        <p class="crh-note">The index is a ratio, not an attribute roll: training counts the sessions on file, preparation counts matches managed this season, development counts players worked with, squad management reads the dressing room, recruitment counts signings and shortlisted names, and media reads your reputation.</p>
      </article>
      <article class="crh-card crh-side">
        ${cardHead('Where it grows', 'up')}
        <ul class="crh-grow">
          <li><b>Training</b><small>Plan team practice from the squad desk; each completed session is counted.</small></li>
          <li><b>Matches</b><small>Every fixture with a team sheet counts toward match preparation.</small></li>
          <li><b>Recruitment</b><small>Shortlist local players and register free agents to move the recruitment index.</small></li>
        </ul>
        <div class="crh-actions">
          <button type="button" class="crh-btn is-quiet" data-life="go" data-v="scouting">Scouting</button>
          <button type="button" class="crh-btn is-quiet" data-life="go" data-v="dynamics">Squad dynamics</button>
        </div>
      </article>
    </div>`;
  }
  function historyRoom(s, ctx) {
    const spells = ctx.career.spells.slice().reverse();
    const rows = spells.map((sp) => `<li class="crh-spell">
      <div class="crh-spell-head"><b>${esc(sp.club)}</b>${chip(sp.founder ? 'Founder' : 'Manager', 'good')}</div>
      <small>${esc(dayText(sp.from))} – ${esc(dayText(sp.until))} · ${esc(sp.nation)}${sp.retired ? ' · left the game' : ''}</small>
    </li>`).join('');
    const seasons = (s.seasonBook || []).slice().reverse().map((b) => {
      const honours = safe(() => Object.values(b.nations || {}).flatMap((n) => n.honours || []).filter((h) => h.club === (s.club && s.club.name)).length, 0);
      return `<li><b>${esc(b.year ? `${b.year - 1}/${String(b.year).slice(-2)}` : 'Season')}</b><small>${honours ? `${honours} ${honours === 1 ? 'honour' : 'honours'} with this club` : 'Season filed in the archive'}</small></li>`;
    }).join('');
    return `<div class="crh-room">
      <article class="crh-card crh-wide">
        ${cardHead('Career history', 'clock')}
        ${s.club ? `<div class="crh-current"><b>${esc(s.club.name)}</b><span>In post since ${esc(dayText(s.club.appointed ?? s.startDay ?? 0))} · ${esc(ctx.nation)}</span>${chip('Current', 'open')}</div>` : ''}
        ${rows ? `<ul class="crh-spells">${rows}</ul>` : '<p class="crh-none">No completed spells on file. A spell is written here when you leave a club; it keeps its dates, its record and its squad.</p>'}
        <div class="crh-actions"><button type="button" class="crh-btn" data-life="go" data-v="succession">Open the full career history</button></div>
      </article>
      <article class="crh-card crh-side">
        ${cardHead('Seasons filed', 'book')}
        ${seasons ? `<ul class="crh-seasons">${seasons}</ul>` : '<p class="crh-none">No season has been filed yet. Each completed season is written here with its honours and its development record.</p>'}
        <dl class="crh-facts">
          <div><dt>Clubs managed</dt><dd>${ctx.career.clubs}</dd></div>
          <div><dt>Spells</dt><dd>${ctx.career.spells.length + (s.club ? 1 : 0)}</dd></div>
          <div><dt>Reputation</dt><dd>${ctx.rep.score}</dd></div>
        </dl>
      </article>
    </div>`;
  }

  function render(s) {
    const ctx = read(s);
    ctx.objectives = objectives(s, ctx);
    const body = view.tab === 'jobs' ? jobsRoom(s, ctx)
      : view.tab === 'applications' ? applicationsRoom(s, ctx)
        : view.tab === 'qualifications' ? qualificationsRoom(s, ctx)
          : view.tab === 'skills' ? skillsRoom(s, ctx)
            : view.tab === 'history' ? historyRoom(s, ctx)
              : overview(s, ctx);
    const tabs = TABS.map(([id, label]) => `<button type="button" data-crh-tab="${id}" aria-pressed="${view.tab === id}" aria-current="${view.tab === id ? 'page' : 'false'}">${esc(label)}</button>`).join('');
    const chips = [
      `${ico('case')}${esc(roleName(s))}`,
      `${ico('trophy')}${esc(ctx.rep.tier)}`,
      `${ico('clock')}${ctx.career.seasons} ${ctx.career.seasons === 1 ? 'season' : 'seasons'}`
    ].join('');
    return `<section class="crh" aria-label="My Career">
      <div class="crh-scene" aria-hidden="true">${art('career')}</div>
      <div class="crh-in">
        <header class="crh-head">
          <div class="crh-title">
            <h1>My Career</h1>
            <p>Jobs · Progression · Qualifications · Skills · Performance</p>
          </div>
          <div class="crh-chips">${chips}</div>
          <nav class="crh-tabs" aria-label="Career sections">${tabs}</nav>
        </header>
        ${body}
      </div>
    </section>`;
  }
  function bind(root, change, draw) {
    root.addEventListener('click', (ev) => {
      const b = ev.target.closest && ev.target.closest('[data-crh-tab]');
      if (!b) return;
      view.tab = b.dataset.crhTab;
      draw();
    });
    /* A read of the ladder happens here, with the button that says so, not in the background. */
    root.addEventListener('click', async (ev) => {
      const b = ev.target.closest && ev.target.closest('[data-ladder-refresh]');
      if (!b) return;
      const card = b.closest('[data-ladder-card]'), L = g.TLWorldLadder;
      if (!card || !L || b.disabled) return;
      b.disabled = true;
      b.textContent = 'Reading…';
      let error = '';
      try {
        const back = await L.refresh(() => g.TLCloud.board(), { force: true });
        error = back.error || '';
      } catch (err) {
        error = err && err.message ? err.message : 'Ladder unavailable.';
      }
      if (card.isConnected) card.innerHTML = cardHead('World Ladder', 'trophy') + L.render({ profile: { name: card.dataset.ladderMe } }, { refresh: true, error });
    });
  }

  g.TLCareerHub = { render, bind, set, reset, view, read, skills };
})(window);
