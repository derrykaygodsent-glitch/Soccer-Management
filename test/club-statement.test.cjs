'use strict';
/* The club statement, the wage budget and directors' loans: three ways of reading
   the same money. The account has to balance against the treasury, the wage budget
   has to be the board's figure and not a guess, and a loan has to be a debt of the
   club. Every assertion below is about a figure a manager can see on a screen. */
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../src/manager-life');
const Books = require('../src/club-books');
const St = require('../src/club-statement');
const Board = require('../src/boardroom');
const Ledger = require('../src/season-ledger');
const H = require('../scripts/headless.cjs');

const career = (key) => {
  const s = W.activate(W.create(H.PROFILE('Ari Mensah'), key)) || W.create(H.PROFILE('Ari Mensah'), key);
  return H.appoint(s);
};

test('the club account balances against the treasury it describes', () => {
  let s = career('statement-balance');
  for (let i = 0; i < 21; i++) s = W.act(s, 'advance');
  const a = St.account(s);
  assert.equal(a.club, s.club.name, 'the statement names the club it belongs to');
  assert.equal(a.closing, Math.round(s.fund), 'the closing balance is the treasury, not a second figure');
  assert.equal(a.balanced, true);
  assert.equal(a.opening + a.movement + a.other, a.closing, 'opening plus movements is the balance now');
  assert.ok(a.openingRecorded, 'the season opened with a written-down balance');
  assert.ok(a.costs.length >= 1, 'wages have been paid and are a line of their own');
  assert.equal(a.totals.out, a.costs.reduce((n, r) => n + r.amount, 0), 'the total is the sum of its lines');
  assert.ok(a.changed < 0, 'the club has spent money it did not earn in its first weeks');
});

test('a movement is posted to its own line and never counted twice', () => {
  const s = { id: 'books', day: 5, fund: 0, club: { name: 'Kay FC' }, books: {}, bookOpening: { 2026: 0 } };
  s.fund += 500; Books.income(s, 'gate', 500);
  s.fund -= 200; Books.spend(s, 'wages', 200);
  s.fund += 1000; Books.income(s, 'capital', 1000);
  s.fund -= 100; Books.spend(s, 'dividend', 100);
  const t = Books.totals(s);
  assert.equal(t.moneyIn, 500, 'capital is not trading income');
  assert.equal(t.moneyOut, 200);
  assert.equal(t.financingIn, 1000);
  assert.equal(t.financingOut, 100);
  const a = St.account(s);
  assert.equal(a.opening, 0);
  assert.equal(a.closing, 1200);
  assert.equal(a.movement, 1200);
  assert.equal(a.other, 0, 'nothing is left over for the catch-all line');
  assert.equal(a.balanced, true);
  assert.deepEqual(a.income.map(r => r.label), ['Matchday gate receipts']);
  assert.deepEqual(a.costs.map(r => r.label), ['Wages paid']);
  assert.deepEqual(a.financed.map(r => r.label), ['Owner and shareholder capital']);
  assert.deepEqual(a.returned.map(r => r.label), ['Dividends paid']);
});

test('the opening balance is written down once and never rewritten', () => {
  const s = { day: 30, fund: 9000, club: { name: 'Kay FC' }, books: {} };
  Books.income(s, 'gate', 400);
  const opening = Books.opening(s, 2026);
  assert.equal(opening, 8600, 'the account held this before the first posted movement');
  s.fund += 4000;
  Books.income(s, 'gate', 4000);
  assert.equal(Books.opening(s, 2026), opening, 'later money does not move the opening balance');
  Books.snapshot(s, 2026, 1);
  assert.equal(Books.opening(s, 2026), opening, 'a snapshot never overwrites what has been written down');
});

test('a save written before the opening balance was kept still gets a true account', () => {
  const s = { day: 40, fund: 700, club: { name: 'Kay FC' }, books: { 2026: { gate: 900, wages: 200 } } };
  const a = St.account(s);
  assert.equal(a.openingRecorded, false);
  assert.equal(a.opening, 0, 'the balance it opened with is carried back from the postings');
  assert.equal(a.balanced, true);
  assert.equal(a.movement, 700);
});

