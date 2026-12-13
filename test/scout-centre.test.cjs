/* The scouting centre is a workshop, not a form: a header of what the department knows, four
   sections, one filter row, a thirteen-column board and the dossier that never leaves the page. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');
const page = read('scout-centre.js');
const desk = read('manager-desk.js');
const css = read('scout-centre.css');
const build = read('../build.cjs');

test('the board is the reference board: thirteen columns, terse headers, CA as the sort key', () => {
  assert.match(page, /const head = \['Player', 'Age', 'Nat', 'Club', 'Pos', 'Foot', 'CA', 'PA', 'Value', 'Wage', 'Expiry', 'Known', 'Verdict'\]/);
  assert.match(page, /data-sort-table="scouting-v2" data-column-options="player" data-initial="6" data-direction="desc"/, 'the sixth column sorts the board, highest ability first');
  assert.match(page, /<td data-col="ca" data-key="\$\{caOf\(p\)\}">/, 'ability sorts numerically, never as text');
  assert.match(page, /<td data-col="pa" data-key="\$\{hi\}">\$\{lo\}–\$\{hi\}<\/td>/, 'potential is a band, because a ceiling is an estimate');
});

test('a verdict is measured against the squad he would join, not against the market', () => {
  assert.match(page, /function squadLevel\(s\)/, 'the level comes from the career');
  assert.match(page, /const gap = caOf\(x\) - level\(x\.pos\)/);
  assert.match(page, /return gap >= 2 \? \['High', 'high'\] : gap >= -5 \? \['Watch', 'watch'\] : \['Low', 'low'\]/);
  assert.match(page, /return gap >= 6 \? \['High', 'high'\] : gap >= 0 \? \['Watch', 'watch'\] : \['Monitor', 'monitor'\]/, 'a player under contract needs to be a clear upgrade to lead the board');
  for (const tone of ['high', 'watch', 'monitor', 'low']) assert.match(page, new RegExp(`sc-verdict is-\\$\\{tone\\}`), 'every row and the dossier badge share one badge');
});

test('the dossier stays beside the names and holds only figures the career can prove', () => {
  assert.match(page, /<aside class="sc-aside">\$\{savedBlock\}\$\{picked \? dossier\(s, picked, short, rank\) : ''\}<\/aside>/, 'the panel is always on the page');
  assert.match(page, /const picked = paged\.find\(p => p\.id === ui\.pick\) \|\| paged\[0\] \|\| null/, 'the first name on the board is open until another is picked');
  assert.match(page, /<small>CA<\/small>[\s\S]{0,200}<small>Potential<\/small>[\s\S]{0,200}<small>Known<\/small>/);
  assert.match(page, /Key attributes \(1–20\)/);
  assert.match(page, /<small>Strengths<\/small>/);
  assert.match(page, /<small>Weaknesses<\/small>/);
  assert.match(page, /<small>Scout recommendation<\/small>/);
  assert.match(page, /data-life="recOpen" data-v="\$\{esc\(x\.id\)\}">Open full file</, 'the file is one press away');
  assert.match(page, /const knownPct = \(s, x\) => s\.roster\.includes/, 'how well he is known is derived, never invented');
  assert.match(page, /const footOf = x =>/, 'the model records no foot, so it is drawn from the same seed as the portrait');
});

test('four sections, and the old travel and staff panels live inside them', () => {
  assert.match(page, /\['database', 'Player database'\], \['assignments', 'Assignments'\], \['compare', 'Shortlist & compare'\], \['network', 'Network & travel'\]/);
  assert.match(page, /data-life="recCentre" data-v="\$\{k\}"/);
  assert.match(page, /reportPanel\?\.\(s, 'scouting'\)/, 'the backroom panel is the assignments section');
  assert.match(page, /field\.travelView\(s, ui\.destination, ui\.stay\)/, 'travel is the network section');
  assert.match(desk, /if\(cmd==='recCentre'\)\{recruitment\.centre=b\.dataset\.v;recruitment\.page=0;\}/, 'the desk keeps the section');
  assert.match(desk, /if\(cmd==='recPick'\)\{recruitment\.pick=b\.dataset\.v;\}/, 'and the picked name');
});

test('the sheet is built from the tokens and ships with the game', () => {
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,6}\b/, 'no raw colour: the palette lives in tokens.css');
  assert.doesNotMatch(css, /rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+/, 'no literal colours either');
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\) 312px/, 'the dossier column is fixed so the board never jumps');
  assert.match(css, /\.sc-list \.tl-table-sort \{ display: none; \}/, 'the column headers already sort on a desktop');
  assert.match(build, /read\('scout-centre\.css'\)/, 'the build carries the sheet');
});
