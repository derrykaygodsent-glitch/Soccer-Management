/* Six beginnings, six games.
   An ambition already sets money, reputation and whether you found a club or apply for one.
   This desk gives the choice a shape after day one: each beginning gets its own briefing,
   its own objectives, and its own measure of progress - all read from state the game already
   keeps, so an objective can never disagree with the thing it describes. */
(function (g) {
  'use strict';
  const W = () => g.TLManagerLife || require('./manager-life');
  const Amb = () => g.TLAmbitions || require('./ambitions');

  /* The four families. 'staff' and 'own' share a family until their own modes exist. */
  const family = {
    grassroots: 'founders', own: 'founders',
    unemployed: 'survival', staff: 'survival',
    existing: 'inheritance',
    global: 'travelling',
  };

  const briefings = {
    founders: {
      from: 'Founders’ committee',
      text: 'Your founders’ file is open. Find eleven players who will play for the shirt, raise the L5,000 filing fee, and take the file to an FA hearing. Nothing else counts until then.',
    },
    survival: {
      from: 'Household account',
      text: 'No job, no wages, and the household bills land every seven days. Apply where the door is open, take district work in between, and keep the reserve above zero until somebody says yes.',
    },
    inheritance: {
      from: 'Club board',
      text: 'The squad, the budget and the board’s target are already here; you were the last piece. Read the expectation before you pick a captain, then name a team and be judged on it.',
    },
    travelling: {
      from: 'Football agents’ network',
      text: 'Your file travels with you. Take work in any country that will have you, keep a record of where you have managed, and make sure you leave each club better than you found it.',
    },
  };

  /* Everything below reads the career, never invents it. */
  const count = {
    players: s => (s.roster || []).length,
    fee: s => (s.draft || s.club ? 5000 : Math.max(0, Math.min(5000, Math.round(s.fund || 0)))),
    founded: s => (s.club ? 1 : 0),
    applications: s => (s.jobApplications || []).length,
    answered: s => ((s.jobApplications || []).some(a => a.status && a.status !== 'submitted') ? 1 : 0),
    job: s => (s.club ? 1 : 0),
    seasons: s => (s.seasonBook || []).length,
    matches: s => Object.keys(s.leagueScores || {}).length + Object.keys(s.cupScores || {}).length + (s.friendlyHistory || []).length,
    solvent: s => s.pathStats?.solventDays || 0,
    abroad: s => {
      const home = s.profile?.nation, club = s.club?.name;
      if (!club) return 0;
      const nation = nationOf(s, club);
      return nation && nation !== home ? 1 : 0;
    },
    countries: s => {
      const seen = new Set(s.pathStats?.countries || []);
      const here = s.club ? nationOf(s, s.club.name) : null;
      if (here) seen.add(here);
      return seen.size;
    },
    won: s => s.pathStats?.wins || 0,
    topHalf: s => s.pathStats?.topHalf || 0,
    streak: s => s.pathStats?.streak || 0,
  };

  const plans = {
    founders: [
      { id: 'eleven', label: 'Find eleven players', target: 11, of: 'players' },
      { id: 'fee', label: 'Raise the L5,000 filing fee', target: 5000, of: 'fee' },
      { id: 'founded', label: 'Pass the FA hearing and register the club', target: 1, of: 'founded' },
      { id: 'firstwin', label: 'Win a competitive match', target: 1, of: 'won' },
      { id: 'tophalf', label: 'Finish a season in the top half', target: 1, of: 'topHalf' },
    ],
    survival: [
      { id: 'apply3', label: 'Apply to three clubs', target: 3, of: 'applications' },
      { id: 'interview', label: 'Reach a board interview', target: 1, of: 'answered' },
      { id: 'solvent', label: 'Keep the household solvent for thirty days', target: 30, of: 'solvent' },
      { id: 'job', label: 'Take charge of a club', target: 1, of: 'job' },
      { id: 'season', label: 'Finish a season in the job', target: 1, of: 'seasons' },
    ],
    inheritance: [
      { id: 'job', label: 'Accept a job', target: 1, of: 'job' },
      { id: 'debut', label: 'Play your first league match', target: 1, of: 'matches' },
      { id: 'back', label: 'Win back-to-back league matches', target: 1, of: 'streak' },
      { id: 'tophalf', label: 'Sit in the top half after fifteen matches', target: 1, of: 'topHalf' },
    ],
    travelling: [
      { id: 'job', label: 'Take a job anywhere in the world', target: 1, of: 'job' },
      { id: 'abroad', label: 'Manage outside your home country', target: 1, of: 'abroad' },
      { id: 'countries', label: 'Manage in three countries', target: 3, of: 'countries' },
      { id: 'matches', label: 'Play fifty matches in the job', target: 50, of: 'matches' },
    ],
  };

  function nationOf(s, club) {
    try {
      const clubNation = c => Object.keys(W().nations || {}).find(n => (W().nations[n] || []).includes(c)) || null;
      if (s.club?.owner) return s.profile?.nation || null;
      return clubNation(club);
    } catch { return null; }
  }

  function familyOf(s) {
    const amb = s.profile?.ambition;
    if (family[amb]) return family[amb];
    return s.profile?.path === 'found' ? 'founders' : 'inheritance';
  }

  /* Day one: open the file and write the briefing. */
  function open(s) {
    if (!s || !s.profile) return s;
    const fam = familyOf(s);
    s.pathPlan = { family: fam, ambition: s.profile.ambition || null, opened: s.day || 0 };
    s.pathStats = { solventDays: 0, countries: s.club ? [nationOf(s, s.club.name)].filter(Boolean) : [], wins: 0, streak: 0, topHalf: 0, milestones: [] };
    s.pathObjectives = (plans[fam] || plans.inheritance).map(o => ({ id: o.id, label: o.label, target: o.target, of: o.of, value: 0, done: false }));
    const brief = briefings[fam] || briefings.inheritance;
    s.mail.unshift({ day: s.day || 0, from: brief.from, topic: 'path', text: brief.text });
    return s;
  }

  /* Older careers (and saves from before this desk) are adopted, never rewritten. */
  function ensure(s) {
    if (!s?.profile) return false;
    if (s.pathObjectives && s.pathPlan) return true;
    const fam = familyOf(s);
    s.pathPlan = s.pathPlan || { family: fam, ambition: s.profile.ambition || null, opened: s.day || 0, adopted: true };
    s.pathStats = s.pathStats || { solventDays: 0, countries: [], wins: 0, streak: 0, topHalf: 0, milestones: [] };
    s.pathObjectives = s.pathObjectives || (plans[fam] || plans.inheritance).map(o => ({ id: o.id, label: o.label, target: o.target, of: o.of, value: 0, done: false }));
    return false;
  }

  /* Money in the household account, if the career has one. */
  function reserve(s) {
    try {
      const H = g.TLHousehold || require('./household');
      const weekly = H.weekly(s);
      return { reserve: s.household?.reserve ?? 0, weekly };
    } catch { return { reserve: s.cash ?? 0, weekly: 0 }; }
  }

  /* The weekly read that costs something: league position and results. */
  function readSeason(s) {
    try {
      const L = g.TLSeasonLedger || require('./season-ledger');
      const led = L.ledger(s);
      const t = led.table || {};
      if (!s.pathStats) return;
      s.pathStats.wins = t.won || 0;
      if ((t.played || 0) >= 1 && (t.rank || 99) <= Math.ceil((t.of || 20) / 2)) s.pathStats.topHalf = Math.max(s.pathStats.topHalf || 0, 1);
      const form = String(led.form?.text || '');
      s.pathStats.streak = /WW/.test(form) ? 1 : 0;
      if (s.club) {
        const nation = led.nation || nationOf(s, s.club.name);
        const list = (s.pathStats.countries ||= []);
        if (nation && !list.includes(nation)) list.push(nation);
      }
    } catch { /* a career without a league yet */ }
  }

  /* Every morning. Cheap reads daily, the league read once a week. */
  function morning(s) {
    if (!s?.profile) return s;
    ensure(s);
    const fam = s.pathPlan.family;
    if (fam === 'survival' && !s.club) {
      const { reserve: cash, weekly } = reserve(s);
      if (weekly > 0 && cash >= weekly) s.pathStats.solventDays = (s.pathStats.solventDays || 0) + 1;
    }
    if (s.club && s.day % 7 === 0) readSeason(s);
    for (const o of s.pathObjectives) {
      if (o.done) continue;
      const fn = count[o.of];
      if (!fn) continue;
      o.value = Math.min(o.target, fn(s));
      if (o.value >= o.target) {
        o.done = true;
        o.day = s.day;
        (s.pathStats.milestones ||= []).push({ id: o.id, day: s.day, family: fam });
        s.mail.unshift({ day: s.day, from: 'Career file', topic: 'path', text: `${o.label} - done. ${chapterLine(fam, s)}` });
      }
    }
    return s;
  }

  function chapterLine(fam, s) {
    const left = s.pathObjectives.filter(o => !o.done).length;
    if (!left) {
      return {
        founders: 'Founders’ chapter complete. The club is real now: wages, contracts and a transfer window are next.',
        survival: 'Survival chapter complete. You are employed; the job is the new pressure.',
        inheritance: 'Inheritance chapter complete. From here the board judges you season by season.',
        travelling: 'Travelling chapter complete. Three countries, one record.',
      }[fam] || 'Chapter complete.';
    }
    return `${left} objective${left === 1 ? '' : 's'} still open.`;
  }

  function summary(s) {
    ensure(s);
    const list = s.pathObjectives || [];
    return {
      family: s.pathPlan?.family || 'inheritance',
      label: { founders: 'Founders', survival: 'Survival', inheritance: 'Inheritance', travelling: 'Travelling' }[s.pathPlan?.family] || 'Career',
      done: list.filter(o => o.done).length,
      total: list.length,
      next: list.find(o => !o.done) || null,
      objectives: list.map(o => ({ ...o })),
    };
  }

  /* A compact card any desk can drop in. */
  function card(s) {
    if (!s?.profile) return '';
    const sum = summary(s);
    const esc = (g.TLClubUI && g.TLClubUI.esc) || (t => String(t));
    const rows = sum.objectives.map(o => `<li${o.done ? ' class="is-done"' : ''}><span>${esc(o.label)}</span><b>${o.of === 'fee' ? W().money(o.value) + ' / ' + W().money(o.target) : o.value + ' / ' + o.target}</b></li>`).join('');
    return `<section class="path-card" data-path="${esc(sum.family)}"><header><small>CAREER FILE · ${esc(sum.label).toUpperCase()}</small><h3>${sum.done} of ${sum.total} done</h3></header><ol class="path-objectives">${rows}</ol>${sum.next ? `<p>Next: ${esc(sum.next.label)}.</p>` : '<p>Chapter complete.</p>'}</section>`;
  }

  const api = { open, ensure, morning, summary, card, familyOf, plans, briefings, chapterLine, count, nationOf };
  g.TLCareerPath = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
