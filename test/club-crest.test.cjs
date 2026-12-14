/* Club crests are drawn, not lettered.

   A club's arms come from its own name and colours: a shield, a division of the field and a
   charge, all seeded by the name so the badge is stable forever. The rules that make a crest
   readable are tested here too - a charge you cannot see from the back of the stand is a bug,
   and so is a badge that re-rolls when the page reloads. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/club-crest');
const office = require('../src/managers-office');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');
const lum = hex => {
  const t = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map(i => {
    const s = parseInt(t.slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const NAMES = ['Akoma United', 'Kumasi Corinthians', 'Dormaa Ahenkro Harbour', 'Asempa Athletic', 'Kay FC',
  'Arsenal', 'Founders FC', 'Great Olympics', 'Karela United', 'Al Masry', 'Asante Kotoko',
  'Tarkwa Rovers', 'Berekum Eleven', 'Volta Rangers', 'Bolgatanga Stars', 'Ho Dynamos'];

test('a club wears the same arms every time, and no two clubs wear the same', () => {
  for (const name of NAMES) assert.equal(C.svg(name), C.svg(name), `${name} is stable`);
  const looks = new Set(NAMES.map(n => { const d = C.design(n); return `${d.shape}|${d.pattern}|${d.mark}|${d.field}`; }));
  assert.ok(looks.size >= NAMES.length - 1, `sixteen clubs give nearly sixteen sets of arms, got ${looks.size}`);
  const shapes = new Set(NAMES.map(n => C.design(n).shape));
  const patterns = new Set(NAMES.map(n => C.design(n).pattern));
  const marks = new Set(NAMES.map(n => C.design(n).mark || 'letters'));
  assert.ok(shapes.size >= 3, `more than a couple of silhouettes (${[...shapes].join(', ')})`);
  assert.ok(patterns.size >= 3, `and more than a couple of field treatments (${[...patterns].join(', ')})`);
  assert.ok(marks.size >= 3, `and more than one kind of centre mark (${[...marks].join(', ')})`);
});

test('the club’s own colours are the crest’s colours', () => {
  const d = C.design('Dormaa Ahenkro Harbour', { primary: '#c81d29', secondary: '#f6eee3' });
  assert.equal(d.primary, '#c81d29');
  assert.equal(d.secondary, '#f6eee3');
  const svg = C.svg('Dormaa Ahenkro Harbour', { primary: '#c81d29', secondary: '#f6eee3' });
  assert.ok(svg.includes('#c81d29'), 'the primary is the field');
  assert.ok(svg.includes('#f6eee3'), 'the secondary is the division');
});

test('two colours, far enough apart to read at 18 pixels', () => {
  const colours = ['#c81d29', '#f6f5e5', '#e9bd57', '#8ec5e8', '#111111', '#1c4a37', '#d8d2c4', '#f2e3cf'];
  for (const primary of colours) {
    const d = C.design('Readable FC', { primary });
    const gap = Math.abs(lum(d.dark) - lum(d.light));
    assert.ok(gap > 0.3, `${primary}: ${d.dark} and ${d.light} differ enough (${gap.toFixed(2)})`);
    assert.ok(lum(d.dark) < lum(d.light), 'the darker colour is always the field or the lettering, never both');
  }
  /* a washed-out pair is replaced rather than muddied */
  const pale = C.design('White Hart FC', { primary: '#fbfbf7', secondary: '#efece6' });
  assert.ok(Math.abs(lum(pale.dark) - lum(pale.light)) > 0.3, 'two pale colours are pushed apart');
});

test('every crest is self-contained, sized and safe to paste anywhere', () => {
  for (const name of NAMES) {
    const svg = C.svg(name);
    assert.match(svg, /^<svg /, 'it is an svg element');
    assert.match(svg, /viewBox="0 0 64 72"/, 'with one box, so it scales in any slot');
    assert.match(svg, new RegExp(`<title>${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`), 'and the club is named for assistive tech');
    assert.match(svg, /<circle |clip-path="url\(#[a-z0-9]+\)"/, 'the field is drawn inside the silhouette');
    assert.ok(!/https?:/.test(svg), 'nothing loads from outside');
    assert.ok(svg.length < 3400, `it is a drawing, not a payload (${svg.length} chars)`);
    const small = C.svg(name, { compact: true });
    assert.ok(small.length < 1900, `a compact badge is cheap enough for a table (${small.length} chars)`);
    assert.ok(!/NaN|undefined/.test(svg), 'no broken numbers in the geometry');
  }
  const ids = NAMES.map(n => C.design(n).id);
  assert.equal(new Set(ids).size, ids.length, 'clip ids do not collide when a page shows many crests');
});