test('an old sponsorship line is read as the sponsor line it became', () => {
  const s = { day: 3, fund: 400, club: { name: 'Kay FC' }, books: { 2026: { sponsorship: 400 } }, bookOpening: { 2026: 0 } };
  const t = Books.totals(s);
  assert.equal(t.lines.sponsor, 400);
  assert.equal(t.lines.sponsorship, undefined);
  assert.equal(t.moneyIn, 400);
});

test('the board sets a wage budget, and it is the board’s figure that the screen reads', () => {
  const s = career('wage-budget');
  const held = s.club.wageBudget;
  const bill = St.weeklyPayroll(s).week;
  assert.ok(held && held.weekly >= bill, 'the board allowed the wage bill it handed over, plus a margin');
  const wage = St.wageBudget(s);
  assert.equal(wage.budget, held.weekly);
  assert.equal(wage.committed, bill);
  assert.equal(wage.over, bill - held.weekly);
  assert.equal(wage.status, bill > held.weekly ? 'Over budget' : 'Within budget');
  assert.ok(wage.weeks >= 1);
  /* reading the screen never moves the budget or the save */
  assert.deepEqual(St.wageBudget(s), wage);
});

test('going over the wage budget is an overrun the board writes to you about', () => {
  const s = career('wage-overrun');
  const held = s.club.wageBudget;
  /* the manager signs a first-team player the board's budget never allowed for */
  const id = Object.keys(s.contracts)[0];
  s.contracts[id].wage = held.weekly * 2;
  const wage = St.wageBudget(s);
  assert.ok(wage.over > 0);
  assert.match(wage.status, /over budget/i);
  assert.equal(wage.pct, Math.round(wage.over / wage.budget * 100));
  const view = St.boardView(s, wage);
  assert.match(view, /over the /);
  assert.match(view, /a year/);
  const before = s.mail.length;
  St.morning(s);
  assert.equal(s.mail.length, before + 1, 'the board puts the overrun in writing');
  assert.equal(s.mail[0].from, 'Club directors');
  assert.match(s.mail[0].text, /wage budget/);
  St.morning(s);
  assert.equal(s.mail.length, before + 1, 'and does not write the same letter every day');
  s.day += 28;
  St.morning(s);
  assert.equal(s.mail.length, before + 2, 'the next review period brings the next letter');
});

test('the wage budget is reviewed when the season turns over', () => {
  const s = career('wage-review');
  const first = s.club.wageBudget.weekly;
  s.day = 370; /* into the following season */
  St.ensure(s);
  const second = s.club.wageBudget;
  assert.equal(second.basis, 'season');
  assert.equal(second.year, Books.seasonOf(s));
  assert.ok(second.weekly >= first, 'the review ratifies the payroll it can see, with a margin');
  assert.ok(second.weekly >= St.weeklyPayroll(s).week, 'the new budget still covers the squad');
});

test('a director can advance money to a founder’s club as a loan, and the club pays it back', () => {
  const s = {
    id: 'loans', day: 10, profile: { name: 'Kay' }, fund: 105000, cash: 50000, plans: [], mail: [],
    roster: [], contracts: {}, books: {}, bookOpening: {},
    club: { name: 'Kay FC', owner: true, governance: { members: [{ i: 1, seat: true, share: 35 }], minutes: [] } },
  };
  const b = s.club.governance;
  const cap = Board.loanCap(s, b, 1);
  assert.ok(cap >= 1000, 'the local investor can advance something against the club');
  assert.throws(() => Board.apply(s, 'directorLoan', `1:${cap + 500}`), /will not lend/);
  const before = s.fund;
  Board.apply(s, 'directorLoan', '1:5000');
  assert.equal(s.fund, before + 5000, 'the money arrives in the club account');
  assert.equal(b.loans.length, 1);
  assert.equal(b.loans[0].amount, 5000);
  assert.equal(Books.totals(s).lines.loan, 5000);
  assert.match(b.minutes[0].text, /interest-free directors’ loan/);
  assert.ok(s.mail[0].text.includes(W.money(5000)), 'the loan is stated in the club’s own money');
  const a = St.account(s);
  assert.equal(a.financing.outstanding, 5000, 'the statement shows the debt');
  assert.equal(a.financing.retained, a.closing - 5000, 'and what the club holds once the debt is counted');
  assert.equal(a.balanced, true);
  Board.apply(s, 'loanRepay', '0');
  assert.equal(s.fund, before, 'the club has paid the director back');
  assert.equal(b.loans[0].repaid, 5000);
  assert.equal(Books.totals(s).lines.repay, 5000);
  assert.equal(St.account(s).financing.outstanding, 0);
  assert.throws(() => Board.apply(s, 'loanRepay', '0'), /already been repaid/);
});

