/* The copy desk: turns a message plus the live football world into the extra
   reporting an article needs. Every figure here is read from the save — the
   table, the fixture list, contracts, the squad. Nothing is invented and no
   message is created: this only adds context to a post that already exists. */
(function (g) {
  'use strict';

  const W = () => g.TLManagerLife || {};
  const money = v => (W().money ? W().money(Number(v) || 0) : String(v ?? ''));
  const date = d => (W().date ? W().date(d) : String(d));

  const clubOf = s => s?.club?.name || '';
  const ordinal = n => {
    const v = Number(n) || 0, tail = v % 100;
    if (tail >= 11 && tail <= 13) return v + 'th';
    return v + ({ 1: 'st', 2: 'nd', 3: 'rd' }[v % 10] || 'th');
  };
  const list = (items, join = ', ') => items.filter(Boolean).join(join);

  function nationOf(s) {
    try {
      const club = clubOf(s), known = W().nations || {};
      const found = Object.keys(known).find(k => (known[k] || []).includes(club));
      return found || s?.profile?.nation || '';
    } catch { return s?.profile?.nation || ''; }
  }

  function tableOf(s, nation) {
    try {
      const rows = W().table?.(nation || nationOf(s), s.day) || [];
      return rows.length ? rows : null;
    } catch { return null; }
  }

  const rowOf = (rows, name) => (rows || []).find(r => r?.name === name) || null;
  const formOf = r => (Array.isArray(r?.form) ? r.form : []).slice(-5);

  function fixturesOf(s, nation) {
    try {
      const F = g.TLFASeason; if (!F) return [];
      const year = g.TLTurnover ? g.TLTurnover.season(s.day) : 0;
      return [year, year + 1].flatMap(y => {
        try { return F.fixtures(s, nation || nationOf(s), y) || []; } catch { return []; }
      });
    } catch { return []; }
  }

  function fixtureOf(s, key) {
    if (!key) return null;
    return fixturesOf(s).find(f => f.key === key) || null;
  }

  /* The next match either club plays, so an article can point forward. */
  function nextFor(s, name) {
    if (!name) return null;
    const fixtures = fixturesOf(s);
    /* Only the current season counts: next August is not "what comes next". */
    const f = fixtures.filter(x => (x.team === name || x.host === name) && x.day >= s.day && x.day <= s.day + 120 && !x.result)
      .sort((a, b) => a.day - b.day)[0];
    if (!f) return null;
    const home = f.team === name;
    return { day: f.day, opponent: home ? f.host : f.team, home, competition: competitionName(s, f) };
  }

  function competitionName(s, f) {
    try {
      const F = g.TLFASeason, year = g.TLTurnover ? g.TLTurnover.season(f.day) : 0;
      return (F && F.leagueName && F.leagueName(s, nationOf(s), year)) || 'District league';
    } catch { return 'District league'; }
  }

  /* A club's season line, written the way a results desk would write it. */
  function seasonLine(r) {
    if (!r) return '';
    if (!r.p) return `${r.name} have not played a league match yet.`;
    return `${r.name} have ${r.pts} point${r.pts === 1 ? '' : 's'} from ${r.p} match${r.p === 1 ? '' : 'es'} — ${r.w} won, ${r.d} drawn, ${r.l} lost, ${r.gs} scored and ${r.gc} conceded.`;
  }

  function formLine(r) {
    const form = formOf(r);
    if (!form.length) return '';
    const words = { W: 'won', D: 'drawn', L: 'lost' };
    return `${r.name}’s last ${form.length}: ${form.map(x => words[x] || x).join(', ')}.`;
  }

  /* ---------- the weekly table brief ---------------------------------------- */

  function tableStory(s, rows, own) {
    const sections = [], ps = [];
    const lead = rows[0], second = rows[1], third = rows[2];
    if (lead) ps.push(`${seasonLine(lead)} ${lead.gd > 0 ? `Their goal difference is +${lead.gd}.` : lead.gd < 0 ? `Their goal difference is ${lead.gd}.` : 'Their goal difference is level.'}`);
    if (second) {
      const gap = lead.pts - second.pts;
      ps.push(`${second.name} are second on ${second.pts} point${second.pts === 1 ? '' : 's'}${gap ? `, ${gap} behind the leaders` : ', level on points with the leaders'}.`);
    }
    if (third) ps.push(`${third.name} sit third${third.pts === second?.pts ? ', level with second' : ''} after ${third.p} match${third.p === 1 ? '' : 'es'}.`);
    if (ps.length) sections.push({ h: 'Where the table stands', ps });
    if (second && formOf(second).length) sections.push({ h: 'Form guide', ps: [formLine(lead), formLine(second)].filter(Boolean) });
    if (own && !ps.some(p => p.startsWith(own.name))) {
      sections.push({ h: 'Your club', ps: [`${seasonLine(own)} ${own.rank ? `${own.name} are ${ordinal(own.rank)} of ${rows.length}.` : ''}`.trim()] });
    }
    const next = nextFor(s, lead?.name);
    if (next) sections.push({ h: 'What comes next', ps: [`${lead.name} ${next.home ? 'host' : 'travel to'} ${next.opponent} on ${date(next.day)} in the ${next.competition}.`] });
    return sections;
  }

  /* ---------- appointments and the dugout ----------------------------------- */

  function dugoutStory(s, m, rows) {
    const sections = [];
    const club = clubInText(s, m.text);
    const row = rowOf(rows, club);
    const vacant = /parted company|sacked|dismissed|stepped down|accepting applications/i.test(m.text || '');
    if (row) {
      sections.push({
        h: vacant ? 'The job on offer' : 'The club they inherit',
        ps: [`${seasonLine(row)} ${row.rank ? `That leaves them ${ordinal(row.rank)} in the table.` : ''}`.trim()]
      });
    }
    const next = nextFor(s, club);
    if (next) sections.push({ h: vacant ? 'Next fixture' : 'First fixture', ps: [`${club} ${next.home ? 'host' : 'go to'} ${next.opponent} on ${date(next.day)} in the ${next.competition}.`] });
    return sections;
  }

  /* A run of departures is a squad story, not a list of names. */
  function departureStory(s, m) {
    const pool = W().pool || [];
    const gone = (m.players || []).map(x => pool.find(p => p.id === x.id) || pool.find(p => p.name === x.name) || x);
    const squad = (s.roster || []).map(id => pool.find(p => p.id === id)).filter(Boolean);
    const ps = [];
    if (squad.length) ps.push(`The squad now numbers ${squad.length} players.`);
    for (const pos of [...new Set(gone.map(p => p.pos).filter(Boolean))]) {
      const cover = squad.filter(p => p.pos === pos).length;
      ps.push(cover
        ? `${cover} player${cover === 1 ? '' : 's'} can play ${pos} in what is left of the squad.`
        : `Nobody left in the squad plays ${pos}.`);
    }
    return ps;
  }

  /* What a run of expiries would cost, or save. */
  function expiryStory(s, m) {
    const total = (m.players || []).reduce((n, p) => n + (Number(p.wage) || 0), 0);
    return total ? [`${money(total)} a week comes off the wage bill if none of these deals are renewed.`] : [];
  }

  /* ---------- matchday ------------------------------------------------------ */

  function fixtureFacts(s, f, rows) {
    const a = rowOf(rows, f.team), b = rowOf(rows, f.host);
    const ps = [];
    if (a && b) {
      ps.push(`${a.name} are ${ordinal(a.rank)} on ${a.pts} point${a.pts === 1 ? '' : 's'}; ${b.name} are ${ordinal(b.rank)} on ${b.pts}.`);
      const gap = Math.abs(a.pts - b.pts);
      ps.push(gap ? `${gap} point${gap === 1 ? '' : 's'} separate them before kick-off.` : 'Nothing separates them on points, so the winner takes the argument.');
      const fa = formOf(a), fb = formOf(b);
      if (fa.length || fb.length) {
        const words = { W: 'W', D: 'D', L: 'L' };
        ps.push(`${a.name}: ${fa.map(x => words[x] || x).join(' ') || 'no games'}. ${b.name}: ${fb.map(x => words[x] || x).join(' ') || 'no games'}.`);
      }
    }
    return ps;
  }

  function previewStory(s, m, rows) {
    const f = fixtureOf(s, m.preview);
    if (!f) return [];
    const sections = [];
    const context = fixtureFacts(s, f, rows);
    if (context.length) sections.push({ h: 'The picture before kick-off', ps: context });
    const own = rowOf(rows, clubOf(s));
    if (own && formOf(own).length) {
      const words = { W: 'won', D: 'drawn', L: 'lost' };
      sections.push({ h: 'Your form', ps: [`${own.name} have ${formOf(own).map(x => words[x] || x).join(', ')} in their last ${formOf(own).length} league matches, and are ${ordinal(own.rank)} on ${own.pts} points.`] });
    }
    return sections;
  }

  /* The result's effect on the table, plus the scoresheet when the save kept it. */
  function reportStory(s, m, rows) {
    const sections = [], ps = [];
    const score = m.report?.score;
    if (score) {
      const home = rowOf(rows, score.home), away = rowOf(rows, score.away);
      if (home && away) ps.push(`The result leaves ${home.name} ${ordinal(home.rank)} on ${home.pts} points and ${away.name} ${ordinal(away.rank)} on ${away.pts}.`);
    }
    if (ps.length) sections.push({ h: 'What it does to the table', ps });
    const sheet = scoresheet(s, m);
    if (sheet.length) sections.push({ h: 'On the scoresheet', ps: [sheet.join('; ') + '.'] });
    return sections;
  }

  /* A recorded result only carries its scorers when this career entered it. */
  function scoresheet(s, m) {
    const line = m.report?.score?.line;
    if (!line) return [];
    const match = Object.entries(s.leagueScores || {}).find(([, v]) => (v?.score || []).join('-') === line);
    if (!match) return [];
    return (match[1].stats || []).filter(row => Number(row[4]) > 0)
      .map(row => `${row[1]}${Number(row[4]) > 1 ? ` (${row[4]})` : ''}`);
  }

  /* ---------- transfers, contracts and scouting ----------------------------- */

  function squadDepth(s, player) {
    const pool = W().pool || [];
    const squad = (s.roster || []).map(id => pool.find(p => p.id === id)).filter(Boolean);
    const same = squad.filter(p => p.pos === player?.pos);
    return { squad, same };
  }

  function moneyStory(s, m, player, kind) {
    const ps = [];
    const club = clubOf(s);
    if (!club || !player) return ps;
    if (m.players?.length > 1) {
      const { same } = squadDepth(s, player);
      ps.push(`${club} list ${same.length} player${same.length === 1 ? '' : 's'} who can play ${player.pos}; ${player.name} is one of them.`);
      return ps;
    }
    const { same } = squadDepth(s, player);
    const ours = (s.roster || []).includes(player.id);
    const contract = s.contracts?.[player.id];
    ps.push(ours
      ? `${club} list ${same.length} player${same.length === 1 ? '' : 's'} who can play ${player.pos}, ${player.name} among them.`
      : `${club} list ${same.length} player${same.length === 1 ? '' : 's'} who can play ${player.pos}; a deal would make it ${same.length + 1}.`);
    if (contract && kind !== 'contract') ps.push(`${player.name} is on ${money(contract.wage)} a week until ${date(contract.end)}${Number(contract.arrears) > 0 ? `, with ${money(contract.arrears)} in unpaid wages` : ''}.`);
    else if (!ours) ps.push(`${player.name} is not on the club payroll.`);
    return ps;
  }

  /* One line under the headline, drawn from the file rather than the mail. */
  function standfirstOf(kind, s, m, player, rows) {
    if (kind === 'scouting' && player) {
      const a = abilityOf(player);
      return `${player.name}, ${player.age}, ${player.pos} at ${player.club || 'unattached'}${a != null ? `, read at ${a}/100` : ''}.`;
    }
    if (kind === 'contract' && player) {
      const c = s.contracts?.[player.id];
      return c ? `${player.name} is on ${money(c.wage)} a week until ${date(c.end)}.` : '';
    }
    if (kind === 'transfer' && m.players?.length > 1) {
      const ends = [...new Set(m.players.map(x => x.end).filter(Boolean))];
      const count = `${m.players.length === 3 ? 'Three' : m.players.length === 2 ? 'Two' : m.players.length} players`;
      if (m.topic === 'departure') return `${count} have left the club.`;
      return ends.length === 1
        ? `${count} are inside the final 90 days; every deal runs to ${date(ends[0])}.`
        : `${count} are inside the final 90 days.`;
    }
    if (kind === 'transfer' && player && !m.playerId) return `${player.name}, ${player.age}, ${player.pos} — valued at ${money(player.value)}.`;
    if (kind === 'career') {
      const club = m.offerClub || m.from, row = rowOf(rows, club);
      if (row?.rank) return `${club} are ${ordinal(row.rank)} in the ${nationOf(s)} table after ${row.p} match${row.p === 1 ? '' : 'es'}.`;
    }
    return '';
  }

  function scoutingReading(s, player) {
    if (!player) return [];
    const { same } = squadDepth(s, player);
    const attrs = Object.entries(player.attrs || {});
    if (!attrs.length) return [];
    const label = k => k.replace(/([a-z])([A-Z])/g, '$1 $2');
    const top = attrs.slice().sort((a, b) => b[1] - a[1]).slice(0, 2);
    const ps = [];
    for (const [key, value] of top) {
      const peers = same.map(p => Number(p.attrs?.[key] || 0)).filter(Boolean);
      const avg = peers.length ? peers.reduce((n, v) => n + v, 0) / peers.length : 0;
      ps.push(peers.length
        ? `${label(key)} rates ${value}/20. The squad’s ${player.pos}s average ${avg.toFixed(1)} there.`
        : `${label(key)} rates ${value}/20, the strongest part of the file.`);
    }
    const ability = abilityOf(player);
    if (ability != null) ps.push(`Current ability is read at ${ability}/100${player.age <= 21 ? `, with room to grow at ${player.age}` : `, at ${player.age}`}.`);
    return ps;
  }

  function abilityOf(player) {
    try { const v = g.TLClubProfile?.ability?.(player); return Number.isFinite(v) ? v : null; } catch { return null; }
  }

  /* A verdict is a judgement drawn from the file, never a new statistic. */
  function verdict(player) {
    if (!player) return null;
    const ability = abilityOf(player);
    const attrs = Object.values(player.attrs || {}).map(Number).filter(Number.isFinite);
    const mean = attrs.length ? attrs.reduce((n, v) => n + v, 0) / attrs.length : 0;
    if (ability == null && !mean) return null;
    const score = ability != null ? ability : Math.round(mean * 5);
    const grade = score >= 80 ? 'A' : score >= 72 ? 'B+' : score >= 64 ? 'B' : score >= 56 ? 'C+' : score >= 48 ? 'C' : 'D';
    const note = score >= 80 ? 'Sign if the club can carry the wage. First-team quality now.'
      : score >= 72 ? 'Ready for the first team. Worth the conversation.'
        : score >= 64 ? 'Good enough for the squad; a season of work would tell us more.'
          : score >= 56 ? 'A longer look. One attribute is worth building around.'
            : 'Below the level the club needs today. Keep the file open.';
    return { grade, note, score };
  }

  /* ---------- recruitment notices ------------------------------------------- */

  function careerStory(s, m, rows) {
    const club = m.offerClub || m.from;
    const sections = [], ps = [];
    const row = rowOf(rows, club);
    if (row) ps.push(`${seasonLine(row)} ${row.rank ? `${club} are ${ordinal(row.rank)} of ${rows.length}.` : ''}`.trim());
    const pool = W().pool || [];
    const squad = pool.filter(p => p.club === club).length;
    if (squad) ps.push(`${squad} players are registered at the club in this world.`);
    const application = (s.jobApplications || []).find(a => a.club === club);
    if (application) ps.push(`Your application stands at “${application.status}”, filed ${date(application.appliedDay)}.`);
    else if (s.club) ps.push(`You are in post at ${clubOf(s)}; this offer would mean leaving it.`);
    if (ps.length) sections.push({ h: 'The club behind the offer', ps });
    return sections;
  }

  /* ---------- dispatch ------------------------------------------------------ */

  function clubInText(s, text) {
    try {
      const names = Object.values(W().nations || {}).flat();
      return names.find(n => n && String(text || '').includes(n)) || '';
    } catch { return ''; }
  }

  function blocks(s, m, kind) {
    const rows = tableOf(s);
    const own = rowOf(rows, clubOf(s));
    const noted = kind === 'scouting' ? notebookPlayers(m) : [];
    const player = findPlayer(s, m) || (noted.length ? noted.slice().sort((a, b) => (abilityOf(b) || 0) - (abilityOf(a) || 0))[0] : null);
    let sections = [], club = '';
    try {
      if (kind === 'news') {
        club = /appoint|parted company|dismissed|sacked|takes charge/i.test(m.text || '') ? clubInText(s, m.text) : '';
        sections = /appoint|parted company|dismissed|sacked|takes charge/i.test(m.text || '') ? dugoutStory(s, m, rows)
          : rows?.length ? tableStory(s, rows, own) : [];
      } else if (kind === 'match') {
        sections = m.preview ? previewStory(s, m, rows) : reportStory(s, m, rows);
      } else if (kind === 'transfer' || kind === 'contract') {
        const ps = moneyStory(s, m, player, kind);
        if (ps.length) sections.push({ h: m.topic === 'expiry' || m.topic === 'departure' ? 'The contract file' : 'Where the deal leaves the squad', ps });
        const more = m.topic === 'departure' ? departureStory(s, m) : m.topic === 'expiry' ? expiryStory(s, m) : [];
        if (more.length) sections.push({ h: m.topic === 'departure' ? 'What it leaves' : 'If nobody renews', ps: more });
      } else if (kind === 'scouting') {
        const ps = scoutingReading(s, player);
        if (ps.length) sections = [{ h: 'How he compares', ps }];
      } else if (kind === 'career') {
        sections = careerStory(s, m, rows);
      }
    } catch { sections = []; }
    return { sections, player, verdict: kind === 'scouting' ? verdict(player) : null, rows, own, club, standfirst: standfirstOf(kind, s, m, player, rows) };
  }

  /* The notebook names players in prose; the pool tells us who they are. */
  function notebookPlayers(m) {
    if (m.playerId || m.personId) return [];
    const pool = W().pool || [];
    return String(m.text || '').split(';')
      .map(part => part.split('·')[0].replace(/^[^:]*:\s*/, '').trim())
      .map(name => pool.find(p => p.name === name))
      .filter(Boolean)
      .slice(0, 3);
  }

  function findPlayer(s, m) {
    const pool = W().pool || [];
    return (m.playerId || m.personId) ? pool.find(p => p.id === (m.playerId || m.personId)) || null : null;
  }

  g.TLInboxArticles = { blocks, verdict, clubInText, standfirstOf, departureStory, notebookPlayers, nationOf, tableOf, rowOf, nextFor, fixtureOf, ordinal, abilityOf, scoresheet };
})(typeof window === 'undefined' ? globalThis : window);
