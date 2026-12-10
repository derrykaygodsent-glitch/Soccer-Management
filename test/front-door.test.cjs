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
  assert.match(console_, /#careerStart\[data-entry="menu"\] \.fd-hubs\{[^}]*align-content:stretch/,
    'and the hub column fills that row');
  assert.match(console_, /#careerStart\[data-entry="menu"\] \.fd-hub\{[^}]*height:100%/,
    'the cards fill the column rather than staying at a fixed size');
  assert.match(console_, /@media \(max-height:830px\)/, 'a genuinely short window trims paddings and gaps');
});
