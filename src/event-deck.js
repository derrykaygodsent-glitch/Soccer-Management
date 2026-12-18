/* Occurrences, drawn per career.

   The goal desk decides what a manager chases. This file decides what happens *to* him, and
   it is the part that makes two careers in the same league into two different stories: the
   draw is seeded by the career, the day and the club, so the same situation produces a
   different knock on the door. Nothing here is a fixed calendar - an event only enters the
   deck when the state makes it possible, its weight moves with the state, and each one keeps
   its own cooldown so the world does not repeat itself.

   Consequences are real and they are the game's own numbers: board trust, the dressing room,
   the crowd, the household account, a player's return date. A few events are decisions -
   they wait as a pending choice on the office card until the manager answers, and the answer
   moves the numbers. */
(function (g) {
  'use strict';
  const W = () => g.TLManagerLife || require('./manager-life');
  const D = () => g.TLData || require('./data.js');
  const money = n => (g.TLCurrency || require('./currency')).format(Math.round(Number(n) || 0));
  const safe = (fn, fallback = 0) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.round(n)));

  /* deterministic per career + day + salt, so a reloaded save is the same story */
  function seed(s, salt) {
    const text = [s.id || 'career', s.day, s.club?.name || 'free', salt].join('|');
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(s, salt) {
    let a = seed(s, salt);
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const mail = (s, from, text, extra = {}) => {
    s.mail.unshift({ day: s.day, from, topic: 'event', text, ...extra });
    if (s.mail.length > 220) s.mail.length = 220;
  };
  /* Is this manager chasing that goal right now? The event deck asks the goal desk. */
  const chasing = (s, id) => (s.pathGoals || []).some(x => x.id === id && !x.done);
  const aPlayer = s => {
    const pool = safe(() => W().pool, []) || [];
    const free = pool.filter(p => p && !(s.roster || []).includes(p.id));
    return free.length ? free[Math.floor(rng(s, 'agent:' + s.day)() * free.length)] : null;
  };
  const paidMost = s => {
    const pool = safe(() => W().pool, []) || [];
    const rows = Object.entries(s.contracts || {}).map(([id, c]) => ({ id, wage: Number(c?.wage) || 0, p: pool.find(p => p.id === id) })).sort((a, b) => b.wage - a.wage);
    const top = rows[0];
    return top ? { id: top.id, name: top.p?.name || 'your highest earner', wage: top.wage } : null;
  };
  const rosterPlayers = s => {
    const pool = safe(() => W().pool, []) || [];
    return (s.roster || []).map(id => pool.find(p => p.id === id)).filter(Boolean);
  };
  const trust = (s, key, delta) => {
    s.media = s.media || {};
    s.media[key] = clamp((s.media[key] ?? 50) + delta, 0, 100);
    return s.media[key];
  };
  const hurt = (s, p, days, issue) => {
    if (!p) return null;
    s.dressing = s.dressing || {};
    s.dressing.people = s.dressing.people || {};
    s.dressing.people[p.id] = { ...(s.dressing.people[p.id] || {}), injuredUntil: s.day + days, injured: issue || 'a knock' };
    return { id: p.id, name: p.name, days };
  };

  /* ---------- the deck ----------
     when(s): may it happen at all. weight(s): how likely, relative, in this state.
     gap: minimum days between two occurrences of the same event. channel: at most one
     occurrence per channel per day. act(s, ev): the consequence. */
  const EVENTS = {
    boardPatience: {
      channel: 'board', gap: 24, weight: s => (s.media?.boardTrust ?? 50) < 45 ? 6 : 1,
      when: s => !!s.club && !s.club.owner,
      act: s => {
        const t = trust(s, 'boardTrust', -4);
        return { from: 'Club directors', text: `The board met without you. Nothing was decided, which is its own message: results are being read as a trend. Board trust is ${t}.` };
      },
    },
    boardBacking: {
      channel: 'board', gap: 20, weight: s => (s.media?.boardTrust ?? 50) > 62 ? 5 : 1,
      when: s => !!s.club && !s.club.owner,
      act: s => {
        const t = trust(s, 'boardTrust', 4);
        return { from: 'Club directors', text: `The board has put its weight behind you in public. Board trust is ${t}. There is money for one more signing if you want it.`, };
      },
    },
    ownerFreeHand: {
      channel: 'owner', gap: 18, when: s => !!s.club && s.club.owner, weight: () => 3,
      act: s => {
        const t = trust(s, 'supporterTrust', 3);
        return { from: 'Club office', text: `Nobody above you asked for a report this week. The club is yours to run - supporters are at ${t}, and they read the accounts you publish.` };
      },
    },
    ownerBill: {
      channel: 'owner', gap: 21, when: s => !!s.club && s.club.owner, weight: () => 2,
      act: s => {
        const owed = Math.max(0, Math.round(safe(() => Object.values(s.contracts || {}).reduce((n, c) => n + (Number(c.wage) || 0), 0), 0)));
        s.cash = Math.max(0, (s.cash || 0) - Math.min(120, owed));
        return { from: 'Club office', text: `The week's wages came out of your own account, not the club's: ${(g.TLCurrency||require('./currency')).format(Math.min(120, owed))}. An owner pays for the club before the club pays for anything.` };
      },
    },
    scoutKnock: {
      channel: 'market', gap: 16, when: s => !!s.club && (s.roster || []).length >= 11, weight: () => 3,
      act: s => {
        const people = rosterPlayers(s);
        if (!people.length) return null;
        const p = people[Math.floor(rng(s, 'scout:' + s.day)() * people.length)];
        s.shortlist = [...new Set([...(s.shortlist || []), p.id])].slice(0, 30);
        return { from: 'A visiting scout', text: `A scout from a bigger club watched ${p.name} and asked for a name to call. ${p.name} is on your shortlist so the interest stays visible.` };
      },
    },
    trainingKnock: {
      channel: 'dressing', gap: 12, when: s => !!s.club && (s.roster || []).length >= 12, weight: () => 4,
      act: s => {
        const people = rosterPlayers(s);
        if (!people.length) return null;
        const p = people[Math.floor(rng(s, 'knock:' + s.day)() * people.length)];
        const days = 3 + Math.floor(rng(s, 'knocklen:' + s.day)() * 10);
        const h = hurt(s, p, days, 'a training-ground knock');
        trust(s, 'dressingRoom', -3);
        return { from: 'Head physio', text: `${h.name} went down in training: ${h.days} days out. No foul, no warning, just a bad landing. The dressing room feels it.` };
      },
    },
    dressingWin: {
      channel: 'dressing', gap: 14, when: s => !!s.club && (s.media?.dressingRoom ?? 50) < 55, weight: () => 3,
      act: s => {
        const t = trust(s, 'dressingRoom', 6);
        return { from: 'Club captain', text: `The captain called a players-only meeting and it went your way. Dressing room is ${t}.` };
      },
    },
    crowdGrumbles: {
      channel: 'crowd', gap: 15, when: s => !!s.club, weight: s => (s.media?.supporterTrust ?? 50) < 45 ? 5 : 2,
      act: s => {
        const t = trust(s, 'supporterTrust', -5);
        return { from: 'Supporters club', text: `The terrace sang your name last month. This week it sang about the team sheet. Supporter trust is ${t}.` };
      },
    },
    crowdRally: {
      channel: 'crowd', gap: 13, when: s => !!s.club, weight: s => (s.media?.supporterTrust ?? 50) > 60 ? 5 : 1,
      act: s => {
        const t = trust(s, 'supporterTrust', 5);
        return { from: 'Supporters club', text: `The supporters club hired a bus for the next away day without being asked. Supporter trust is ${t}.` };
      },
    },
    neighbourFavour: {
      channel: 'district', gap: 10, when: s => !s.club, weight: () => 3,
      act: s => {
        s.cash = (s.cash || 0) + 40;
        return { from: 'Your neighbour', text: 'Your neighbour paid you for a week of helping at the shop. L40 into the household account, and a favour you can call in.' };
      },
    },
    householdStrain: {
      channel: 'district', gap: 12, when: s => (s.cash || 0) < 120 && safe(() => W().household?.reserve, 0) < 120, weight: () => 5,
      act: s => {
        s.cash = Math.max(0, (s.cash || 0) - 25);
        return { from: 'The house', text: 'The electricity bill arrived before the wages did. L25 gone from an account that had little to give. Nobody said anything at dinner.' };
      },
    },
    pressInvite: {
      channel: 'press', gap: 11, when: s => !!s.club, weight: () => 3,
      choice: [
        { id: 'talk', label: 'Give the interview', result: s2 => { trust(s2, 'supporterTrust', 4); trust(s2, 'boardTrust', 2); return 'You spoke plainly and the piece ran well. The terrace liked it more than the board did.'; } },
        { id: 'skip', label: 'Say nothing', result: s2 => { trust(s2, 'dressingRoom', 3); return 'You said nothing, the squad noticed you shielding them, and the paper wrote its own version.'; } },
      ],
      act: s => ({ from: 'Touchline Wire', text: 'A reporter wants fifteen minutes on the run of form. Answer or stay quiet - either way it is written about.' }),
    },
    sponsorInterest: {
      channel: 'money', gap: 45, when: s => !!s.club && !safe(() => s.commercial?.sponsor, false), weight: s => (s.fund || 0) < 2000 ? 3 : 1,
      choice: [
        { id: 'take', label: 'Take the money', result: s2 => { s2.fund = (s2.fund || 0) + 600; trust(s2, 'supporterTrust', -2); return `A local garage put ${money(600)} on the table for the shirt. The money is in the club account.`; } },
        { id: 'wait', label: 'Hold out for better', result: s2 => { trust(s2, 'boardTrust', 3); return 'You turned the garage down. The board noticed you are not selling the shirt cheaply.'; } },
      ],
      act: () => ({ from: 'Club office', text: `A local garage wants their name on the shirt for ${money(600)}. It is not much, and it is not nothing.` }),
    },
    /* ---- occurrences that exist because of the goal you chose ----
       These are the join between the two halves of the story: nothing brings them to the door
       unless the manager has said, in the goal list, that this is what he is after. */
    agentCall: {
      channel: 'market', gap: 9, goal: 'signings',
      when: s => !!s.club && chasing(s, 'signings') && (s.roster || []).length >= 10, weight: () => 9,
      choice: [
        { id: 'meet', label: 'Meet the agent', result: s2 => { const p = aPlayer(s2); if (p) s2.shortlist = [...new Set([...(s2.shortlist || []), p.id])].slice(0, 30); s2.cash = Math.max(0, (s2.cash || 0) - 30); return `You paid for lunch and a name: ${p ? p.name : 'a midfielder'} is on your shortlist, and the agent wants an answer this month.`; } },
        { id: 'pass', label: 'Stay off the phone', result: s2 => { trust(s2, 'boardTrust', -2); return 'You let the call go. The board heard you are not adding to the squad after all.'; } },
      ],
      act: () => ({ from: 'An agent', text: 'An agent has a player who wants games and is willing to come cheap. He is asking whether you are still looking to add bodies.' }),
    },
    rivalSwoop: {
      channel: 'market', gap: 12, goal: 'wageBill',
      when: s => !!s.club && chasing(s, 'wageBill') && Object.keys(s.contracts || {}).length >= 8, weight: () => 8,
      choice: [
        { id: 'sell', label: 'Let him go', result: s2 => { const p = paidMost(s2); if (p) { delete s2.contracts[p.id]; s2.roster = (s2.roster || []).filter(id => id !== p.id); s2.fund = (s2.fund || 0) + 900; } return `The contract is off the books and L900 is in the club account. The dressing room noticed how quickly you said yes.`; } },
        { id: 'keep', label: 'Keep him', result: s2 => { trust(s2, 'dressingRoom', 4); return 'You told them no. He stays, the wage stays, and the players know you would not sell them cheap.'; } },
      ],
      act: s => { const p = paidMost(s); return { from: 'Club office', text: `A rival has asked about ${p ? p.name : 'your highest earner'} - the biggest wage on the sheet. Selling him is the fastest way to bring the bill down.` }; },
    },
    councilLease: {
      channel: 'district', gap: 30, goal: 'ground', once: true,
      when: s => !!s.club && chasing(s, 'ground'), weight: () => 9,
      choice: [
        { id: 'buy', label: 'Buy the lease', result: s2 => { const price = 1200; if ((s2.fund || 0) < price) { return 'The club account could not cover it, and the council moved on. The ground stays rented.'; } s2.fund -= price; s2.club.ground = { ...(s2.club.ground || {}), owned: true, bought: s2.day }; return `The lease is yours for ${(g.TLCurrency||require('./currency')).format(price)}. The ground is now an asset of the club, not a rent.`; } },
        { id: 'rent', label: 'Keep renting', result: () => 'You kept the cash. The council will ask again in a year or two, at a higher price.' },
      ],
      act: () => ({ from: 'The council', text: 'The council is selling the freehold of the ground you play on. It is the chance to stop paying rent.' }),
    },
    sleevedOffer: {
      channel: 'money', gap: 26, goal: 'sponsor', once: true,
      when: s => !!s.club && chasing(s, 'sponsor') && !safe(() => s.commercial?.sponsor, false), weight: () => 9,
      choice: [
        { id: 'sign', label: 'Sign the sleeve deal', result: s2 => { s2.fund = (s2.fund || 0) + 1500; s2.commercial = { ...(s2.commercial || {}), sponsor: 'Sleeve deal' }; return `The sleeve is sold for ${money(1500)}. It is not the shirt, but it is money that was not there.`; } },
        { id: 'wait', label: 'Hold out for the shirt', result: s2 => { trust(s2, 'supporterTrust', 2); return 'You turned the sleeve down to keep the shirt free. The terrace approved.'; } },
      ],
      act: () => ({ from: 'Commercial office', text: `A builder wants the sleeve for ${money(1500)}. The shirt is still unsold if you would rather wait.` }),
    },
    shiftOffer: {
      channel: 'district', gap: 8, goal: 'solvent',
      when: s => !s.club && chasing(s, 'solvent'), weight: () => 7,
      act: s => {
        s.cash = (s.cash || 0) + 60;
        return { from: 'The depot', text: 'A week of night shifts came up at the depot and they asked for you first. L60, and no football in it at all.' };
      },
    },
    vacancyWhisper: {
      channel: 'market', gap: 10, goal: 'job',
      when: s => !s.club && chasing(s, 'job'), weight: () => 8,
      act: s => {
        const club = safe(() => (W().nations?.[s.profile?.nation] || [])[1], null);
        return { from: 'A coach you know', text: `${club || 'A club'} are about to lose their manager and nobody has applied yet. Being early is worth more than being good here.` };
      },
    },
    trialKnock: {
      channel: 'district', gap: 14, when: s => !s.club, weight: () => 2,
      choice: [
        { id: 'go', label: 'Go and watch', result: s2 => { s2.cash = Math.max(0, (s2.cash || 0) - 10); s2.trialTickets = (s2.trialTickets || 0) + 1; return 'You paid the fare and stood in the rain. One name went in your book.'; } },
        { id: 'rest', label: 'Stay home and rest', result: s2 => { s2.cash = (s2.cash || 0) + 20; return `You stayed in, took an extra shift and kept ${money(20)}. The trial went ahead without you.`; } },
      ],
      act: () => ({ from: 'District noticeboard', text: 'An open trial at the community ground on Saturday. Watching costs the fare; not going costs nothing.' }),
    },
  };

  const CHANNEL_GAP = 3;   /* the same corner of the world does not speak twice in a row */

  function state(s) {
    s.events = s.events || { day: -1, log: [], last: {}, channel: {}, pending: null, drawn: 0 };
    s.events.log = s.events.log || [];
    s.events.last = s.events.last || {};
    s.events.channel = s.events.channel || {};
    return s.events;
  }

  const eligible = (s, ev) => safe(() => !!ev.when(s), false);
  const weight = (s, ev) => Math.max(0.0001, safe(() => ev.weight(s), 1));

  /* the deck, in this career's order, for this day */
  function deck(s) {
    const e = state(s);
    const r = rng(s, 'deck:' + s.day);
    return Object.entries(EVENTS)
      .filter(([id, ev]) => {
        if (!eligible(s, ev)) return false;
        const last = e.last[id];
        if (last != null && s.day - last < (ev.gap || 10)) return false;
        if (ev.once && e.log.some(x => x.id === id)) return false;
        const ch = e.channel[ev.channel];
        /* a channel is quiet for a few days after it last spoke, unless the state is loud */
        if (ch != null && s.day - ch < CHANNEL_GAP && weight(s, ev) < 4) return false;
        return true;
      })
      .map(([id, ev]) => ({ id, ev, roll: r() / (weight(s, ev) * (ev.goal ? 1.6 : 1)) }))
      .sort((a, b) => a.roll - b.roll);
  }

  /* One occurrence a day, at most, and only when the state is not already busy. */
  function morning(s) {
    if (!s?.profile) return s;
    const e = state(s);
    if (e.day === s.day) return s;
    e.day = s.day;
    /* a pending decision is a queue of one: the world waits for an answer, but not forever.
       A question left for a week answers itself, and the answer costs something. */
    if (e.pending) {
      if (s.day - e.pending.day >= 7) {
        const abandoned = { ...e.pending };
        e.pending = null;
        e.log.push({ day: s.day, id: abandoned.id + ':ignored', channel: 'answer', text: 'Nobody heard back, so nothing happened.' });
        safe(() => trust(s, s.club?.owner ? 'supporterTrust' : 'boardTrust', -3), 0);
        mail(s, 'Career file', `${abandoned.from} waited a week for an answer and moved on without one. Silence is a decision too.`);
      }
      return s;
    }
    const options = deck(s);
    if (!options.length) return s;
    const pick = options[0];
    /* three days in ten nothing happens at all: quiet weeks are part of a world, and they
       are what makes the loud ones feel earned */
    if (rng(s, 'quiet:' + s.day)() < 0.3) return s;
    fire(s, pick.id);
    return s;
  }

  function fire(s, id) {
    const ev = EVENTS[id];
    if (!ev) return null;
    const e = state(s);
    const out = safe(() => ev.act(s, ev), null);
    e.last[id] = s.day;
    e.channel[ev.channel] = s.day;
    e.drawn = (e.drawn || 0) + 1;
    if (!out) return null;
    const goal = ev.goal && chasing(s, ev.goal) ? ev.goal : null;
    if (ev.choice) {
      e.pending = { id, day: s.day, from: out.from, text: out.text, options: ev.choice.map(c => c.id), goal };
      mail(s, out.from, `${out.text} (Answer it in the office.)`, { event: id, goal, actions: ev.choice.map(c => c.id) });
    } else {
      mail(s, out.from, out.text, { event: id, goal });
    }
    e.log.push({ day: s.day, id, channel: ev.channel, goal, text: out.text });
    if (e.log.length > 120) e.log = e.log.slice(-120);
    return out;
  }

  /* The manager's answer to a pending occurrence. */
  function answer(s, choice) {
    const e = state(s);
    const pending = e.pending;
    if (!pending) throw Error('Nothing is waiting for an answer.');
    const ev = EVENTS[pending.id];
    const option = (ev?.choice || []).find(c => c.id === choice);
    if (!option) throw Error('That is not one of the answers.');
    const text = safe(() => option.result(s), 'It was dealt with.');
    e.pending = null;
    mail(s, 'Career file', text, { event: pending.id, resolved: choice });
    e.log.push({ day: s.day, id: pending.id + ':' + choice, channel: 'answer', text });
    s.activity = text;
    return s;
  }

  /* The office card: what happened lately, and what is waiting for you. */
  function card(s) {
    const e = state(s);
    const esc = (g.TLClubUI && g.TLClubUI.esc) || (t => String(t));
    const pending = e.pending;
    const recent = e.log.filter(x => x.channel !== 'answer').slice(-4).reverse();
    if (!pending && !recent.length) return '';
    const answers = pending ? (EVENTS[pending.id].choice || []).map(c => `<button type="button" class="ev-answer" data-life="eventChoice" data-v="${esc(c.id)}">${esc(c.label)}</button>`).join('') : '';
    return `<section class="mof-card ev-deck">
      <header class="mof-card-head"><span class="mof-chip">${''}</span><h2>What Happened</h2><span class="mof-path-count">${e.drawn || 0}</span></header>
      ${pending ? `<div class="ev-pending"><p><b>${esc(pending.from)}</b> ${esc(pending.text)}</p><div class="ev-answers">${answers}</div></div>` : ''}
      ${recent.length ? `<ul>${recent.map(x => `<li><small>${esc(W().date(x.day))}</small><span>${esc(x.text)}</span></li>`).join('')}</ul>` : '<p class="mof-path-note">A quiet week. Nothing has asked anything of you.</p>'}
    </section>`;
  }

  const api = { EVENTS, morning, fire, answer, deck, card, seed, state };
  g.TLEvents = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
