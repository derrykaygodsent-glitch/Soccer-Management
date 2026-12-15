const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const entry = fs.readFileSync(path.join(root, 'src', 'career-entry.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src', 'entry.css'), 'utf8');

test('create manager follows the reference sheet', () => {
  // The rail, its four steps and the back action sit across the top.
  assert.ok(entry.includes('class="cv2-bar"'), 'the page carries its own bar');
  assert.ok(entry.includes("['Starting Ambition'],['Create Manager'],['Starting Circumstances'],['Confirm &amp; Start']"), 'the rail names the four steps in order');
  assert.ok(entry.includes('cvBar(1)'), 'the create page marks the second step as current');
  assert.ok(entry.includes("i<current?'done':i===current?'active':'next'"), 'the rail derives done, current and next from one index');
  assert.ok(entry.includes('data-entry="previous"'), 'Back returns to the ambitions');

  // Headline, lead and the red rule under it.
  assert.ok(entry.includes('<span>Create your</span><em>Manager</em>'), 'the headline is the two line statement from the sheet');
  assert.ok(css.includes('.cv2-rule{'), 'the red rule under the headline exists');

  // Appearance panel: the face bank, one real portrait per face, the chosen one ticked.
  assert.ok(entry.includes('cvFaces()'), 'the panel reads the bank');
  assert.ok(entry.includes("data-entry=\"cvPickFace\""), 'each face is a choice');
  assert.ok(entry.includes('class="cv2-facetick"'), 'the chosen face carries the tick');
  assert.ok(entry.includes('role="radiogroup"'), 'the row is a radio group');

  // Left file nav, the personal details panel and the summary.
  for (const label of ['Personal Details', 'Background', 'Manager Profile', 'Personality', 'Life & Interests']) assert.ok(entry.includes(label), `${label} is in the file nav`);
  assert.ok(entry.includes('Profile Summary') && entry.includes("cvSummaryRow('cap','Qualification'"), 'the summary lists qualification, experience, reputation and status');
  assert.ok(entry.includes("cvSummaryRow('team','Starting Status'"), 'the starting status comes from the chosen ambition');

  // The bar walks the file, then continues.
  assert.ok(entry.includes('data-entry="cvNext"'), 'Next walks the sections');
  assert.ok(entry.includes('data-entry="cvRandom"'), 'another face is one click away');
  assert.ok(entry.includes('class="cv2-go"') && entry.includes('type="submit"'), 'Continue submits the file');

  // Everything still arrives in the same career: name, nation, birth, background.
  for (const field of ['name="name"', "cvNationSelect('nation'", "cvNationSelect('homeNation'", "'dobD'", "'dobM'", "'dobY'", 'name="place"', 'name="gender"', 'name="job"', 'name="count"']) assert.ok(entry.includes(field), `${field} is part of the page`);
});

test('the create page is a single screen that clears the shell chrome', () => {
  assert.match(css, /\.cv2-mid\{[^}]*grid-template-columns:clamp\(146px,14vw,208px\)/, 'the file sits in three columns');
  assert.match(css, /\.cv2-foot\{[^}]*margin:0 var\(--pad-r\) clamp\(38px,5vh,62px\)/, 'the promise bar clears the cloud save row');
  assert.ok(!/[\u2013\u2014]/.test(entry), 'no en or em dashes in the page copy');
});
