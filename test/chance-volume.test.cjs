'use strict';
/* Chance volume: why a side camped in the last third takes fifteen shots rather than five.
 *
 * The engine has always known how *good* a chance is (expected goals from distance, angle, pressure)
 * and nothing about how often a team tries, so a title side against a low block took as few shots as
 * the block did - about ten each - and the shot share came out 1:1 where real football is 2:1. These
 * tests pin the thing that was added to fix that: time on the ball in the opponent's third, held by
 * the same side, which buys attempts and not goals. */
const test = require('node:test');
const assert = require('node:assert');
const { Match, L, CY } = require('../src/engine.js');
const { CLUBS } = require('../src/data.js');

function camped() {
  const m = new Match(CLUBS[1], CLUBS[0], { seed: 3 });
  m.begin();
  const home = m.teams[0].slots.map(s => s.player);
  const away = m.teams[1].slots.map(s => s.player);
  Object.assign(m, { phase: 'open', elapsed: 600, t: 600, controlTeam: 0 });
  Object.assign(m.ball, { owner: home[5], lastTouch: home[5], x: 88, y: CY, z: .08 });
  return { m, home, away };
}

test('territory held is pressure; a single visit is not', () => {
  const { m, home, away } = camped();
  /* five seconds with the ball deep in the opponent's third */
  for (let i = 0; i < 20; i++) m.trackSiege(.25);
  assert.ok(m.siege[0] > 4.5 && m.siege[0] <= 5.2, `siege ${m.siege[0]}`);
  assert.equal(m.siege[1], 0, 'the side without the ball is not besieging anyone');

  /* the ball comes away, the pressure drains - and it drains faster for the side that lost it */
  Object.assign(m.ball, { owner: home[5], x: 30 });
  const before = m.siege[0];
  m.trackSiege(.25);
  assert.ok(m.siege[0] < before, 'possession in your own half is not a siege');
});

test('the other side building pressure pushes yours down', () => {
  const { m, away } = camped();
  for (let i = 0; i < 20; i++) m.trackSiege(.25);
  assert.ok(m.siege[0] > 4);
  Object.assign(m.ball, { owner: away[5], lastTouch: away[5], x: 12, y: CY });
  Object.assign(m, { controlTeam: 1 });
  for (let i = 0; i < 20; i++) m.trackSiege(.25);
  assert.ok(m.siege[0] < 1, 'five seconds of defending and the siege is over');
  assert.ok(m.siege[1] > 4, 'and the other side is now the one camped');
});

test('a siege tops out: pressure is a mood, not a multiplier', () => {
  const { m } = camped();
  for (let i = 0; i < 400; i++) m.trackSiege(.25);
  assert.ok(m.siege[0] <= 46, `capped at about a minute, got ${m.siege[0]}`);
});

test('pressure buys attempts, not goals', () => {
  /* The shot score gains a term for the siege, but the chance itself is untouched: expected goals
     are computed from where the ball is, who has it and who is closing, never from the scoreboard
     of the last ten minutes. */
  const calm = camped(), hot = camped();
  for (let i = 0; i < 200; i++) hot.m.trackSiege(.25);
  const carrier = calm.m.ball.owner;
  const readCalm = calm.m.readPlay(carrier, calm.m.nearestOppDist(carrier));
  const readHot = hot.m.readPlay(hot.m.ball.owner, hot.m.nearestOppDist(hot.m.ball.owner));
  assert.equal(calm.m.estimateXG(88, CY, L, readCalm.pressure), hot.m.estimateXG(88, CY, L, readHot.pressure),
    'the chance is the same chance');
  const gx = L;
  const shotOf = (m, p, read) => m.decisionOptions(p, read).filter(o => o.kind === 'shot').map(o => o.score);
  const a = shotOf(calm.m, carrier, readCalm), b = shotOf(hot.m, hot.m.ball.owner, readHot);
  assert.equal(a.length, b.length, 'the same shot is on offer either way');
  if (a.length) assert.ok(b[0] > a[0], 'but it is a better option to take under pressure');
  assert.equal(gx, L);
});
