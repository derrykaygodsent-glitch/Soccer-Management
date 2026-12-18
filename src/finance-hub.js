/* Finance — one desk for the two ledgers a manager keeps: the wallet at home
   and the treasury at the club. Every figure is read from the career save:
   the luma journal, player contracts, the staff office, the household
   account, the personal holdings and the commercial book. The page stores
   only its open tab. */
(function (g) {
  'use strict';

  const U = () => g.TLClubUI || {};
  const W = () => g.TLManagerLife || {};
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const safe = (fn, fallback) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };
  const art = (name, alt = '') => (U().art ? U().art(name, alt) : '');
  /* The statement and the wage budget live in their own module so the finance screen,
     the boardroom and the season ledger all read the same account. */
  const Statement = () => safe(() => g.TLStatement || null, null);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
  const money = (n) => safe(() => W().money(Math.round(Number(n) || 0)), (g.TLCurrency||require('./currency')).format(Math.round(Number(n) || 0)));
  const num = (n) => new Intl.NumberFormat('en-GB').format(Math.round(Number(n) || 0));
  const shortDate = (day) => {
    const iso = safe(() => W().iso(Number(day)), null);
    if (!iso) return String(day == null ? '' : day);
    try { return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); } catch { return iso; }
  };
  const TABS = [['overview', 'Overview'], ['personal', 'Personal'], ['club', 'Club'], ['income', 'Income'], ['expenses', 'Expenses'], ['budget', 'Budget'], ['investments', 'Investments']];
  const ACCENTS = ['#3b82f6', '#22c55e', '#ef4444', '#f0b95a', '#a855f7', '#14b8a6'];

  const PATHS = {
    wallet: 'M3.6 7.6h16.8v9.4a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8ZM3.6 10.8h16.8M15.4 14.4h5M3.6 7.6l12-2.8a1.6 1.6 0 0 1 2 1.5v1.3',
    money: 'M3.8 6.8h16.4v10.4H3.8ZM12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M6.6 10.2v.02M17.4 13.8v.02',
    shield: 'M12 3.8 19.4 6v5.6c0 4.4-3 7.4-7.4 8.6-4.4-1.2-7.4-4.2-7.4-8.6V6Z',
    chart: 'M4.6 19.4V4.6M4.6 19.4h15M8.2 16V11.4M12 16V7.6M15.8 16v-3.2',
    home: 'M4 10.8 12 4l8 6.8V19a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19ZM9.4 20.4v-6h5.2v6',
    pin: 'M12 20.6s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10M12 13.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2',
    heart: 'M12 20.2C7.6 17.4 3.4 14 3.4 9.9A4.5 4.5 0 0 1 12 7.6a4.5 4.5 0 0 1 8.6 2.3c0 4.1-4.2 7.5-8.6 10.3Z',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    up: 'M4.8 15.8 10 10.6l3.2 3.2 6-6M14.6 7.8h4.8v4.8',
    down: 'M4.8 8.6 10 13.8l3.2-3.2 6 6M14.6 16.6h4.8v-4.8',
    trend: 'M4.8 17.4 10 12.2l3 3 5.6-5.6M19 9.6v4.4M19 9.6h-4.4',
    case: 'M4 8.4h16v10a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 18.4ZM9 8.4V6.6A1.8 1.8 0 0 1 10.8 4.8h2.4A1.8 1.8 0 0 1 15 6.6v1.8M4 13.2h16',
    users: 'M9.4 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M2.8 19.6v-1.2a4.6 4.6 0 0 1 4.6-4.6h4a4.6 4.6 0 0 1 4.6 4.6v1.2M16.4 5.2a3.2 3.2 0 0 1 0 6.2M17.6 13.9a4.6 4.6 0 0 1 3.6 4.5v1.2',
    ball: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 7.4l3.4 2.4-1.3 4h-4.2l-1.3-4ZM4.2 10.2l2.6 1.8M19.8 10.2l-2.6 1.8M8.2 19.2l1.7-3.4M15.8 19.2l-1.7-3.4',
    clock: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 7.2V12l3.2 2',
    chevron: 'M9.4 5.6 15.8 12l-6.4 6.4',
    calendar: 'M4.2 6.6h15.6v12.2a1.8 1.8 0 0 1-1.8 1.8H6a1.8 1.8 0 0 1-1.8-1.8ZM4.2 10.4h15.6M8.2 4.2v3.4M15.8 4.2v3.4',
    lock: 'M6.6 10.4h10.8v8H6.6ZM8.8 10.4V8a3.2 3.2 0 0 1 6.4 0v2.4',
    spark: 'M12 4.4l1.8 4.6 4.8 1.8-4.8 1.8L12 17.2l-1.8-4.6L5.4 10.8l4.8-1.8ZM18.4 15.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z',
    building: 'M5 20.4V6.2L12 3.6l7 2.6v14.2M9 9.4h1.6M13.4 9.4H15M9 13h1.6M13.4 13H15M9 16.6h1.6M13.4 16.6H15M4 20.4h16',
    info: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 11v5.2M12 8.2v.02',
    trophy: 'M8.2 4.6h7.6v4.2a3.8 3.8 0 0 1-7.6 0ZM8.2 6.2H5.6v1.6a2.6 2.6 0 0 0 2.6 2.6M15.8 6.2h2.6v1.6a2.6 2.6 0 0 1-2.6 2.6M12 12.6v3.4M8.6 19.4h6.8l-.8-2.6H9.4Z'
  };
  const ico = (name, cls) => `<svg class="fnh-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] || PATHS.info}"/></svg>`;

  const view = { tab: 'overview' };
  const set = (patch) => Object.assign(view, patch || {});
  const reset = () => { view.tab = 'overview'; };

  /* ---------- the ledger ---------- */
  const journal = (s) => (Array.isArray(s.lumaJournal) ? s.lumaJournal : []).filter((r) => r && Number.isFinite(Number(r.day)));
  const within = (s, rows, days) => rows.filter((r) => Number(r.day) > (Number(s.day) || 0) - days);
  const total = (rows, key, dir) => rows.reduce((a, r) => {
    const v = Number(r[key]) || 0;
    return a + (dir === 'in' ? Math.max(0, v) : dir === 'out' ? -Math.min(0, v) : v);
  }, 0);

  const PERSONAL_CATS = [
    ['household', 'Household', /household|rent|home or/i, 'home', ACCENTS[0]],
    ['travel', 'Travel', /travel|scout|flight|fare|trip|transport/i, 'pin', ACCENTS[1]],
    ['family', 'Family', /date|family|child|gift|support/i, 'heart', ACCENTS[2]],
    ['club', 'The club', /contribution|founding/i, 'shield', ACCENTS[3]],
    ['invest', 'Investments', /invest|property|deposit|shares|stall|venture|loan/i, 'trend', ACCENTS[4]]
  ];
  const CLUB_CATS = [
    ['ground', 'Ground and matchday', /ground|estate|stadium|upkeep|maintenance|gate/i, 'building', ACCENTS[0]],
    ['staff', 'Staff', /staff|appointment|hire/i, 'users', ACCENTS[3]],
    ['transfers', 'Transfers and contracts', /transfer|signing|bonus|market|contract/i, 'case', ACCENTS[1]],
    ['sponsor', 'Commercial', /sponsor|commercial/i, 'spark', ACCENTS[4]]
  ];
  const iconFor = (label) => {
    const t = String(label || '');
    if (/gate|matchday|ticket/i.test(t)) return 'building';
    if (/sponsor|commercial/i.test(t)) return 'spark';
    if (/wage|salary|contract|signing/i.test(t)) return 'users';
    if (/travel|scout|flight|trip/i.test(t)) return 'pin';
    if (/household|rent|home/i.test(t)) return 'home';
    if (/date|family|child|gift/i.test(t)) return 'heart';
    if (/invest|property|deposit|shares/i.test(t)) return 'trend';
    if (/ground|estate|stadium/i.test(t)) return 'building';
    return 'money';
  };

  function weeklyBill(s) {
    return safe(() => {
      const F = g.TLFASeason, A = g.TLAmbitions;
      const base = F.rate(s, s.profile.nation, 25 + 5 * ((s.profile.children || []).length));
      const factor = A && A.homeFactor ? A.homeFactor(s.profile.circumstances) : 1;
      return Math.round(base * factor);
    }, 0);
  }
  function wageBill(s) {
    const players = Object.values(s.contracts || {}).reduce((a, c) => a + (Number(c.wage) || 0), 0);
    const members = s.club && s.club.staffOffice ? Object.values(s.club.staffOffice.members || {}) : [];
    const staff = members.reduce((a, m) => a + (Number(m.wage) || 0), 0);
    return { players, staff, week: players + staff };
  }
  function obligations(s) {
    const out = [];
    for (const c of Object.values(s.contracts || {})) if ((Number(c.arrears) || 0) > 0) out.push({ label: c.name || 'Player wages', amount: Number(c.arrears), note: 'unpaid player wages' });
    for (const d of s.wageDebts || []) if ((Number(d.amount) || 0) > 0) out.push({ label: d.name || 'Former player', amount: Number(d.amount), note: 'wages owed after a contract ended' });
    const office = s.club && s.club.staffOffice;
    if (office) {
      for (const m of Object.values(office.members || {})) if ((Number(m.arrears) || 0) > 0) out.push({ label: m.name || 'Staff member', amount: Number(m.arrears), note: 'unpaid staff wages' });
      for (const d of office.debts || []) if ((Number(d.amount) || 0) > 0) out.push({ label: d.name || 'Staff debt', amount: Number(d.amount), note: 'staff settlement' });
    }
    return { rows: out, sum: out.reduce((a, x) => a + x.amount, 0) };
  }
  function holdings(s) {
    const p = s.enterprise || {};
    return [
      { id: 'deposit', label: 'Fixed-term deposit', art: 'officeDusk', owned: !!p.deposit, detail: p.deposit ? `${money(p.deposit.principal)} locked until ${shortDate(p.deposit.due)}` : 'Lock savings for 28 days and take the interest.', cost: 1000, v: '1000', action: 'personalInvest' },
      { id: 'shares', label: 'Investment fund', art: 'overlook', owned: !!p.shares, detail: p.shares ? `${money(p.shares.principal)} invested, maturing ${shortDate(p.shares.due)}` : 'Twenty-eight days in the market, principal plus profit returned.', cost: 20000, v: 'shares', action: 'personalInvest' },
      { id: 'property', label: 'A place of your own', art: 'household', owned: !!p.property, detail: p.property ? `Bought on ${shortDate(p.property.acquired)}. Yours whatever happens at the club.` : 'A home adds to your net worth and is never touched by club business.', cost: 45000, v: 'property', action: 'personalInvest' },
      { id: 'venture', label: 'Local venture', art: 'quayside', owned: !!p.venture, detail: p.venture ? `${p.venture.weeks} trading weeks · ${money(p.venture.paid)} returned so far` : 'Start a business in the district. It creates jobs and pays weekly takings.', cost: 15000, v: 'venture', action: 'personalInvest' },
      { id: 'stall', label: 'Kit-printing stall', art: 'ground', owned: !!p.stall, detail: p.stall ? `${p.stall.weeks} trading weeks · ${money(p.stall.paid)} returned so far` : 'Equipment bought once; takings vary from nothing to a good week.', cost: 5000, v: 'stall', action: 'personalInvest' }
    ];
  }

  function read(s) {
    const day = Number(s.day) || 0;
    const all = journal(s);
    const month = within(s, all, 28);
    const wages = wageBill(s);
    const debts = obligations(s);
    const clubName = (s.club && s.club.name) || 'No club yet';
    const personalIn = total(month, 'personal', 'in');
    const personalOut = total(month, 'personal', 'out');
    const clubIn = total(month, 'club', 'in');
    const clubOut = total(month, 'club', 'out');
    const bill = weeklyBill(s);
    const household = s.household || {};
    const loan = (s.support && s.support.loan) || null;
    const sponsor = s.club && s.commercial ? s.commercial['club:' + s.club.name] || null : null;
    const equity = safe(() => g.TLLuma.personalWealth(s), { rows: [], total: 0 });

    /* personal budget: recorded spending this month, plus the weekly household bill */
    const peopleRows = month.filter((r) => Number(r.personal) < 0);
    const reserveRows = peopleRows.filter((r) => /reserve/i.test(r.label || ''));
    const spendRows = peopleRows.filter((r) => !/reserve/i.test(r.label || ''));
    const cats = PERSONAL_CATS.map(([id, label, re, icon, colour]) => ({
      id, label, icon, colour,
      amount: spendRows.reduce((a, r) => a + (/|/.test('') && re.test(r.label || '') ? -Number(r.personal) : 0), 0)
    }));
    const used = new Set();
    for (const cat of cats) {
      const re = (PERSONAL_CATS.find((c) => c[0] === cat.id) || [])[2];
      cat.amount = spendRows.reduce((a, r) => {
        if (!re || !re.test(r.label || '')) return a;
        used.add(r);
        return a + -Number(r.personal);
      }, 0);
    }
    const otherRows = spendRows.filter((r) => !used.has(r));
    const otherAmount = otherRows.reduce((a, r) => a + -Number(r.personal), 0);
    if (household.billDay != null && bill > 0) {
      const hh = cats.find((c) => c.id === 'household');
      if (hh) hh.amount += bill * 4;
    }
    const budgetRows = cats.filter((c) => c.amount > 0);
    if (otherAmount > 0) budgetRows.push({ id: 'other', label: 'Other', icon: 'money', colour: ACCENTS[5], amount: otherAmount });
    budgetRows.sort((a, b) => b.amount - a.amount);
    const personalSpend = budgetRows.reduce((a, c) => a + c.amount, 0);
    for (const row of budgetRows) row.pct = personalSpend ? Math.round(row.amount / personalSpend * 100) : 0;
    const reserveTotal = reserveRows.reduce((a, r) => a + -Number(r.personal), 0);

    /* club budget: committed wages plus recorded costs */
    /* Player and staff wages already appear as committed rows below, so the wage
     payments booked by the payroll are not counted a second time here. */
    const clubCostRows = month.filter((r) => Number(r.club) < 0 && !/^wages paid$/i.test(r.label || ''));
    const monthly = (weekly) => Math.round(weekly * 4.34);
    const clubBudget = [
      { id: 'players', label: 'Player wages', icon: 'users', amount: monthly(wages.players), note: `${money(wages.players)} a week` },
      { id: 'staff', label: 'Staff wages', icon: 'case', amount: monthly(wages.staff), note: `${money(wages.staff)} a week` },
      { id: 'ground', label: 'Ground and matchday', icon: 'building', amount: clubCostRows.filter((r) => /ground|estate|stadium|upkeep|maintenance|gate/i.test(r.label || '')).reduce((a, r) => a + -Number(r.club), 0), note: 'Recorded this month' },
      { id: 'transfers', label: 'Transfers and contracts', icon: 'trend', amount: clubCostRows.filter((r) => /transfer|signing|bonus|contract/i.test(r.label || '')).reduce((a, r) => a + -Number(r.club), 0), note: 'Recorded this month' },
      { id: 'other', label: 'Other club costs', icon: 'money', amount: clubCostRows.filter((r) => !/ground|estate|stadium|upkeep|maintenance|gate|transfer|signing|bonus|contract/i.test(r.label || '')).reduce((a, r) => a + -Number(r.club), 0), note: 'Recorded this month' }
    ].filter((r) => r.amount > 0);
    const clubTotal = clubBudget.reduce((a, r) => a + r.amount, 0);
    for (const row of clubBudget) row.pct = clubTotal ? Math.round(row.amount / clubTotal * 100) : 0;

    /* income sources */
    const clubCredits = month.filter((r) => Number(r.club) > 0);
    const source = (re) => clubCredits.filter((r) => re.test(r.label || '')).reduce((a, r) => a + Number(r.club), 0);
    const income = [
      { id: 'gate', label: 'Matchday gate receipts', icon: 'building', amount: source(/gate|matchday|ticket/i), note: 'Home fixtures, after costs' },
      { id: 'sponsor', label: 'Sponsorship and commercial', icon: 'spark', amount: source(/sponsor|commercial/i), note: 'Appearance instalments' },
      { id: 'transfers', label: 'Player trading', icon: 'case', amount: source(/transfer|sale|bid/i), note: 'Fees received' },
      { id: 'personal', label: 'Personal earnings', icon: 'wallet', amount: personalIn, note: 'Shifts, diary work and dividends' }
    ];
    const listedClub = income.filter((r) => r.id !== 'personal').reduce((a, r) => a + r.amount, 0);
    const otherClub = Math.max(0, clubIn - listedClub);
    if (otherClub > 0) income.push({ id: 'otherClub', label: 'Other club income', icon: 'money', amount: otherClub, note: 'Contributions and one-off receipts' });
    const incomeTotal = income.reduce((a, r) => a + r.amount, 0);
    for (const row of income) row.pct = incomeTotal ? Math.round(row.amount / incomeTotal * 100) : 0;

    /* the checklist */
    const runway = wages.week > 0 ? s.fund / wages.week : null;
    const wageMonth = monthly(wages.week);
    const health = [
      { label: 'Club is in a stable financial position', ok: (Number(s.fund) || 0) > 0, note: (Number(s.fund) || 0) > 0 ? `${money(s.fund)} in the treasury` : 'The treasury is empty' },
      { label: 'Wages are covered by the treasury', ok: runway == null || runway >= 4, note: runway == null ? 'No wage bill on file' : `${Math.floor(runway)} weeks of wages in the bank` },
      { label: 'No outstanding debts', ok: debts.sum === 0, note: debts.sum ? `${money(debts.sum)} owed` : 'Every wage and staff bill is paid' },
      { label: 'Commercial revenue growing', ok: !!(sponsor && day < sponsor.end), note: sponsor ? `${sponsor.count} appearances delivered · term ${day < sponsor.end ? 'running' : 'ended'}` : 'No commercial partner yet' }
    ];

    const ledger = all.filter((r) => (Number(r.personal) || Number(r.club))).sort((a, b) => Number(b.day) - Number(a.day)).slice(0, 26);
    const sponsorFee = safe(() => g.TLFASeason.rate(s, s.profile.nation, 3500), 3500);
    const decisions = [
      { id: 'club', title: 'Put money in the club', note: 'From your wallet into the club treasury.', art: 'quayside', cost: 1000, cmd: 'deposit', v: '1000', off: (s.cash || 0) < 1000, why: 'Not enough in your wallet' },
      { id: 'sponsor', title: 'Sign a kit sponsor', note: 'Production cost comes out of club funds first.', art: 'floodlights', cost: sponsorFee, cmd: 'sponsorSign', v: 'local', off: (sponsor && day < sponsor.renew) || (s.roster || []).length < 11, why: sponsor && day < sponsor.renew ? 'A partner already holds the rights' : 'Build the squad to eleven first' },
      { id: 'home', title: 'Buy a place of your own', note: 'Personal property, never paid from club money.', art: 'overlook', cost: 45000, cmd: 'personalInvest', v: 'property', off: (s.cash || 0) < 45000 || !!(s.enterprise && s.enterprise.property), why: s.enterprise && s.enterprise.property ? 'You already own a home' : 'Not enough in your wallet' }
    ];

    return {
      day, cash: Number(s.cash) || 0, fund: Number(s.fund) || 0,
      personalIn, personalOut, personalNet: personalIn - personalOut,
      clubIn, clubOut, clubNet: clubIn - clubOut,
      household: { reserve: Number(household.reserve) || 0, bill, on: household.billDay != null, partner: !!household.partner },
      loan, wages, debts, sponsor, sponsorFee, equity,
      budget: { rows: budgetRows, total: personalSpend, reserveTotal },
      clubBudget: { rows: clubBudget, total: clubTotal, wageMonth },
      income: { rows: income, total: incomeTotal },
      ledger, health, decisions, holdings: holdings(s), clubName,
      contracts: Object.entries(s.contracts || {}).map(([id, c]) => ({ id, name: c.name || 'Player', wage: Number(c.wage) || 0, end: c.end })).sort((a, b) => b.wage - a.wage)
    };
  }

  /* ---------- small pieces ---------- */
  const bar = (pct, tone) => `<span class="fnh-bar" data-tone="${tone || 'club'}"><i style="width:${clamp(pct, 2, 100)}%"></i></span>`;
  const chip = (html, tone) => `<span class="fnh-chip"${tone ? ` data-tone="${tone}"` : ''}>${html}</span>`;

  function donut(rows, centerLabel, centerValue) {
    const size = 132, r = 54, c = 2 * Math.PI * r;
    let offset = 0;
    const arcs = rows.map((row) => {
      const len = rows.reduce((a, x) => a + x.amount, 0) ? (row.amount / rows.reduce((a, x) => a + x.amount, 0)) * c : 0;
      const seg = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${row.colour}" stroke-width="17" stroke-dasharray="${Math.max(0, len - 3)} ${c - Math.max(0, len - 3)}" stroke-dashoffset="${-offset}" stroke-linecap="butt"></circle>`;
      offset += len;
      return seg;
    }).join('');
    return `<div class="fnh-donut" role="img" aria-label="${esc(centerLabel)} ${esc(money(centerValue))} across ${rows.length} categories">
      <svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,236,220,.08)" stroke-width="17"></circle>
        <g transform="rotate(-90 ${size / 2} ${size / 2})">${arcs}</g>
      </svg>
      <div class="fnh-donut-centre"><b>${money(centerValue)}</b><small>${esc(centerLabel)}</small></div>
    </div>`;
  }

  const cardHead = (title, icon, tab) => `<header class="fnh-card-head">
    <h3>${ico(icon)}${esc(title)}</h3>
    ${tab ? `<button type="button" class="fnh-more" data-fnh-tab="${tab}" aria-label="Open ${esc(title)}">${ico('chevron')}</button>` : ''}
  </header>`;

  /* ---------- overview ---------- */
  function balanceCard(ctx, kind) {
    const club = kind === 'club';
    const balance = club ? ctx.fund : ctx.cash;
    const net = club ? ctx.clubNet : ctx.personalNet;
    const income = club ? ctx.clubIn : ctx.personalIn;
    const out = club ? ctx.clubOut : ctx.personalOut;
    return `<article class="fnh-card fnh-balance is-${kind}">
      ${club ? `<div class="fnh-band" aria-hidden="true">${art('floodlights')}</div>` : ''}
      <header class="fnh-balance-head">
        <span class="fnh-mark">${ico(club ? 'shield' : 'wallet')}</span>
        <h3>${club ? `Club Finance <em> · ${esc(ctx.clubName)}</em>` : 'Personal Finance'}</h3>
      </header>
      <div class="fnh-balance-main">
        <div>
          <b class="fnh-huge">${money(balance)}</b>
          <small>${club ? 'Club balance' : 'Personal balance'}</small>
        </div>
        ${club ? '' : `<span class="fnh-watermark" aria-hidden="true">${ico('wallet')}</span>`}
      </div>
      <p class="fnh-delta">${chip(`${ico(net >= 0 ? 'up' : 'down')}${net >= 0 ? '+' : '−'}${money(Math.abs(net))} <em>this month</em>`, net >= 0 ? 'good' : 'bad')}</p>
      <ul class="fnh-flows">
        <li><span class="fnh-flow-ico" data-tone="good">${ico('up')}</span><span>Monthly income</span><b>${money(income)}</b></li>
        <li><span class="fnh-flow-ico" data-tone="bad">${ico('down')}</span><span>Monthly expenses</span><b>${money(out)}</b></li>
      </ul>
    </article>`;
  }
  function budgetList(rows, total) {
    if (!rows.length) return `<p class="fnh-none">No spending is on record for this month yet.</p>`;
    return `<ul class="fnh-budget-list">${rows.map((row) => `<li>
      <span class="fnh-budget-ico" aria-hidden="true">${ico(row.icon)}</span>
      <span class="fnh-budget-label">${esc(row.label)}</span>
      <b>${money(row.amount)}</b>
      <span class="fnh-budget-pct">${row.pct}%</span>
    </li>`).join('')}</ul>`;
  }
  function personalBudgetCard(ctx) {
    return `<article class="fnh-card fnh-budget">
      ${cardHead('Personal budget (monthly)', 'chart', 'budget')}
      <div class="fnh-budget-body">
        ${donut(ctx.budget.rows, 'Expenses', ctx.budget.total)}
        ${budgetList(ctx.budget.rows, ctx.budget.total)}
      </div>
      <p class="fnh-note">${ctx.budget.rows.length ? `${ctx.budget.rows.length} categories this month${ctx.household.on ? `, including four weeks of household essentials at ${money(ctx.household.bill)} a week` : ''}.` : 'Nothing has left your wallet in the last 28 days.'}${ctx.budget.reserveTotal ? ` ${money(ctx.budget.reserveTotal)} moved into the household reserve, which is savings rather than spending.` : ''}</p>
    </article>`;
  }
  function clubBudgetCard(ctx) {
    return `<article class="fnh-card fnh-club-budget">
      ${cardHead('Club budget each month', 'money', 'club')}
      ${ctx.clubBudget.rows.length ? `<ul class="fnh-gauge-list">${ctx.clubBudget.rows.map((row) => `<li>
        <span class="fnh-gauge-name">${ico(row.icon)}${esc(row.label)}</span>
        <b>${money(row.amount)}</b>
        <span class="fnh-gauge-bar" data-tone="${row.id}"><i style="width:${clamp(row.pct, 3, 100)}%"></i></span>
        <span class="fnh-gauge-pct">${row.pct}%</span>
      </li>`).join('')}</ul>` : `<p class="fnh-none">No club costs on file yet. Sign a player or appoint staff and the monthly budget fills in.</p>`}
      <p class="fnh-note">Wages are the weekly bill times four, plus everything the journal recorded as spent.</p>
    </article>`;
  }
  function healthCard(ctx) {
    return `<article class="fnh-card fnh-health">
      ${cardHead('Financial health', 'shield')}
      <ul class="fnh-checks">${ctx.health.map((row) => `<li data-ok="${row.ok}">
        <span class="fnh-check" aria-hidden="true">${row.ok ? ico('check') : ''}</span>
        <span><b>${esc(row.label)}</b><small>${esc(row.note)}</small></span>
      </li>`).join('')}</ul>
    </article>`;
  }
  function ledgerCard(ctx) {
    return `<article class="fnh-card fnh-ledger">
      ${cardHead('Recent transactions', 'calendar', 'personal')}
      ${ctx.ledger.length ? `<ul class="fnh-ledger-list">${ctx.ledger.slice(0, 5).map((row) => {
        const value = Number(row.personal) || Number(row.club) || 0;
        return `<li>
          <time datetime="${esc(safe(() => W().iso(Number(row.day)), ''))}">${esc(shortDate(row.day))}</time>
          <span class="fnh-tx-ico" aria-hidden="true">${ico(iconFor(row.label))}</span>
          <span class="fnh-tx-label">${esc(row.label || 'Career transaction')}</span>
          <b class="fnh-tx-amount" data-tone="${value >= 0 ? 'good' : 'bad'}">${value >= 0 ? '+' : '−'} ${money(Math.abs(value))}</b>
        </li>`;
      }).join('')}</ul>` : `<p class="fnh-none">No money has moved yet. Shifts, gate receipts and transfers are written here.</p>`}
    </article>`;
  }
  function incomeCard(ctx) {
    const rows = ctx.income.rows.filter((r) => r.amount > 0).slice(0, 4);
    return `<article class="fnh-card fnh-income">
      ${cardHead('Income sources', 'trend', 'income')}
      ${rows.length ? `<ul class="fnh-source-list">${rows.map((row) => `<li>
        <span class="fnh-source-ico" aria-hidden="true">${ico(row.icon)}</span>
        <span class="fnh-source-label">${esc(row.label)}<small>${esc(row.note)}</small></span>
        <b>${money(row.amount)}</b>
      </li>`).join('')}</ul>` : `<p class="fnh-none">No income recorded this month. Gate receipts arrive on home matchdays; sponsors and personal shifts add the rest.</p>`}
      <div class="fnh-actions"><button type="button" class="fnh-btn is-quiet" data-fnh-tab="income">Open income</button></div>
    </article>`;
  }
  function decisionsCard(ctx) {
    return `<article class="fnh-card fnh-decisions">
      ${cardHead('Financial decisions', 'spark')}
      <div class="fnh-decision-grid">${ctx.decisions.map((d) => `<article class="fnh-decision">
        <div class="fnh-decision-art" aria-hidden="true">${art(d.art)}</div>
        <div class="fnh-decision-body">
          <h4>${esc(d.title)}</h4>
          <p>${esc(d.note)}</p>
          <button type="button" class="fnh-price${d.off ? ' is-off' : ''}" data-life="${esc(d.cmd)}"${d.v ? ` data-v="${esc(d.v)}"` : ''}${d.off ? ` disabled title="${esc(d.why)}"` : ''}>${money(d.cost)}</button>
          ${d.off ? `<small class="fnh-off">${esc(d.why)}</small>` : ''}
        </div>
      </article>`).join('')}</div>
    </article>`;
  }

  /* ---------- the season the books belong to ---------- */
  function seasonCard(s) {
    const L = safe(() => g.TLSeasonLedger.ledger(s), null);
    if (!L || !L.club) return '';
    const form = L.form.played ? L.form.text : 'No match played yet';
    const expiring = L.contracts.expiring.slice(0, 3);
    const line = (label, value, note) => `<li><span>${esc(label)}</span><b>${value}</b>${note ? `<em>${esc(note)}</em>` : ''}</li>`;
    return `<article class="fnh-card fnh-season">
      <header class="fnh-card-head"><h3>Season ${esc(String(L.season || ''))}</h3><small>${esc(L.club)}${L.nation ? ' · ' + esc(L.nation) : ''}</small></header>
      <ul class="fnh-season-facts">
        ${line('League position', L.table.rank ? `${L.table.rank} of ${L.table.of}` : '·', `${L.table.points} points from ${L.table.played}`)}
        ${line('Form', esc(form), L.form.played ? `${L.form.points} of ${L.form.played * 3} points` : '')}
        ${line('Gate receipts this season', money(L.money.lines.gate || 0), `${money(L.money.lines.wages || 0)} paid in wages`)}
        ${line('Board confidence', `${L.board.trust}`, esc(L.board.status))}
        ${line('Wage bill', `${money(L.contracts.bill)} a week`, `${L.contracts.total} contracts`)}
        ${L.lastSeason ? line('Last season', `${L.lastSeason.rank} of ${L.lastSeason.of}`, `${money(L.lastSeason.prize)} prize money`) : ''}
      </ul>
      ${expiring.length ? `<p class="fnh-season-note">Contracts ending within ninety days: ${expiring.map((c) => `${esc(c.name)} (${c.days} days)`).join(', ')}.</p>` : ''}
      ${L.next ? `<p class="fnh-season-note">Next fixture: ${L.next.home ? 'home to' : 'away at'} ${esc(L.next.team)}, day ${L.next.day}.</p>` : ''}
    </article>`;
  }

  function overview(s, ctx) {
    return `<div class="fnh-top">
      <article class="fnh-card fnh-hero">
        <div class="fnh-hero-art" aria-hidden="true">${art('officeDusk')}</div>
        <div class="fnh-hero-copy">
          <small>Finance <span>·</span> the month</small>
          <h2>Manage<br>Your Money</h2>
          <p>Keep the household steady, run the club well and put something aside for the years after football.</p>
          <div class="fnh-actions">
            <button type="button" class="fnh-btn" data-fnh-tab="budget">Open the budget</button>
            <button type="button" class="fnh-btn is-quiet" data-fnh-tab="personal">Personal accounts</button>
          </div>
        </div>
      </article>
      ${balanceCard(ctx, 'personal')}
      ${balanceCard(ctx, 'club')}
    </div>
    <div class="fnh-mid">
      ${personalBudgetCard(ctx)}
      ${clubBudgetCard(ctx)}
      ${healthCard(ctx)}
    </div>
    <div class="fnh-bottom">
      ${ledgerCard(ctx)}
      ${incomeCard(ctx)}
      ${decisionsCard(ctx)}
      ${seasonCard(s)}
    </div>`;
  }

  /* ---------- personal room ---------- */
  function personalRoom(s, ctx) {
    const movements = ctx.ledger.filter((r) => Number(r.personal));
    return `<div class="fnh-room">
      <div class="fnh-room-main">
        <article class="fnh-card fnh-money">
          ${cardHead('Your wallet', 'wallet')}
          <div class="fnh-money-top">
            <div><b class="fnh-huge">${money(ctx.cash)}</b><small>Spendable today</small></div>
            <div><b>${money(ctx.equity.total)}</b><small>Net worth</small></div>
          </div>
          <ul class="fnh-flows is-two">
            <li><span class="fnh-flow-ico" data-tone="good">${ico('up')}</span><span>Money in · 28 days</span><b>${money(ctx.personalIn)}</b></li>
            <li><span class="fnh-flow-ico" data-tone="bad">${ico('down')}</span><span>Money out · 28 days</span><b>${money(ctx.personalOut)}</b></li>
          </ul>
          <p class="fnh-note">Club money never sits in this account. ${ctx.household.reserve ? `The household reserve holds ${money(ctx.household.reserve)} more.` : 'The household reserve is empty.'}</p>
        </article>
        ${personalBudgetCard(ctx)}
        <article class="fnh-card fnh-ledger">
          ${cardHead('Wallet activity', 'calendar')}
          ${movements.length ? `<ul class="fnh-ledger-list">${movements.slice(0, 10).map((row) => {
            const v = Number(row.personal) || 0;
            return `<li><time>${esc(shortDate(row.day))}</time>
              <span class="fnh-tx-ico" aria-hidden="true">${ico(iconFor(row.label))}</span>
              <span class="fnh-tx-label">${esc(row.label || 'Personal movement')}</span>
              <b class="fnh-tx-amount" data-tone="${v >= 0 ? 'good' : 'bad'}">${v >= 0 ? '+' : '−'} ${money(Math.abs(v))}</b></li>`;
          }).join('')}</ul>` : `<p class="fnh-none">Nothing has moved in your wallet yet. A shift at the market is the fastest way to start.</p>`}
          <div class="fnh-actions"><button type="button" class="fnh-btn is-quiet" data-life="go" data-v="personal">Open personal accounts</button></div>
        </article>
      </div>
      <aside class="fnh-room-side">
        <article class="fnh-card">
          ${cardHead('Move money to the club', 'shield')}
          <p class="fnh-copy">Your wallet and the club treasury are separate accounts. A contribution leaves your wallet and arrives in the club's books.</p>
          <div class="fnh-contribute">${[100, 1000, 5000, 25000].map((v) => `<button type="button" class="fnh-btn is-quiet" data-life="deposit" data-v="${v}"${ctx.cash < v ? ' disabled' : ''}>${money(v)}</button>`).join('')}</div>
          <p class="fnh-note">${ctx.cash ? `${money(ctx.cash)} is available to move today.` : 'Nothing is available to move today.'}</p>
        </article>
        <article class="fnh-card">
          ${cardHead('Household account', 'home', 'household')}
          <dl class="fnh-facts">
            <div><dt>Reserve</dt><dd>${money(ctx.household.reserve)}</dd></div>
            <div><dt>Weekly essentials</dt><dd>${money(ctx.household.bill)}</dd></div>
            <div><dt>Payments</dt><dd>${ctx.household.on ? 'Running' : 'Paused'}</dd></div>
          </dl>
          <div class="fnh-actions">
            <button type="button" class="fnh-btn is-quiet" data-life="houseDeposit" data-v="100"${ctx.cash < 100 ? ' disabled' : ''}>Set aside ${money(100)}</button>
            <button type="button" class="fnh-btn is-quiet" data-life="houseBudget">${ctx.household.on ? 'Pause essentials' : 'Start essentials'}</button>
          </div>
        </article>
        <article class="fnh-card">
          ${cardHead('Personal loan', 'case')}
          ${ctx.loan ? `<dl class="fnh-facts"><div><dt>Outstanding</dt><dd>${money(ctx.loan.balance)}</dd></div><div><dt>Payment</dt><dd>${money(ctx.loan.payment)} every 28 days</dd></div></dl><p class="fnh-note">Unpaid instalments stay due. Club funds are never taken for this loan.</p>` : `<p class="fnh-copy">No personal loan is open. The job market page can borrow against future wages; it costs ten per cent extra in total.</p><div class="fnh-actions"><button type="button" class="fnh-btn is-quiet" data-life="go" data-v="jobs">Open the job market</button></div>`}
        </article>
      </aside>
    </div>`;
  }

  /* ---------- club room ---------- */
  function clubRoom(s, ctx) {
    const weeks = ctx.wages.week > 0 ? Math.floor(ctx.fund / ctx.wages.week) : null;
    return `<div class="fnh-room">
      <div class="fnh-room-main">
        <article class="fnh-card fnh-money">
          ${cardHead('The club treasury', 'shield')}
          <div class="fnh-money-top">
            <div><b class="fnh-huge">${money(ctx.fund)}</b><small>${esc(ctx.clubName)}</small></div>
            <div><b>${weeks == null ? 'No wages' : weeks + ' weeks'}</b><small>Covered by the balance</small></div>
          </div>
          <ul class="fnh-flows is-two">
            <li><span class="fnh-flow-ico" data-tone="good">${ico('up')}</span><span>Club money in · 28 days</span><b>${money(ctx.clubIn)}</b></li>
            <li><span class="fnh-flow-ico" data-tone="bad">${ico('down')}</span><span>Club money out · 28 days</span><b>${money(ctx.clubOut)}</b></li>
          </ul>
          <p class="fnh-note">Player wages ${money(ctx.wages.players)} a week · staff wages ${money(ctx.wages.staff)} a week.</p>
        </article>
        ${Statement() ? safe(() => Statement().renderStatement(s), '') : ''}
        ${clubBudgetCard(ctx)}
        <article class="fnh-card">
          ${cardHead('The wage bill', 'users')}
          ${ctx.contracts.length ? `<table class="fnh-table"><thead><tr><th scope="col">Player</th><th scope="col">Wage</th><th scope="col">Contract to</th></tr></thead><tbody>
            ${ctx.contracts.slice(0, 8).map((p) => `<tr><th scope="row">${esc(p.name)}</th><td>${money(p.wage)}/wk</td><td>${esc(shortDate(p.end))}</td></tr>`).join('')}
          </tbody></table>` : `<p class="fnh-none">No player contracts are on file. Agree terms with a player and the weekly wage bill appears here.</p>`}
          <div class="fnh-actions"><button type="button" class="fnh-btn is-quiet" data-life="go" data-v="contracts">Open contracts</button></div>
        </article>
      </div>
      <aside class="fnh-room-side">
        <article class="fnh-card">
          ${cardHead('Money owed', 'info')}
          ${ctx.debts.rows.length ? `<ul class="fnh-debt-list">${ctx.debts.rows.map((d) => `<li><span>${esc(d.label)}<small>${esc(d.note)}</small></span><b>${money(d.amount)}</b></li>`).join('')}</ul><p class="fnh-note">Debts are paid from the treasury before anything else.</p>` : `<p class="fnh-copy">Nothing is owed. Wages, staff bills and ground costs are all settled.</p>`}
        </article>
        ${Statement() ? safe(() => Statement().renderWage(s), '') : ''}
        <article class="fnh-card">
          ${cardHead('Commercial partner', 'spark')}
          ${ctx.sponsor ? `<dl class="fnh-facts">
            <div><dt>Agreement</dt><dd>${esc(ctx.sponsor.key === 'local' ? 'Local kit partner' : ctx.sponsor.key === 'regional' ? 'Regional campaign' : 'National broadcast partner')}</dd></div>
            <div><dt>Appearances</dt><dd>${ctx.sponsor.count} delivered</dd></div>
            <div><dt>Paid so far</dt><dd>${money(ctx.sponsor.revenue)}</dd></div>
            <div><dt>Term</dt><dd>${shortDate(ctx.sponsor.start)} to ${shortDate(ctx.sponsor.end)}</dd></div>
          </dl>` : `<p class="fnh-copy">No commercial partner is signed. A partner pays production costs first, then instalments for each appearance at the ground.</p>
          <div class="fnh-actions"><button type="button" class="fnh-btn is-quiet" data-life="sponsorSign" data-v="local"${(s.roster || []).length < 11 ? ' disabled' : ''}>Sign for ${money(ctx.sponsorFee)}</button></div>`}
        </article>
        <article class="fnh-card">
          ${cardHead('Club accounts', 'chevron')}
          <p class="fnh-copy">Transfers, the boardroom and the club profile each hold part of the money story.</p>
          <div class="fnh-actions">
            <button type="button" class="fnh-btn is-quiet" data-life="go" data-v="transfers">Transfers</button>
            <button type="button" class="fnh-btn is-quiet" data-life="go" data-v="vision">Boardroom</button>
            <button type="button" class="fnh-btn is-quiet" data-life="go" data-v="club">Club profile</button>
          </div>
        </article>
      </aside>
    </div>`;
  }

  /* ---------- income room ---------- */
  function incomeRoom(s, ctx) {
    return `<div class="fnh-room">
      <div class="fnh-room-main">
        <article class="fnh-card fnh-money">
          ${cardHead('Money coming in', 'trend')}
          <div class="fnh-money-top">
            <div><b class="fnh-huge">${money(ctx.income.total)}</b><small>Recorded in 28 days</small></div>
            <div><b>${money(ctx.clubIn)}</b><small>Received by the club</small></div>
          </div>
          <ul class="fnh-source-list is-full">${ctx.income.rows.map((row) => `<li>
            <span class="fnh-source-ico" aria-hidden="true">${ico(row.icon)}</span>
            <span class="fnh-source-label">${esc(row.label)}<small>${esc(row.note)}</small></span>
            ${bar(row.pct, 'good')}
            <b>${money(row.amount)}</b>
          </li>`).join('')}</ul>
          <p class="fnh-note">Gate receipts arrive after home fixtures, sponsorship in instalments, and personal earnings whenever you work a shift.</p>
        </article>
        <article class="fnh-card">
          ${cardHead('Personal earnings', 'wallet', 'personal')}
          ${ctx.income.rows.find((r) => r.id === 'personal').amount ? `<p class="fnh-copy">${money(ctx.income.rows.find((r) => r.id === 'personal').amount)} came into your wallet in the last 28 days. Shifts, booked diary work and shareholder dividends all arrive here.</p>` : `<p class="fnh-copy">No personal earnings recorded this month. A shift at the market pays cash the same day.</p>`}
          <div class="fnh-actions"><button type="button" class="fnh-btn is-quiet" data-life="go" data-v="jobs">Find work</button><button type="button" class="fnh-btn is-quiet" data-life="go" data-v="personal">Personal accounts</button></div>
        </article>
      </div>
      <aside class="fnh-room-side">
        <article class="fnh-card">
          ${cardHead('Sponsorship', 'spark')}
          ${ctx.sponsor ? `<dl class="fnh-facts"><div><dt>Earned</dt><dd>${money(ctx.sponsor.revenue)}</dd></div><div><dt>Appearances</dt><dd>${ctx.sponsor.count} booked in</dd></div><div><dt>New pitches</dt><dd>From ${shortDate(ctx.sponsor.renew)}</dd></div></dl>` : `<p class="fnh-copy">The club has no commercial partner. Production costs are paid from the treasury before the first instalment arrives.</p><div class="fnh-actions"><button type="button" class="fnh-btn is-quiet" data-life="sponsorSign" data-v="local"${(s.roster || []).length < 11 ? ' disabled' : ''}>Sign for ${money(ctx.sponsorFee)}</button></div>`}
        </article>
        <article class="fnh-card">
          ${cardHead('Where income is booked', 'info')}
          <p class="fnh-copy">The journal books club income against the club and personal income against the wallet, so the two accounts never mix.</p>
          <dl class="fnh-facts"><div><dt>Club income · 28 days</dt><dd>${money(ctx.clubIn)}</dd></div><div><dt>Personal income · 28 days</dt><dd>${money(ctx.personalIn)}</dd></div></dl>
        </article>
      </aside>
    </div>`;
  }

  /* ---------- expenses room ---------- */
  function expensesRoom(s, ctx) {
    const clubGroups = ctx.clubBudget.rows;
    return `<div class="fnh-room">
      <div class="fnh-room-main">
        <article class="fnh-card fnh-money">
          ${cardHead('Money going out', 'down')}
          <div class="fnh-money-top">
            <div><b class="fnh-huge">${money(ctx.clubOut)}</b><small>Recorded club spending · 28 days</small></div>
            <div><b>${money(ctx.clubBudget.wageMonth)}</b><small>Committed wages each month</small></div>
          </div>
          <ul class="fnh-gauge-list">${clubGroups.map((row) => `<li>
            <span class="fnh-gauge-name">${ico(row.icon)}${esc(row.label)}</span>
            <b>${money(row.amount)}</b>
            <span class="fnh-gauge-bar" data-tone="${row.id}"><i style="width:${clamp(row.pct, 3, 100)}%"></i></span>
            <span class="fnh-gauge-pct">${row.pct}%</span>
          </li>`).join('')}</ul>
          ${clubGroups.length ? '' : '<p class="fnh-none">No club spending recorded yet this month.</p>'}
        </article>
        <article class="fnh-card">
          ${cardHead('Committed every week', 'clock')}
          <dl class="fnh-facts is-wide">
            <div><dt>Player wages</dt><dd>${money(ctx.wages.players)}</dd></div>
            <div><dt>Staff wages</dt><dd>${money(ctx.wages.staff)}</dd></div>
            <div><dt>Household essentials</dt><dd>${money(ctx.household.bill)}</dd></div>
            <div><dt>Personal loan</dt><dd>${ctx.loan ? money(ctx.loan.payment) + ' each 28 days' : 'None'}</dd></div>
          </dl>
          <p class="fnh-note">Wages are paid from the club treasury. Household essentials and the personal loan come from your own money.</p>
        </article>
        <article class="fnh-card fnh-ledger">
          ${cardHead('Where the club money went', 'calendar')}
          ${ctx.ledger.filter((r) => Number(r.club) < 0).length ? `<ul class="fnh-ledger-list">${ctx.ledger.filter((r) => Number(r.club) < 0).slice(0, 8).map((row) => `<li>
            <time>${esc(shortDate(row.day))}</time>
            <span class="fnh-tx-ico" aria-hidden="true">${ico(iconFor(row.label))}</span>
            <span class="fnh-tx-label">${esc(row.label)}</span>
            <b class="fnh-tx-amount" data-tone="bad">− ${money(Math.abs(Number(row.club)))}</b>
          </li>`).join('')}</ul>` : `<p class="fnh-none">No club payments recorded in the journal yet.</p>`}
        </article>
      </div>
      <aside class="fnh-room-side">
        <article class="fnh-card">
          ${cardHead('Obligations', 'info')}
          ${ctx.debts.rows.length ? `<ul class="fnh-debt-list">${ctx.debts.rows.map((d) => `<li><span>${esc(d.label)}<small>${esc(d.note)}</small></span><b>${money(d.amount)}</b></li>`).join('')}</ul>` : `<p class="fnh-copy">Nothing is owed to players or staff.</p>`}
          <div class="fnh-actions"><button type="button" class="fnh-btn is-quiet" data-life="go" data-v="contracts">Open contracts</button></div>
        </article>
        <article class="fnh-card">
          ${cardHead('Household costs', 'home', 'household')}
          <dl class="fnh-facts">
            <div><dt>Weekly essentials</dt><dd>${money(ctx.household.bill)}</dd></div>
            <div><dt>Reserve</dt><dd>${money(ctx.household.reserve)}</dd></div>
            <div><dt>Paid</dt><dd>${ctx.household.on ? 'Weekly' : 'Paused'}</dd></div>
          </dl>
          <p class="fnh-note">Essentials are paid from the household reserve, then topped up from your wallet.</p>
          <div class="fnh-actions"><button type="button" class="fnh-btn is-quiet" data-life="go" data-v="household">Open the household</button></div>
        </article>
      </aside>
    </div>`;
  }

  /* ---------- budget room ---------- */
  function budgetRoom(s, ctx) {
    const planRows = [
      { label: 'Household essentials', planned: ctx.household.bill * 4, actual: ctx.budget.rows.find((r) => r.id === 'household')?.amount || 0, icon: 'home' },
      { label: 'Personal loan', planned: ctx.loan ? ctx.loan.payment : 0, actual: 0, icon: 'case' },
      { label: 'Everything else', planned: Math.max(0, ctx.budget.total - (ctx.budget.rows.find((r) => r.id === 'household')?.amount || 0)), actual: Math.max(0, ctx.budget.total - (ctx.budget.rows.find((r) => r.id === 'household')?.amount || 0)), icon: 'money' }
    ].filter((r) => r.planned > 0 || r.actual > 0);
    const plannedTotal = planRows.reduce((a, r) => a + r.planned, 0);
    return `<div class="fnh-room">
      <div class="fnh-room-main">
        <article class="fnh-card">
          ${cardHead('Your personal plan', 'chart')}
          ${planRows.length ? `<table class="fnh-table"><thead><tr><th scope="col">Line</th><th scope="col">Plan each month</th><th scope="col">Share</th></tr></thead><tbody>
            ${planRows.map((r) => `<tr><th scope="row">${ico(r.icon)}${esc(r.label)}</th><td>${money(r.planned)}</td><td>${plannedTotal ? Math.round(r.planned / plannedTotal * 100) : 0}%</td></tr>`).join('')}
          </tbody></table>` : `<p class="fnh-none">No personal commitments are on file. Start the household account or take a loan and the plan fills in.</p>`}
          <p class="fnh-note">Essentials and the loan instalment repeat every month; everything else is what the last 28 days actually cost.</p>
        </article>
        ${personalBudgetCard(ctx)}
        <article class="fnh-card">
          ${cardHead('Club budget', 'money', 'club')}
          <ul class="fnh-gauge-list">${ctx.clubBudget.rows.map((row) => `<li>
            <span class="fnh-gauge-name">${ico(row.icon)}${esc(row.label)}</span>
            <b>${money(row.amount)}</b>
            <span class="fnh-gauge-bar" data-tone="${row.id}"><i style="width:${clamp(row.pct, 3, 100)}%"></i></span>
            <span class="fnh-gauge-pct">${row.pct}%</span>
          </li>`).join('')}</ul>
          ${ctx.clubBudget.rows.length ? '' : '<p class="fnh-none">No club commitments yet.</p>'}
        </article>
      </div>
      <aside class="fnh-room-side">
        <article class="fnh-card">
          ${cardHead('Fund the club', 'shield')}
          <p class="fnh-copy">Move personal money into the treasury before a signing, a staff appointment or a ground project.</p>
          <div class="fnh-contribute">${[100, 1000, 5000, 25000].map((v) => `<button type="button" class="fnh-btn is-quiet" data-life="deposit" data-v="${v}"${ctx.cash < v ? ' disabled' : ''}>${money(v)}</button>`).join('')}</div>
        </article>
        <article class="fnh-card">
          ${cardHead('Household account', 'home', 'household')}
          <dl class="fnh-facts">
            <div><dt>Reserve</dt><dd>${money(ctx.household.reserve)}</dd></div>
            <div><dt>Weekly essentials</dt><dd>${money(ctx.household.bill)}</dd></div>
            <div><dt>Status</dt><dd>${ctx.household.on ? 'Running weekly' : 'Paused'}</dd></div>
          </dl>
          <div class="fnh-actions">
            <button type="button" class="fnh-btn is-quiet" data-life="houseDeposit" data-v="100"${ctx.cash < 100 ? ' disabled' : ''}>Set aside ${money(100)}</button>
            <button type="button" class="fnh-btn is-quiet" data-life="houseBudget">${ctx.household.on ? 'Pause essentials' : 'Start essentials'}</button>
          </div>
        </article>
        <article class="fnh-card">
          ${cardHead('Keep a reserve', 'lock')}
          <p class="fnh-copy">A club needs roughly four weeks of wages in the bank. Below that, one quiet month can turn into unpaid wages.</p>
          <dl class="fnh-facts"><div><dt>Wages each week</dt><dd>${money(ctx.wages.week)}</dd></div><div><dt>Four-week reserve</dt><dd>${money(ctx.wages.week * 4)}</dd></div><div><dt>In the treasury</dt><dd>${money(ctx.fund)}</dd></div></dl>
        </article>
      </aside>
    </div>`;
  }

  /* ---------- investments room ---------- */
  function investmentsRoom(s, ctx) {
    const rows = ctx.equity.rows || [];
    return `<div class="fnh-room">
      <div class="fnh-room-main">
        <article class="fnh-card fnh-money">
          ${cardHead('Personal net worth', 'trend')}
          <div class="fnh-money-top">
            <div><b class="fnh-huge">${money(ctx.equity.total)}</b><small>Cash, property and holdings</small></div>
            <div><b>${money(ctx.cash)}</b><small>Spendable today</small></div>
          </div>
          ${rows.length ? `<table class="fnh-table"><thead><tr><th scope="col">Holding</th><th scope="col">Value</th></tr></thead><tbody>${rows.map(([label, value]) => `<tr><th scope="row">${esc(label)}</th><td${value < 0 ? ' class="fnh-neg"' : ''}>${money(value)}</td></tr>`).join('')}</tbody></table>` : `<p class="fnh-none">No holdings yet. A deposit, a home or a local venture all add to this figure.</p>`}
          <p class="fnh-note">Nothing here touches club money. Investments settle in the career morning, never from opening a page.</p>
        </article>
        <article class="fnh-card">
          ${cardHead('Ways to invest', 'spark')}
          <div class="fnh-holdings">${ctx.holdings.map((h) => `<article class="fnh-holding${h.owned ? ' is-owned' : ''}">
            <div class="fnh-holding-art" aria-hidden="true">${art(h.art)}</div>
            <div class="fnh-holding-body">
              <h4>${esc(h.label)}</h4>
              <p>${esc(h.detail)}</p>
              ${h.owned ? `<span class="fnh-chip" data-tone="good">${ico('check')}Held</span>` : `<button type="button" class="fnh-price" data-life="${esc(h.action)}" data-v="${esc(h.v)}"${ctx.cash < h.cost ? ' disabled' : ''}>${money(h.cost)}</button>`}
            </div>
          </article>`).join('')}</div>
        </article>
      </div>
      <aside class="fnh-room-side">
        <article class="fnh-card">
          ${cardHead('How this works', 'info')}
          <p class="fnh-copy">Every holding is bought from your wallet. Returns arrive on their own dates, and the principal is locked until then.</p>
          <ul class="fnh-ticks">
            <li>${ico('check')}Deposits and shares run for 28 days.</li>
            <li>${ico('check')}A home is yours whatever happens at the club.</li>
            <li>${ico('check')}Stalls and ventures pay weekly takings.</li>
          </ul>
        </article>
        <article class="fnh-card">
          ${cardHead('Your accounts', 'wallet')}
          <div class="fnh-actions">
            <button type="button" class="fnh-btn is-quiet" data-life="go" data-v="personal">Personal accounts</button>
            <button type="button" class="fnh-btn is-quiet" data-life="go" data-v="life">My life</button>
          </div>
          <dl class="fnh-facts"><div><dt>Wallet</dt><dd>${money(ctx.cash)}</dd></div><div><dt>Household reserve</dt><dd>${money(ctx.household.reserve)}</dd></div><div><dt>Club treasury</dt><dd>${money(ctx.fund)}</dd></div></dl>
        </article>
      </aside>
    </div>`;
  }

  /* ---------- page ---------- */
  function render(s) {
    const ctx = read(s);
    const body = view.tab === 'personal' ? personalRoom(s, ctx)
      : view.tab === 'club' ? clubRoom(s, ctx)
        : view.tab === 'income' ? incomeRoom(s, ctx)
          : view.tab === 'expenses' ? expensesRoom(s, ctx)
            : view.tab === 'budget' ? budgetRoom(s, ctx)
              : view.tab === 'investments' ? investmentsRoom(s, ctx)
                : overview(s, ctx);
    const tabs = TABS.map(([id, label]) => `<button type="button" data-fnh-tab="${id}" aria-pressed="${view.tab === id}" aria-current="${view.tab === id ? 'page' : 'false'}">${esc(label)}</button>`).join('');
    const chips = [
      `${ico('wallet')}${money(ctx.cash)} wallet`,
      `${ico('shield')}${money(ctx.fund)} treasury`,
      `${ico('users')}${ctx.contracts.length} ${ctx.contracts.length === 1 ? 'contract' : 'contracts'}`
    ].join('');
    return `<section class="fnh" aria-label="Finance">
      <div class="fnh-scene" aria-hidden="true">${art('officeDusk')}</div>
      <div class="fnh-in">
        <header class="fnh-head">
          <div class="fnh-title"><h1>Finance</h1><p>Personal finances · Club finances · Income · Expenses · Investments</p></div>
          <div class="fnh-chips">${chips}</div>
          <nav class="fnh-tabs" aria-label="Finance sections">${tabs}</nav>
        </header>
        ${body}
      </div>
    </section>`;
  }
  function bind(root, change, draw) {
    root.addEventListener('click', (ev) => {
      const t = ev.target.closest && ev.target.closest('[data-fnh-tab]');
      if (t) { view.tab = t.dataset.fnhTab; draw(); }
    });
  }

  g.TLFinanceHub = { render, bind, set, reset, view, read };
})(window);
