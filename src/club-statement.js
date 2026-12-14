/* The club statement. A manager should be able to read the club's account the way
   they read their own bank statement: the balance it opened the season with, what
   came in, what went out, how the club is financed, and the balance it closes with.
   Every figure is read from `club-books`; nothing here moves money. */
(function (g) {
  'use strict';
  const Books = () => g.TLBooks || require('./club-books');
  const Y = () => g.TLTurnover || require('./season-turnover');
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cash = (n) => {
    const v = Math.round(Number(n) || 0);
    try { if (g.TLManagerLife && g.TLManagerLife.money) return g.TLManagerLife.money(v); } catch { /* fall through */ }
    const body = new Intl.NumberFormat('en-GB').format(Math.abs(v));
    return (v < 0 ? '−' : '') + 'L' + body;
  };
  const ceiling = (n) => Math.round(Math.max(0, Number(n) || 0) / 50) * 50;

  /* ---------- the payroll ---------- */
  function weeklyPayroll(s) {
    const players = Object.values(s.contracts || {}).reduce((n, c) => n + (Number(c.wage) || 0), 0);
    const staff = Object.values(s.club?.staffOffice?.members || {}).reduce((n, m) => n + (Number(m.wage) || 0), 0);
    return { players, staff, week: players + staff };
  }

  /* The board sets a weekly wage budget the day it hands you the squad: the wage bill
     it gave you plus a margin for one or two signings. It reviews the budget when the
     season turns over, and it never quietly raises it mid-season. */
  /* A club that has a squad gets the wage bill it handed you plus a margin. A founder
     starts with nobody on the payroll, so the board sets the ceiling it can sustain for
     a year out of what the founder has raised. */
  function initialWeekly(s) {
    const bill = weeklyPayroll(s).week;
    if (bill > 0) return ceiling(bill * 1.15);
    return ceiling(Math.max(250, (Number(s.fund) || 0) / 52));
  }
  function ensure(s) {
    if (!s.club) return null;
    const year = Books().seasonOf(s);
    const held = s.club.wageBudget;
    const bill = weeklyPayroll(s).week;
    if (!held || !Number.isFinite(Number(held.weekly)) || Number(held.weekly) <= 0) {
      /* The day the board hands over the keys is the day its account opens. */
      Books().snapshot(s, year, s.fund);
      s.club.wageBudget = { weekly: initialWeekly(s), year, day: s.day, review: s.day, basis: 'appointment' };
    } else if (held.year !== year) {
      s.club.wageBudget = { weekly: ceiling(Math.max(Number(held.weekly), bill) * 1.05), year, day: s.day, review: s.day, basis: 'season', previous: Math.round(Number(held.weekly)) };
    }
    return s.club.wageBudget;
  }

  /* Read-only: what the board allowed, what the squad costs, what the account has
     actually paid, and how far apart they are. */
  function wageBudget(s) {
    const pay = weeklyPayroll(s);
    const held = s.club?.wageBudget || null;
    const budget = held && Number(held.weekly) > 0 ? Math.round(Number(held.weekly)) : initialWeekly(s);
    const committed = Math.round(pay.week);
    const over = committed - budget;
    const pct = budget ? Math.round(over / budget * 100) : 0;
    const totals = Books().totals(s);
    const start = (() => { try { return Y().dayOf(Books().seasonOf(s), 6, 1); } catch { return 0; } })();
    const weeks = Math.max(1, Math.ceil(((Number(s.day) || 0) - start + 1) / 7));
    const actual = Math.round((totals.lines.wages || 0) / weeks);
    const tone = over > budget * 0.25 ? 'bad' : over > 0 ? 'warn' : 'ok';
    const used = budget ? Math.round(committed / budget * 100) : 0;
    const status = over > 0 ? (tone === 'bad' ? 'Well over budget' : 'Over budget') : 'Within budget';
    return {
      budget, committed, players: Math.round(pay.players), staff: Math.round(pay.staff),
      over, pct, used, actual, weeks, tone, status,
      annual: over * 52,
      set: !!held, basis: held?.basis || 'appointment', since: held?.day ?? null,
    };
  }

  /* The board's own reading of the overrun, in the board's voice. */
  function boardView(s, wage = wageBudget(s)) {
    const trust = Math.round(Number(s.media?.boardTrust ?? 50));
    if (wage.over > 0) {
      const size = wage.pct >= 25 ? 'and the board calls it a problem' : wage.pct >= 10 ? 'and the board has noticed' : 'and the board has asked for it to be brought back in line';
      return `The wage bill is ${cash(wage.over)} a week over the ${cash(wage.budget)} budget ${size}: ${cash(wage.annual)} a year. Board confidence is ${trust}.`;
    }
    if (wage.over === 0) return `The wage bill is exactly the ${cash(wage.budget)} a week the board set, with nothing spare. Board confidence is ${trust}.`;
    return `The wage bill leaves ${cash(-wage.over)} a week inside the ${cash(wage.budget)} budget the board set. Board confidence is ${trust}.`;
  }

  /* ---------- the account ---------- */
  function side(s, year, names) {
    const totals = Books().totals(s, year);
    return names
      .filter(k => (totals.lines[k] || 0) > 0)
      .map(k => ({ key: k, label: Books().LABEL[k], amount: Math.round(totals.lines[k]) }));
  }
  const kinds = (s, wanted) => Object.keys(Books().KINDS).filter(k => Books().sideOf(k) === wanted);
  function sum(rows) { return rows.reduce((n, r) => n + r.amount, 0); }

  function account(s, year) {
    const y = year == null ? Books().seasonOf(s) : year;
    const totals = Books().totals(s, y);
    const closing = Math.round(Number(s.fund) || 0);
    const recorded = Books().opening(s, y);
    const income = side(s, y, kinds(s, 'income'));
    const costs = side(s, y, kinds(s, 'cost'));
    const financed = side(s, y, kinds(s, 'finance-in'));
    const returned = side(s, y, kinds(s, 'finance-out'));
    const movement = totals.moneyIn - totals.moneyOut + totals.financingIn - totals.financingOut;
    /* A save that predates the opening snapshot still gets a true account: the balance
       it opened with is carried back from everything the books hold. */
    const known = recorded != null;
    const opening = known ? recorded : closing - movement;
    const other = closing - opening - movement;
    const financing = financingPosition(s, closing);
    return {
      year: y, club: s.club?.name || null,
      opening, closing, openingRecorded: known,
      income, costs, financed, returned,
      totals: { in: totals.moneyIn, out: totals.moneyOut, net: totals.net },
      financingTotals: { in: totals.financingIn, out: totals.financingOut, net: totals.financingNet },
      movement, other, changed: closing - opening,
      balanced: opening + movement + other === closing,
      financing,
      wage: wageBudget(s),
      rows: income.length + costs.length + financed.length + returned.length + (other ? 1 : 0),
    };
  }

  /* How the club is funded: capital put in, directors' loans outstanding, dividends
     paid out, and the balance the club itself holds. */
  function financingPosition(s, closing = Math.round(Number(s.fund) || 0)) {
    const books = s.books || {};
    let capital = 0, dividends = 0, borrowed = 0, repaid = 0;
    for (const y of Object.keys(books)) {
      capital += Number(books[y]?.capital) || 0;
      dividends += Number(books[y]?.dividend) || 0;
      borrowed += Number(books[y]?.loan) || 0;
      repaid += Number(books[y]?.repay) || 0;
    }
    const loans = (s.club?.governance?.loans || []).map(l => ({
      name: l.name, amount: Math.round(Number(l.amount) || 0),
      outstanding: Math.round((Number(l.amount) || 0) - (Number(l.repaid) || 0)),
      day: l.day,
    })).filter(l => l.outstanding > 0);
    const outstanding = loans.reduce((n, l) => n + l.outstanding, 0);
    return {
      capital: Math.round(capital), dividends: Math.round(dividends),
      borrowed: Math.round(borrowed), repaid: Math.round(repaid),
      loans, outstanding, retained: closing - outstanding,
      owner: !!s.club?.owner,
    };
  }

  /* ---------- the board's letter ---------- */
  /* Once every 28 days while the club is over its wage budget, and once a season when
     the budget is reviewed, the board puts its view in writing. */
  function morning(s) {
    if (!s.club || s.legacy?.exit) return s;
    const held = ensure(s);
    if (!held) return s;
    const wage = wageBudget(s);
    if (wage.over > 0 && wage.over >= Math.max(100, wage.budget * 0.05) && (Number(s.day) || 0) >= (Number(held.notice) || 0)) {
      held.notice = (Number(s.day) || 0) + 28;
      s.mail.unshift({
        day: s.day, from: 'Club directors', subject: 'The wage budget',
        text: `The payroll is ${cash(wage.over)} a week over the ${cash(wage.budget)} wage budget the board set, ${cash(wage.annual)} a year. ${wage.pct >= 25 ? 'That is a quarter more than we agreed and it cannot stand.' : 'Bring it back in line, or bring us a plan we can vote for.'} The season's account has paid ${cash(wage.actual)} a week in wages so far.`,
      });
    }
    return s;
  }

  /* ---------- the screen ---------- */
  const head = (title, note) => `<header class="fnh-card-head"><h3>${esc(title)}</h3><small>${esc(note)}</small></header>`;
  function renderStatement(s) {
    if (!s.club) return '';
    const a = account(s);
    const line = (label, amount, tone) => `<tr class="fns-line"><th scope="row">${esc(label)}</th><td${tone ? ` data-tone="${tone}"` : ''}>${cash(amount)}</td></tr>`;
    const band = (label) => `<tr class="fns-band"><th scope="row" colspan="2">${esc(label)}</th></tr>`;
    const sub = (label, amount) => `<tr class="fns-sub"><th scope="row">${esc(label)}</th><td>${cash(amount)}</td></tr>`;
    const body = [
      `<tr class="fns-open"><th scope="row">Balance at the start of the season${a.openingRecorded ? '' : ' (carried back)'}</th><td>${cash(a.opening)}</td></tr>`,
      a.income.length ? band('Money in') : '',
      ...a.income.map(r => line(r.label, r.amount, 'good')),
      a.income.length ? sub('Total in', a.totals.in) : '',
      a.costs.length ? band('Money out') : '',
      ...a.costs.map(r => line(r.label, r.amount, 'bad')),
      a.costs.length ? sub('Total out', a.totals.out) : '',
      (a.financed.length || a.returned.length || a.other) ? band('Financed by and paid out') : '',
      ...a.financed.map(r => line(r.label, r.amount, 'good')),
      ...a.returned.map(r => line(r.label, r.amount, 'bad')),
      a.other ? line('Other movements in the account', a.other, a.other >= 0 ? 'good' : 'bad') : '',
      `<tr class="fns-close"><th scope="row">Balance now</th><td>${cash(a.closing)}</td></tr>`,
    ].filter(Boolean).join('');
    const f = a.financing;
    return `<article class="fnh-card fns-statement">
      ${head('The club statement', `Season ${a.year} · ${a.club}`)}
      <table class="fnh-table fns-table">
        <caption class="fns-caption">${esc(a.club)} · account for the ${a.year} season, opening balance to balance now</caption>
        <tbody>${body}</tbody>
      </table>
      <ul class="fns-read">
        <li data-tone="${a.changed >= 0 ? 'good' : 'bad'}"><span>The account moved</span><b>${a.changed >= 0 ? '+' : ''}${cash(a.changed)}</b></li>
        <li><span>Football earned</span><b>${cash(a.totals.in)}</b></li>
        <li><span>Football cost</span><b>${cash(a.totals.out)}</b></li>
        <li><span>Put in by owners and directors</span><b>${cash(a.financingTotals.in)}</b></li>
      </ul>
      <dl class="fnh-facts">
        <div><dt>Capital put into the club</dt><dd>${cash(f.capital)}</dd></div>
        <div><dt>Directors’ loans outstanding</dt><dd>${cash(f.outstanding)}</dd></div>
        <div><dt>Dividends paid to shareholders</dt><dd>${cash(f.dividends)}</dd></div>
        <div><dt>The club’s own balance</dt><dd>${cash(f.retained)}</dd></div>
      </dl>
      <p class="fnh-note">${a.balanced
        ? (a.other ? `The account balances. The last line carries the payments the books do not give a line of their own: filing fees, refunds, scouting costs and one-off settlements.` : 'The account balances exactly: the opening balance, everything that moved and the balance now are the same three figures the treasury holds.')
        : 'The account does not balance against the treasury. Treat the balance now as the figure the club actually holds.'}</p>
      ${f.loans.length ? `<p class="fnh-note">Owed to directors: ${f.loans.map(l => `${esc(l.name)} ${cash(l.outstanding)}`).join(' · ')}. These loans are interest-free and are repaid from club funds in the boardroom.</p>` : ''}
      ${f.owner ? `<p class="fnh-note">You founded this club, so its capital is your own money and that of the directors you brought in. Neither figure is spendable from your wallet.</p>` : ''}
    </article>`;
  }

  function renderWage(s) {
    if (!s.club) return '';
    const w = wageBudget(s);
    const bar = Math.min(100, w.budget ? Math.round(w.committed / w.budget * 100) : 0);
    return `<article class="fnh-card fnw-wage">
      ${head('Wage budget', `${w.set ? `set by the board on day ${w.since} · ${w.basis === 'season' ? 'season review' : 'appointment'}` : 'the board’s standing figure'}`)}
      <div class="fnw-top">
        <div><b>${cash(w.committed)}</b><small>a week committed</small></div>
        <div><b>${cash(w.budget)}</b><small>a week allowed</small></div>
      </div>
      <div class="fnw-bar" data-tone="${w.tone}" role="img" aria-label="${w.used}% of the wage budget committed"><i style="width:${Math.max(3, Math.min(100, bar))}%"></i></div>
      <p class="fnw-verdict" data-tone="${w.tone}"><b>${esc(w.status)}</b> ${w.over > 0 ? `${cash(w.over)} a week over · ${w.pct}%` : w.over === 0 ? 'exactly at the ceiling' : `${cash(-w.over)} a week spare`}</p>
      <dl class="fnh-facts">
        <div><dt>Player wages</dt><dd>${cash(w.players)} a week</dd></div>
        <div><dt>Staff wages</dt><dd>${cash(w.staff)} a week</dd></div>
        <div><dt>Paid from the account</dt><dd>${cash(w.actual)} a week</dd></div>
        <div><dt>Over a year</dt><dd>${w.over > 0 ? cash(w.annual) : cash(0)}</dd></div>
      </dl>
      <p class="fnw-board" data-tone="${w.tone}">${esc(boardView(s, w))}</p>
      <p class="fnh-note">Committed is what the contracts and staff appointments cost each week. Paid is what the account has actually paid across ${w.weeks} ${w.weeks === 1 ? 'week' : 'weeks'} of this season, so arrears and catch-up payments can pull the two apart.</p>
    </article>`;
  }

  const api = { account, wageBudget, weeklyPayroll, boardView, financingPosition, ensure, initialWeekly, morning, renderStatement, renderWage };
  g.TLStatement = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
