/* The staff game: a desk at somebody else's club.

   You are not the manager. You are the analyst, the scout or the youth coach: you produce work,
   the head of department decides whether it is used, and the first team's results decide whether
   the work was any good. Nothing here is a script - the vacancy is drawn from the world for the
   week, the assignment is drawn from the role and the club's situation, adoption is a read of
   your reputation plus the department's trust plus a seeded draw, and blame only ever follows a
   review that compared the club's real league position with the one it was in when you arrived.

   Two ways out, and both are the point: three reviews that blame your work end the post, and
   enough adopted work in front of a board with no manager gets you offered the job itself. */
(function (g) {
  'use strict';
  const D = g.TLData || require('./data.js');
  const F = g.TLFASeason || require('./fa-season');
  const W = () => g.TLManagerLife || require('./manager-life');
  const B = () => g.TLTechnical || require('./technical-area');
  const safe = (fn, fallback = null) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const hash = (s, ...parts) => D.seedFor([s.id, 'staff', ...parts].join('|'));
  const seed = (s, ...parts) => (hash(s, ...parts) % 1000) / 1000;
  const pick = (s, list, ...parts) => (list.length ? list[hash(s, ...parts) % list.length] : null);
  const day = d => safe(() => W().date(d), String(d));
  const money = n => (W().money ? W().money(Number(n) || 0) : (g.TLCurrency||require('./currency')).format(Math.round(Number(n) || 0)));
  const rep = s => Math.round(Number(s.media?.reputation) || 45);
  const esc = v => (g.TLClubUI?.esc ? g.TLClubUI.esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const ROLES = {
    analysis: {
      label: 'Performance analyst', department: 'head of analysis', wage: 190,
      tasks: [
        { kind: 'opposition', label: 'Opposition report', blurb: 'Break down the next opponent’s shape and the space they leave.' },
        { kind: 'review', label: 'Match review', blurb: 'Score the first team’s last performance and name what changed it.' },
      ],
    },
    scouting: {
      label: 'First-team scout', department: 'chief scout', wage: 170,
      tasks: [
        { kind: 'target', label: 'Target report', blurb: 'Watch a first-team target and write him up properly.' },
        { kind: 'youth', label: 'Youth sweep', blurb: 'Cover a district fixture for the academy and file the names.' },
      ],
    },
    coaching: {
      label: 'Youth coach', department: 'academy manager', wage: 160,
      tasks: [
        { kind: 'block', label: 'Training block', blurb: 'Plan and run a three-day block with the under-19s.' },
        { kind: 'individual', label: 'Individual plan', blurb: 'Take one young player’s week apart and rebuild it.' },
      ],
    },
  };
  const ROLE_IDS = Object.keys(ROLES);

  function read(s) {
    return s.staffPost && typeof s.staffPost === 'object' ? s.staffPost : null;
  }
  function wageFor(s, nation, role) {
    return Math.round(safe(() => F.rate(s, nation, ROLES[role].wage), ROLES[role].wage));
  }

  /* ---------- the vacancies of this week ----------
     Seeded by career, week and nation, so two managers read different desks and the list turns
     when the week does. A staff post at a club with no manager's office is still a real post -
     the department is the thing that is hiring. */
  function vacancies(s) {
    if (s.staffPost || s.club) return [];
    const all = W().nations || {};
    const nations = [...new Set([s.profile?.nation, ...Object.keys(all)].filter(n => n && all[n]?.length))];
    const week = Math.floor((s.day || 0) / 7);
    const picked = new Set();
    const out = [];
    for (let i = 0; i < nations.length && out.length < 3; i++) {
      const nation = nations[i];
      const clubs = all[nation];
      const club = pick(s, clubs, week, nation, 'club');
      if (!club || picked.has(club)) continue;
      picked.add(club);
      const role = pick(s, ROLE_IDS, week, nation, 'role');
      out.push({ club, nation, role, label: ROLES[role].label, wage: wageFor(s, nation, role) });
    }
    return out;
  }

  /* ---------- applying ---------- */
  function apply(s, club) {
    const v = vacancies(s).find(x => x.club === club);
    if (!v) throw Error('That staff vacancy is no longer open.');
    const live = (s.staffApplications || []).find(a => a.club === club && a.status === 'submitted' && a.day > s.day - 7);
    if (live) throw Error('Your application is already with that department.');
    (s.staffApplications ||= []).unshift({ ...v, day: s.day, status: 'submitted' });
    s.staffApplications = s.staffApplications.slice(0, 12);
    s.plans.push({ kind: 'staffApplication', id: club, due: s.day + 2 });
    s.mail.unshift({ day: s.day, from: 'Club secretary', text: `Application received for the ${v.label} post at ${club}. The ${ROLES[v.role].department} answers within two days.` });
    return v;
  }

  function appoint(s, a) {
    const expect = rank(s, a.club, a.nation);
    s.staffPost = {
      club: a.club, nation: a.nation, role: a.role, label: a.label, wage: a.wage,
      appointed: s.day, trust: 30, credit: 0, ignored: 0, adopted: 0, delivered: 0, blames: 0,
      expect, review: s.day + 28, payDay: s.day + 7, task: null, next: s.day + 1, offer: null, leads: [],
    };
    s.staffApplications = (s.staffApplications || []).map(x => x.club === a.club && x.status === 'submitted'
      ? { ...x, status: 'appointed' }
      : x.status === 'submitted' ? { ...x, status: 'closed' } : x);
    s.plans.push({ kind: 'staffAssignment', id: a.club, due: s.day + 1 });
    s.mail.unshift({ day: s.day, from: a.club, text: `You are taken on as ${a.label} at ${money(a.wage)} a week, reporting to the ${ROLES[a.role].department}. Work sits on your desk: the first piece is due when it is ready to file.` });
    return s.staffPost;
  }

  function resolveApplications(s) {
    for (const a of s.staffApplications || []) {
      if (a.status !== 'submitted' || s.day < a.day + 2) continue;
      if (s.staffPost || s.club) { a.status = 'closed'; continue; }
      const odds = 0.2 + clamp((rep(s) - 40) / 200, 0, 0.35) + (s.quals?.licence ? 0.05 : 0);
      if (seed(s, a.day, a.club, 'decision') < odds) { appoint(s, a); break; }
      a.status = 'rejected';
      s.mail.unshift({ day: s.day, from: a.club, text: `The ${ROLES[a.role].department} has filled the ${a.label} post. Your file stays on their list.` });
    }
  }

  /* ---------- the work on the desk ---------- */
  function draw(s, p) {
    const tasks = ROLES[p.role].tasks;
    return pick(s, tasks, s.day, p.club, 'task');
  }
  function take(s, kind) {
    const p = read(s);
    if (!p) throw Error('You hold no staff post.');
    if (p.task) throw Error('Finish the piece on your desk before you take another.');
    const spec = ROLES[p.role];
    const t = kind ? spec.tasks.find(x => x.kind === kind) : draw(s, p);
    if (!t) throw Error('That is not one of your assignments.');
    p.task = { kind: t.kind, label: t.label, blurb: t.blurb, started: s.day, due: s.day + 3, pushed: false };
    p.next = null;
    return p.task;
  }
  /* Fighting for the work: you argue it in front of the department. Costs trust, buys quality. */
  function push(s) {
    const p = read(s);
    if (!p || !p.task) throw Error('There is nothing on your desk to argue for.');
    if (p.task.pushed) throw Error('You have already made that case.');
    p.task.pushed = true;
    p.trust = clamp(p.trust - 3, 0, 100);
    return p.task;
  }

  function rank(s, club, nation) {
    return safe(() => {
      const rows = W().table(nation, s.day) || [];
      const i = rows.findIndex(r => r.name === club);
      return i < 0 ? null : i + 1;
    }, null);
  }

  /* What an adopted piece does in the world, beyond the credit. Kept to state that already
     exists: a scout's report is a lead the manager keeps, a coach's block is real growth on a
     young player, an analyst's report is the reputation that a board later reads. */
  function reward(s, p, t) {
    const pool = W().pool || [];
    if (p.role === 'scouting') {
      const list = pool.filter(x => x.club === p.club || x.nation === p.nation);
      const found = pick(s, list, s.day, p.club, 'lead');
      if (found) {
        ((s.fieldNotes ||= {})[found.nation] ||= []).push(found.id);
        s.fieldNotes[found.nation] = [...new Set(s.fieldNotes[found.nation])];
        p.leads.push(found.name);
        return `${found.name} went on the club's list, and on yours.`;
      }
    }
    if (p.role === 'coaching') {
      const youths = pool.filter(x => x.club === p.club && x.age <= 23);
      const young = pick(s, youths, s.day, p.club, 'youth');
      if (young) {
        const attr = pick(s, ['passing', 'vision', 'stamina'], s.day, young.id, 'attr');
        const row = ((s.playerGrowth ||= {})[young.id] ||= { attrs: {} });
        row.attrs = { ...row.attrs, [attr]: (row.attrs[attr] || 0) + 1 };
        return `${young.name} took the block on: ${attr} up a point.`;
      }
    }
    p.insight = (p.insight || 0) + 1;
    return 'The head coach changed the shape for the weekend.';
  }

  function resolveTask(s, p) {
    const t = p.task;
    const quality = 38 + clamp(Math.round((rep(s) - 40) / 3), 0, 24) + clamp(Math.round(p.trust / 5), 0, 12)
      + Math.round(seed(s, s.day, p.club, t.kind) * 22) + (t.pushed ? 9 : 0);
    const need = 58 - Math.round(p.trust / 8);
    const adopted = quality >= need;
    p.delivered += 1;
    p.task = null;
    p.next = s.day + 3;
    if (adopted) {
      p.adopted += 1;
      p.credit += 1;
      p.trust = clamp(p.trust + 4, 0, 100);
      if (s.media) s.media.reputation = clamp(rep(s) + 1, 1, 100);
      const effect = reward(s, p, t);
      s.mail.unshift({ day: s.day, from: p.club, text: `${t.label} adopted by the ${ROLES[p.role].department}. ${effect}` });
    } else {
      p.ignored += 1;
      p.trust = clamp(p.trust - 2, 0, 100);
      s.mail.unshift({ day: s.day, from: p.club, text: `${t.label} filed and not used. The ${ROLES[p.role].department} went with the staff’s own plan.` });
    }
    return adopted;
  }

  /* ---------- blame and credit ----------
     A review is a comparison the world can check: the club's league position now against the one
     it held when the staff member arrived, and how much of his work was actually used. */
  function review(s, p) {
    const now = rank(s, p.club, p.nation);
    const rateOfUse = p.delivered ? p.adopted / p.delivered : 0;
    const fell = now && p.expect ? now - p.expect : 0;
    p.review = s.day + 28;
    if (fell >= 4 && rateOfUse < 0.5) {
      p.blames += 1;
      p.trust = clamp(p.trust - 6, 0, 100);
      s.mail.unshift({ day: s.day, from: p.club, text: `Monthly review: the first team has dropped ${fell} places since you arrived and ${p.adopted === 0 ? 'none' : 'little'} of your work has been used. The ${ROLES[p.role].department} has put the blame on your desk.` });
      if (p.blames >= 3) dismiss(s, p);
      return;
    }
    if (rateOfUse >= 0.6 && p.adopted > 0) {
      p.trust = clamp(p.trust + 4, 0, 100);
      s.mail.unshift({ day: s.day, from: p.club, text: `Monthly review: ${p.adopted} of your ${p.delivered} pieces were used and the first team held its ground. The ${ROLES[p.role].department} wants more of the same.` });
    }
    p.expect = now ?? p.expect;
  }

  function dismiss(s, p) {
    s.staffHistory = [...(s.staffHistory || []), { club: p.club, nation: p.nation, role: p.role, from: p.appointed, to: s.day, credit: p.credit, blames: p.blames, reason: 'Blamed for the run' }];
    if (s.media) s.media.reputation = clamp(rep(s) - 4, 1, 100);
    delete s.staffPost;
    s.mail.unshift({ day: s.day, from: p.club, text: 'The department has ended your post after three reviews. The work was never used and the run was never yours; the record says otherwise.' });
  }
  function leave(s) {
    const p = read(s);
    if (!p) throw Error('You hold no staff post.');
    s.staffHistory = [...(s.staffHistory || []), { club: p.club, nation: p.nation, role: p.role, from: p.appointed, to: s.day, credit: p.credit, blames: p.blames, reason: 'Resigned' }];
    delete s.staffPost;
    s.mail.unshift({ day: s.day, from: p.club, text: 'You have handed in your notice. The department thanked you for the work and kept the filing cabinet.' });
  }

  /* The board's side of it: a club with no manager and a staff member whose work keeps being
     used is the cheapest appointment in football. The offer is a real offer mail, so accepting
     it runs through acceptJobOffer like any other. */
  function watch(s, p) {
    if (p.offer) return;
    const office = safe(() => B().office(s, p.club, p.nation, (W().nations || {})[p.nation]), null);
    if (!office || office.coach) return;
    if (p.credit >= 3) {
      p.offer = s.day;
      s.mail.unshift({
        day: s.day, from: p.club, offerClub: p.club,
        text: `The board has watched ${p.adopted} of your reports change the first team and has decided against an outside appointment. The manager’s job at ${p.club} is yours if you want it.`,
      });
    }
  }

  function morning(s) {
    resolveApplications(s);
    const p = read(s);
    if (!p) return;
    if (s.day >= p.payDay) {
      s.cash = (Number(s.cash) || 0) + p.wage;
      p.payDay += 7;
    }
    if (p.task && s.day >= p.task.due) resolveTask(s, p);
    if (s.day >= p.review) review(s, p);
    if (read(s)) watch(s, p);
  }

  /* ---------- the desk ---------- */
  function render(s) {
    if (s.club || (s.legacy && s.legacy.status !== 'Active')) return '';
    const p = read(s);
    const btn = (cmd, label, v = '') => `<button type="button" class="crh-btn${cmd === 'staffLeave' ? ' is-quiet' : ''}" data-life="${cmd}" data-v="${esc(v)}">${esc(label)}</button>`;
    if (p) {
      const t = p.task;
      const rate = p.delivered ? Math.round((p.adopted / p.delivered) * 100) : 0;
      const body = t
        ? `<p class="sonar-line"><b>${esc(t.label)}</b> · started ${esc(day(t.started))} · due ${esc(day(t.due))}</p>
           <p class="crh-note">${esc(t.blurb)}${t.pushed ? ' You have already argued the case for it.' : ''}</p>
           <div class="crh-actions">${t.pushed ? '' : btn('staffPush', 'Argue for it in the meeting')}</div>`
        : `<p class="crh-note">The desk is clear. ${p.next && s.day >= p.next ? 'Take the next piece when you are ready.' : `The next assignment arrives ${esc(day(p.next || s.day + 1))}.`}</p>
           <div class="crh-actions">${s.day >= (p.next || 0) ? btn('staffTake', 'Take the next piece') : ''}</div>`;
      return `<article class="crh-card crh-wide">
        <header class="crh-card-head"><h3>Your staff post</h3>${btn('staffLeave', 'Hand in notice')}</header>
        <p class="crh-role-line">${esc(p.label)} at ${esc(p.club)} · ${esc(p.nation)} · since ${esc(day(p.appointed))} · ${esc(money(p.wage))} a week</p>
        <dl class="crh-facts">
          <div><dt>Department trust</dt><dd>${p.trust}/100</dd></div>
          <div><dt>Work used</dt><dd>${p.adopted} of ${p.delivered} (${rate}%)</dd></div>
          <div><dt>Reviews blamed</dt><dd>${p.blames} of 3</dd></div>
          <div><dt>Next review</dt><dd>${esc(day(p.review))}</dd></div>
        </dl>
        ${body}
      </article>`;
    }
    const list = vacancies(s);
    const apps = (s.staffApplications || []).filter(a => a.status === 'submitted');
    const rows = list.map(v => `<li class="crh-vacancy">
      <div class="crh-vacancy-copy"><b>${esc(v.club)}</b><small>${esc(v.nation)} · ${esc(v.label)} · ${esc(money(v.wage))} a week</small></div>
      ${btn('staffApply', 'Apply', v.club)}
    </li>`).join('');
    return `<article class="crh-card crh-wide">
      <header class="crh-card-head"><h3>Staff posts</h3><span class="crh-chip" data-tone="idle">Backroom, not dugout</span></header>
      <p class="crh-note">Analysis, scouting and coaching desks open in the world this week. The pay is real, the authority is not: the department decides what is used, and the record decides who is blamed when the first team falls.</p>
      ${rows ? `<ul class="crh-vacancy-list">${rows}</ul>` : '<p class="crh-none">No staff desks are open this week.</p>'}
      ${apps.length ? `<p class="crh-note">Waiting on a department: ${apps.map(a => esc(a.club)).join(', ')}.</p>` : ''}
    </article>`;
  }

  const api = { ROLES, read, vacancies, apply, take, push, morning, leave, render, rank };
  g.TLStaffCareer = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
