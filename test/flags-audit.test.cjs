'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/world-guide');
const M = require('../src/meridian');

const byName = (n) => M.countries.find((c) => c.name === n);

test('all twenty flags pass the accuracy pass: geometry and contrast', () => {
  assert.equal(M.countries.length, 20);
  for (const c of M.countries) {
    assert.ok(c.flag, `${c.name} has a specification`);
    assert.deepEqual(G.flagAudit(c), [], `${c.name}: ${G.flagAudit(c).join(', ')}`);
    const svg = G.flagSvg(c);
    assert.ok(svg.startsWith('<svg viewBox="0 0 30 20"'), `${c.name} uses the flag canvas`);
    assert.ok(svg.includes(`<title>${c.name}</title>`), `${c.name} is titled for the reader`);
  }
});

test('every flag is a field plus its emblem, and nothing spills off the canvas', () => {
  for (const c of M.countries) {
    const rects = G.flagField(c.flag);
    assert.ok(rects.length >= 1, `${c.name} has a field`);
    for (const r of rects) {
      assert.ok(r.x >= 0 && r.y >= 0, `${c.name} band starts inside`);
      assert.ok(r.x + r.w <= 30.001 && r.y + r.h <= 20.001, `${c.name} band ends inside`);
      assert.match(r.fill, /^#[0-9a-f]{6}$/i);
    }
  }
});

test('the details that were wrong are now right', () => {
  /* United States: a canton the same colour as the field is a hole, not a canton */
  const ard = byName('United States');
  assert.notEqual(ard.flag.canton, ard.flag.bands[0]);
  /* Germany: a Nordic cross is offset toward the hoist, not centred at 15 */
  const nor = G.flagSvg(byName('Germany'));
  const bar = nor.match(/x="([0-9.]+)" y="0" width="([0-9.]+)"/);
  assert.ok(bar, 'the cross has a vertical bar');
  assert.ok(Number(bar[1]) < 11, `the cross sits at ${bar[1]}, toward the hoist`);
  /* Saudi Arabia: the crescent carries a mark in its mouth, drawn from the spec, not dropped */
  const nam = G.flagSvg(byName('Saudi Arabia'));
  assert.ok(nam.includes(byName('Saudi Arabia').flag.inner), 'the inner mark is drawn');
  assert.equal((nam.match(/<polygon/g) || []).length, 1, 'as one star');
  /* Kenya: the crescent cut takes the field it sits on */
  const zey = byName('Kenya');
  const zeySvg = G.flagSvg(zey);
  assert.ok(zeySvg.includes(`fill="${zey.flag.bg}"`), 'the cut is painted in the field colour');
  assert.ok(G.flagAudit(zey).every((i) => !i.includes('straddle')));
});

test('the audit actually catches the mistakes it is there for', () => {
  const base = { bands: ['#111111', '#f4efe4', '#c8102e'], dir: 'v' };
  assert.ok(G.flagAudit({ name: 'X', flag: { ...base, emblem: 'disc', emblemColor: '#f4efe4' } }).length, 'cream on cream is caught');
  assert.ok(G.flagAudit({ name: 'X', flag: { bands: ['#111111', '#f4efe4'], dir: 'v', emblem: 'star', emblemColor: '#c8102e' } }).some((i) => i.includes('band edge')), 'a star on a seam is caught');
  assert.ok(G.flagAudit({ name: 'X', flag: { bands: ['#1b2a6b'], dir: 'h', canton: '#1b2a6b', emblem: 'stars', emblemColor: '#fff' } }).some((i) => i.includes('canton')), 'a canton lost in the field is caught');
  assert.ok(G.flagAudit({ name: 'X' }).some((i) => i.includes('no flag specification')), 'a nation without a flag is caught');
  assert.deepEqual(G.flagAudit({ name: 'X', flag: { bg: '#0f7a4a', emblem: 'disc', emblemColor: '#f4efe4' } }), [], 'a good flag passes');
});
