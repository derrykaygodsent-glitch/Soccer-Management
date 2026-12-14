/* The front door must be one photograph, edge to edge, on every window.
   These assertions exist because a padded overlay and a second still behind it
   left strips of another photograph down both edges of the screen. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const office = fs.readFileSync(path.join(root, 'src', 'office.css'), 'utf8');
const console_ = fs.readFileSync(path.join(root, 'src', 'console.css'), 'utf8');
const entry = fs.readFileSync(path.join(root, 'src', 'career-entry.js'), 'utf8');
const entryCss = fs.readFileSync(path.join(root, 'src', 'entry.css'), 'utf8');

test('the scene layer carries the front door photograph, once', () => {
  assert.match(office, /#careerScene\{[^}]*\{\{WORLD_HERO\}\}[^}]*\}/,
    'the scene layer is what paints the world behind the startup flow');
  const copies = (office.match(/\{\{WORLD_HERO\}\}/g) || []).length + (console_.match(/\{\{WORLD_HERO\}\}/g) || []).length;
  assert.equal(copies, 1, 'the photograph is embedded once, not once per screen');
});

test('no second image layer sits on top of the front door', () => {
  assert.doesNotMatch(entry, /fd-hero/, 'the overlay layer is gone, so nothing can be inset inside the scene');
  assert.doesNotMatch(console_, /fd-hero/, 'and its styles are gone with it');
});

test('the composition fills the window instead of shrinking into the top of it', () => {
  assert.match(console_, /#careerStart\[data-entry="menu"\] \.fd-body\{[^}]*flex:1 1 auto/,
    'the middle row absorbs the slack, so no dead band sits under the tiles');
  assert.match(console_, /#careerStart\[data-entry="menu"\] \.fd-hubs\{[^}]*align-content:center/,
    'and the hub column centres itself in that row rather than stretching thin');
  assert.match(console_, /#careerStart\[data-entry="menu"\] \.fd-hub\{[^}]*height:clamp\(/,
    'each card keeps one generous height, so four cards read as a column');
  assert.match(console_, /@media \(max-height:830px\)/, 'a genuinely short window trims paddings and gaps');
});

/* The entry pages size their photograph to the entry panel, and the panel is the
   width of the page's content box. A reserved scrollbar gutter on a page that
   never scrolls therefore narrowed the panel by fifteen pixels at 1440, and the
   photograph stopped fifteen pixels short of the right edge, showing the shell
   beneath it. Measured in the browser: the image box was 1425 wide in a 1440
   window on the manager, circumstances and confirm pages. */
/* Two navigation layers, not four. The career centre used to carry a bar of four
   actions, a column of four hub cards, and a rail of six tiles repeating both; the
   owner asked for the hubs in the bar and the actions in the cards, and no rail. */
test('the career centre offers each destination exactly once', () => {
  assert.doesNotMatch(entry, /fd-foot|fd-tile|fd-bell/, 'no bottom rail of tabs survives');
  const nav = entry.match(/<nav class="fd-nav"[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(nav, 'the bar still carries a menu');
  assert.deepEqual([...nav[1].matchAll(/link\('([a-zA-Z]+)','([^')]+)'/g)].map(m => m[2]),
    ['Life', 'Career', 'Club', 'Saves'], 'the bar is the career itself');
  const hubs = entry.match(/<nav class="fd-hubs"[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(hubs, 'the cards are still a list of doors');
  assert.deepEqual([...hubs[1].matchAll(/card\('([a-zA-Z]+)','([^')]+)'/g)].map(m => m[1] + ':' + m[2]),
    ['new:New career', 'archive:Load save', 'profiles:Manager file'],
    'the cards are the four ways into a career, in that order');
  assert.match(entry, /\?card\('resume','Continue'/, 'the card that resumes heads that column');
  assert.match(entry, /:card\('new','Continue'/, 'and with no career on the device it starts one');
});

test('a full bleed entry page never reserves a scrollbar gutter', () => {
  const rule = entryCss.match(/#careerStart\[data-entry=splash\][^{]*\{scrollbar-gutter:auto\}/);
  assert.ok(rule, 'the pages that own the window set the gutter to auto');
  for (const page of ['splash', 'editor', 'preparing', 'circumstances', 'confirm']) {
    assert.ok(rule[0].includes(`[data-entry=${page}]`), `${page} reaches the edge of the window`);
  }
  assert.ok(!/#careerStart\{scrollbar-gutter:stable\}/.test(entryCss), 'no blanket gutter rule can come back');
});

test('the entry photograph is sized by the panel, so the panel must be the window', () => {
  assert.match(entryCss, /\.cv2-photo img,\.cv2-photo \.entry-art\{[^}]*object-fit:cover/, 'the still fills its box without distortion');
  for (const page of ['editor', 'circumstances', 'confirm']) {
    assert.match(entryCss, new RegExp(`#careerStart\\[data-entry=${page}\\] #careerEntry\\{[^}]*padding:0`), `${page} gives the still the whole panel, with no inner padding`);
  }
});
