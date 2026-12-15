const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const entry = fs.readFileSync(path.join(root, 'src', 'career-entry.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src', 'entry.css'), 'utf8');
const ambitions = fs.readFileSync(path.join(root, 'src', 'ambitions.js'), 'utf8');
const start = entry.indexOf('function circumstances(){');
const block = entry.slice(entry.indexOf('/* ---- Starting circumstances'), entry.indexOf('function confirmScreen'));

test('starting circumstances follows the reference sheet', () => {
  // The same four step rail, with the third step live.
  assert.ok(entry.includes('cvBar(2)'), 'the circumstances page marks the third step as current');
  assert.ok(start > 0 && block.includes('class="cv2 cs2"'), 'the page carries its own scene and bar');
  assert.ok(block.includes('data-entry="editManager"'), 'the manager card can reopen the manager file');

  // The headline is two lines, and only the last word carries the accent.
  assert.ok(block.includes('<h1><span>Set your</span><span>Starting <em>Circumstances</em></span></h1>'), 'the headline reads Set your, then Starting Circumstances');
  assert.ok(css.includes('#careerEntry .cs2-head h1{'), 'the headline rule outranks the shell heading');
  assert.ok(css.includes('.cs2-head h1 em{font-style:normal;color:var(--ui-accent)}'), 'the accent word is red');

  // Three columns: the manager card, the six situations, the three panels.
  assert.ok(css.includes('grid-template-columns:24.5fr 41.3fr 34.1fr'), 'the body is the three column sheet');
  assert.ok(block.includes('class="cs2-left"') && block.includes('class="cs2-mid"') && block.includes('class="cs2-right"'), 'card, situations and panels sit in their own columns');
  assert.ok(block.includes('<section class="cs2-mid">'), 'the headline and the six rows share the middle column');

  // Four situations, each a radio card with an icon, a line and a photo.
  for (const label of ['Modest Life', 'With a Side Business', 'High Expectations', 'A Tough Start']) {
    assert.ok(ambitions.includes(`label:'${label}'`), `${label} is a situation`);
  }
  for (const gone of ['Comfortable Start', 'Family Responsibilities']) {
    assert.ok(!ambitions.includes(`label:'${gone}'`), `${gone} is removed, not hidden`);
    assert.ok(!block.includes(gone), 'and it is not named on the page either');
  }
  const situations = ambitions.slice(ambitions.indexOf('const situations=['), ambitions.indexOf('const plain='));
  assert.equal((situations.match(/\{id:'/g) || []).length, 4, 'there are four situations');
  assert.ok(!block.includes('cs2-chip') && !block.includes('cs2-chips'), 'the cards carry no chip captions: the line under the name is enough');
  assert.ok(block.includes('data-entry="csPick"') && block.includes('aria-pressed='), 'each situation is a pressed radio card');
  assert.ok(block.includes('class="cs2-opt-photo"'), 'each situation carries a photo strip');
  assert.ok(css.includes('.cs2-opt-photo{position:absolute;top:0;right:0;bottom:0;width:27%'), 'the photo strip runs the full height of the row');

  // The starting situation panel lists the facts, including what pays and what is owed.
  for (const label of ['Starting Money', 'Housing', 'Weekly Income', 'Arrears', 'Dependants', 'Relationship Status', 'Health', 'Patience']) {
    assert.ok(block.includes(`<span>${label}</span>`), `${label} is listed in the situation panel`);
  }
  assert.ok(block.includes('data-cs-money') && block.includes('data-cs-home'), 'money and housing update with the chosen situation');

  // Difficulty is gone from the screen and from the money: the four situations are the dial.
  for (const id of ['story', 'balanced', 'hard', 'legend']) {
    assert.ok(!ambitions.includes(`{id:'${id}'`), `${id} is removed`);
  }
  assert.ok(!block.includes('csDiff') && !block.includes('cs2-diff'), 'no difficulty control is left on the page');
  assert.ok(!entry.includes('AMB.difficulty'), 'nothing in the flow reads a difficulty');
  assert.ok(!block.includes('Difficulty'), 'the word is not on the screen');
  assert.ok(block.includes('function csRoad()'), 'the road panel takes its place and explains the choice');

  // World and location: country, city and district.
  for (const name of ['csNation', 'csDistrict']) {
    assert.ok(block.includes(`name="${name}"`), `${name} is on the page`);
  }
  assert.ok(block.includes("sel('csCity','Starting City'"), 'the city select is built from the same helper');
  assert.ok(block.includes('name="${name}"'), 'every select is named for the form');
  assert.ok(block.includes('World &amp; Location'), 'the location panel keeps its heading');

  // The promise bar and the drawn arrow on Continue, the third stage's own step.
  assert.ok(block.includes('class="cv2-foot cs2-foot"'), 'the promise bar is at the foot');
  assert.ok(block.includes('You can still change parts of your circumstances later'), 'the promise text is the sheet copy');
  assert.ok(block.includes('class="cv2-go cs2-go"'), 'the action is the red button');
  assert.ok(block.includes('>Continue ${cvIcon(\'arrow\',20)}</button>'), 'the third stage is the way on, not a second save');
  assert.ok(!block.includes('\u2192'), 'no arrow glyph can creep into the button');
  assert.ok(block.includes("cvIcon('arrow',20)"), 'the arrow is drawn');

  // The type never uses dashes.
  assert.ok(!/[\u2013\u2014]/.test(block), 'no en or em dashes in the circumstances page');
});

test('circumstances keeps the chosen situation and its money in step', () => {
  assert.ok(entry.includes("if(cmd==='csPick')"), 'picking a situation writes to the career state');
  assert.ok(entry.includes('circ.money=s.money;circ.home=s.home;'), 'the money and housing factors follow the situation');
  assert.ok(!entry.includes('circ.difficulty'), 'no difficulty is written to the career state');
  const refresh = entry.slice(entry.indexOf('function csRefresh(){'), entry.indexOf('function csMoney(){'));
  assert.ok(refresh.includes('csRows()') && refresh.includes('csFacts()') && refresh.includes('csWorld()'), 'every panel refreshes together');
  assert.ok(entry.includes('AMB.cashFactor(circ)'), 'starting money reads the situation');
  assert.ok(!entry.includes('difficultyFactor'), 'and nothing else moves it');

  // A chosen card keeps its colour under the mouse, and no card is asked to explain itself.
  assert.ok(css.includes('#careerEntry .cv2 .cs2-opt.is-on:is(:hover,:focus,:focus-visible,:active)'), 'the selected card wins over the global hover rule');
  assert.ok(!block.includes('data-tip="${esc(s.what)}"'), 'a card does not lecture on hover');
  assert.ok(!block.includes('aria-describedby="csTip-'), 'and it does not carry a hidden duplicate of its line');

  // Only the controls that have no words carry a caption: the pencil and the i in a circle.
  assert.ok(block.includes('class="cs2-edit" data-entry="editManager" aria-label="Change the manager" data-tip="'), 'the pencil says what it changes');
  assert.ok(block.includes('class="cs2-info" data-tip="The district'), 'the district info mark says what it holds');
  const tips = block.match(/data-tip="/g) || [];
  assert.equal(tips.length, 3, 'three captions on the stage: the pencil, the district mark and the road mark');
  assert.ok(entry.includes("tip.className='entry-tip'"), 'one caption element is placed by script, outside the clipping panels');
  assert.ok(entry.includes("start.addEventListener('mouseover',e=>tipShow(e.target))"), 'it opens on hover');
  assert.ok(entry.includes("start.addEventListener('focusin',e=>tipShow(e.target))"), 'and on keyboard focus');

  // The manager file is saved on the step that creates it, not on the step that follows.
  assert.ok(entry.includes("const draftKey='touchline.manager.draft.v2'"), 'the manager can be saved before a career starts');
  assert.ok(entry.includes('   draftSave();\n   return circumstances();}'), 'Save and continue on the Create Manager page writes the manager file');
  assert.ok(entry.includes('Save and continue ${cvIcon'), 'and the button is the one on the manager page');

  // Back walks the flow backwards, with the file as it was left.
  assert.ok(entry.includes("if(screen==='circumstances')return editor();"), 'Back on the circumstances returns to the manager page, not to a picker');
  assert.ok(entry.includes("if(screen==='confirm')return circumstances();"), 'and Back on the review returns to the circumstances');
});