test('a loan is only for a founder, and only when the club can repay it', () => {
  const owned = {
    id: 'loan-caps', day: 10, profile: { name: 'Kay' }, fund: 60000, plans: [], mail: [], roster: [], contracts: {},
    books: {}, club: { name: 'Kay FC', owner: true, governance: { members: [{ i: 1, seat: true, share: 35 }], minutes: [] } },
  };
  /* a payroll the account could not carry for a fortnight after paying the loan back */
  owned.contracts.a = { name: 'A', wage: 40000 };
  Board.apply(owned, 'directorLoan', '1:2000');
  assert.throws(() => Board.apply(owned, 'loanRepay', '0'), /two weeks of wages/);
  const hired = {
    id: 'loan-hired', day: 10, profile: { name: 'Kay' }, fund: 3000, plans: [], mail: [], roster: [], contracts: {},
    books: {}, club: { name: 'Bibiani Gold Stars', owner: false, governance: { members: [{ i: 1, seat: true, share: 35 }], minutes: [] } },
  };
  assert.throws(() => Board.apply(hired, 'directorLoan', '1:2000'), /founder/);
  assert.equal(Board.loans(hired, hired.club.governance, String, {}), '', 'an established club shows no founder loan desk');
});

test('a founder’s statement is financed by their own capital and the directors’ loans', () => {
  const s = {
    id: 'founder', day: 20, profile: { name: 'Kay' }, cash: 80000, fund: 0, plans: [], mail: [], roster: [],
    contracts: {}, books: {}, bookOpening: { 2026: 0 },
    club: { name: 'Kay FC', owner: true, governance: { members: [{ i: 1, seat: true, share: 35 }], minutes: [] } },
  };
  /* the founder puts their own money in, then a director lends against it */
  s.cash -= 60000; s.fund += 60000; Books.income(s, 'capital', 60000);
  Board.apply(s, 'directorLoan', '1:10000');
  s.fund -= 1500; Books.spend(s, 'bills', 1500); /* the filing fee */
  const a = St.account(s);
  assert.equal(a.opening, 0);
  assert.equal(a.financing.capital, 60000);
  assert.equal(a.financing.outstanding, 10000);
  assert.equal(a.closing, s.fund);
  assert.equal(a.balanced, true);
  assert.equal(a.financing.owner, true);
  const html = St.renderStatement(s);
  assert.match(html, /The club statement/);
  assert.match(html, /Capital put into the club/);
  assert.match(html, /Directors’ loans outstanding/);
  assert.ok(html.includes(W.money(60000)), 'the founder’s capital is stated in the club’s money');
  assert.ok(html.includes(W.money(10000)), 'and so is the loan');
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('the finance screen reads the statement and the wage budget it was given', () => {
  const s = career('statement-screen');
  const statement = St.renderStatement(s);
  const wage = St.renderWage(s);
  for (const html of [statement, wage]) {
    assert.doesNotMatch(html, /undefined|NaN/);
    assert.doesNotMatch(html, /\$\{|\[object/);
  }
  assert.match(statement, /Balance at the start of the season/);
  assert.match(statement, /Balance now/);
  assert.match(statement, /Season 2026/);
  assert.match(wage, /a week committed/);
  assert.match(wage, /a week allowed/);
  assert.match(wage, /data-tone=/);
  /* and the season ledger the board reads carries the same figures */
  const l = Ledger.ledger(s);
  assert.equal(l.statement.closing, Math.round(s.fund));
  assert.equal(l.wages.budget, St.wageBudget(s).budget);
  assert.equal(l.wages.committed, St.wageBudget(s).committed);
  assert.ok(Ledger.summary(s).some(line => /against the board’s|against the board's/i.test(line)));
});
