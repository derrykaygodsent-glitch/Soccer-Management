'use strict';
/* The coach's plan for the opponent in front of them.
 *
 * Measured in scripts/engine-audit.cjs: two balanced 4-3-3s and a much better side pins the weaker
 * one (twenty-one shots to three, no weaker-side wins); a promoted side that defends its box with a
 * back five and breaks takes eight or nine shots and wins about once in six, which is what real
 * bottom-six sides do at home to the top six. These tests pin the rule, not a result. */
const test = require('node:test');
const assert = require('node:assert');
const P = require('../src/match-plan.js');
const D = require('../src/data.js');

const squad = ovr => Array.from({ length: 11 }, () => ({ ovr }));

test('strength is what the eleven can do, not what the club used to be', () => {
  assert.equal(P.strength(squad(80)), 80);
  assert.ok(P.strength([...squad(70), { ovr: 95 }]) < 73, 'one star does not carry a squad');
  assert.equal(P.strength([]), 70, 'no teamsheet, no opinion');
  assert.equal(P.strength(null), 70);
  assert.equal(P.strength([{ rating: 66 }]), 66, 'a rating will do when there is no ovr');
});

test('an even match is played the coach\'s way', () => {
  const mine = P.plan('possession', { self: 80, opponent: 80 });
  const base = D.defaultTactics('possession');
  assert.equal(mine.plan, 'normal');
  assert.equal(mine.formation, base.formation);
  assert.equal(mine.press, base.press);
  assert.equal(mine.line, base.line);
});

test('a side that is outmatched defends its box and breaks', () => {
  const plan = P.plan('possession', { self: 74, opponent: 86 });
  assert.equal(plan.plan, 'counter');
  assert.ok(plan.line <= 1, 'a low line');
  assert.ok(plan.press <= 1, 'no press from the halfway line');
  assert.ok(['5-3-2', '5-4-1', '4-4-2', '4-5-1'].includes(plan.formation), `a shape that can defend: ${plan.formation}`);
  assert.ok(plan.mentality <= 2);
});

test('a side that is only a little worse tightens rather than changes its shape', () => {
  const plan = P.plan('press', { self: 78, opponent: 84 });
  const base = D.defaultTactics('press');
  assert.equal(plan.plan, 'tighten');
  assert.equal(plan.formation, base.formation, 'still the coach\'s shape');
  assert.ok(plan.line < base.line && plan.press < base.press);
});

test('the favourite pushes up', () => {
  const plan = P.plan('possession', { self: 86, opponent: 74 });
  const base = D.defaultTactics('possession');
  assert.equal(plan.plan, 'push');
  assert.ok(plan.line > base.line && plan.press > base.press);
});

test('a plan is always a complete, usable tactics card', () => {
  for (const gap of [-20, -9, -5, -1, 0, 1, 5, 9, 20]) {
    const plan = P.plan('balanced', { self: 78, opponent: 78 + gap });
    for (const key of ['formation', 'mentality', 'passing', 'tempo', 'press', 'width', 'line']) {
      assert.ok(plan[key] !== undefined, `${key} missing at gap ${gap}`);
    }
    assert.ok(plan.line >= 0 && plan.line <= 2);
    assert.ok(plan.press >= 0 && plan.press <= 2);
    assert.ok(plan.mentality >= 1 && plan.mentality <= 3);
  }
});
