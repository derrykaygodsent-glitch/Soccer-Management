/* One read model for the season. The Continue loop, the board, the finance screen and
   the acceptance tests all ask the same questions, so they all read this: where we are
   in the table, how the money moved, which contracts are running out, what the board
   thinks and when the next match is. It reads; it never advances anything. */
(function (g) {
  'use strict';
  const W = () => g.TLManagerLife || require('./manager-life');
  const Y = () => g.TLTurnover || require('./season-turnover');
  const L = () => g.TLLeagueMatchday || require('./league-matchday');
  const Books = () => g.TLBooks || require('./club-books');
  const Confidence = () => g.TLConfidence || require('./club-confidence');
  const Contracts = () => g.TLContracts || require('./player-contracts');
  const St = () => g.TLStatement || require('./club-statement');

  const seats = s => {
    const list = W().nations || {};
    return Object.keys(list).find(k => list[k].includes(s.club?.name)) || null;
  };
  function ledger(s) {
    const out = {
      day: s.day, season: null, club: s.club?.name || null, nation: null,
      table: { rank: null, of: 0, played: 0, won: 0, drawn: 0, lost: 0, gd: 0, points: 0 },
      form: { text: '—', points: 0, played: 0 },
      money: { fund: Math.round(s.fund || 0), moneyIn: 0, moneyOut: 0, net: 0, lines: {} },
      contracts: { total: 0, bill: 0, expiring: [] },
      wages: { budget: 0, committed: 0, over: 0, pct: 0, actual: 0, status: 'Within budget', tone: 'ok' },
      statement: { opening: 0, closing: Math.round(s.fund || 0), movement: 0, other: 0, balanced: true },
      board: { trust: 50, supporters: 50, dressing: 50, status: 'Stable' },
      next: null, fixture: null, vacancies: 0, lastSeason: s.media?.lastSeason || null, shell: !s.club,
    };
    if (!s.club) return out;
    const nation = seats(s);
    out.nation = nation;
    try { out.season = Y().season(s.day); } catch { out.season = null; }
    let rows = [];
    try { rows = W().table(nation, s.day) || []; } catch { rows = []; }
    const mine = rows.findIndex(r => r.name === s.club.name);
    if (mine >= 0) {
      const r = rows[mine];
      out.table = { rank: mine + 1, of: rows.length, played: r.p || 0, won: r.w || 0, drawn: r.d || 0, lost: r.l || 0, gd: r.gd || 0, points: r.pts || 0 };
    }
    out.form = Confidence().formPoints(s);
    const totals = Books().totals(s, out.season ?? undefined);
    out.money = { fund: Math.round(s.fund || 0), moneyIn: totals.moneyIn, moneyOut: totals.moneyOut, net: totals.net, lines: totals.lines };
    const deals = Object.entries(s.contracts || {});
    out.contracts.total = deals.length;
    out.contracts.bill = deals.reduce((n, [, c]) => n + (c.wage || 0), 0);
    out.contracts.expiring = deals
      .filter(([, c]) => c.end - s.day <= 90)
      .map(([id, c]) => ({ id, name: c.name, wage: c.wage, end: c.end, days: c.end - s.day }))
      .sort((a, b) => a.days - b.days);
    /* The board's wage budget and the season's account, read from the same books. */
    try {
      const w = St().wageBudget(s);
      out.wages = { budget: w.budget, committed: w.committed, over: w.over, pct: w.pct, actual: w.actual, annual: w.annual, weeks: w.weeks, status: w.status, tone: w.tone };
      const a = St().account(s);
      out.statement = { opening: a.opening, closing: a.closing, movement: a.movement, other: a.other, balanced: a.balanced, year: a.year, recorded: a.openingRecorded };
    } catch { /* a career stub without books still reads the table and the contracts */ }
    const status = Confidence().status(s);
    out.board = { trust: s.media?.boardTrust ?? 50, supporters: s.media?.supporterTrust ?? 50, dressing: s.media?.dressingRoom ?? 50, status: status.label, tone: status.tone };
    try {
      const f = L().fixture(s);
      if (f) out.next = { day: f.day, team: f.team, host: f.host, home: !!f.own, key: f.key };
    } catch { out.next = null; }
    out.vacancies = Array.isArray(s.vacancies) ? s.vacancies.length : 0;
    return out;
  }
  /* The season letter: what happened, in money and in the table. */
  function summary(s) {
    const l = ledger(s);
    const money = n => W().money(n);
    const lines = [
      `${l.club} sit ${l.table.rank || '—'} of ${l.table.of || '—'} on ${l.table.points} points after ${l.table.played} matches (${l.form.text}).`,
      `Money: ${money(l.money.fund)} in the account, ${money(l.money.moneyIn)} in (gate ${money(l.money.lines.gate || 0)}, prize ${money(l.money.lines.prize || 0)}) and ${money(l.money.moneyOut)} out (wages ${money(l.money.lines.wages || 0)}, upkeep ${money(l.money.lines.upkeep || 0)}).`,
      `${l.contracts.total} contracts, ${money(l.contracts.bill)} a week. ${l.contracts.expiring.length} in the final 90 days.`,
      l.wages.budget > 0 ? `Wages: ${money(l.wages.committed)} a week against the board's ${money(l.wages.budget)} budget — ${l.wages.status.toLowerCase()}${l.wages.over > 0 ? `, ${money(l.wages.over)} a week over` : ''}.` : '',
      `Board ${l.board.trust} (${l.board.status}), supporters ${l.board.supporters}, dressing room ${l.board.dressing}.`,
    ];
    if (l.lastSeason) lines.push(`Last season: finished ${l.lastSeason.rank} of ${l.lastSeason.of} (${l.lastSeason.year - 1}/${String(l.lastSeason.year).slice(-2)}), prize money ${money(l.lastSeason.prize)}.`);
    if (l.next) lines.push(`Next: ${l.next.home ? 'home to' : 'away at'} ${l.next.team} on day ${l.next.day}.`);
    return lines.filter(Boolean);
  }
  const api = { ledger, summary, seats };
  g.TLSeasonLedger = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
