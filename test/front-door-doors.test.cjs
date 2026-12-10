/* What the front door may promise. Each door either does the thing it names or says why
   it cannot; nothing here may open a different screen than its label claims. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const entry = fs.readFileSync(path.join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
const menu = entry.slice(entry.indexOf(' function menu()'), entry.indexOf(' function paths()'));
const has = (haystack, needle, why) => assert.ok(haystack.includes(needle), `${why}: missing ${needle}`);

test('the career cards open the page they name', () => {
  has(entry, "{life:'household',careerDesk:'jobs',clubDesk:'club'}", 'each career door maps to a page inside the career');
  const route = entry.slice(entry.indexOf("if(['life','careerDesk','clubDesk']"));
  has(route, 'enter(slot,{view:{page}})', 'the door opens that page on the latest career');
});

test('Life no longer opens the manager creator', () => {
  assert.ok(!menu.includes("hub('blank','Life'"), 'the household card must not open the profile editor');
  has(menu, "hub('life','Life'", 'it opens the household');
});

test('doors that need a career are disabled and say why', () => {
  has(menu, 'const recent=latest(),saves=slots.length,hasCareer=!!recent,hasClub=!!recent?.club',
    'the menu knows what the device holds');
  has(menu, "hub('life','Life','Home, money, family, health.','life','fd-life',hasCareer?'':'Starts with a career')",
    'the household door waits for a career');
  has(menu, "hub('careerDesk','Career','Your job, your contract, the board.','career','fd-career',hasCareer?'':'Starts with a career')",
    'the career door waits for a career');
  has(menu, "(hasCareer?'Sign for a club first':'Starts with a career')",
    'the club door waits for a club, and says so');
  has(menu, "${lock?' disabled aria-disabled=\"true\"':''}",
    'a locked card is a disabled button, not a link');
});

test('Continue waits until there is something to continue', () => {
  has(menu, "['resume','Continue',saves>0,'No career on this device yet']", 'continue is gated on having a save');
  has(menu, "${on?'':` disabled aria-disabled=\"true\" title=\"${why}\"`}", 'and it renders as a disabled control');
});

test('every door has one job and its own label', () => {
  has(menu, "['new','New career'", 'creating a career says so');
  has(menu, "['archive','Load save'", 'loading a save says so');
  has(menu, "['profiles','Manager file'", 'the manager file opens the manager screen');
  has(entry, "if(cmd==='profiles')return profiles();", 'and that command is wired, not decorative');
});

test('the cards carry drawn game icons, not generic interface glyphs', () => {
  const icons = fs.readFileSync(path.join(__dirname, '..', 'src', 'home-icons.html'), 'utf8');
  for (const id of ['fd-life', 'fd-career', 'fd-club', 'fd-saves', 'fd-job', 'fd-found', 'fd-roads', 'fd-manager', 'fd-files']) {
    has(icons, `<symbol id="hc-i-${id}"`, `the ${id} icon is drawn in the sprite`);
  }
  const all = ['fd-life', 'fd-career', 'fd-club', 'fd-saves' + "'"].join('');
  assert.ok(!/hub\('[a-z]+','[A-Za-z ]+','[^']*','[a-z]+','(home|case|shield|bookmark)'/.test(menu),
    'no card falls back to a generic home, case, shield or bookmark glyph');
});
