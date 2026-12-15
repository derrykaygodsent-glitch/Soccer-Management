/* Career goals, not a storyboard.

   Nothing here is a script. There is no fixed chapter that every manager of a beginning
   walks through in the same order. The desk reads the career and offers what the situation
   actually makes possible this week - derived from the club, the table, the money, the
   household and the world - and the manager chooses what to chase (three at a time).
   Offers are seeded by the career and the day, so two managers in the same league see
   different lists, and the list changes as the world moves.

   A club you do not own comes with a board: its target is set for you and lives outside
   this desk. A club you own has no board above you - you write the targets, and the file
   offers the owner's questions instead. */
(function (g) {
  'use strict';const CUR=()=>g.TLCurrency||require('./currency');
  const W = () => g.TLManagerLife || require('./manager-life');
  const D = () => g.TLData || require('./data.js');
  const Conf = () => g.TLConfidence || require('./club-confidence');
  const Lg = () => g.TLSeasonLedger || require('./season-ledger');
  const Fs = () => g.TLFASeason || require('./fa-season');

  const MAX = 3;
  const safe = (fn, fallback = 0) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };

  function nationOf(s, club = s.club?.name) {
    if (!club) return null;
    if (s.club?.owner) return s.profile?.nation || null;
    return safe(() => Object.keys(W().nations || {}).find(n => (W().nations[n] || []).includes(club)) || null, null);
  }
  const ledger = s => safe(() => Lg().ledger(s), null);
  const rank = s => ledger(s)?.table?.rank || 0;
  const of = s => ledger(s)?.table?.of || 0;
  const played = s => ledger(s)?.table?.played || 0;
  const wins = s => ledger(s)?.table?.won || 0;

  /* ---------- the catalogue ----------
     Each goal answers the same four questions and nothing else: is it possible now, what is
     it called, where is the manager against it, and what is the target. The target is read
     from the situation, so the same goal is a different job at a different club. */
  const GOALS = {
    job: {
      when: s => !s.club,
      label: () => 'Take charge of a club',
      target: () => 1, value: s => (s.club ? 1 : 0),
      why: s => `${(s.jobApplications || []).length} application${(s.jobApplications || []).length === 1 ? '' : 's'} out`,
      family: ['survival', 'travelling', 'inheritance', 'founders'],
    },
    interview: {
      when: s => !s.club && (s.jobApplications || []).length > 0,
      label: () => 'Reach a board interview',
      target: () => 1, value: s => ((s.jobApplications || []).some(a => a.status && a.status !== 'submitted') ? 1 : 0),
      why: () => 'an application is away',
      family: ['survival', 'travelling', 'inheritance', 'founders'],
    },
    solvent: {
      when: s => !s.club,
      label: s => `Keep the household in credit for ${weeks(s)} weeks`,
      target: s => weeks(s) * 7, value: s => s.pathStats?.solventDays || 0,
      why: s => {
        const h = safe(() => g.TLHousehold.read(s), {});
        return `${W().money(h?.reserve || 0)} in the household account`;
      },
      family: ['survival', 'travelling', 'founders', 'inheritance'],
    },
    found: {
      when: s => !s.club && !s.draft,
      label: () => 'Register a club with the FA',
      target: () => 1, value: s => (s.club ? 1 : 0),
      why: s => `filing fee ${W().money(5000)}, reserve ${W().money(s.fund || 0)}`,
      family: ['founders'], once: true,
    },
    abroad: {
      when: s => !s.club,
      label: () => 'Take a job outside your home country',
      target: () => 1,
      value: s => (s.club && nationOf(s) !== s.profile?.nation ? 1 : 0),
      why: s => `${s.profile?.nation || 'home'} is home`,
      family: ['travelling'],
      requires: 'travel',
    },
    countries: {
      when: s => (s.pathStats?.countries || []).length >= 1,
      label: () => 'Manage in a second country',
      target: () => 2, value: s => Math.min(2, (s.pathStats?.countries || []).length || (s.club ? 1 : 0)),
      why: s => (s.pathStats?.countries || []).join(', ') || 'one country so far',
      family: ['travelling'],
    },
    firstWin: {
      when: s => !!s.club && played(s) < 6,
      label: () => 'Win a league match',
      base: s => wins(s),
      target: () => 1, value: (s, x) => Math.max(0, wins(s) - (x?.base || 0)),
      why: s => `${played(s)} played, ${wins(s)} won`,
      family: ['founders', 'inheritance', 'travelling'],
    },
    boardTarget: {
      when: s => !!s.club && !s.club.owner,
      label: () => 'Sit inside the board’s target',
      target: () => 1,
      value: s => (rank(s) && rank(s) <= safe(() => Conf().expectation(s, rank(s), of(s)), 99) && played(s) >= 5 ? 1 : 0),
      why: s => `board wants ${safe(() => Conf().expectation(s, rank(s), of(s)), '?')}, you are ${rank(s) || 'unplaced'} of ${of(s) || '—'}`,
      family: ['inheritance'],
    },
    topHalf: {
      when: s => !!s.club && played(s) >= 4,
      label: () => 'Finish a season in the top half',
      target: () => 1,
      value: s => (rank(s) && played(s) >= 4 && rank(s) <= Math.ceil(of(s) / 2) ? 1 : 0),
      why: s => `${rank(s) || '—'} of ${of(s) || '—'}`,
      family: ['founders', 'inheritance', 'travelling'],
    },
    climb: {
      when: s => !!s.club && played(s) >= 6 && rank(s) > Math.ceil(of(s) / 2),
      label: () => 'Climb into the top half',
      target: () => 1,
      value: s => (rank(s) && rank(s) <= Math.ceil(of(s) / 2) ? 1 : 0),
      why: s => `${rank(s)} of ${of(s)}`,
      family: ['inheritance', 'founders'],
    },
    survive: {
      when: s => !!s.club && played(s) >= 6 && rank(s) > of(s) - 4 && of(s) > 8,
      label: () => 'Stay out of the bottom three',
      target: () => 1,
      value: s => (rank(s) && rank(s) <= of(s) - 3 ? 1 : 0),
      why: s => `${rank(s)} of ${of(s)}`,
      family: ['inheritance', 'founders', 'travelling'],
    },
    unbeaten: {
      when: s => !!s.club && played(s) >= 5,
      label: () => 'Go a month unbeaten',
      target: () => 1,
      value: s => (String(safe(() => Conf().formPoints(s).text, '')).includes('W') && !String(safe(() => Conf().formPoints(s).text, '')).includes('L') ? 1 : 0),
      why: s => String(safe(() => Conf().formPoints(s).text, '—')),
      family: ['inheritance', 'founders'],
    },
    wageBill: {
      when: s => !!s.club && bill(s) > 0,
      label: (s, x) => `Cut the wage bill by ${W().money(Math.max(1, Math.round((x?.base || bill(s)) * 0.15)))} a week`,
      base: s => Math.round(bill(s)),
      target: (s, x) => Math.max(1, Math.round((x?.base || bill(s)) * 0.15)),
      value: (s, x) => Math.max(0, Math.round((x?.base || bill(s)) - bill(s))),
      why: s => `${W().money(bill(s))} a week now`,
      family: ['inheritance'],
      owner: false,
    },
    signings: {
      when: s => !!s.club,
      label: () => 'Sign three players',
      base: s => signedTo(s),
      target: () => 3, value: (s, x) => Math.max(0, signedTo(s) - (x?.base || 0)),
      why: s => `${signedTo(s)} already at the club`,
      family: ['founders', 'inheritance', 'travelling'],
    },
    profit: {
      when: s => !!s.club && s.club.owner,
      label: () => 'End the season in profit',
      target: () => 1,
      value: s => (safe(() => Lg().ledger(s).money.net, 0) > 0 ? 1 : 0),
      why: s => `net ${W().money(safe(() => Lg().ledger(s).money.net, 0))}`,
      family: ['founders'],
      owner: true,
    },
    ground: {
      when: s => !!s.club && s.club.owner,
      label: () => 'Own the ground you play on',
      target: () => 1,
      /* owned by the club either through the estate desk or by buying the lease when the
         council sells it (the event deck carries that offer) */
      value: s => (safe(() => !!g.TLEstate.venue(s)?.owned, false) || !!s.club?.ground?.owned ? 1 : 0),
      why: () => 'the club is a tenant today',
      family: ['founders'],
      owner: true, once: true,
    },
    sponsor: {
      when: s => !!s.club && s.club.owner,
      label: () => 'Sign a shirt sponsor',
      target: () => 1,
      value: s => (safe(() => (s.commercial?.sponsor ? 1 : 0), 0)),
      why: () => 'no sponsor on the shirt',
      family: ['founders'],
      owner: true, once: true,
    },
    trustBoard: {
      when: s => !!s.club && !s.club.owner,
      label: () => 'Keep the board’s trust above 60',
      target: () => 60, value: s => Math.round(s.media?.boardTrust || 50),
      why: s => `trust ${Math.round(s.media?.boardTrust || 50)}`,
      family: ['inheritance'],
    },
    dressing: {
      when: s => !!s.club,
      label: () => 'Keep the dressing room above 60',
      target: () => 60, value: s => Math.round(s.media?.dressingRoom || 50),
      why: s => `dressing room ${Math.round(s.media?.dressingRoom || 50)}`,
      family: ['inheritance', 'founders', 'travelling'],
    },
  };

  const weeks = s => Math.max(2, Math.min(8, Math.round(safe(() => g.TLHousehold.weekly(s), 20) > 0 ? (s.household?.reserve || 0) / Math.max(1, safe(() => g.TLHousehold.weekly(s), 20)) : 4)));
  const bill = s => safe(() => Object.values(s.contracts || {}).reduce((n, c) => n + (Number(c.wage) || 0), 0), 0);
  const signedTo = s => (s.moves || []).filter(m => m.to === s.club?.name).length;

  /* Which family a manager belongs to, when the ambition is unknown or absent. */
  function familyOf(s) {
    const amb = s.profile?.ambition;
    const map = {
      grassroots: 'founders', own: 'founders', unemployed: 'survival',
      staff: 'survival', existing: 'inheritance', global: 'travelling',
    };
    return map[amb] || (s.profile?.path === 'found' ? 'founders' : 'inheritance');
  }

  const isOwner = s => !!s.club?.owner;

  /* The board's demand. A hired manager answers to it; an owner has nobody above him. */
  function boardDemand(s) {
    if (!s.club) return null;
    if (isOwner(s)) return null;
    const r = rank(s), total = of(s);
    const want = safe(() => Conf().expectation(s, r || total, total), 0);
    if (!want) return null;
    const trust = Math.round((() => { try { return (g.TLFounders || require('./founders-committee')).boardTrust(s); } catch (err) { return null; } })() ?? (s.media?.boardTrust || 50));
    return {
      want, rank: r || null, of: total || null, trust,
      text: `The board expects ${ordinal(want)} or better${total ? ` of ${total}` : ''}.`,
      state: r && r <= want ? 'inside' : r ? 'outside' : 'unplaced',
    };
  }
  const ordinal = n => ({ 1: '1st', 2: '2nd', 3: '3rd' }[n] || `${n}th`);

  /* Everything the career could chase this week, in an order this career will not share. */
  function offer(s) {
    const fam = familyOf(s);
    const owner = isOwner(s);
    const held = new Set((s.pathGoals || []).map(x => x.id));
    /* A goal that is met goes quiet, not away: what is finished is only closed for good if
       it can only happen once (a ground, a sponsor, a registration). Everything else can
       come back when the situation asks for it again. */
    const closed = new Map();
    for (const h of s.pathHistory || []) if (h.done) closed.set(h.id, h.met ?? -99);
    const list = Object.keys(GOALS).filter(id => {
      const goal = GOALS[id];
      if (held.has(id)) return false;
      if (closed.has(id) && (goal.once || s.day - closed.get(id) < 30)) return false;
      if (goal.owner === true && !owner) return false;
      if (goal.owner === false && owner) return false;
      if (!goal.family.includes(fam) && !owner) return false;
      try { return !!goal.when(s); } catch { return false; }
    });
    const seed = safe(() => D().seedFor('goals:' + s.id + ':' + s.day + ':' + (s.club?.name || 'none') + ':' + fam), 7);
    /* a rotation rather than a sort: the same career sees new questions as the week turns */
    return list
      .map((id, i) => ({ id, order: (seed + i * 2654435761) % 100003 }))
      .sort((a, b) => a.order - b.order)
      .slice(0, 6)
      .map(x => describe(s, x.id));
  }

  function describe(s, id) {
    const goal = GOALS[id];
    if (!goal) return null;
    return {
      id,
      label: safe(() => goal.label(s), id),
      target: safe(() => goal.target(s), 1),
      value: safe(() => goal.value(s), 0),
      why: safe(() => goal.why(s), ''),
      base: safe(() => (goal.base ? goal.base(s) : undefined), undefined),
    };
  }

  /* Choosing is the point: three at a time, and only from what is on the table. */
  function choose(s, id) {
    if (!GOALS[id]) throw Error('That goal is not on the table.');
    const goals = (s.pathGoals ||= []);
    if (goals.some(x => x.id === id)) throw Error('You are already chasing that.');
    if (goals.length >= MAX) throw Error(`You are already chasing ${MAX} goals. Drop one first.`);
    if (!offer(s).some(x => x.id === id)) throw Error('That goal is not available to you this week.');
    const d = describe(s, id);
    if (d.value >= d.target) throw Error('You have already done that. Pick the next thing.');
    goals.push({ ...d, chosen: s.day, family: familyOf(s), owner: isOwner(s) });
    s.activity = `New goal: ${d.label}`;
    return s;
  }

  function drop(s, id) {
    const goals = (s.pathGoals ||= []);
    const i = goals.findIndex(x => x.id === id);
    if (i < 0) throw Error('You are not chasing that goal.');
    const [gone] = goals.splice(i, 1);
    (s.pathHistory ||= []).push({ ...gone, dropped: s.day });
    s.mail.unshift({ day: s.day, from: 'Career file', topic: 'path', text: `${gone.label} - dropped. You set your own list.` });
    return s;
  }

  /* Every morning: a goal can be met, or the world can take it away. Nothing is a dead end. */
  function morning(s) {
    if (!s?.profile || !s.club?.owner && s.legacy?.exit) return s;
    for (const goal of [...(s.pathGoals || [])]) {
      const def = GOALS[goal.id];
      if (!def) continue;
      if (goal.base == null && def.base) goal.base = safe(() => def.base(s), undefined);
      goal.value = safe(() => def.value(s, goal), 0);
      goal.target = safe(() => def.target(s, goal), goal.target);
      goal.why = safe(() => def.why(s), '');
      /* Met comes first: some goals are completed by exactly the thing that makes them
         impossible afterwards (take a job, register a club, manage abroad). */
      if (!goal.done && goal.value >= goal.target) {
        s.pathGoals = (s.pathGoals || []).filter(x => x.id !== goal.id);
        (s.pathHistory ||= []).push({ ...goal, done: true, met: s.day });
        s.mail.unshift({ day: s.day, from: 'Career file', topic: 'path', text: `${goal.label} - done${goal.id === 'abroad' ? ' (you are managing outside your home country)' : ''}. The slot is free: pick the next thing you want.` });
        continue;
      }
      if (!safe(() => !!def.when(s), true)) {
        s.pathGoals = (s.pathGoals || []).filter(x => x.id !== goal.id);
        (s.pathHistory ||= []).push({ ...goal, lapsed: s.day });
        s.mail.unshift({ day: s.day, from: 'Career file', topic: 'path', text: `${goal.label} - no longer possible in this job. The list is yours to rewrite.` });
      }
    }
    return s;
  }

  /* Legacy careers: no file yet, no goals, no storyboard. */
  function ensure(s) {
    if (!s?.profile) return false;
    const fresh = !s.pathGoals;
    s.pathGoals = s.pathGoals || [];
    s.pathHistory = s.pathHistory || [];
    s.pathStats = s.pathStats || { solventDays: 0, countries: s.club ? [nationOf(s)].filter(Boolean) : [] };
    return !fresh;
  }

  /* Beginning gates.

     A beginning that cannot be lost or entered is scenery, not a game. Three small rules make
     the families bite, each read from state the career already holds:

     - a founder earns the league with a club of his own: until he has founded one, no board
       will hear an application (the league is what you are founding your way into);
     - a survival household that cannot pay its bills three weeks running ends the career -
       the manager loses the home and the job hunt with it (see TLHousehold.settle);
     - a travelling manager pays to move country: the cost is taken at the appointment, and a
       move he cannot afford is refused rather than silently financed. */

  const hasFounded = s => !!(s.club?.owner || s.founded || Object.keys(s.formerClubs || {}).length);

  function leagueGate(s) {
    if (familyOf(s) !== 'founders' || hasFounded(s)) return null;
    return 'A founder earns the league with a club of his own. Found one first; then the boards will hear you.';
  }

  /* What it costs to take a job in another country, or null when nothing is owed. */
  function relocation(s, toNation) {
    if (!toNation || familyOf(s) !== 'travelling') return null;
    const from = s.lastPost?.nation || s.profile?.nation;
    if (!from || from === toNation) return null;
    /* A fare and a month of living: the destination's cost of living, not a flat fee. */
    const cost = Math.round(safe(() => Fs().rate(s, toNation, 130), 130));
    const wallet = (Number(s.cash) || 0) + (Number(s.household?.reserve) || 0);
    const currency = CUR();
    const equivalent = currency.code(from) === currency.code(toNation) ? '' : ` (${currency.format(cost, from)})`;
    return {
      from, to: toNation, cost, wallet, ok: wallet >= cost,
      text: `Moving from ${from} to ${toNation} costs ${currency.format(cost, toNation)}${equivalent}; you have ${currency.format(wallet, from)}. Save the difference before you accept.`,
    };
  }

  /* Pay for the move and remember where the manager now works. Always called on appointment. */
  function moved(s, toNation) {
    const move = relocation(s, toNation);
    if (move && move.ok) {
      let left = move.cost;
      const cash = Math.min(Number(s.cash) || 0, left);
      s.cash -= cash; left -= cash;
      if (left > 0 && s.household) {
        const take = Math.min(Number(s.household.reserve) || 0, left);
        s.household.reserve -= take; left -= take;
      }
      s.mail.unshift({ day: s.day, from: 'Household account', topic: 'household',
        text: `Relocation to ${toNation}: the move cost ${CUR().format(move.cost, toNation)}${left > 0 ? `, with ${CUR().format(left, toNation)} still owed` : ', paid in full'}.` });
    }
    s.lastPost = { club: s.club?.name || null, nation: toNation || s.lastPost?.nation || s.profile?.nation || null, day: s.day };
    return move;
  }

  const num = n => (Number.isFinite(Number(n)) ? Number(n).toLocaleString('en-GB') : String(n));

  const api = { GOALS, MAX, offer, choose, drop, morning, ensure, boardDemand, familyOf, isOwner, describe, ordinal, hasFounded, leagueGate, relocation, moved };
  g.TLCareerPath = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
