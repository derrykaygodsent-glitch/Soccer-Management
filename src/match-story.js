/* Touchline 26 — the match report, written at the whistle.

   Everything here is derived from what the engine recorded: the score, the
   events with their minutes, the team and player stats. No sentence invents a
   fact, and the same fixture always reads the same way: the wording is chosen
   by a hash of the fixture key, not by Math.random. */
(function(g) {
  'use strict';

  const GOAL = new Set(['goal', 'og', 'penscore']);
  const EVENT_MINUTES = new Set(['goal', 'og', 'penscore', 'pen', 'yellow', 'red', 'sub']);

  function hash(text) {
    let h = 2166136261;
    const s = String(text || '');
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  const pick = (list, seed) => list[seed % list.length];
  const cap = t => String(t || '').charAt(0).toUpperCase() + String(t || '').slice(1);
  const num = n => (Number.isFinite(n) ? n : null);
  const one = n => (Number.isFinite(n) ? Math.round(n * 10) / 10 : null);
  const two = n => (Number.isFinite(n) ? Math.round(n * 100) / 100 : null);
  const pct = (a, b) => (a + b > 0 ? Math.round((100 * a) / (a + b)) : null);

  /* Events carry either a team index or a team object, a player object or a
     name. Normalise once, then forget about it. */
  function sideOf(value, m) {
    if (typeof value === 'number' && value >= 0 && value < m.teams.length) return value;
    if (!value || typeof value !== 'object') return -1;
    const i = m.teams.findIndex(t => t === value
      || t === value.team
      || (t.club && value.club && t.club === value.club)
      || (t.club && value.club && t.club.name && t.club.name === value.club.name)
      || (t.idx != null && t.idx === value.idx)
      || (t.club && typeof value.name === 'string' && t.club.name === value.name));
    return i;
  }
  const nameOf = value => (typeof value === 'string' ? value : (value && value.name) || '');

  function readEvents(m) {
    return (m.events || [])
      .filter(e => e && EVENT_MINUTES.has(e.type))
      .map(e => ({
        type: e.type,
        minute: Number.isFinite(e.minute) ? e.minute : null,
        side: sideOf(e.team, m),
        player: nameOf(e.player) || '',
        on: nameOf(e.on),
        off: nameOf(e.off)
      }))
      .filter(e => e.minute != null)
      .sort((a, b) => a.minute - b.minute || (a.type === 'pen' ? -1 : 0));
  }

  function teamStats(m, i, other) {
    const st = m.teams[i]?.stats || {};
    const poss = Array.isArray(m.possTime) && m.possTime[other] + m.possTime[i] > 0
      ? pct(m.possTime[i], m.possTime[other])
      : (Number.isFinite(st.possession) && st.possession > 0 ? Math.round(st.possession) : null);
    return {
      shots: num(st.shots), onTarget: num(st.onTarget), xg: num(st.xG), saves: num(st.saves),
      corners: num(st.corners), fouls: num(st.fouls), offsides: num(st.offsides),
      yellow: num(st.yellow), red: num(st.red), passes: num(st.passes), passWon: num(st.passWon),
      possession: poss
    };
  }

  const keeperOf = (m, i) => {
    const players = m.teams[i]?.players || [];
    const keeper = players.find(p => p && p.pos === 'GK' && (p.appeared || p.onPitch));
    return keeper ? { name: keeper.name, saves: num(keeper.stats?.saves) } : null;
  };

  function ratingsList(m) {
    return (m.teams || []).flatMap((team, side) => (team.players || [])
      .filter(p => p && (p.appeared || p.onPitch) && Number.isFinite(p.rating))
      .map(p => ({
        name: p.name,
        pos: p.pos || '',
        side,
        rating: one(p.rating),
        goals: p.stats?.goals || 0,
        assists: p.stats?.assists || 0
      })))
      .sort((a, b) => b.rating - a.rating);
  }

  function write(f, m, opts) {
    try { return compose(f, m, opts || {}); } catch (err) { return null; }
  }

  function compose(f, m, opts) {
    if (!m || !Array.isArray(m.teams) || m.teams.length !== 2) return null;
    /* A pair of empty team objects is a match the engine never recorded. */
    const recorded = m.teams.some(t => t && t.stats && Object.keys(t.stats).length) || (m.events || []).length > 0;
    if (!recorded) return null;

    const names = [String(f.team || m.teams[0].club?.name || 'Home'), String(f.host || m.teams[1].club?.name || 'Away')];
    const score = m.teams.map(t => Number(t.score) || 0);
    const st = [teamStats(m, 0, 1), teamStats(m, 1, 0)];
    const events = readEvents(m);
    const goals = events.filter(e => GOAL.has(e.type) && e.side >= 0);
    const winners = score[0] === score[1] ? null : (score[0] > score[1] ? 0 : 1);
    const loser = winners == null ? null : 1 - winners;
    const seed = hash(f.key || `${names.join('|')}:${f.day || 0}`);
    const own = Number.isInteger(f.own) ? f.own : null;
    /* Only a ground somebody confirmed. Guessing would put the wrong stadium
       in a permanent report. */
    const rawVenue = String(opts.venue || f.venue || '').trim();
    const venue = /^(home ground|the ground|a ground)$/i.test(rawVenue) ? '' : rawVenue;
    const at = venue ? ` at ${venue}` : '';
    const draw = winners == null;

    /* Who led, and when. A lead lost is the story of most matches. */
    const run = [0, 0];
    let winnerTrailed = false, leadChanges = 0, held = null;
    for (const goal of goals) {
      const before = [...run];
      run[goal.side] += 1;
      const lead = run[0] === run[1] ? null : (run[0] > run[1] ? 0 : 1);
      if (winners != null && goal.side === winners && before[winners] < before[loser]) winnerTrailed = true;
      if (lead != null && held != null && lead !== held) leadChanges += 1;
      if (lead != null) held = lead;
    }
    const lastGoal = goals[goals.length - 1] || null;
    const late = !!lastGoal && lastGoal.minute >= 84;
    const beforeBreak = goals.filter(e => e.minute <= 45).length;
    const afterBreak = goals.length - beforeBreak;
    const margin = Math.abs(score[0] - score[1]);
    const cleanSheet = score[0] === 0 ? 1 : (score[1] === 0 ? 0 : null);
    const reds = events.filter(e => e.type === 'red');
    const decisive = winners == null ? null : [...goals].reverse().find(e => e.side === winners) || null;
    const answered = winners != null && decisive ? goals.some(g => g.side === loser && g.minute > decisive.minute) : false;
    const heldOn = winners != null && answered && margin === 1;
    const attempts = [st[0].shots, st[1].shots];
    const busiest = attempts.every(Number.isFinite) && attempts[0] !== attempts[1]
      ? (attempts[1] > attempts[0] ? 1 : 0)
      : null;

    /* Drafts carry a weight: when a match produces more than seven beats, the
       quiet ones step out instead of the ones that decide the story. */
    const drafts = [];
    const add = (weight, text) => { if (text) drafts.push({ weight, text }); };

    /* 1. What the result is, and how it was taken. */
    if (draw) {
      add(10, pick([
        `${cap(names[0])} and ${names[1]} took a point each${late ? ', the last word arriving in the closing minutes' : ''}.`,
        late && goals[0].minute >= 70 ? `Nothing separated ${names[0]} and ${names[1]} until the closing minutes.` : `It finished level${at}.`,
        `A share of the points${at}${score[0] === 0 ? ', and no goals to show for the afternoon' : ''}.`
      ], seed));
    } else {
      const swing = leadChanges >= 2 ? ', the lead changing hands more than once' : '';
      add(10, `${cap(names[winners])} took the points${at}`
        + (winnerTrailed ? ' after coming from behind' : '')
        + (late && !winnerTrailed ? ', the winning goal arriving in the closing minutes' : '')
        + (heldOn ? ', and had to hold on at the end' : '')
        + (swing || '')
        + '.');
    }

    /* 2. How it started. */
    if (goals.length) {
      const first = goals[0];
      const club = names[first.side] || 'the visitors';
      add(9, pick([
        `${first.player} put ${club} ahead on ${first.minute} minutes.`,
        `The opening goal came on ${first.minute} minutes, ${first.player} finishing for ${club}.`,
        `${cap(club)} struck first, ${first.player} on ${first.minute} minutes.`
      ], seed >>> 3));
    } else if (f.friendly) {
      add(9, 'Neither side found a finish; the workout was in the legs and the shape rather than the scoreboard.');
    } else {
      add(9, 'There was no goal to separate the work of the two sides.');
    }

    /* 3. The turning point, when there was one. */
    if (!draw && decisive && decisive !== goals[0]) {
      add(8, `${decisive.player} scored the goal that decided it on ${decisive.minute} minutes`
        + (answered
          ? `; the reply came on ${goals.filter(g => g.side === loser && g.minute > decisive.minute)[0].minute} minutes but no more followed.`
          : (leadChanges >= 2 ? ', after the lead had already changed hands.' : ', and the answer never came.')));
    } else if (goals.length > 1 && beforeBreak && afterBreak) {
      add(2, `The goals were split across the two halves: ${beforeBreak} before the break, ${afterBreak} after it.`);
    } else if (goals.length > 1 && !afterBreak) {
      add(2, `All ${goals.length} goals arrived in the first half.`);
    }

    /* 4. The shape of the match, in recorded numbers. */
    if (busiest != null) {
      const quiet = 1 - busiest;
      const onTarget = [st[0].onTarget, st[1].onTarget];
      const target = onTarget.every(Number.isFinite) && onTarget[busiest] + onTarget[quiet] > 0
        ? `, ${onTarget[busiest]} of them on target` : '';
      const framing = winners != null && winners === quiet
        ? ' and still lost the match'
        : (draw ? ' and neither side could make the count tell' : '');
      add(7, `${names[busiest]} had ${attempts[busiest]} attempts to ${attempts[quiet]}${target}${framing}.`);
    }
    const possession = [st[0].possession, st[1].possession];
    if (possession[0] != null && possession[1] != null) {
      add(3, pick([
        `Possession finished ${possession[0]}-${possession[1]}${possession[0] === possession[1] ? '' : ` in ${names[possession[0] > possession[1] ? 0 : 1]}'s favour`}.`,
        `${cap(names[0])} saw ${possession[0]} per cent of the ball, ${names[1]} ${possession[1]}.`
      ], seed >>> 5));
    }

    /* 5. The other end: a clean sheet, or the busier keeper. */
    if (cleanSheet != null && score[0] === 0 && score[1] === 0) {
      const keeper = keeperOf(m, 0);
      add(5, `Neither side conceded${keeper && keeper.saves ? `; ${keeper.name} made ${keeper.saves} save${keeper.saves === 1 ? '' : 's'} at one end` : ''}.`);
    } else if (cleanSheet != null) {
      const keeper = keeperOf(m, cleanSheet);
      add(5, `${cap(names[cleanSheet])} kept the clean sheet`
        + `${keeper && keeper.saves ? `, ${keeper.name} making ${keeper.saves} save${keeper.saves === 1 ? '' : 's'}` : ''}.`);
    } else if (st[0].saves != null && st[1].saves != null && st[0].saves !== st[1].saves) {
      const busy = st[0].saves > st[1].saves ? 0 : 1;
      const keeper = keeperOf(m, busy);
      add(4, `${keeper?.name || 'The keeper'} was the busier keeper, making ${st[busy].saves} save${st[busy].saves === 1 ? '' : 's'} for ${names[busy]}.`);
    }
    const ownGoal = events.find(e => e.type === 'og');
    if (ownGoal) add(4, `An own goal from ${ownGoal.player} counted towards ${names[ownGoal.side]}.`);

    /* 6. Discipline, when it mattered. */
    const yellows = (st[0].yellow || 0) + (st[1].yellow || 0);
    if (reds.length) {
      const r = reds[0];
      add(6, `${r.player} was sent off on ${r.minute} minutes, and ${names[r.side] || 'his side'} played the rest with ${reds.filter(x => x.side === r.side).length > 1 ? 'nine' : 'ten'}.`);
    } else if (yellows >= 4) {
      add(3, `The match produced ${yellows} yellow cards, ${st[0].yellow || 0} of them for ${names[0]}.`);
    }

    /* 7. The figure who decided it. */
    const board = ratingsList(m);
    const star = board[0];
    if (star) {
      const record = [
        star.goals ? (star.goals === 1 ? 'a goal' : `${star.goals} goals`) : '',
        star.assists ? (star.assists === 1 ? 'an assist' : `${star.assists} assists`) : ''
      ].filter(Boolean).join(' and ');
      add(6, `${star.name} finished with the best rating on the pitch, ${star.rating}${record ? `, with ${record}` : ''}.`);
    }

    /* 8. What it means. */
    if (draw) {
      add(10, `One point each${f.cup ? '; the tie goes on' : ''}. The next selection starts with the same question: who keeps the shirt.`);
    } else {
      add(10, `${cap(names[winners])} take ${f.cup ? 'their place in the next round' : 'three points'}${f.friendly ? '' : `; ${names[loser]} leave with nothing`}.`);
    }

    /* A line from the manager's own dressing room, tied to what happened to him. */
    const mine = own != null ? own : (winners != null ? loser : 0);
    const againstMe = reds.some(r => r.side === mine);
    const myAttemptsMore = winners != null && own != null && attempts[own] > attempts[1 - own];
    const quote = {
      by: own != null ? `${names[own]} manager` : `${names[mine]} dressing room`,
      text: againstMe
        ? pick(['Ten men for that long is a long afternoon.', 'The sending off changed the shape of the game and we never got it back.'], seed >>> 7)
        : draw
          ? pick(['A point, and neither dressing room will be happy with it.', 'We had our moments. So did they.'], seed >>> 7)
          : (winners === mine)
            ? pick(['We took the moments that mattered.', 'The players stayed in the game and the goal came.'], seed >>> 7)
            : myAttemptsMore
              ? pick(['We had the better of the chances and nothing to show for it.', 'We made the running. We lost the match.'], seed >>> 7)
              : pick(['They took their chances. We did not take ours.'], seed >>> 7)
    };

    /* The sentence under the headline: the turning point, not the score. */
    let deck;
    const scoreline = `${cap(names[winners ?? 0])} ${score[0]}-${score[1]} ${names[1]}`;
    if (!goals.length) {
      deck = `No goals${at}${attempts[0] ? `, ${attempts[0] + attempts[1]} attempts and nothing to show for them` : ''}.`;
    } else if (draw) {
      deck = `${goals.length} goal${goals.length === 1 ? '' : 's'}, the last of them on ${lastGoal.minute} minutes, and still no winner.`;
    } else if (margin >= 2) {
      deck = `${cap(names[winners])} ${score[winners]}-${score[loser]} ${names[loser]}${cleanSheet != null ? ', a clean sheet' : ''}.`;
    } else if (winnerTrailed) {
      deck = `${cap(names[loser])} led${leadChanges >= 2 ? ' twice' : ''}; ${names[winners]} answered and took it${late ? ' late' : ''}.`;
    } else if (decisive) {
      deck = `${cap(names[winners])} ${score[winners]}-${score[loser]} ${names[loser]}`
        + `${cleanSheet != null ? ', a clean sheet' : ''}`
        + (decisive.minute >= 60 ? `, settled on ${decisive.minute} minutes.` : `, the winner arriving on ${decisive.minute} minutes.`);
    } else {
      deck = `${scoreline}.`;
    }

    /* The timeline: goals and reds. A penalty that was scored is one moment,
       not two, and a quiet match still shows its first booking. */
    const scoredAt = new Set(goals.map(e => `${e.minute}:${e.side}`));
    const moments = events
      .filter(e => (GOAL.has(e.type) || e.type === 'red' || (e.type === 'pen' && !scoredAt.has(`${e.minute}:${e.side}`))))
      .map(e => ({
        minute: e.minute,
        side: e.side,
        kind: e.type === 'red' ? 'red' : (e.type === 'pen' ? 'pen' : e.type === 'og' ? 'own' : (e.type === 'penscore' ? 'pen' : 'goal')),
        text: e.type === 'red' ? `${e.player} sent off`
          : e.type === 'pen' ? `${e.player} penalty awarded`
            : `${e.player}${e.type === 'penscore' ? ' (pen)' : e.type === 'og' ? ' (own goal)' : ''}`
      }))
      .slice(-8);
    if (!moments.length) {
      const card = events.find(e => e.type === 'yellow');
      if (card) moments.push({ minute: card.minute, side: card.side, kind: 'yellow', text: `${card.player} booked` });
    }

    const numbers = [
      ['Attempts', st[0].shots, st[1].shots],
      ['On target', st[0].onTarget, st[1].onTarget],
      ['Expected goals', st[0].xg != null ? st[0].xg.toFixed(2) : null, st[1].xg != null ? st[1].xg.toFixed(2) : null],
      ['Possession', st[0].possession != null ? `${st[0].possession}%` : null, st[1].possession != null ? `${st[1].possession}%` : null],
      ['Corners', st[0].corners, st[1].corners],
      ['Fouls', st[0].fouls, st[1].fouls],
      ['Offsides', st[0].offsides, st[1].offsides],
      ['Saves', st[0].saves, st[1].saves],
      ['Pass accuracy', st[0].passes ? `${Math.round((100 * st[0].passWon) / st[0].passes)}%` : null, st[1].passes ? `${Math.round((100 * st[1].passWon) / st[1].passes)}%` : null]
    ].filter(([, a, b]) => a != null && b != null && a !== '' && b !== '');

    return {
      v: 1,
      competition: f.cup || f.competition || (f.friendly ? 'Friendly' : 'League'),
      venue,
      line: `${names[0]} ${score[0]} · ${score[1]} ${names[1]}`,
      deck,
      paragraphs: drafts
        .map((d, i) => ({ ...d, i }))
        .sort((a, b) => b.weight - a.weight || a.i - b.i)
        .slice(0, 7)
        .sort((a, b) => a.i - b.i)
        .map(d => d.text),
      moments,
      numbers,
      ratings: board.slice(0, 6).map(r => ({ ...r, club: names[r.side] || '' })),
      star: star ? { name: star.name, rating: star.rating, goals: star.goals, assists: star.assists, side: star.side } : null,
      quote,
      half: beforeBreak || afterBreak ? [beforeBreak, afterBreak] : null,
      leadChanges,
      winner: winners == null ? null : names[winners]
    };
  }

  const api = { write, hash };
  g.TLMatchStory = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
