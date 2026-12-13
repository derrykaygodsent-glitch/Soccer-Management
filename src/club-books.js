/* The club's books. Every payment the simulation makes is posted here, by season,
   so the finance screens and the season ledger read real money and not a graph of
   guesses. Nothing is computed twice: the paying module posts, everyone else reads. */
(function (g) {
  'use strict';
  const Y = () => g.TLTurnover || require('./season-turnover');
  const OUT = new Set(['wages', 'upkeep', 'fees', 'bills', 'travel', 'agents']);
  const IN = new Set(['gate', 'prize', 'sponsor', 'sales', 'grants', 'matchday']);
  const LABEL = {
    gate: 'Matchday gate receipts', prize: 'Prize money', sponsor: 'Sponsorship', sales: 'Player sales',
    grants: 'Grants', matchday: 'Matchday income', wages: 'Wages paid', upkeep: 'Ground upkeep',
    fees: 'Transfer fees', bills: 'Club bills', travel: 'Travel', agents: 'Agent fees',
  };
  const blank = () => ({ gate: 0, prize: 0, sponsor: 0, sales: 0, grants: 0, matchday: 0, wages: 0, upkeep: 0, fees: 0, bills: 0, travel: 0, agents: 0 });
  function seasonOf(s) { try { return Y().season(s.day); } catch { return 0; } }
  function book(s, year = seasonOf(s)) { const all = (s.books ||= {}); return (all[year] ||= blank()); }
  function post(s, kind, amount, year) {
    const value = Math.round(Number(amount) || 0);
    if (!s || !kind || !value) return 0;
    const b = book(s, year || seasonOf(s));
    b[kind] = (b[kind] || 0) + value;
    /* The same money is written to the club's journal with its own label, so the
       finance screens show gate receipts and wages instead of one anonymous line. */
    const sign = IN.has(kind) ? value : -value;
    const label = LABEL[kind] || kind;
    const journal = (s.lumaJournal ||= []);
    /* One line a day per kind, not one line per player on the wage bill. */
    const same = journal.find(r => r.day === s.day && r.label === label && r.booked);
    if (same) same.club += sign;
    else journal.unshift({ day: s.day, label, personal: 0, club: sign, booked: true });
    journal.length = Math.min(journal.length, 90);
    s.bookFlow = (s.bookFlow || 0) + sign;
    return value;
  }
  const income = (s, kind, amount, year) => post(s, kind, Math.abs(amount), year);
  const spend = (s, kind, amount, year) => post(s, kind, Math.abs(amount), year);
  function totals(s, year = seasonOf(s)) {
    const b = book(s, year);
    let moneyIn = 0, moneyOut = 0;
    for (const k of Object.keys(b)) {
      if (IN.has(k)) moneyIn += b[k];
      else if (OUT.has(k)) moneyOut += b[k];
    }
    return { season: year, moneyIn, moneyOut, net: moneyIn - moneyOut, lines: { ...b } };
  }
  /* Only the current and previous season are kept: old books are history, and the
     save must not grow without limit. */
  function prune(s, keep = 3) {
    const years = Object.keys(s.books || {}).map(Number).sort((a, b) => b - a);
    for (const y of years.slice(keep)) delete s.books[y];
    return s;
  }
  const api = { post, income, spend, book, totals, prune, seasonOf, IN, OUT };
  g.TLBooks = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
