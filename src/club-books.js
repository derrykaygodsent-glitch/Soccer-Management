/* The club's books. Every payment the simulation makes is posted here, by season,
   so the finance screens and the season ledger read real money and not a graph of
   guesses. Nothing is computed twice: the paying module posts, everyone else reads.

   A posting is one of four things, and the side matters to the statement:
   trading income, trading costs, money put into the club (capital, loans) and money
   taken out of it (dividends, loan repayments). Trading is what football earned and
   spent; financing is how the club is funded and what it gives back. */
(function (g) {
  'use strict';
  const Y = () => g.TLTurnover || require('./season-turnover');
  /* kind: [side, label] */
  const KINDS = {
    gate: ['income', 'Matchday gate receipts'],
    matchday: ['income', 'Matchday income'],
    prize: ['income', 'Prize money'],
    sponsor: ['income', 'Sponsorship'],
    sales: ['income', 'Player sales'],
    grants: ['income', 'Grants'],
    wages: ['cost', 'Wages paid'],
    upkeep: ['cost', 'Ground upkeep'],
    fees: ['cost', 'Transfer fees'],
    bills: ['cost', 'Club bills'],
    travel: ['cost', 'Travel'],
    agents: ['cost', 'Agent fees'],
    fines: ['cost', 'League fines'],
    ground: ['cost', 'Ground and estate'],
    capital: ['finance-in', 'Owner and shareholder capital'],
    loan: ['finance-in', 'Directors’ loans'],
    dividend: ['finance-out', 'Dividends paid'],
    repay: ['finance-out', 'Loan repayments'],
  };
  /* Old saves and older modules wrote 'sponsorship' for the sponsor line. */
  const ALIAS = { sponsorship: 'sponsor' };
  const LABEL = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v[1]]));
  const blank = () => Object.fromEntries(Object.keys(KINDS).map(k => [k, 0]));
  const kindOf = kind => ALIAS[kind] || kind;
  const sideOf = kind => (KINDS[kindOf(kind)] || [null])[0];
  const signOf = kind => {
    const side = sideOf(kind);
    if (side === 'income' || side === 'finance-in') return 1;
    if (side === 'cost' || side === 'finance-out') return -1;
    return 0;
  };
  /* compatibility sets, read by modules that only ask "is this money in or out" */
  const IN = new Set(Object.keys(KINDS).filter(k => sideOf(k) === 'income'));
  const OUT = new Set(Object.keys(KINDS).filter(k => sideOf(k) === 'cost'));
  const FIN_IN = new Set(Object.keys(KINDS).filter(k => sideOf(k) === 'finance-in'));
  const FIN_OUT = new Set(Object.keys(KINDS).filter(k => sideOf(k) === 'finance-out'));

  function seasonOf(s) { try { return Y().season(s.day); } catch { return 0; } }
  function book(s, year = seasonOf(s)) { const all = (s.books ||= {}); return (all[year] ||= blank()); }
  /* First write wins: the opening balance is the balance the account held before the
     season's first posted movement, so it never moves once it has been written down. */
  function snapshot(s, year = seasonOf(s), balance = s.fund) {
    const map = (s.bookOpening ||= {});
    if (!(year in map)) map[year] = Math.round(Number(balance) || 0);
    return map[year];
  }
  function opening(s, year = seasonOf(s)) {
    const map = s.bookOpening || {};
    return year in map && Number.isFinite(Number(map[year])) ? Math.round(Number(map[year])) : null;
  }
  function post(s, kind, amount, year) {
    const key = kindOf(kind);
    const value = Math.round(Number(amount) || 0);
    if (!s || !KINDS[key] || !value) return 0;
    const target = year || seasonOf(s);
    /* The account had this much more (or less) before the movement we are posting now. */
    snapshot(s, target, (Number(s.fund) || 0) - signOf(key) * value);
    const b = book(s, target);
    b[key] = (b[key] || 0) + value;
    /* The same money is written to the club's journal with its own label, so the
       finance screens show gate receipts and wages instead of one anonymous line. */
    const sign = signOf(key) * value;
    const label = LABEL[key];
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
    const lines = blank();
    for (const k of Object.keys(lines)) lines[k] = Number(b[k]) || 0;
    /* a save written before the sponsor line was renamed still counts */
    lines.sponsor += Number(b.sponsorship) || 0;
    let moneyIn = 0, moneyOut = 0, financingIn = 0, financingOut = 0;
    for (const k of Object.keys(lines)) {
      if (IN.has(k)) moneyIn += lines[k];
      else if (OUT.has(k)) moneyOut += lines[k];
      else if (FIN_IN.has(k)) financingIn += lines[k];
      else if (FIN_OUT.has(k)) financingOut += lines[k];
    }
    return { season: year, moneyIn, moneyOut, net: moneyIn - moneyOut, financingIn, financingOut, financingNet: financingIn - financingOut, lines };
  }
  /* Only the current and previous seasons are kept: old books are history, and the
     save must not grow without limit. */
  function prune(s, keep = 3) {
    const years = Object.keys(s.books || {}).map(Number).sort((a, b) => b - a);
    const drop = new Set(years.slice(keep));
    for (const y of drop) delete s.books[y];
    for (const y of Object.keys(s.bookOpening || {}).map(Number)) if (drop.has(y)) delete s.bookOpening[y];
    return s;
  }
  const api = { post, income, spend, book, totals, prune, seasonOf, snapshot, opening, LABEL, KINDS, sideOf, signOf, IN, OUT, FIN_IN, FIN_OUT };
  g.TLBooks = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
