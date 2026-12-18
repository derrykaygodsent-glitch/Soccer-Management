/* Assets — what the career owns away from the scoreboard: the home, the car,
   the businesses in the district, the personal holdings, and the club's own
   ground and squad. Every value comes from the family file, the personal
   enterprise book, the household account and the club estate. The page
   stores only its open tab and the card each shelf is showing. */
(function (g) {
  'use strict';

  const Market = () => g.TLAssetMarket || require('./asset-market');
  const U = () => g.TLClubUI || {};
  const W = () => g.TLManagerLife || {};
  const esc = (v) => (U().esc ? U().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const safe = (fn, fallback) => { try { const v = fn(); return v == null ? fallback : v; } catch { return fallback; } };
  const art = (name, alt = '') => (U().art ? U().art(name, alt) : '');
  const money = (n) => safe(() => W().money(Math.round(Number(n) || 0)), (g.TLCurrency||require('./currency')).format(Math.round(Number(n) || 0)));
  const shortDate = (day) => {
    const iso = safe(() => W().iso(Number(day)), null);
    if (!iso) return 'not dated';
    try { return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch { return iso; }
  };
  const TABS = [['overview', 'Overview'], ['market', 'Marketplace'], ['properties', 'Properties'], ['vehicles', 'Vehicles'], ['businesses', 'Businesses'], ['investments', 'Investments'], ['club', 'Club Facilities'], ['other', 'Other Assets']];
  const COLOURS = { properties: '#3b82f6', vehicles: '#22c55e', businesses: '#f0b95a', investments: '#a855f7', other: '#7e8b96' };

  const PATHS = {
    home: 'M4 10.8 12 4l8 6.8V19a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19ZM9.4 20.4v-6h5.2v6',
    car: 'M4.4 14.6h15.2M5.8 14.6l1.5-4.2a2 2 0 0 1 1.9-1.3h5.6a2 2 0 0 1 1.9 1.3l1.5 4.2M4.4 14.6v3.2h2.3v-1.4M19.6 14.6v3.2h-2.3v-1.4M4.4 12h15.2M8.2 17.1h.02M15.8 17.1h.02',
    building: 'M5 20.4V6.2L12 3.6l7 2.6v14.2M9 9.4h1.6M13.4 9.4H15M9 13h1.6M13.4 13H15M9 16.6h1.6M13.4 16.6H15M4 20.4h16',
    chart: 'M4.6 19.4V4.6M4.6 19.4h15M8.2 16V11.4M12 16V7.6M15.8 16v-3.2',
    trend: 'M4.8 17.4 10 12.2l3 3 5.6-5.6M19 9.6v4.4M19 9.6h-4.4',
    up: 'M4.8 15.8 10 10.6l3.2 3.2 6-6M14.6 7.8h4.8v4.8',
    down: 'M4.8 8.6 10 13.8l3.2-3.2 6 6M14.6 16.6h4.8v-4.8',
    shield: 'M12 3.8 19.4 6v5.6c0 4.4-3 7.4-7.4 8.6-4.4-1.2-7.4-4.2-7.4-8.6V6Z',
    wallet: 'M3.6 7.6h16.8v9.4a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8ZM3.6 10.8h16.8M15.4 14.4h5M3.6 7.6l12-2.8a1.6 1.6 0 0 1 2 1.5v1.3',
    check: 'M5 12.6 9.6 17.2 19 7.8',
    chevron: 'M9.4 5.6 15.8 12l-6.4 6.4',
    plus: 'M12 5.6v12.8M5.6 12h12.8',
    pin: 'M12 20.6s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10M12 13.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2',
    clock: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 7.2V12l3.2 2',
    users: 'M9.4 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M2.8 19.6v-1.2a4.6 4.6 0 0 1 4.6-4.6h4a4.6 4.6 0 0 1 4.6 4.6v1.2M16.4 5.2a3.2 3.2 0 0 1 0 6.2M17.6 13.9a4.6 4.6 0 0 1 3.6 4.5v1.2',
    case: 'M4 8.4h16v10a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 18.4ZM9 8.4V6.6A1.8 1.8 0 0 1 10.8 4.8h2.4A1.8 1.8 0 0 1 15 6.6v1.8M4 13.2h16',
    key: 'M8.6 12.4a3.4 3.4 0 1 1 3-3.2c0 1.4-.8 2.6-2 3.1L19 17.4v2h-2v-1.6h-1.8v-1.8H13l-2-2',
    trophy: 'M8.2 4.6h7.6v4.2a3.8 3.8 0 0 1-7.6 0ZM8.2 6.2H5.6v1.6a2.6 2.6 0 0 0 2.6 2.6M15.8 6.2h2.6v1.6a2.6 2.6 0 0 1-2.6 2.6M12 12.6v3.4M8.6 19.4h6.8l-.8-2.6H9.4Z',
    info: 'M12 20.4a8.4 8.4 0 1 0 0-16.8 8.4 8.4 0 0 0 0 16.8M12 11v5.2M12 8.2v.02',
    lock: 'M6.6 10.4h10.8v8H6.6ZM8.8 10.4V8a3.2 3.2 0 0 1 6.4 0v2.4',
    spark: 'M12 4.4l1.8 4.6 4.8 1.8-4.8 1.8L12 17.2l-1.8-4.6L5.4 10.8l4.8-1.8ZM18.4 15.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z',
    stadium: 'M4 8.6a8 8 0 0 1 16 0M4 8.6v6.8a8 4 0 0 0 16 0V8.6M8.6 12.2h.02M15.4 12.2h.02M9.6 16.4c1.4 1 3.4 1 4.8 0'
  };
  const ico = (name, cls) => `<svg class="ast-i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] || PATHS.info}"/></svg>`;

  const view = { tab: 'overview', pick: { properties: 0, vehicles: 0, businesses: 0, investments: 0 } };
  let shelf = { properties: 0, vehicles: 0, businesses: 0, investments: 0 };
  const set = (patch) => Object.assign(view, patch || {});
  const reset = () => { Market().reset(); view.tab = 'overview'; view.pick = { properties: 0, vehicles: 0, businesses: 0, investments: 0 }; };

  const iconOf = (group) => ({ properties: 'home', vehicles: 'car', businesses: 'building', investments: 'trend', other: 'key' }[group] || 'home');

  function read(s) {
    const day = Number(s.day) || 0;
    const E = s.enterprise || {};
    const FL = safe(() => g.TLFamilyPaths.read(s), { home: 'cousin', owned: null, building: null, kids: [], news: [] });
    const nb = s.neighbourhood || {};
    const car = nb.car || null;
    const rate = (n) => safe(() => g.TLFASeason.rate(s, s.profile.nation, n), n);
    const cash = Number(s.cash) || 0;
    const homeText = Market().home(s)?.name || safe(() => g.TLFamilyPaths.titles[FL.home], 'Home');

    const properties = [];
    if (E.property) properties.push({ id: 'flat', name: 'A place of your own', place: s.profile.nation, status: 'Owned', value: 45000, art: 'household', note: `Bought ${shortDate(E.property.acquired)}` });
    if (FL.owned) properties.push({ id: 'home', name: FL.owned, place: 'Home', status: 'Owned', value: Number(FL.propertyCost) || rate(95000), art: 'overlook', note: 'Owned outright' });
    if (FL.building) properties.push({ id: 'build', name: 'House under construction', place: 'Home', status: 'Building', value: Number(FL.propertyCost) || rate(72000), art: 'ground', note: `Handover ${shortDate(FL.building)}` });

    const vehicles = car ? [{ id: 'car', name: 'Used hatchback', place: 'The household', status: car.driving ? 'In use' : 'Parked', value: rate(2800), art: 'roads', note: `Bought ${shortDate(car.bought)}` }] : [];

    const businesses = [];
    if (E.venture) businesses.push({ id: 'venture', name: 'Local venture', place: 'The district', status: 'Trading', value: Number(E.venture.principal) || 15000, art: 'job', note: `${E.venture.weeks || 0} trading weeks · ${money(E.venture.paid || 0)} returned` });
    if (E.stall) businesses.push({ id: 'stall', name: 'Kit-printing stall', place: 'The district', status: 'Trading', value: Number(E.stall.setupCost) || rate(5000), art: 'ground', note: `${E.stall.weeks || 0} trading weeks · ${money(E.stall.paid || 0)} returned` });

    const investments = [];
    if (E.deposit) investments.push({ id: 'deposit', name: 'Fixed-term deposit', place: 'The bank', status: 'Locked', value: Number(E.deposit.principal) || 0, art: 'officeDusk', note: `Matures ${shortDate(E.deposit.due)}` });
    if (E.shares) investments.push({ id: 'shares', name: 'Investment fund', place: 'The market', status: 'Locked', value: Number(E.shares.principal) || 0, art: 'world', note: `Matures ${shortDate(E.shares.due)}` });

    const totals = {
      properties: properties.reduce((a, x) => a + x.value, 0),
      vehicles: vehicles.reduce((a, x) => a + x.value, 0),
      businesses: businesses.reduce((a, x) => a + x.value, 0),
      investments: investments.reduce((a, x) => a + x.value, 0)
    };
    const bought = Market().holdings(s);
    totals.other = 0;
    for (const a of bought) if (Object.hasOwn(totals,a.group)) totals[a.group] += Market().value(a);
    const personalTotal = Object.values(totals).reduce((sum,n)=>sum+n,0);
    const marketArt={properties:'household',vehicles:'quayside',businesses:'market'};
    const overviewAssets=Object.fromEntries(Object.entries(marketArt).map(([group,art])=>[group,bought.filter(a=>a.group===group).map(a=>({
      name:a.name,place:a.nation,status:Market().activeVehicle(s)?.key===a.key?'In use':'Owned',value:Market().value(a),art,note:'Marketplace purchase'
    }))]));
    shelf = { properties: properties.length+overviewAssets.properties.length, vehicles: vehicles.length+overviewAssets.vehicles.length, businesses: businesses.length+overviewAssets.businesses.length, investments: investments.length };

    /* the club's own property and the value of the squad */
    const gov = (s.club && s.club.governance) || null;
    const equity = safe(() => g.TLBoardroom.equity(s), { squad: 0, ground: 0, debt: 0 });
    const venue = safe(() => g.TLEstate.venue(s), null);
    const gates = (gov && Array.isArray(gov.gates)) ? gov.gates : [];
    const gateNet = gates.reduce((a, x) => a + (Number(x.net) || 0), 0);
    const sponsor = (s.club && s.commercial) ? s.commercial['club:' + s.club.name] || null : null;
    const sponsorRevenue = sponsor ? Number(sponsor.revenue) || 0 : 0;
    const clubRows = s.club ? [
      { id: 'ground', label: 'Stadium and facilities', value: Number(equity.ground) || 0, icon: 'stadium', note: venue ? `${venue.name} · ${venue.capacity} places` : 'No ground agreement yet' },
      { id: 'squad', label: 'Playing squad', value: Number(equity.squad) || 0, icon: 'users', note: `${(s.roster || []).length} players under contract` },
      { id: 'gear', label: 'Equipment and other', value: 0, icon: 'case', note: 'Nothing is owned beyond the ground' }
    ] : [];
    const clubTotal = clubRows.reduce((a, x) => a + x.value, 0);

    const propertyAdded = (E.property && day - Number(E.property.acquired) <= 365 ? 45000 : 0)+bought.filter(a=>a.group==='properties'&&day-a.day<=365).reduce((n,a)=>n+a.cost,0);
    const vehicleChange=(car?rate(2800)-rate(4800):0)+bought.filter(a=>a.group==='vehicles').reduce((n,a)=>n+Market().value(a)-a.cost,0);
    const businessProfit = (Number(E.venture?.paid)||0)+(Number(E.stall?.paid)||0)+bought.reduce((n,a)=>n+(a.earned||0),0);
    const investmentReturn = (Number(E.lastInterest) || 0) + (Number(E.lastShares) || 0)+(s.assetPortfolio?.billProfit||0);
    const personalDelta = propertyAdded + vehicleChange + businessProfit + investmentReturn;
    const clubDelta = gateNet + sponsorRevenue;

    const performance = [
      { id: 'property', label: 'Property added this season', value: propertyAdded, icon: 'home', note: propertyAdded ? 'A completed purchase in this career' : 'No property bought this season' },
      { id: 'vehicle', label: 'Vehicle value change', value: vehicleChange, icon: 'car', note: totals.vehicles ? 'Resale price against the purchase price' : 'No vehicle in the household' },
      { id: 'business', label: 'Business payouts to date', value: businessProfit, icon: 'building', note: businessProfit ? 'Weekly takings already paid into the wallet' : 'No business has traded yet' },
      { id: 'invest', label: 'Investment return to date', value: investmentReturn, icon: 'trend', note: investmentReturn ? 'Interest already paid into the wallet' : 'No investment has matured yet' }
    ];

    const carCost = rate(4800);
    const stallCost = rate(5000);
    const opportunities = [
      { title: 'Buy a place of your own', cost: 45000, art: 'household', cmd: 'personalInvest', v: 'property', note: 'A home is yours whatever happens at the club.', off: !!E.property || cash < 45000, why: E.property ? 'You already own a home' : 'Not enough in your wallet' },
      { title: 'Buy a used hatchback', cost: carCost, art: 'roads', cmd: 'neighbourChoice', v: 'buyCar', note: 'Cuts travel time and saves bus fares around the district.', off: !!car || cash < carCost, why: car ? 'A car is already in the household' : 'Not enough in your wallet' },
      { title: 'Start a local venture', cost: 15000, art: 'job', cmd: 'personalInvest', v: 'venture', note: 'Creates jobs and pays weekly takings into your wallet.', off: !!E.venture || cash < 15000, why: E.venture ? 'A venture is already trading' : 'Not enough in your wallet' },
      { title: 'Open a kit-printing stall', cost: stallCost, art: 'ground', cmd: 'personalInvest', v: 'stall', note: 'Equipment bought once; takings vary week to week.', off: !!E.stall || cash < stallCost, why: E.stall ? 'The stall is already open' : 'Not enough in your wallet' }
    ];

    return {
      day, cash, clubName: (s.club && s.club.name) || 'No club yet',
      properties, vehicles, businesses, investments, totals, personalTotal, bought, overviewAssets,
      personalDelta, clubDelta, clubRows, clubTotal,
      clubCash: Number(s.fund) || 0,
      venue, gates, gateNet, sponsor,
      equity, performance, opportunities,
      household: { reserve: Number(s.household && s.household.reserve) || 0, home: homeText, homeKey: FL.home, building: FL.building, owned: FL.owned, propertyCost: Number(FL.propertyCost) || 0 },
      fixed: { carCost, stallCost, property: 45000, venture: 15000, deposit: 1000, shares: 20000, townhouse: rate(95000), build: rate(72000) },
      lastInterest: Number(E.lastInterest) || 0, lastShares: Number(E.lastShares) || 0,
      loan: (s.support && s.support.loan) || null
    };
  }

  /* ---------- pieces ---------- */
  const chip = (html, tone) => `<span class="ast-chip"${tone ? ` data-tone="${tone}"` : ''}>${html}</span>`;
  const deltaChip = (value, word) => value === 0
    ? chip('Nothing recorded yet')
    : chip(`${ico(value > 0 ? 'up' : 'down')}${value > 0 ? '+' : '−'}${money(Math.abs(value))} <em>${word}</em>`, value > 0 ? 'good' : 'bad');
  const bar = (pct) => `<span class="ast-bar"><i style="width:${Math.max(2, Math.min(100, Math.round(pct)))}%"></i></span>`;

  function donut(ctx) {
    const rows = [
      { id: 'properties', amount: ctx.totals.properties },
      { id: 'vehicles', amount: ctx.totals.vehicles },
      { id: 'businesses', amount: ctx.totals.businesses },
      { id: 'investments', amount: ctx.totals.investments }
    ];
    const total = rows.reduce((a, r) => a + r.amount, 0);
    const size = 132, r0 = 54, c = 2 * Math.PI * r0;
    let offset = 0;
    const arcs = rows.map((row) => {
      const len = total ? (row.amount / total) * c : 0;
      const seg = len > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r0}" fill="none" stroke="${COLOURS[row.id]}" stroke-width="17" stroke-dasharray="${Math.max(0, len - 3)} ${c - Math.max(0, len - 3)}" stroke-dashoffset="${-offset}" stroke-linecap="butt"></circle>` : '';
      offset += len;
      return seg;
    }).join('');
    return `<div class="ast-donut" role="img" aria-label="Asset summary: ${rows.map((x) => `${x.id} ${money(x.amount)}`).join(', ')}">
      <svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r0}" fill="none" stroke="rgba(255,236,220,.08)" stroke-width="17"></circle>
        <g transform="rotate(-90 ${size / 2} ${size / 2})">${arcs}</g>
      </svg>
      <div class="ast-donut-centre"><b>${money(total)}</b><small>Total value</small></div>
    </div>`;
  }

  const head = (title, icon, tab, extra) => `<header class="ast-head">
    <h3>${ico(icon)}${title}</h3>
    ${extra || ''}
    ${tab ? `<button type="button" class="ast-more" data-ast-tab="${tab}">View all ${ico('chevron')}</button>` : ''}
  </header>`;

  function groupCard(ctx, group) {
    const items = [...(ctx[group] || []), ...ctx.overviewAssets[group]];
    const label = { properties: 'My Properties', vehicles: 'My Vehicles', businesses: 'My Businesses' }[group];
    const index = Math.min(view.pick[group] || 0, Math.max(0, items.length - 1));
    const item = items[index];
    const prev = `<button type="button" class="ast-step" data-ast-cycle="${group}" data-ast-dir="-1" aria-label="Previous ${group.slice(0, -1)}">${ico('chevron', 'is-left')}</button>`;
    const next = `<button type="button" class="ast-step" data-ast-cycle="${group}" data-ast-dir="1" aria-label="Next ${group.slice(0, -1)}">${ico('chevron')}</button>`;
    const dots = items.length > 1 ? `<div class="ast-dots">${items.map((_, i) => `<button type="button" class="ast-dot${i === index ? ' is-on' : ''}" data-ast-cycle="${group}" data-ast-dir="${i - index}" aria-label="Show ${group.slice(0, -1)} ${i + 1}"></button>`).join('')}</div>` : '';
    return `<article class="ast-card ast-group${items.length ? '' : ' is-empty'}">
      ${head(`${label} (${items.length})`, iconOf(group), null)}
      ${item ? `<div class="ast-group-body">
        <div class="ast-group-art">${art(item.art)}${items.length > 1 ? prev + next : ''}</div>
        <div class="ast-group-copy">
          <h4>${esc(item.name)}</h4>
          <small>${esc(item.place)}</small>
          ${chip(esc(item.status), item.status === 'Owned' || item.status === 'Trading' || item.status === 'In use' ? 'good' : 'open')}
          <p class="ast-value-line">Value: <b>${money(item.value)}</b></p>
          <p class="ast-mini">${esc(item.note)}</p>
        </div>
      </div>${dots}` : `<div class="ast-group-empty">
        ${ico(iconOf(group))}
        <p>${group === 'properties' ? 'No property in your name yet. Your current address is the household’s.' : group === 'vehicles' ? 'No vehicle in the household. The bus and your own two feet still work.' : 'No business is trading yet. A venture or a stall starts one.'}</p>
      </div>`}
      <div class="ast-group-foot">
        <button type="button" class="ast-btn is-quiet" data-ast-tab="${group}">Open ${group}</button>
      </div>
    </article>`;
  }

  function personalCard(ctx) {
    const rows = [
      ['properties', 'Properties', ctx.totals.properties, 'home'],
      ['vehicles', 'Vehicles', ctx.totals.vehicles, 'car'],
      ['businesses', 'Businesses', ctx.totals.businesses, 'building'],
      ['investments', 'Investments', ctx.totals.investments, 'trend']
    ];
    return `<article class="ast-card ast-balance is-personal">
      ${head('Asset Value (Personal)', 'chart')}
      <div class="ast-balance-main">
        <b class="ast-huge">${money(ctx.personalTotal)}</b>
        <p class="ast-delta">${deltaChip(ctx.personalDelta, 'recorded')}</p>
        <ul class="ast-rows">${rows.map(([id, label, value, icon]) => `<li><span class="ast-row-ico">${ico(icon)}</span><span>${label}</span><b>${money(value)}</b></li>`).join('')}</ul>
      </div>
    </article>`;
  }
  function clubCard(ctx) {
    return `<article class="ast-card ast-balance is-club">
      <div class="ast-band" aria-hidden="true">${art('quayside')}</div>
      ${head(`Club Assets <em> · ${esc(ctx.clubName)}</em>`, 'shield')}
      <div class="ast-balance-main">
        <b class="ast-huge">${money(ctx.clubTotal)}</b>
        <p class="ast-delta">${deltaChip(ctx.clubDelta, 'received')}</p>
        ${ctx.clubRows.length ? `<ul class="ast-rows">${ctx.clubRows.map((row) => `<li><span class="ast-row-ico">${ico(row.icon)}</span><span>${esc(row.label)}</span><b>${money(row.value)}</b></li>`).join('')}</ul>` : `<p class="ast-none">No club is in your name yet. The club’s ground and squad are listed here once you take charge.</p>`}
        ${ctx.clubRows.length ? `<p class="ast-note">Treasury cash is not counted as a club asset. The balance in the bank is ${money(ctx.clubCash)}.</p>` : ''}
      </div>
    </article>`;
  }
  function summaryCard(ctx) {
    const rows = [
      ['properties', 'Properties', ctx.totals.properties],
      ['vehicles', 'Vehicles', ctx.totals.vehicles],
      ['businesses', 'Businesses', ctx.totals.businesses],
      ['investments', 'Investments', ctx.totals.investments]
    ];
    const total = ctx.personalTotal;
    return `<article class="ast-card ast-summary">
      ${head('Asset Summary', 'chart', 'other')}
      <div class="ast-summary-body">
        ${donut(ctx)}
        <ul class="ast-legend">${rows.map(([id, label, value]) => `<li><span class="ast-dot-key" style="background:${COLOURS[id]}"></span><span>${label}</span><b>${total ? Math.round(value / total * 100) : 0}%</b></li>`).join('')}</ul>
      </div>
      <p class="ast-note">Share of the personal total. Cash in the bank is kept on Finance.</p>
    </article>`;
  }
  function performanceCard(ctx) {
    return `<article class="ast-card ast-performance">
      ${head('Asset Performance', 'trend', 'other')}
      <ul class="ast-perf">${ctx.performance.map((row) => `<li>
        <span class="ast-perf-ico">${ico(row.icon)}</span>
        <span class="ast-perf-label">${esc(row.label)}<small>${esc(row.note)}</small></span>
        <b class="${row.value === 0 ? 'is-zero' : row.value > 0 ? 'is-good' : 'is-bad'}">${row.value === 0 ? money(0) : `${row.value > 0 ? '+' : '−'} ${money(Math.abs(row.value))}`}</b>
      </li>`).join('')}</ul>
    </article>`;
  }
  function opportunitiesCard(ctx) {
    return `<article class="ast-card ast-opportunities">
      ${head('Asset Opportunities', 'spark', 'other')}
      <div class="ast-opp-grid">${ctx.opportunities.slice(0, 3).map((o) => `<article class="ast-opp">
        <div class="ast-opp-art" aria-hidden="true">${art(o.art)}</div>
        <div class="ast-opp-body">
          <h4>${esc(o.title)}</h4>
          <p>${esc(o.note)}</p>
          <button type="button" class="ast-price${o.off ? ' is-off' : ''}" data-life="${esc(o.cmd)}" data-v="${esc(o.v)}"${o.off ? ` disabled title="${esc(o.why)}"` : ''}>${money(o.cost)}${ico('chevron')}</button>
        </div>
      </article>`).join('')}</div>
    </article>`;
  }

  function overview(ctx) {
    return `<div class="ast-top">
      <article class="ast-card ast-hero">
        <div class="ast-hero-art" aria-hidden="true">${art('overlook')}</div>
        <div class="ast-hero-copy">
          <small>Assets <span>·</span> net worth</small>
          <h2>Your<br>Assets</h2>
          <p>Build and manage what the career owns, on and off the pitch: the home, the car, the businesses and the club’s own ground.</p>
          <div class="ast-actions">
            <button type="button" class="ast-btn" data-ast-tab="properties">Review holdings</button>
            <button type="button" class="ast-btn is-quiet" data-ast-tab="other">Opportunities</button>
          </div>
        </div>
      </article>
      ${personalCard(ctx)}
      ${clubCard(ctx)}
    </div>
    <div class="ast-shelf">
      ${groupCard(ctx, 'properties')}
      ${groupCard(ctx, 'vehicles')}
      ${groupCard(ctx, 'businesses')}
    </div>
    <div class="ast-bottom">
      ${summaryCard(ctx)}
      ${performanceCard(ctx)}
      ${opportunitiesCard(ctx)}
    </div>`;
  }

  /* ---------- rooms ---------- */
  function assetGrid(items, emptyText) {
    if (!items.length) return `<p class="ast-none">${esc(emptyText)}</p>`;
    return `<div class="ast-assets">${items.map((item) => `<article class="ast-asset">
      <div class="ast-asset-art" aria-hidden="true">${art(item.art)}</div>
      <div class="ast-asset-body">
        <div class="ast-asset-head"><h4>${esc(item.name)}</h4>${chip(esc(item.status), /Owned|Trading|In use/.test(item.status) ? 'good' : 'open')}</div>
        <small>${esc(item.place)}</small>
        <p>${esc(item.note)}</p>
        <b class="ast-asset-value">${money(item.value)}</b>
      </div>
    </article>`).join('')}</div>`;
  }

  function propertiesRoom(s, ctx) {
    const buying = ctx.properties.some((p) => p.id === 'build');
    const np=ctx.properties.length+ctx.bought.filter(a=>a.group==='properties').length;
    return `<div class="ast-room">
      <div class="ast-room-main">
        <article class="ast-card">
          ${head('Your property', 'home')}
          <div class="ast-money-row">
            <div><b class="ast-huge">${money(ctx.totals.properties)}</b><small>${np} ${np === 1 ? 'property' : 'properties'} held</small></div>
            <div class="ast-home-state">${chip(`Home: ${esc(ctx.household.home)}`)}</div>
          </div>
          ${assetGrid(ctx.properties, ctx.bought.some(a=>a.group==='properties') ? 'Marketplace properties are shown below.' : 'No property is in your name yet. The household address is rented or borrowed.')}
          <p class="ast-note">Legacy property uses purchase or construction cost. Marketplace holdings use estimated resale value.</p>
        </article>
        <article class="ast-card">
          ${head('Buy or build', 'key')}
          ${(() => {
            const opts = [];
            if (!ctx.household.owned && !buying) {
              opts.push({ title: 'Buy a townhouse', note: 'Ready to move into. Keys on the same day.', cost: ctx.fixed.townhouse, cmd: 'homeProperty', v: 'buy' });
              opts.push({ title: 'Build your own house', note: 'Land and construction paid upfront. Handover in 90 days.', cost: ctx.fixed.build, cmd: 'homeProperty', v: 'build' });
            }
            if (!s.enterprise?.property) opts.push({ title: 'A place of your own', note: 'A smaller home, bought privately and held in your own name.', cost: 45000, cmd: 'personalInvest', v: 'property' });
            return opts.length ? `<div class="ast-buy">${opts.map((o) => `<article class="ast-buy-item"><h4>${esc(o.title)}</h4><p>${esc(o.note)}</p><button type="button" class="ast-price" data-life="${esc(o.cmd)}" data-v="${esc(o.v)}"${s.cash < o.cost ? ` disabled title="Not enough in your wallet"` : ''}>${money(o.cost)}</button>${s.cash < o.cost ? '<small class="ast-off">Not enough in your wallet</small>' : ''}</article>`).join('')}</div>` : `<p class="ast-none">Every property option on this page is already held. Use the household for a move, or wait for construction to finish.</p>`;
          })()}
          <div class="ast-actions"><button type="button" class="ast-btn is-quiet" data-life="go" data-v="household">Open the household</button></div>
        </article>
      </div>
      <aside class="ast-room-side">
        <article class="ast-card">
          ${head('Housing', 'key')}
          <dl class="ast-facts">
            <div><dt>Current address</dt><dd>${esc(ctx.household.home)}</dd></div>
            <div><dt>Owned outright</dt><dd>${ctx.household.owned ? 'Yes' : 'No'}</dd></div>
            <div><dt>Construction</dt><dd>${ctx.household.building ? esc(shortDate(ctx.household.building)) : 'None'}</dd></div>
            <div><dt>Household reserve</dt><dd>${money(ctx.household.reserve)}</dd></div>
          </dl>
          <div class="ast-actions"><button type="button" class="ast-btn is-quiet" data-life="go" data-v="household">Family and home</button></div>
        </article>
        <article class="ast-card">
          ${head('What counts', 'info')}
          <p class="ast-copy">Only property that is bought or completed is counted here. Rent is a cost, not an asset, and a cousin’s spare room belongs to the family rather than to you.</p>
        </article>
      </aside>
    </div>`;
  }

  function vehiclesRoom(s, ctx) {
    const car = ctx.vehicles[0];
    return `<div class="ast-room">
      <div class="ast-room-main">
        <article class="ast-card">
          ${head('The household vehicle', 'car')}
          <div class="ast-money-row">
            <div><b class="ast-huge">${money(ctx.totals.vehicles)}</b><small>${ctx.totals.vehicles?'Vehicle assets today':'No vehicle owned'}</small></div>
            ${car ? chip(car.status, 'good') : ''}
          </div>
          ${car ? `<div class="ast-vehicle">
            <div class="ast-vehicle-art">${art('roads')}</div>
            <div class="ast-vehicle-copy">
              <h4>${esc(car.name)}</h4>
              <p>${esc(car.note)}. Driving costs a small fare per trip but saves an hour and two energy against the bus, and cuts the longest walks.</p>
              <div class="ast-actions">
                <button type="button" class="ast-btn is-quiet" data-life="neighbourChoice" data-v="transport">${car.status === 'In use' ? 'Park the car' : 'Use the car'}</button>
                <button type="button" class="ast-btn is-quiet" data-life="neighbourChoice" data-v="sellCar">Sell for ${money(car.value)}</button>
              </div>
            </div>
          </div>` : `<p class="ast-none">No car is in the household. The bus is cheap; a car saves an hour on every trip across the district.</p>`}
        </article>
        <article class="ast-card">
          ${head('Buy a vehicle', 'car')}
          ${car ? `<p class="ast-none">One district hatchback is available here. Use the marketplace to buy additional vehicles.</p>` : `<div class="ast-buy is-one">
            <article class="ast-buy-item"><h4>Used hatchback</h4><p>Reliable, unglamorous and paid for in one go. Resale value falls as soon as you drive it away.</p><button type="button" class="ast-price" data-life="neighbourChoice" data-v="buyCar"${s.cash < ctx.fixed.carCost ? ' disabled title="Not enough in your wallet"' : ''}>${money(ctx.fixed.carCost)}</button>${s.cash < ctx.fixed.carCost ? '<small class="ast-off">Not enough in your wallet</small>' : ''}</article>
          </div>`}
          <p class="ast-note">Cars and scooters use fuel. Bicycles have no fare but use energy. Activate a marketplace vehicle below.</p>
        </article>
      </div>
      <aside class="ast-room-side">
        <article class="ast-card">
          ${head('Vehicle finance', 'chart')}
          <dl class="ast-facts">
            <div><dt>Purchase price</dt><dd>${money(ctx.fixed.carCost)}</dd></div>
            <div><dt>Resale value</dt><dd>${money(ctx.totals.vehicles)}</dd></div>
            <div><dt>Value change</dt><dd>${ctx.performance[1].value >= 0 ? '+' : '−'}${money(Math.abs(ctx.performance[1].value))}</dd></div>
          </dl>
          <p class="ast-note">A car is a household asset, never club property.</p>
        </article>
        <article class="ast-card">
          ${head('Getting around', 'pin', 'district')}
          <p class="ast-copy">The district is walkable, but a car changes which shifts and appointments you can reach in a day.</p>
          <div class="ast-actions"><button type="button" class="ast-btn is-quiet" data-life="go" data-v="district">Explore the district</button></div>
        </article>
      </aside>
    </div>`;
  }

  function businessesRoom(s, ctx) {
    return `<div class="ast-room">
      <div class="ast-room-main">
        <article class="ast-card">
          ${head('Businesses in the district', 'building')}
          <div class="ast-money-row">
            <div><b class="ast-huge">${money(ctx.totals.businesses)}</b><small>${ctx.businesses.length} ${ctx.businesses.length === 1 ? 'business' : 'businesses'} trading</small></div>
            <div class="ast-home-state">${chip(`${ico('up')}${money(ctx.performance[2].value)} profit so far`, 'good')}</div>
          </div>
          ${assetGrid(ctx.businesses, 'No business is trading yet. A local venture creates jobs; a kit stall costs less to open.')}
          <p class="ast-note">Takings arrive weekly in your wallet. Setup costs are never refunded, and a quiet week can pay nothing.</p>
        </article>
        <article class="ast-card">
          ${head('Start something', 'spark')}
          ${(() => {
            const opts = [];
            if (!s.enterprise?.venture) opts.push({ title: 'Local venture', note: 'Hire locally and take a share of the weekly takings.', cost: ctx.fixed.venture, v: 'venture' });
            if (!s.enterprise?.stall) opts.push({ title: 'Kit-printing stall', note: 'Cheaper equipment, smaller takings, no staff wages.', cost: ctx.fixed.stallCost, v: 'stall' });
            return opts.length ? `<div class="ast-buy">${opts.map((o) => `<article class="ast-buy-item"><h4>${esc(o.title)}</h4><p>${esc(o.note)}</p><button type="button" class="ast-price" data-life="personalInvest" data-v="${esc(o.v)}"${s.cash < o.cost ? ' disabled title="Not enough in your wallet"' : ''}>${money(o.cost)}</button>${s.cash < o.cost ? '<small class="ast-off">Not enough in your wallet</small>' : ''}</article>`).join('')}</div>` : `<p class="ast-none">Both businesses are trading. Takings are settled every week in the career morning.</p>`;
          })()}
        </article>
      </div>
      <aside class="ast-room-side">
        <article class="ast-card">
          ${head('Trading record', 'chart')}
          <dl class="ast-facts">
            <div><dt>Total returned</dt><dd>${money(ctx.performance[2].value)}</dd></div>
            <div><dt>Businesses</dt><dd>${ctx.businesses.length}</dd></div>
            <div><dt>Wallet</dt><dd>${money(ctx.cash)}</dd></div>
          </dl>
          <p class="ast-note">Payouts are settled in the career morning, never by opening this page.</p>
        </article>
        <article class="ast-card">
          ${head('Household money', 'wallet')}
          <p class="ast-copy">Business money is personal money. The club treasury is a separate account and never funds a venture.</p>
          <div class="ast-actions"><button type="button" class="ast-btn is-quiet" data-life="go" data-v="finance">Open finance</button></div>
        </article>
      </aside>
    </div>`;
  }

  function investmentsRoom(s, ctx) {
    return `<div class="ast-room">
      <div class="ast-room-main">
        <article class="ast-card">
          ${head('Personal investments', 'trend')}
          <div class="ast-money-row">
            <div><b class="ast-huge">${money(ctx.totals.investments)}</b><small>Locked in personal holdings</small></div>
            <div class="ast-home-state">${chip(`Return to date ${money(ctx.performance[3].value)}`, 'good')}</div>
          </div>
          ${assetGrid(ctx.investments, 'No investment is running. A fixed-term deposit is the smallest way to start.')}
          <p class="ast-note">Holdings are bought from your wallet and return principal plus interest on their maturity date.</p>
        </article>
        <article class="ast-card">
          ${head('Open a holding', 'lock')}
          ${(() => {
            const opts = [];
            if (!s.enterprise?.deposit) opts.push({ title: 'Fixed-term deposit', note: '28 days locked, 1% interest on maturity.', cost: 1000, v: '1000' });
            if (!s.enterprise?.shares) opts.push({ title: 'Investment fund', note: '28 days in the market; the return varies with the market.', cost: 20000, v: 'shares' });
            return opts.length ? `<div class="ast-buy">${opts.map((o) => `<article class="ast-buy-item"><h4>${esc(o.title)}</h4><p>${esc(o.note)}</p><button type="button" class="ast-price" data-life="personalInvest" data-v="${esc(o.v)}"${s.cash < o.cost ? ' disabled title="Not enough in your wallet"' : ''}>${money(o.cost)}</button>${s.cash < o.cost ? '<small class="ast-off">Not enough in your wallet</small>' : ''}</article>`).join('')}</div>` : `<p class="ast-none">Both holdings are already running. They return to your wallet on their maturity date.</p>`;
          })()}
        </article>
      </div>
      <aside class="ast-room-side">
        <article class="ast-card">
          ${head('Your money', 'wallet')}
          <dl class="ast-facts">
            <div><dt>Wallet</dt><dd>${money(ctx.cash)}</dd></div>
            <div><dt>Investments</dt><dd>${money(ctx.totals.investments)}</dd></div>
            <div><dt>Net worth</dt><dd>${money(ctx.personalTotal)}</dd></div>
          </dl>
          <div class="ast-actions"><button type="button" class="ast-btn is-quiet" data-life="go" data-v="personal">Personal accounts</button></div>
        </article>
        <article class="ast-card">
          ${head('Risk', 'info')}
          <p class="ast-copy">Principal is locked until maturity. Shares can return less than the deposit, and no investment uses club funds.</p>
        </article>
      </aside>
    </div>`;
  }

  function clubRoom(s, ctx) {
    return `<div class="ast-room">
      <div class="ast-room-main">
        <article class="ast-card">
          ${head('Club facilities', 'shield')}
          <div class="ast-money-row">
            <div><b class="ast-huge">${money(ctx.clubTotal)}</b><small>${esc(ctx.clubName)}</small></div>
            <div class="ast-home-state">${ctx.venue ? chip(`${esc(ctx.venue.name)} · ${ctx.venue.capacity} places`, 'good') : chip('No ground agreement')}</div>
          </div>
          ${ctx.clubRows.length ? `<ul class="ast-club-rows">${ctx.clubRows.map((row) => `<li><span class="ast-perf-ico">${ico(row.icon)}</span><span class="ast-perf-label">${esc(row.label)}<small>${esc(row.note)}</small></span><b>${money(row.value)}</b></li>`).join('')}</ul>` : `<p class="ast-none">No club yet. Take charge of one and its ground and squad appear here.</p>`}
          <p class="ast-note">Ground investment is what the club has spent on its own estate. The squad is valued from the current player market.</p>
        </article>
        <article class="ast-card">
          ${head('Matchday income from the ground', 'stadium')}
          ${ctx.gates.length ? `<ul class="ast-gates">
            <li class="is-head"><span>Day</span><span>Opponent</span><span>Gate</span><span>Net</span></li>
            ${ctx.gates.slice(0, 6).map((row) => `<li><span>${esc(shortDate(row.day))}</span><span>${esc(row.opponent || 'Home fixture')}</span><span>${row.attendance || 0} of ${row.capacity || 0}</span><b>${money(row.net || 0)}</b></li>`).join('')}
          </ul>` : `<p class="ast-none">No gate receipts yet. A home fixture with a ground agreement books the takings here.</p>`}
          <p class="ast-note">Net gate receipts after the ground’s share. Rented grounds keep a larger share than owned ones.</p>
        </article>
      </div>
      <aside class="ast-room-side">
        <article class="ast-card">
          ${head('Club estate', 'building')}
          <dl class="ast-facts">
            <div><dt>Ground investment</dt><dd>${money(ctx.clubRows[0] ? ctx.clubRows[0].value : 0)}</dd></div>
            <div><dt>Squad value</dt><dd>${money(ctx.clubRows[1] ? ctx.clubRows[1].value : 0)}</dd></div>
            <div><dt>Treasury</dt><dd>${money(ctx.clubCash)}</dd></div>
            <div><dt>Commercial partner</dt><dd>${ctx.sponsor ? 'Signed' : 'None'}</dd></div>
          </dl>
          <div class="ast-actions">
            <button type="button" class="ast-btn is-quiet" data-life="go" data-v="vision">Boardroom</button>
            <button type="button" class="ast-btn is-quiet" data-life="go" data-v="club">Club profile</button>
          </div>
        </article>
        <article class="ast-card">
          ${head('Projects', 'info')}
          <p class="ast-copy">Ground projects are board decisions: a lease, a plot, a terrace or another stand. Each one is voted on and paid from the club treasury.</p>
        </article>
      </aside>
    </div>`;
  }

  function otherRoom(s, ctx) {
    return `<div class="ast-room">
      <div class="ast-room-main">
        <article class="ast-card">
          ${head('Other assets and liabilities', 'key')}
          <ul class="ast-other">
            <li><span class="ast-perf-ico">${ico('wallet')}</span><span class="ast-perf-label">Household reserve<small>Savings set aside from your wallet</small></span><b>${money(ctx.household.reserve)}</b></li>
            <li><span class="ast-perf-ico">${ico('home')}</span><span class="ast-perf-label">Home contents and keys<small>Not valued separately</small></span><b>·</b></li>
            <li><span class="ast-perf-ico">${ico('shield')}</span><span class="ast-perf-label">Club estate estimate<small>Ground and squad, not cash</small></span><b>${money(ctx.clubTotal)}</b></li>
            <li><span class="ast-perf-ico">${ico('info')}</span><span class="ast-perf-label">Personal loan<small>${ctx.loan ? 'Outstanding balance' : 'No loan open'}</small></span><b class="${ctx.loan ? 'is-bad' : ''}">${ctx.loan ? '−' + money(ctx.loan.balance) : money(0)}</b></li>
          </ul>
          <p class="ast-note">The loan is the only liability carried on this page. Club debts are settled from the treasury and listed on Finance.</p>
        </article>
        <article class="ast-card">
          ${head('Everything you could add', 'spark')}
          <div class="ast-buy">${ctx.opportunities.map((o) => `<article class="ast-buy-item">
            <h4>${esc(o.title)}</h4>
            <p>${esc(o.note)}</p>
            <button type="button" class="ast-price" data-life="${esc(o.cmd)}" data-v="${esc(o.v)}"${o.off ? ` disabled title="${esc(o.why)}"` : ''}>${money(o.cost)}</button>
            ${o.off ? `<small class="ast-off">${esc(o.why)}</small>` : ''}
          </article>`).join('')}</div>
        </article>
      </div>
      <aside class="ast-room-side">
        <article class="ast-card">
          ${head('Personal balance sheet', 'chart')}
          <dl class="ast-facts">
            <div><dt>Assets</dt><dd>${money(ctx.personalTotal)}</dd></div>
            <div><dt>Savings</dt><dd>${money(ctx.household.reserve)}</dd></div>
            <div><dt>Loan</dt><dd>${ctx.loan ? '−' + money(ctx.loan.balance) : money(0)}</dd></div>
            <div><dt>Net</dt><dd>${money(ctx.personalTotal + ctx.household.reserve - (ctx.loan ? ctx.loan.balance : 0))}</dd></div>
          </dl>
        </article>
        <article class="ast-card">
          ${head('Keep the books straight', 'info')}
          <p class="ast-copy">Personal assets, household savings and club property never move between accounts without a recorded transaction.</p>
          <div class="ast-actions"><button type="button" class="ast-btn is-quiet" data-life="go" data-v="finance">Open finance</button></div>
        </article>
      </aside>
    </div>`;
  }

  function render(s) {
    const ctx = read(s);
    const body = view.tab === 'market' ? Market().render(s) : view.tab === 'properties' ? propertiesRoom(s, ctx)
      : view.tab === 'vehicles' ? vehiclesRoom(s, ctx)
        : view.tab === 'businesses' ? businessesRoom(s, ctx)
          : view.tab === 'investments' ? investmentsRoom(s, ctx)
            : view.tab === 'club' ? clubRoom(s, ctx)
              : view.tab === 'other' ? otherRoom(s, ctx)
                : overview(ctx);
    const tabs = TABS.map(([id, label]) => `<button type="button" data-ast-tab="${id}" aria-pressed="${view.tab === id}" aria-current="${view.tab === id ? 'page' : 'false'}">${esc(label)}</button>`).join('');
    const marketGroup = TABS.some(([id])=>id===view.tab) && !['overview','market','club'].includes(view.tab) ? view.tab : '';
    const buyLink = view.tab==='market'||view.tab==='club' ? '' : `<div class="ast-market-link"><button type="button" class="ast-btn" data-ast-shop="${marketGroup||'properties'}">${marketGroup?'Shop '+esc(TABS.find(([id])=>id===marketGroup)[1].toLowerCase()):'Browse the marketplace'}</button><span>${ctx.bought.length} marketplace purchases held</span></div>`;
    const owned = view.tab==='club'||view.tab==='overview'?'':Market().owned(s,marketGroup);
    const np=ctx.properties.length+ctx.bought.filter(a=>a.group==='properties').length;
    const chips = [
      `${ico('chart')}${money(ctx.personalTotal)} personal`,
      `${ico('home')}${np} ${np === 1 ? 'property' : 'properties'}`,
      `${ico('shield')}${money(ctx.clubTotal)} club assets`
    ].join('');
    return `<section class="ast" aria-label="Assets">
      <div class="ast-scene" aria-hidden="true">${art('world')}</div>
      <div class="ast-in">
        <header class="ast-page-head">
          <div class="ast-title"><h1>Assets</h1><p>Property · Vehicles · Businesses · Club Facilities · Investments</p></div>
          <div class="ast-chips">${chips}</div>
          <nav class="ast-tabs" aria-label="Asset sections">${tabs}</nav>
        </header>
        ${buyLink}${body}${owned}
      </div>
    </section>`;
  }

  function bind(root, change, draw) {
    root.addEventListener('click', (ev) => {
      const shop=ev.target.closest?.('[data-ast-shop]');
      if(shop){Market().select(shop.dataset.astShop);view.tab='market';draw();return;}
      const t = ev.target.closest && ev.target.closest('[data-ast-tab]');
      if (t) { view.tab = t.dataset.astTab; draw(); return; }
      const c = ev.target.closest && ev.target.closest('[data-ast-cycle]');
      if (c) {
        const group = c.dataset.astCycle;
        const size = shelf[group] || 1;
        const dir = Number(c.dataset.astDir) || 0;
        view.pick[group] = ((view.pick[group] || 0) + dir + size) % size;
        draw();
      }
    });
  }

  g.TLAssetsHub = { render, bind, set, reset, view, read };
})(window);
