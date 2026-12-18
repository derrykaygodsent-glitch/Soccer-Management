/* The Wire reads like a desk newspaper: written dates, a two-column spread, and a standings rail
   that shows the top eight and the manager's own club rather than the whole division. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');
const feed = read('meridian-feed.js');
const css = read('office.css');

test('every story dateline is written out for people, not handed a machine date', () => {
  assert.match(feed, /const dayText=d=>\{[^}]*toLocaleDateString\('en-GB',\{day:'numeric',month:'short',year:'numeric'[^}]*\}/, 'one helper writes the date');
  const raw = feed.match(/date=\$\{W\.date\([^)]*\)\}/g) || [];
  assert.deepEqual(raw, [], 'no dateline still prints the raw W.date value');
  assert.match(feed, /date=dayText\(W\.date\(s\.day\)\)/, 'even the breaking banner is written out');
  assert.match(feed, /stamp=date\)=>/, 'a story header falls back to that written date');
  assert.doesNotMatch(feed, /,\s*W\.date\(/, 'no byline hands the raw date to a header');
});

test('the desk spreads the Wire over two columns and keeps the banner and pager whole', () => {
  const desk = css.slice(css.indexOf('News & social'));
  assert.match(desk, /@media\(min-width:1100px\)[\s\S]{0,200}\.pulse \.pulse-stream\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/, 'two columns from 1100px');
  assert.match(desk, /\.pulse-stream>\.wire-breaking,\.pulse \.pulse-stream>\.wire-pager\{grid-column:1\/-1\}/, 'the banner and the pager span the spread');
  assert.match(desk, /\.world-service-cover\{height:118px\}/, 'covers are cut to column height');
  assert.match(desk, /\.pulse-cover\{min-height:150px\}/, 'and so is the wire cover');
  assert.match(desk, /@media\(max-width:1099px\)[\s\S]{0,200}\.world-service-cover\{height:clamp\(100px,26vw,170px\)\}/, 'a phone keeps its own cover height');
});

test('the standings rail is a glance: top eight, the manager s club marked, and a way to the full table', () => {
  assert.match(feed, /const rows=W\.table\(place,s\.day\),own=s\.club\?\.name,top=rows\.slice\(0,8\)/, 'the rail caps at eight');
  assert.match(feed, /class="wire-you"/, 'the own club is marked when it falls outside the eight');
  assert.match(feed, /class="wire-standings-foot">Top \$\{top\.length\} of \$\{rows\.length\} clubs · <button data-life="go" data-v="league">Full table<\/button>/, 'and the foot says what it is showing');
  assert.doesNotMatch(feed, /<table data-sort-table="wire-/, 'a rail that never moves is not a sorting table');
  assert.match(css, /tr\.wire-you/, 'the mark carries a colour');
});

test('the Terrace pages five posts on a desk and four on a phone', () => {
  const terrace = read('supporters-network.js');
  assert.match(terrace, /data-wire-stream="terrace"[^>]*data-wire-size="5" data-wire-size-phone="4"/, 'a five-post desk page keeps the talk under two folds');
});

test('the desk wire still declares its stream, pager and nouns', () => {
  assert.match(feed, /class="pulse-stream" data-wire-stream="wire" data-wire-key="wire:\$\{e\(tab\)\}"[^>]*data-wire-noun="stories"/);
  assert.match(read('wire-pager.js'), /wire-pager/, 'the pager builds the element the spread makes span');
});
