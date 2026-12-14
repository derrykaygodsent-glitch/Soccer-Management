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

test('the flags are the real ones: England’s cross, Japan’s disc, the Tricolour and the Stars and Stripes', () => {
  /* England: a white field, one centred red cross */
  const eng = byName('England');
  assert.equal(eng.flag.emblem, 'cross');
  assert.equal(eng.flag.crossStyle, 'centred');
  assert.match(G.flagSvg(eng), /#c8102e/);
  /* Germany: three horizontal bands, black over red over gold */
  const ger = byName('Germany');
  assert.deepEqual(ger.flag.bands, ['#111111', '#dd0000', '#ffce00']);
  assert.equal(ger.flag.dir, 'h');
  /* Japan: a red disc on white, drawn as a circle */
  const jpn = G.flagSvg(byName('Japan'));
  assert.match(jpn, /<circle/);
  assert.match(jpn, /#bc002d/);
  /* The United States: a canton in its own colour, stars inside it, stripes across the field */
  const usa = byName('United States');
  assert.notEqual(usa.flag.canton, usa.flag.bands[0], 'a canton the colour of the field is a hole, not a canton');
  assert.ok(usa.flag.stripes && usa.flag.emblem === 'stars');
  /* Ghana: the black star sits over red, gold and green */
  const gha = byName('Ghana');
  assert.deepEqual(gha.flag.bands, ['#ce1126', '#fcd116', '#006b3f']);
  assert.equal(gha.flag.emblem, 'star');
  /* Saudi Arabia: a green field with a white bar, the shahada line */
  const sau = byName('Saudi Arabia');
  assert.equal(sau.flag.emblem, 'bar');
  assert.ok(G.flagSvg(sau).includes(sau.flag.emblemColor));
});

test('the audit actually catches the mistakes it is there for', () => {
  const base = { bands: ['#111111', '#f4efe4', '#c8102e'], dir: 'v' };
  assert.ok(G.flagAudit({ name: 'X', flag: { ...base, emblem: 'disc', emblemColor: '#f4efe4' } }).length, 'cream on cream is caught');
  assert.ok(G.flagAudit({ name: 'X', flag: { bands: ['#111111', '#f4efe4'], dir: 'v', emblem: 'star', emblemColor: '#c8102e' } }).some((i) => i.includes('band edge')), 'a star on a seam is caught');
  assert.ok(G.flagAudit({ name: 'X', flag: { bands: ['#1b2a6b'], dir: 'h', canton: '#1b2a6b', emblem: 'stars', emblemColor: '#fff' } }).some((i) => i.includes('canton')), 'a canton lost in the field is caught');
  assert.ok(G.flagAudit({ name: 'X' }).some((i) => i.includes('no flag specification')), 'a nation without a flag is caught');
  assert.deepEqual(G.flagAudit({ name: 'X', flag: { bg: '#0f7a4a', emblem: 'disc', emblemColor: '#f4efe4' } }), [], 'a good flag passes');
});
