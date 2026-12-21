/* The competition centre reads across a desk: one band for the competition, one bar for the
   controls, a standings table that stays a table, and cup rounds and dugouts in grids. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');
const room = read('competition-room.js');
const cups = read('cup-circuit.js');
const dugouts = read('technical-area.js');
const css = read('office.css');

test('the competition head is a band and a bar, not five stacked strips', () => {
  assert.match(room, /<header class="comp-band">/, 'the competition is stated in one band');
  const band = room.slice(room.indexOf('<header class="comp-band">'), room.indexOf('<div class="comp-bar">'));
  assert.match(band, /<h2>\$\{e\(n\)\} <span>\$\{e\(competition\)\}<\/span><\/h2>/, 'nation and competition on one line');
  assert.match(band, /class="comp-band-meta"/, 'clubs, round, date and the trail share one meta line');
  assert.match(band, /class="comp-code"/, 'and the association code sits in the band');
  assert.doesNotMatch(room, /class="comp-hero"/, 'the 170px cover is gone');
  assert.doesNotMatch(room, /class="comp-tools"/, 'the picker no longer owns a row of its own');
  assert.doesNotMatch(room, /class="org-agenda comp-note"/, 'nor does the offline status own a padded bar');
});

test('the bar carries the picker, the seven views and the atlas', () => {
  const bar = room.slice(room.indexOf('<div class="comp-bar">'));
  assert.match(bar, /<label class="comp-picker"><span>Association<\/span><select data-comp-country>/, 'the association picker survives');
  assert.match(bar, /<nav class="comp-tabs" aria-label="Competition views">/, 'the views live in the bar');
  assert.match(bar, /comp-tabs-main/, 'weekly four first');
  assert.match(bar, /comp-tabs-records/, 'record books second');
  assert.match(bar, /<button data-life="go" data-v="atlas">Atlas<\/button>/, 'atlas is still one click');
  assert.match(bar, /data-offline-status/, 'and the offline line is kept, small, in the bar');
});

test('the standings stay a sortable table with every column and a clear explanation', () => {
  assert.match(room, /<table data-sort-table="standings" data-tl-table="cards" data-tl-layout="table">/, 'sorting is kept');
  assert.match(room, /\['#', 'Club', 'GP', 'W', 'D', 'L', 'GS', 'GC', 'GD', 'Pts', 'Last five'\]/, 'all eleven columns are still there');
  assert.match(room, /class="comp-panel-dek">Every club’s record at a glance/, 'the page tells the manager what the table contains');
  assert.match(room, /class="comp-count">\$\{field\.rows\.length\} clubs/, 'the table shows its scope');
  assert.doesNotMatch(room, /<div class="comp-board"><header>/, 'the panel no longer repeats the band');
  assert.match(room, /class="comp-scroll" tabindex="0"/, 'and a phone can still scroll every statistic');
});

test('competition navigation uses descriptive section names', () => {
  assert.match(room, /\['Table', 'Standings'\]/);
  assert.match(room, /\['Players', 'Player stats'\]/);
  assert.match(room, /\['Bench', 'Manager directory'\]/);
  assert.match(room, /\['Book', 'Season archive'\]/);
  assert.match(room, /\['Bench', 'Manager directory'\]/);
  assert.match(room, /\['Honours', 'Honours'\]/);
  assert.match(room, /'Association records' : major \? 'Premier League'/, 'the hero context changes for archive views');
  assert.match(room, /class="comp-panel-dek">Browse the season round by round/);
  assert.match(room, /class="comp-panel-dek">Rank players by goals, assists or goalkeeper clean sheets/);
});

test('a cup is a card with group grids and paged rounds', () => {
  assert.match(cups, /<article class="cup-card">/, 'one card per competition');
  assert.match(cups, /<div class="cup-groups">/, 'groups are a grid, not a paragraph of names');
  assert.match(cups, /<div class="cup-rounds" data-wire-stream="cup" data-wire-key="cup:\$\{e\(c\.key \|\| c\.title\)\}" data-wire-size="4" data-wire-size-phone="2" data-wire-noun="rounds">/, 'rounds page four at a time on a desk, two on a phone, keyed per competition');
  assert.match(cups, /data-cup-match="\$\{e\(f\.key\)\}"/, 'entering a cup tie is unchanged');
  assert.doesNotMatch(cups, /<details open class="org-agenda">/, 'the long open disclosure is gone');
  assert.match(cups, /class="cup-card cup-cabinet"/, 'the trophy cabinet is kept, as a card');
});

test('the dugout directory is one row per club, paged, with each appointment history paged too', () => {
  assert.match(dugouts, /<div class="dugout-grid" data-wire-stream="dugouts" data-wire-key="dugouts:\$\{e\(n\)\}" data-wire-size="12" data-wire-size-phone="8" data-wire-noun="clubs">/, 'twenty clubs page twelve and eight');
  assert.match(dugouts, /<h3>\$\{e\(club\)\}<\/h3>/, 'the club leads the row');
  assert.match(dugouts, /data-wire-stream="bench" data-wire-key="bench:\$\{e\(club\)\}" data-wire-size="4" data-wire-size-phone="3" data-wire-noun="appointments"/, 'appointment history pages per club');
  assert.match(dugouts, /data-life="apply" data-v="\$\{e\(club\)\}">Apply for job</, 'the apply button survives');
  assert.match(dugouts, /class="dugout-open">Caretaker in charge/, 'a club without a manager still says so');
});

test('the desk rules are the only place the table is tightened', () => {
  assert.match(css, /@media\(min-width:721px\)\{[\s\S]{0,120}\.comp-room \.comp-board td,\.comp-room \.comp-board th\{padding:3px 6px\}/, 'desk rows are tightened from 721px');
  assert.match(css, /@media\(max-width:720px\)\{[\s\S]{0,220}\.comp-room \.comp-board td,\.comp-room \.comp-board th\{padding:0\}/, 'the phone card layout keeps its own padding');
  assert.match(css, /\.comp-room \.comp-board td\[data-label\]::before\{display:inline/, 'a phone reads the numbers as one labelled line');
  assert.match(css, /@media\(min-width:1100px\)\{[\s\S]{0,120}\.cup-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/, 'two competitions across a desk');
  assert.match(css, /@media\(min-width:1100px\)\{\.dugout-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}\}/, 'and two dugout rows');
});
