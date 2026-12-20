const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const entry = fs.readFileSync(path.join(root, 'src', 'career-entry.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src', 'entry.css'), 'utf8');
const ambitions = fs.readFileSync(path.join(root, 'src', 'ambitions.js'), 'utf8');
const block = entry.slice(entry.indexOf('/* ---- Confirm your journey'));

test('confirm your journey follows the reference sheet', () => {
  // The rail finishes on the fourth step, with the first three ticked.
  assert.ok(entry.includes('cvBar(3)'), 'the confirm page marks the fourth step as current');
  assert.ok(entry.includes("i<current?'done':i===current?'active':'next'"), 'the rail derives done, current and next from one index');
  assert.ok(entry.includes('class="cf2'), 'the page carries its own scene and cards');

  // Headline, red rule and the one sentence lead.
  assert.ok(entry.includes('<h1><span>Confirm</span><span>Your <em>Journey</em></span></h1>'), 'the headline reads Confirm, then Your Journey');
  assert.ok(block.includes('Review your choices and start your story in the Touchline world.'), 'the lead is the sheet copy');
  assert.ok(css.includes('.cf2-intro h1 em{font-style:normal;color:var(--ui-accent)}'), 'the accent word is red');

  // Two columns: the headline at the left, the review at the right.
  assert.ok(css.includes('grid-template-columns:minmax(0,40.5fr) minmax(0,59.5fr)'), 'the body is the two column sheet with shrink-safe tracks');
  assert.ok(block.includes('class="cf2-intro"') && block.includes('class="cf2-review"'), 'the intro and the review sit in their own columns');

  // The manager card: portrait, name, nation, age and the licence crest.
  for (const label of ['Your Manager', 'Starting Ambition', 'Life Circumstance', 'Starting Situation', 'World &amp; Location', 'What You Carry']) {
    assert.ok(block.includes(label), `${label} is one of the six cards`);
  }
  assert.ok(block.includes("portrait(p,'head')"), 'the manager card carries the portrait');
  assert.ok(block.includes('Age ${p.age}'), 'the manager card carries the age');
  assert.ok(block.includes('class="cf2-crest"'), 'the licence crest sits at the right of the manager card');
  assert.ok(block.includes('${esc(a.label)}') && block.includes('${esc(sit.label)}'), 'the ambition and the situation come from the chosen state');

  // The situation card carries the facts, the location card the three.
  for (const label of ['Starting Money', 'Housing', 'Weekly Income', 'Arrears', 'Dependants', 'Health']) {
    assert.ok(block.includes(`'${label}'`), `${label} is listed in the situation card`);
  }
  for (const label of ['Starting Country', 'Starting City', 'Home District']) {
    assert.ok(block.includes(`<span>${label}</span>`), `${label} is listed in the location card`);
  }
  assert.ok(block.includes('W.money(missionMoney(),moneyNation())'), 'the money is the money the career starts with');
  assert.ok(block.includes('AMB.homeLabel(circ)'), 'the housing reads the chosen home');
  assert.ok(block.includes('csDependants()'), 'the dependants read the manager file');

  // The last card says what the start carries, in the situation's own words.
  assert.equal((ambitions.match(/difficulty/gi) || []).length, 0, 'no difficulty survives in the data');
  assert.ok(block.includes('eff.what'), 'the card carries the situation sentence');
  assert.ok(block.includes('(eff.gives||[]).map'), 'and the chips the manager is taking on');
  assert.ok(block.includes('cfIcon(\'scales\'') || block.includes("cfIcon('scales'"), 'the scales icon is drawn');

  // The promise bar and the start button.
  assert.ok(block.includes("You're ready to begin.") && block.includes('lifestyle, job, housing, relationships and career path'), 'the promise text is the sheet copy');
  assert.ok(block.includes('Start My Journey'), 'the button is named for the sheet');
  assert.ok(block.includes('<button type="submit" class="cv2-go cf2-go">'), 'the start button submits the career');
  assert.ok(block.includes('class="cf2-play"') && block.includes('M8 4.6 19.4 12 8 19.4V4.6Z'), 'the play mark is drawn');
  assert.ok(!block.includes('\u2192'), 'no arrow glyph can creep into the button');

  // The type never uses dashes.
  assert.ok(!/[\u2013\u2014]/.test(block), 'no en or em dashes on the confirm page');
});

test('the last press starts the career it just reviewed', () => {
  const at = entry.indexOf("if(screen==='confirm')");
  const submit = entry.slice(at, at + 420);
  assert.ok(submit.includes('create({...p,path:chosenAmbition().path,ambition:chosenAmbition().id'), 'the confirmed state is the career that gets created');
  assert.ok(submit.includes('takeover:chosenAmbition().id===\'existing\'?club:null'), 'a takeover career carries the club that was chosen on the way in');
  assert.ok(submit.includes('circumstances:{...circ}'), 'and the circumstances it reviewed');
  assert.ok(entry.includes("if(screen==='circumstances'){const saved=draftSave();return confirmScreen(saved);}"), 'the circumstances page saves the manager and opens the confirm screen');
  assert.ok(block.includes('cf2-body') && css.includes('.cf2-foot{'), 'the foot sits below the review, not inside it');
});
