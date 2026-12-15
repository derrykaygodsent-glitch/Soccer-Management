'use strict';
/* The match-day layer: what a fixture is dressed in before kick-off.
 *
 * The engine is a fair fight; football is not. These tests pin the three things that must stay
 * true: the crowd favours the home side, the same fixture always dresses the same way (a replay
 * cannot reroll its luck), and the roster itself is never touched. */
const test = require('node:test');
const assert = require('node:assert');
const C = require('../src/match-conditions.js');

const squad = () => Array.from({ length: 11 }, (_, i) => ({
  id: 'p' + i, name: 'Player ' + i, pos: 'MF',
  attrs: { passing: 14, shooting: 12, composure: 15, stamina: 13 }
}));

test('the crowd is worth something to the home side', () => {
  /* averaged over many fixture keys, the home multiplier must sit above one and the away at one */
  let home = 0, away = 0;
  for (let i = 0; i < 400; i++) {
    home += C.edge('fixture-' + i, 0, { home: true });
    away += C.edge('fixture-' + i, 1, { home: false });
  }
  home /= 400; away /= 400;
  assert.ok(home > 1.02 && home < 1.06, `home edge ${home.toFixed(3)}`);
  assert.ok(away > 0.97 && away < 1.01, `away edge ${away.toFixed(3)}`);
  assert.ok(home - away > 0.04, 'the home side is meaningfully the sharper of the two');
});

test('the same fixture always dresses the same way', () => {
  for (const key of ['ENG-1-arsenal-hull', 'cup:3:chelsea', 'friendly:leeds']) {
    for (const side of [0, 1]) {
      assert.equal(C.edge(key, side, { home: side === 0 }), C.edge(key, side, { home: side === 0 }));
    }
  }
});

test('different afternoons are different afternoons', () => {
  const edges = new Set();
  for (let i = 0; i < 60; i++) edges.add(C.edge('day-' + i, 0, { home: true }).toFixed(4));
  assert.ok(edges.size > 40, 'the day swings both ways');
});

test('form moves a side, and never wildly', () => {
  const cold = C.fromForm(['L', 'L', 'L', 'L', 'L']);
  const warm = C.fromForm(['W', 'W', 'W', 'W', 'W']);
  assert.ok(warm > 0 && cold < 0);
  assert.ok(Math.abs(warm) <= 0.02 && Math.abs(cold) <= 0.02, 'a run of form is a nudge, not a rewrite');
  assert.equal(C.fromForm([]), 0);
  assert.equal(C.fromForm(null), 0);
  assert.equal(C.fromForm(['D', 'D', 'D']), 0);
});

test('a fixture dresses a copy and leaves the roster alone', () => {
  const squads = [squad(), squad()];
  const before = JSON.stringify(squads);
  const dressed = C.fixture(squads, { key: 'ENG-1-arsenal-hull', forms: [['W', 'W'], ['L', 'L']] });
  assert.equal(JSON.stringify(squads), before, 'the world database is not edited by a match');
  assert.notEqual(dressed[0], squads[0]);
  assert.equal(dressed[1].length, 11);
  assert.ok(dressed[0][0].attrs.passing !== squads[0][0].attrs.passing, 'the shirt fits differently');
  assert.ok(dressed.every(s => s.every(p => p.attrs.passing <= 20 && p.attrs.passing >= 1)),
    'attributes stay inside the scale the engine knows');
  /* one fixture can be a bad afternoon for the home side; over many of them the edge shows */
  let home = 0, away = 0;
  for (let i = 0; i < 80; i++) {
    const pair = C.fixture([squad(), squad()], { key: 'ENG-' + i, forms: [['W', 'W'], ['L', 'L']] });
    home += pair[0][0].attrs.passing; away += pair[1][0].attrs.passing;
  }
  assert.ok(home > away, 'in form at home is the sharper side over a season');
});

test('a side at its floor is still a side', () => {
  /* extreme draws are clamped, so an off-day cannot take a player below 1 or above 20 */
  for (let i = 0; i < 200; i++) {
    const e = C.edge('extreme-' + i, 0, { home: true, form: ['W', 'W', 'W', 'W', 'W'] });
    assert.ok(e > 0.85 && e < 1.15);
  }
});