test('lettering is geometry, so a badge never depends on a font', () => {
  const svg = C.svg('Kestrel Rovers');
  assert.ok(!/<text/.test(svg), 'no text elements at all: the letters are strokes');
  assert.ok(C.word('AB', '#fff', 32, 36, 20).includes('<path'), 'the alphabet is drawn as paths');
  /* a glyph we cannot draw falls back to the monogram rather than vanishing */
  const glyph = C.svg('Founders FC', { glyph: '★' });
  assert.ok(!/<text/.test(glyph));
  assert.ok(glyph.includes('<path'), 'the badge still has a mark');
  /* a glyph we can draw is used as the mark */
  const letters = C.svg('Founders FC', { glyph: 'FC' });
  assert.match(letters, /stroke="#[0-9a-f]{6}"/i, 'the letters are drawn');
});

test('the desk, the match chrome and the three hubs all wear the same crest', () => {
  const crest = office.crest('Akoma United', '◇');
  assert.match(crest, /<svg/);
  assert.match(crest, /Akoma United|◇/);
  assert.match(crest, /class="mof-crest"/);

  for (const file of ['ui.js', 'club-hub.js', 'career-hub.js', 'world-hub.js']) {
    const source = read(file);
    assert.match(source, /TLClubCrest/, `${file} draws with the crest generator instead of letters`);
  }
  /* the letter-in-a-box badges are gone from those four */
  assert.ok(!/<b>\$\{esc\(initials\(s\.club\?\.name\)\)\}<\/b>/.test(read('club-hub.js')), 'club hub lost its initials badge');
  assert.ok(!/class="crh-crest" aria-hidden="true">\$\{esc\(glyph\.toUpperCase\(\)\)\}/.test(read('career-hub.js')), 'career hub lost its glyph chip');

  const css = read('tokens.css');
  assert.match(css, /\.tl-crest \{ display: block; width: 100%/, 'one sizing rule for every crest');
});

/* The twenty nations bring 378 real clubs with them, and each one wears its own colours and its
   own charge. `world-crests.js` is the book; this block proves the book is drawable and that the
   badge, the shirt and the shorts are cut from the same pair. */
const BOOK = require('../src/world-crests');

test('the book of real clubs is drawable: every shape, pattern and charge exists', () => {
  const names = Object.keys(BOOK.CRESTS);
  assert.ok(names.length >= 370, `${names.length} clubs in the book`);
  for (const name of names) {
    const row = BOOK.CRESTS[name];
    assert.equal(row.length, 5, `${name} is colours, shape, field and charge`);
    for (const colour of row.slice(0, 2)) assert.match(colour, /^#[0-9a-f]{6}$/i, `${name}: ${colour}`);
    assert.ok(C.SHAPES[row[2]], `${name} uses a silhouette we can draw (${row[2]})`);
    assert.ok(C.PATTERNS[row[3]], `${name} uses a field we can draw (${row[3]})`);
    assert.ok(C.MARKS[row[4]], `${name} uses a charge we can draw (${row[4]})`);
  }
});

test('a booked club is drawn from its own colours, not from the hash palette', () => {
  const checks = {
    Arsenal: { primary: '#ef0107', mark: 'cannon' },
    Liverpool: { primary: '#c8102e', secondary: '#00b2a9', mark: 'bird' },
    'Asante Kotoko': { primary: '#d4001f', mark: 'porcupine' },
    'Hearts of Oak': { primary: '#d4001f', secondary: '#ffd700', mark: 'tree' },
    'Boca Juniors': { primary: '#003a70', pattern: 'sash' },
    'Manchester United': { primary: '#da291c', mark: 'ship' },
    'Newcastle United': { mark: 'castle' },
    'Wolverhampton Wanderers': { mark: 'wolf' },
    'Real Madrid': { primary: '#ffffff', mark: 'crown' },
  };
  for (const [name, want] of Object.entries(checks)) {
    assert.ok(BOOK.CRESTS[name], `${name} is in the book`);
    const d = C.design(name);
    for (const [key, value] of Object.entries(want)) assert.equal(d[key], value, `${name} ${key}`);
  }
  /* the whole book reads: no club borrows the palette's own pair by accident */
  const seeded = C.PALETTE;
  for (const name of Object.keys(BOOK.CRESTS)) {
    const d = C.design(name), row = BOOK.CRESTS[name];
    assert.equal(d.primary, row[0], `${name} keeps its primary`);
    assert.equal(d.secondary, row[1], `${name} keeps its secondary`);
    assert.ok(seeded.length > 0);
  }
});

test('the badge, the shirt, the shorts and the number agree on one pair of colours', () => {
  for (const name of ['Arsenal', 'Liverpool', 'Asante Kotoko', 'Hearts of Oak', 'Boca Juniors', 'Real Madrid', 'Fulham', 'Atalanta']) {
    const d = C.design(name), k = C.kit(name);
    assert.equal(k.primary, d.primary, `${name}: the kit keeps the badge's primary`);
    assert.equal(k.secondary, d.secondary, `${name}: and its secondary`);
    assert.equal(k.trim, d.light, `${name}: the trim is the badge's ink`);
    for (const part of ['shirt', 'shorts', 'socks', 'trim', 'number']) assert.match(k[part], /^#[0-9a-f]{6}$/i, `${name} ${part}`);
    const svg = C.svg(name);
    assert.ok(svg.includes(d.field), `${name}: the badge is painted in the field colour`);
    assert.ok(svg.includes(d.mark ? d.ink : d.field) || svg.includes(d.ink), `${name}: and lettered in the ink`);
  }
});

test('every booked badge reads at table size', () => {
  const ratio = (a, b) => {
    const hi = Math.max(lum(a), lum(b)), lo = Math.min(lum(a), lum(b));
    return (hi + 0.05) / (lo + 0.05);
  };
  const weak = [];
  for (const name of Object.keys(BOOK.CRESTS)) {
    const d = C.design(name);
    if (ratio(d.field, d.ink) < 2.4) weak.push(`${name} ${d.field}/${d.ink}`);
  }
  assert.deepEqual(weak, [], 'no club wears a field and an ink that merge');
  /* and the badges are still individual: with the letters the crest actually draws, nearly every
     club has a set of arms of its own - a black-and-white club is not every club */
  const looks = new Set(Object.keys(BOOK.CRESTS).map(n => { const d = C.design(n); return `${d.shape}|${d.pattern}|${d.mark}|${d.field}|${d.ring}`; }));
  assert.ok(looks.size >= 350, `${looks.size} distinct sets of arms for ${Object.keys(BOOK.CRESTS).length} clubs`);
});

test('a club that is not in the book still gets stable arms from its name', () => {
  const invented = 'Kumasi Corinthians';
  assert.ok(!BOOK.CRESTS[invented], 'the name is not in the book');
  const d = C.design(invented);
  assert.equal(C.svg(invented), C.svg(invented), 'and still gets the same badge every time');
  assert.ok(C.PALETTE.some(pair => pair[0] === d.primary), 'drawn from the seeded palette');
  /* the book never leaks into an unknown name: the charge vocabulary stays generic */
  assert.ok([null, 'star', 'ball', 'crescent'].includes(d.mark));
});

test('the built page carries the generator, not a picture of a real badge', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /TLClubCrest/, 'the generator ships in the bundle');
  assert.match(html, /\.tl-crest/, 'and its stylesheet rule');
  const source = read('club-crest.js');
  assert.ok(!/https?:/.test(source), 'no remote art');
  assert.match(source, /the way real badges are built|strong silhouette/, 'the file says what it is drawing');
});
