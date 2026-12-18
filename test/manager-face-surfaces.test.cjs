'use strict';
/* The chosen face has to leave the create screen.

   A manager is one man for the whole career: the office header and the manager file already drew him
   from the bank, and the press room and the news wire now do too - the same portrait, the same crop,
   wherever the game puts his name. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, 'src', name), 'utf8');
const cuts = JSON.parse(fs.readFileSync(path.join(root, 'src', 'media', 'faces', 'frames.json'), 'utf8'));
const frames = Object.fromEntries(Object.entries(cuts).map(([id, cut]) => [id, cut.frame]));
const onDisk = fs.readdirSync(path.join(root, 'src', 'media', 'faces')).filter(f => /\.jpg$/.test(f)).map(f => f.replace(/\.jpg$/, '')).sort();

test('every face owns a square of its own portrait, and the bank carries it to the game', () => {
  assert.deepEqual(onDisk, Object.keys(frames).sort(), 'one frame per face on disk');
  for (const [id, frame] of Object.entries(frames)) {
    assert.equal(frame.length, 3, `${id} is x, y and one side: a square`);
    const [x, y, side] = frame;
    assert.ok(side > 200, `${id} keeps enough of the head to read at thumbnail size`);
    assert.ok(x >= 0 && y >= 0 && x + side <= 420 && y + side <= 560, `${id} stays inside its 420x560 portrait`);
  }
  assert.ok(onDisk.includes('f2'), 'a female face is in the set');
  const built = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(built.includes(`"id":"f2","gender":"Female"`), 'the build ships the bank');
  assert.ok(built.includes('"frame":['), 'with the frame the crop measured');
  for (const [id, cut] of Object.entries(cuts)) assert.ok(cut.head >= 0.5 && cut.head <= 0.7, `${id} records how much of its frame the head fills`);
  const entry = read('career-entry.js');
  assert.match(entry, /const frame=face\.frame\|\|\[40,18,340\]/, 'a portrait drawn by its own frame, not a fixed window for every face');
  assert.match(entry, /const h=Math\.min\(560,Math\.max\(300,headPx\/0\.62\)\),w=h\*0\.75/, 'the thumbnail window is sized from the head, and is the shape of every tile');
  assert.match(entry, /portrait\(\{\.\.\.p,faceId:f\.id\},'bust'\)/, 'the face strip shows the whole bust, so no head is cut in the picker');
});

test('the portrait is photographed, not faded: one card, one head size, no shade or blur', () => {
  const entry = read('career-entry.js');
  assert.ok(!/radialGradient id="burn/.test(entry), 'the burned-in vignette is gone');
  assert.match(entry, /function faceScale\(p\)/, 'the screen scales the photograph, not the face');
  assert.match(entry, /0\.56\/head/, 'a face cut tighter is shown smaller so every head reads the same size');
  assert.match(entry, /role="img" aria-label="Manager portrait"><image/, 'the portrait is one plain image');
  const css = read('entry.css');
  const figure = (css.match(/\.cv2-figure\{[^}]*\}/) || [''])[0];
  assert.ok(figure, 'the create screen has one portrait card');
  assert.match(figure, /aspect-ratio:3\/4/, 'the card is the shape of the photograph');
  assert.match(figure, /border-radius:13px/);
  assert.doesNotMatch(figure, /mask-image|drop-shadow|blur/, 'no mask, no shadow, no blur: the photograph shows as it was shot');
  assert.match(css, /\.cv2-figure svg\{display:block;height:calc\(100% \* var\(--k,1\)\)/, 'the photograph scales inside a card that never changes size');
  assert.match(entry, /<div class="cv2-figure" style="--k:\$\{faceScale\(p\)/, 'the card carries its scale');
});

test('the press room shows the manager’s face, not his initials', () => {
  const press = read('football-press.js');
  assert.match(press, /function managerAvatar\(profile\)/, 'one helper draws him');
  assert.match(press, /entry\.portrait\(profile,bust\|\|'head'\)/, 'it reads the same bank as the create screen');
  assert.match(press, /\$\{managerAvatar\(s\.profile\)\}/, 'the conference presenter uses it');
  assert.match(press, /class="media-desk-head"/, 'the press desk header carries it too');
  assert.ok(!/media-avatar">\$\{e\(s\.profile\.name\.split/.test(press), 'the initials avatar for the manager is gone');
  const css = read('office.css');
  assert.match(css, /\.media-avatar-face\{/, 'the avatar is clipped to a circle');
  assert.match(css, /\.media-avatar-face svg[^}]*width:100%/, 'and the portrait fills it');
});

test('a story filed under the manager’s name carries his face', () => {
  const feed = read('meridian-feed.js');
  assert.match(feed, /const by=\(mark,name,desk,stamp=date\)=>\{const mine=/, 'the byline knows whose name it is');
  assert.match(feed, /pulse-by\$\{face\?' pulse-by-face'/, 'and marks the story as his');
  assert.match(feed, /by\('MW',s\.profile\.name,'Manager · Club announcement'/, 'the stories about him are filed under his name');
  const css = read('office.css');
  assert.match(css, /\.pulse-by-face>b\{/, 'the wire badge becomes a portrait');
});

test('the office and the manager file keep drawing the same man', () => {
  const office = read('managers-office.js');
  assert.match(office, /g\.TLCareerEntry\.portrait\(p, 'head'/, 'the office header portrait is the bank portrait');
  const profile = read('manager-profile.js');
  assert.match(profile, /g\.TLCareerEntry\.portrait\(p, null/, 'and the manager file shows the bust');
});
