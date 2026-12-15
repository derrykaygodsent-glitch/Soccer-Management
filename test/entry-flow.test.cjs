'use strict';
/* Two promises about the onboarding: a reload keeps the player where he was, and the last steps
   lay themselves out on a phone instead of piling a sticky bar on top of the panels. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const entry = fs.readFileSync(path.join(root, 'src', 'career-entry.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src', 'entry.css'), 'utf8');

test('a reload returns to the same screen, and only the career centre opens on the splash', () => {
  assert.ok(entry.includes("const flowKey='touchline.entry.flow.v2';"), 'the flow keeps its place');
  assert.ok(entry.includes("sessionStorage.setItem(flowKey"), 'in the tab, so a new tab still starts at the door');
  for (const screen of ['ambitions', 'clubs', 'editor', 'circumstances', 'confirm', 'managers', 'archive', 'profiles', 'countries']) {
    assert.ok(entry.includes(`'${screen}'`), `${screen} is a screen worth coming back to`);
  }
  assert.ok(!entry.includes("flowScreens=['splash'"), 'the splash is never a place to come back to');
  assert.ok(entry.includes("if(id==='menu'){flowClear();return;}"), 'the career centre ends the flow, so it opens on the door again');
  assert.ok(entry.includes('function paint(id,kicker,title,body,opts={}){generation++;revealing=false;screen=id;flowWrite(id);'), 'every paint records the place it painted');
  assert.ok(entry.includes('if(!flowRead())splash();'), 'the door is shown only when there is nowhere to come back to');
  assert.ok(entry.includes('const flowSoon=()=>setTimeout(()=>flowWrite(screen),0);'), 'typing is recorded after the field has been written to the file');
  assert.ok(entry.includes("panel.addEventListener('input',flowSoon);"), 'so a name typed before a reload survives it');
  assert.ok(entry.includes('flowClear();}catch(err)'), 'a career that starts ends the flow for good');
  assert.ok(entry.includes('const screenAt={ambitions:()=>ambitions(),clubs:()=>clubPick()'), 'each recorded screen is rendered by the same function that drew it');
  for (const field of ['ambition', 'club', 'league', 'circ', 'path', 'p', 'step', 'cvSection']) {
    assert.ok(entry.includes(field), `${field} travels with the place`);
  }
});

test('the onboarding fits a phone: nothing floats on top of the panels', () => {
  // At the width where the columns stack, the promise bar is simply the last thing on the page.
  assert.ok(css.includes(' .cv2-foot{position:static;z-index:auto;flex-wrap:wrap;margin:10px 0 0;border-radius:12px}'), 'the foot stops sticking over the content');
  assert.ok(!css.includes('position:sticky;bottom:0;z-index:6;flex-wrap:wrap;margin-bottom:0'), 'the old sticky rule is gone, not overridden by luck');
  // On a phone the long promise line is hidden and the action takes the width.
  assert.ok(css.includes('.cv2-foot p,.cv2-foot .cv2-footico{display:none}'), 'the promise paragraph is a desktop nicety');
  assert.ok(css.includes('.cv2-foot .cv2-go,.cv2-foot .cs2-go,.cv2-foot .cf2-go{flex:1 1 100%;width:100%;min-width:0}'), 'the action is the width of the screen');
  // The display utilities have no business in the middle of a form.
  assert.ok(css.includes('#careerStart:is([data-entry=ambitions],[data-entry=clubs],[data-entry=circumstances],[data-entry=confirm],[data-entry=managers],[data-entry=archive],[data-entry=profiles],[data-entry=countries],[data-entry=preparing]) .display-controls{display:none}'), 'the cloud and full screen buttons leave the flow alone');
  // A fact label may take two lines instead of being cut.
  assert.ok(css.includes('.cs2-facts span{white-space:normal;line-height:1.25}'), 'no label is cut to Relationship Stat...');
});

test('every stacked screen can scroll its whole content', () => {
  for (const screen of ['circumstances', 'confirm']) {
    assert.ok(css.includes(`#careerStart[data-entry=${screen}]{overflow:auto}`), `${screen} scrolls`);
    assert.match(css, new RegExp(`#careerStart\\[data-entry=${screen}\\] #careerEntry\\{[^}]*height:auto`), `${screen} is allowed to grow`);
  }
  assert.ok(css.includes('.cf2-body{grid-template-columns:minmax(0,1fr)'), 'the review stacks');
  assert.ok(css.includes('.cs2-body{grid-template-columns:minmax(0,1fr)'), 'the circumstances stack');
});
