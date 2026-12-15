'use strict';
/* The chosen face has to leave the create screen.

   A manager is one man for the whole career: the office header and the manager file already drew him
   from the bank, and the press room and the news wire now do too - the same portrait, the same crop,
   wherever the game puts his name. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, 'src', name), 'utf8');
const frames = JSON.parse(fs.readFileSync(path.join(root, 'src', 'media', 'faces', 'frames.json'), 'utf8'));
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
  const entry = read('career-entry.js');
  assert.match(entry, /const frame=face\.frame\|\|\[40,18,340\]/, 'a portrait drawn by its own frame, not a fixed window for every face');
  assert.match(entry, /bust==='head'\?`\$\{frame\[0\]\} \$\{frame\[1\]\} \$\{frame\[2\]\} \$\{frame\[2\]\}`/, 'the head view is the face’s square');
  assert.match(entry, /portrait\(\{\.\.\.p,faceId:f\.id\},'bust'\)/, 'the face strip shows the whole bust, so no head is cut in the picker');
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
