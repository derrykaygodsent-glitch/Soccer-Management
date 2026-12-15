/* A coach does not send out the same team against everyone.
 *
 * The engine plays the shape it is given. Give it two balanced 4-3-3s and a much better side pins the
 * weaker one for ninety minutes: in the audit, Arsenal at home to Hull City took twenty-one shots to
 * Hull's three at the same shape, and Hull never won. Real football does not do that. A promoted side
 * at the Emirates defends its box with a back five, presses only when the ball is in front of it, and
 * looks for the counter - and that is why it takes eight or nine shots and wins about once in six.
 *
 * So the team a coach picks is chosen for the opponent: look at the teamsheet, measure the gap, and
 * play accordingly. This is the AI's preparation only. A manager's own instructions are their own.
 */
(function (g) {
  'use strict';
  const D = g.TLData || require('./data');
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  /* Rating points, not reputation: what the eleven on the pitch can actually do. */
  const TIGHTEN = 4;    // four points better is a clear favourite: drop a line, press less
  const COUNTER = 8;    // eight points better is a different division: defend the box and break

  function strength(squad) {
    if (!squad || !squad.length) return 70;
    const top = squad.map(p => p.ovr ?? p.rating ?? 65).sort((a, b) => b - a).slice(0, 11);
    return top.reduce((n, v) => n + v, 0) / top.length;
  }

  /* plan(style, {self, opponent}) -> the tactics this coach sends out */
  function plan(style, { self = 70, opponent = 70 } = {}) {
    const gap = opponent - self;
    const base = D.defaultTactics(style);
    if (gap >= COUNTER) return { ...D.defaultTactics('counter'), plan: 'counter' };
    if (gap >= TIGHTEN) {
      return {
        ...base, plan: 'tighten',
        press: clamp(base.press - 1, 0, 2),
        line: clamp(base.line - 1, 0, 2),
        mentality: clamp(base.mentality - 1, 1, 3),
        width: clamp(base.width, 0, 1)
      };
    }
    if (gap <= -COUNTER) {
      return {
        ...base, plan: 'push',
        press: clamp(base.press + 1, 0, 2),
        line: clamp(base.line + 1, 0, 2),
        mentality: clamp(base.mentality + 1, 1, 3),
        width: clamp(base.width + 1, 0, 2)
      };
    }
    if (gap <= -TIGHTEN) {
      return {
        ...base, plan: 'push',
        press: clamp(base.press + 1, 0, 2),
        line: clamp(base.line + 1, 0, 2)
      };
    }
    return { ...base, plan: 'normal' };
  }

  const API = { strength, plan, TIGHTEN, COUNTER };
  g.TLMatchPlan = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
