/* The world's money.
   A career keeps every balance in one neutral unit — the luma — and a luma is one pound
   sterling, so a manager who moves from Accra to Lisbon keeps the money he earned. This
   module is the only place that turns that unit into a country's own currency. It never
   touches a stored figure: a wage of 1,200 is 1,200 in the save and the country decides
   whether that is £1,200 or GH¢18,420 on the screen.
   Rates are mid-market rates against sterling, read on 25 November 2026. They move in the
   real world; when they are next read, this table is the only thing that changes.
   The symbols are the ones the game's own fonts can actually draw: the cedi is GH¢ rather
   than ₵, the naira is written NGN and the lira TL, because a missing glyph in the middle of
   a wage is worse than a code every reader knows. */
(function (g) {
  'use strict';
  const group = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
  /* nation: the ISO code, the currency's own name, its symbol, the local units one luma buys,
     and how the symbol sits beside the number (before, before with a space, or after). */
  const MONEY = {
    England: { code: 'GBP', name: 'Pound sterling', symbol: '£', rate: 1 },
    'United States': { code: 'USD', name: 'US dollar', symbol: '$', rate: 1.29 },
    France: { code: 'EUR', name: 'Euro', symbol: '€', rate: 1.19 },
    Spain: { code: 'EUR', name: 'Euro', symbol: '€', rate: 1.19 },
    Germany: { code: 'EUR', name: 'Euro', symbol: '€', rate: 1.19 },
    Italy: { code: 'EUR', name: 'Euro', symbol: '€', rate: 1.19 },
    Netherlands: { code: 'EUR', name: 'Euro', symbol: '€', rate: 1.19 },
    Portugal: { code: 'EUR', name: 'Euro', symbol: '€', rate: 1.19 },
    Poland: { code: 'PLN', name: 'Polish złoty', symbol: 'zł', rate: 5.35, after: true },
    Turkey: { code: 'TRY', name: 'Turkish lira', symbol: 'TL', rate: 65.4, after: true },
    Brazil: { code: 'BRL', name: 'Brazilian real', symbol: 'R$', rate: 7.73 },
    Argentina: { code: 'ARS', name: 'Argentine peso', symbol: 'AR$', rate: 2050 },
    Colombia: { code: 'COP', name: 'Colombian peso', symbol: 'COL$', rate: 4170 },
    Mexico: { code: 'MXN', name: 'Mexican peso', symbol: 'MX$', rate: 25.4 },
    Japan: { code: 'JPY', name: 'Japanese yen', symbol: '¥', rate: 205 },
    'Saudi Arabia': { code: 'SAR', name: 'Saudi riyal', symbol: 'SR', rate: 4.82, space: true },
    Ghana: { code: 'GHS', name: 'Ghana cedi', symbol: 'GH¢', rate: 15.35 },
    Nigeria: { code: 'NGN', name: 'Nigerian naira', symbol: 'NGN', rate: 1785, space: true },
    Egypt: { code: 'EGP', name: 'Egyptian pound', symbol: 'E£', rate: 70.6 },
    Kenya: { code: 'KES', name: 'Kenyan shilling', symbol: 'KSh', rate: 169, space: true },
  };
  const FALLBACK = 'England';
  let current = FALLBACK;
  const known = (nation) => Object.hasOwn(MONEY, nation);
  /* No country named means the country of the career being played. */
  const row = (nation) => MONEY[known(nation) ? nation : current];
  /* The money a career is played in is the money of the country the manager works in. */
  function nationOf(s) {
    if (!s) return current;
    const nation = s.lastPost?.nation || s.club?.nation || s.profile?.nation;
    return known(nation) ? nation : current;
  }
  function set(nation) { current = known(nation) ? nation : FALLBACK; return current; }
  const get = () => current;
  const convert = (n, nation) => Math.round(Math.abs(Number(n) || 0) * row(nation).rate) * (n < 0 ? -1 : 1);
  /* A whole amount in the country's money, grouped, with no symbol. */
  const number = (n, nation) => group.format(Math.abs(convert(n, nation)));
  /* Display a value already denominated in the local currency, including precise wages. */
  const decimal = new Intl.NumberFormat('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  function local(n, nation, digits=0) {
    if (!Number.isFinite(n)) return '·';
    const r=row(nation), body=(digits===2&&r.code!=='JPY'?decimal:group).format(Math.abs(n));
    const text=r.after?`${body} ${r.symbol}`:r.space?`${r.symbol} ${body}`:`${r.symbol}${body}`;
    return (n<0?'−':'')+text;
  }
  function format(n, nation) {
    return Number.isSafeInteger(n) ? local(convert(n,nation),nation) : '·';
  }
  const symbol = (nation) => row(nation).symbol;
  const code = (nation) => row(nation).code;
  const name = (nation) => row(nation).name;
  const rate = (nation) => row(nation).rate;
  /* A player's value is shown as its source records it: the figure itself, in euros, with no
     conversion into any other currency. */
  const euro = n => `€${Math.round(Number(n) || 0).toLocaleString('en-GB')}`;

  const api = {
    format, euro, local, number, convert, symbol, code, name, rate, set, get, nationOf,
    table: MONEY, nations: Object.keys(MONEY), fallback: FALLBACK, read: '25 November 2026',
  };
  g.TLCurrency = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
