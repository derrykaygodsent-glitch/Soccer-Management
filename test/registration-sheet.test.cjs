/* Registration is one sheet: a column per competition, one row per player, and the draft still
   saves per list however the selects are laid out. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');
const page = read('squad-registration.js');
const desk = read('manager-desk.js');
const css = read('office.css');

test('one sheet, one row per player, a column per competition', () => {
  assert.match(page, /<table class="player-directory kit-grid" data-sort-table="kit" data-tl-table="cards">/, 'the sheet is a single table');
  assert.match(page, /<th data-col="pref">Request<\/th>\$\{head\}/, 'name, position and request, then one header per list');
  const head = page.slice(page.indexOf('const head ='), page.indexOf('const body ='));
  assert.match(head, /cs\.map\(c => `<th scope="col">\$\{e\(c\.title\)\}<\/th>`\)/, 'a header per list');
  const body = page.slice(page.indexOf('const body ='), page.indexOf('const register ='));
  assert.match(body, /cs\.map\(c => \{/, 'and a cell per list for every player');
  assert.match(body, /data-kit-id="\$\{e\(p\.id\)\}" data-kit-list="\$\{e\(c\.title\)\}"/, 'each select names its player and its list');
  assert.doesNotMatch(page, /data-kit-list="\$\{e\(c\.title\)\}" data-cap[\s\S]{0,400}<table/, 'no longer one table per list');
});

test('a locked list still shows the number instead of hiding it', () => {
  assert.match(page, /class="kit-shut">\$\{!eligible\([^)]*\) \? '·' : nums\[p\.id\] \? '#' \+ nums\[p\.id\] : 'No shirt'\}/, 'a filed number is printed when the window is closed');
});

test('each list states its window, its count and its own file button', () => {
  const card = page.slice(page.indexOf('return `<article class="kit-list"'), page.indexOf('}).join(\'\');'));
  assert.match(card, /data-kit-list="\$\{e\(c\.title\)\}" data-kit-box="\$\{e\(c\.title\)\}" data-cap="\$\{c\.cap\}"/, 'the list box carries the key, cap and a stable box name');
  assert.match(card, /class="kit-state \$\{open \? 'is-open' : ''\}">\$\{rec \? 'Filed' : 'Provisional'\}/, 'filed or provisional');
  assert.match(card, /windowCard\(s, c, W\.date\)/, 'the windows are kept');
  assert.match(card, /data-kit-count>\$\{Object\.keys\(nums\)\.length\} of \$\{c\.cap\} selected/, 'the count survives');
  assert.match(card, /data-file-kit="\$\{e\(c\.title\)\}">Review &amp; file list/, 'and the file button names its list rather than relying on nesting');
  assert.match(card, /data-life="kitExplain"/, 'the explanation buttons stay');
});

test('the desk resolves a list by name, so the selects can live outside the card', () => {
  assert.match(desk, /function kitFields\(title\)\{return \[\.\.\.root\.querySelectorAll\('\[data-kit-id\]'\)\]\.filter\(i=>i\.dataset\.kitList===title\)\}/, 'fields are found by list name');
  assert.match(desk, /function kitBox\(title\)\{return \[\.\.\.root\.querySelectorAll\('\[data-kit-box\]'\)\]\.find\(x=>x\.dataset\.kitList===title\)\}/, 'so is the card');
  assert.match(desk, /const title=e\.target\.dataset\.kitList,fields=kitFields\(title\),box=kitBox\(title\)/, 'a change updates its own list only');
  assert.match(desk, /g\.TLKit\.refreshNumbers\(fields\)/, 'the duplicate guard runs over that list');
  assert.match(desk, /if\(b\.hasAttribute\('data-file-kit'\)\)\{const title=b\.dataset\.fileKit,numbers=shirtChoices\(kitFields\(title\)\)/, 'filing reads the same fields');
  assert.match(desk, /const el=kitBox\(b\.dataset\.kitJump\)/, 'a mail jump scrolls to the card');
});

test('search filters the sheet, not a list', () => {
  assert.match(desk, /const q=ev\.target\.value\.trim\(\)\.toLowerCase\(\),rows=Array\.from\(root\.querySelectorAll\('\.kit-grid tbody tr'\)\)/, 'the search filters the sheet rows');
  assert.match(desk, /const count=root\.querySelector\('\[data-kit-search-count\]'\)/, 'and states the range on the sheet');
});

test('the history is a paged log with written dates', () => {
  assert.match(page, /class="kit-history-log" data-wire-stream="kit" data-wire-key="kit:history" data-wire-size="12" data-wire-size-phone="8" data-wire-noun="lists"/, 'twelve lists on a desk, eight on a phone');
  assert.match(page, /const written = iso =>/, 'dates are written out');
  assert.doesNotMatch(page, /<span>\$\{W\.date\(r\.day\)\}<\/span>/, 'not machine dates');
});

test('a phone keeps the sheet a table so both lists stay reachable', () => {
  assert.match(css, /\.kit-table-card table\.kit-grid\{display:table;width:100%/, 'the sheet stays a table on a phone');
  assert.match(css, /\.kit-table-card \.directory-scroll\{overflow-x:auto\}/, 'and scrolls sideways rather than dropping a column');
  assert.match(css, /@media\(min-width:1100px\)\{\s*\.kit-lists\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/, 'two list cards across a desk');
});
