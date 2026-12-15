/* The door, every time.

   Opening the game is not the same as opening it once: the ident plays whenever the player
   arrives at the career centre, it can be ended by Space, Enter or a click anywhere, and its
   reveal is one timed gesture rather than a block that fades in. These assertions hold the
   three promises, because all three are things a reload used to quietly break. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const entry = fs.readFileSync(path.join(root, 'src', 'career-entry.js'), 'utf8');
const desk = fs.readFileSync(path.join(root, 'src', 'manager-desk.js'), 'utf8');
const console_ = fs.readFileSync(path.join(root, 'src', 'console.css'), 'utf8');

test('the ident plays whenever the career centre opens, and nowhere else', () => {
  assert.doesNotMatch(entry, /skipIdent/, 'there is no switch that skips the door');
  assert.doesNotMatch(desk, /skipIdent/, 'and nothing asks for one');
  assert.match(entry, /armSplash\(\);\s*\n\s*introTimer=setTimeout\(revealMenu,9500\);/, 'the door arms itself and holds');
  /* A reload of the tab keeps whatever screen of the flow it was on; the centre is the one place
     that opens at the door, because it is the one place the flow ends. */
  assert.match(entry, /\n if\(!flowRead\(\)\)splash\(\);\n\}/, 'the door is painted when the tab has nowhere to come back to');
  assert.match(entry, /if\(id==='menu'\)\{flowClear\(\);return;\}/, 'arriving at the career centre ends the flow, so the next visit starts at the door');
});

test('Space, Enter or a click anywhere ends the ident', () => {
  assert.match(entry, /function splashKey\(e\)\{[\s\S]*?e\.key!==' '&&e\.key!=='Spacebar'&&e\.key!=='Enter'[\s\S]*?revealMenu\(\)/, 'the spacebar and the Enter key both start the game');
  assert.match(entry, /function splashClick\(e\)\{[\s\S]*?if\(e\.target\.closest\?\.\('button,a,input,select,textarea,label,dialog'\)\)return;[\s\S]*?revealMenu\(\)/, 'a click on the photograph starts it, while the utilities keep their own jobs');
  assert.match(entry, /function disarmSplash\(\)\{[\s\S]*?removeEventListener\('keydown',splashKey,true\)[\s\S]*?removeEventListener\('click',splashClick,true\)/, 'the listeners leave with the door');
  assert.match(entry, /function revealMenu\(\)\{\s*\n\s*if\(screen!=='splash'\|\|revealing\)return;\s*\n\s*revealing=true;\s*\n\s*disarmSplash\(\);/, 'and once the ident is ending it cannot be ended twice');
  /* the prompt says what the player can actually do */
  assert.match(entry, /aria-label="Press to start"><span class="hud-key" aria-hidden="true">Space<\/span><span class="hud-prompt-label">Press to start<\/span><span class="hud-hint" aria-hidden="true">or click anywhere<\/span>/);
});

test('the name is introduced, letter by letter, then the rest of the line', () => {
  assert.match(console_, /\.door-word span\{\s*animation:door-letter[^}]*animation-delay:calc\(\.32s \+ var\(--order\) \* \.058s\)/, 'each letter arrives in its own turn');
  assert.match(console_, /@keyframes door-letter\{[\s\S]*?filter:blur\(14px\)[\s\S]*?\}/, 'and rises out of a blur, not a slide');
  assert.match(console_, /@keyframes door-rule\{from\{transform:scaleX\(0\)\}to\{transform:scaleX\(1\)\}\}/, 'a rule draws under the wordmark once it is whole');
  const order = ['door-rise .65s 1.18s', 'door-rise .65s 1.34s', 'door-rise .65s 1.5s'];
  for (const step of order) assert.ok(console_.includes(step), `the reveal steps in order: ${step}`);
  assert.doesNotMatch(console_, /\.door-ident\{[^}]*animation:hud-boot/, 'the lockup no longer boots as one block');
});

test('a player who asked for less motion gets the finished frame', () => {
  assert.match(console_, /@media \(prefers-reduced-motion:reduce\)\{\s*\n\s*\.door-ident,\.door-press,\.door-slot,\.door-brand,\.door-word span,\.door-word::after,\.door-year,\.door-tag,\.door-meta\{animation:none!important;opacity:1!important;transform:none!important;filter:none!important\}/, 'every staged element is shown at once');
  assert.match(console_, /#careerStart\[data-entry="splash"\] #careerScene::after\{animation:none!important\}/, 'and the scrim does not fade either');
});
