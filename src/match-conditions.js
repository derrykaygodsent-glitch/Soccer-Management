/* The things that are true before anyone kicks a ball.
 *
 * The engine is a fair fight: same pitch, same eleven, same ninety minutes whichever end of the
 * ground you attack. Real football is not a fair fight. The home side wins about 44% of matches and
 * the bottom six at home beat the top six roughly one time in six (44/26/31 and 17/17/67 over the
 * last ten seasons), and no two Saturdays are the same - a side that lost its last three is not the
 * side that won its last three, and some afternoons a team simply arrives off it.
 *
 * So a fixture gets two multipliers, drawn once from its own key, applied to a copy of the squad at
 * kick-off: the crowd is worth a few per cent to the home side, and the day swings both ways for
 * both sides. The roster is never touched - this is a shirt for one afternoon, not a change to a
 * man's rating. scripts/engine-audit.cjs measures what it does to the results.
 */
(function (g) {
  'use strict';
  const D = g.TLData || require('./data');
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  /* One number per side: 1 is "as good as they normally are", 1.04 is four per cent sharper. */
  const CROWD = 0.04;     // the twelfth man, worth about a third of a goal over a season
  const DAY = 0.08;       // the swing of an afternoon, both ways
  const FORM = 0.015;     // per win above .500 over the last five

  function day(key, side) {
    const r = D.mulberry32(D.seedFor('conditions:' + key + ':' + side));
    return (r() - 0.5) * DAY;
  }

  /* form is the side's last few results, newest last: ['W','D','L','W','W'] */
  function fromForm(form) {
    if (!form || !form.length) return 0;
    const last = form.slice(-5);
    const value = last.reduce((n, r) => n + (r === 'W' ? 1 : r === 'L' ? -1 : 0), 0) / last.length;
    return value * FORM;
  }

  function edge(key, side, { home = false, form = null } = {}) {
    return clamp(1 + (home ? CROWD : 0) + day(key, side) + fromForm(form), 0.86, 1.14);
  }

  function sharpen(squad, factor) {
    if (Math.abs(factor - 1) < 0.0005) return squad;
    return squad.map(p => ({
      ...p,
      attrs: Object.fromEntries(Object.entries(p.attrs || {}).map(([k, v]) => [k, clamp(v * factor, 1, 20)]))
    }));
  }

  /* fixture(squads, {key, forms}) -> the same two squads, dressed for this match. */
  function fixture(squads, opts = {}) {
    const key = opts.key || 'match';
    return squads.map((squad, i) => sharpen(squad, edge(key, i, { home: i === 0, form: opts.forms?.[i] })));
  }

  const API = { edge, fixture, sharpen, fromForm, CROWD, DAY, FORM };
  g.TLMatchConditions = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
