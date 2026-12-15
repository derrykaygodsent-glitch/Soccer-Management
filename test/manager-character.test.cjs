'use strict';
/* Personality and language: the two things on the create form that used to be decoration.

   Personality was a locked tab because the game only modelled a manager's style after a dozen press
   answers; preferred language was stored and read by nothing. Both now move real numbers - the three
   trust readings a career opens with and, on the first job, the dressing room in a country whose
   language the manager does not speak. Media reputation is not one of them: that is earned. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const C = require('../src/manager-character');
const W = require('../src/manager-life');

const root = path.resolve(__dirname, '..');
const entry = fs.readFileSync(path.join(root, 'src', 'career-entry.js'), 'utf8');
const profile = extra => ({
  name: 'Jo', age: 28, gender: 'Female', nation: 'England', job: 'Corporate official', marital: 'Single', children: [],
  skin: 'Brown', face: 'Oval', hair: 'Short crop', beard: 'None', height: 174, build: 'Medium', attire: 'Track jacket', accessory: 'None',
  ambition: 'own', circumstances: { money: 'steady', home: 'rented' }, ...extra
});

test('every temperament and every press manner states exactly what it moves', () => {
  assert.equal(C.TEMPERAMENTS.length, 4, 'four ways to carry the job');
  assert.equal(C.PRESS_MANNER.length, 3, 'three ways to take a microphone');
  for (const list of [C.TEMPERAMENTS, C.PRESS_MANNER]) {
    assert.equal(new Set(list.map(x => x.id)).size, list.length, 'ids are unique');
    for (const x of list) {
      assert.ok(String(x.label || '').trim(), `${x.id} is named`);
      assert.ok(String(x.line || '').trim(), `${x.id} is described`);
      const keys = Object.keys(x.note);
      assert.ok(keys.length, `${x.id} moves something`);
      for (const k of keys) assert.ok(['boardTrust', 'supporterTrust', 'dressingRoom'].includes(k), `${x.id} only moves a reading a career keeps (${k})`);
      assert.ok(keys.every(k => Number.isInteger(x.note[k]) && x.note[k] !== 0), `${x.id} moves whole points`);
      assert.match(C.noteText(x.note), /\b(board|supporter|dressing)/i, `${x.id} says which reading it moves`);
    }
  }
  /* Media reputation is the one number a form must not hand out: it is what the record earned. */
  assert.ok(!('reputation' in C.READING_NAMES), 'reputation is not a form field');
  assert.ok(Object.values(C.TEMPERAMENTS.concat(C.PRESS_MANNER)).every(x => !('reputation' in x.note)), 'no choice awards reputation');
});

test('the two choices add up, and an unknown id falls back instead of throwing', () => {
  const steady = C.shifts({ temperament: 'steady', pressManner: 'open' });
  assert.deepEqual(steady, { boardTrust: 1, supporterTrust: 5, dressingRoom: 2 }, 'even-handed plus an open manner');
  const players = C.shifts({ temperament: 'players', pressManner: 'guarded' });
  assert.deepEqual(players, { boardTrust: 0, supporterTrust: 0, dressingRoom: 8 }, 'the room first, the press kept at arm’s length');
  assert.deepEqual(C.shifts({ temperament: 'boards', pressManner: 'open' }), steady, 'an unknown temperament reads as even-handed');
  const fallback = C.shifts({});
  assert.deepEqual(fallback, steady, 'an empty profile starts even-handed and open');
  assert.equal(C.labelOf({}), 'Even-handed');
  assert.equal(C.mannerOf({ temperament: 'players' }), 'Open');
});

test('the career opens with the readings the choices describe, and never with a bought reputation', () => {
  const base = W.create(profile({}), 'steady-open');
  assert.equal(base.media.dressingRoom, 52, '50 plus two');
  assert.equal(base.media.boardTrust, 51, '50 plus two minus one');
  assert.equal(base.media.supporterTrust, 55, '50 plus two plus three');
  assert.equal(base.media.reputation, 12, 'a corporate official is still unknown: the standing decides that');
  const room = W.create(profile({ temperament: 'players', pressManner: 'straight' }), 'players-straight');
  assert.equal(room.media.dressingRoom, 58);
  assert.equal(room.media.boardTrust, 45, '50 minus three minus two');
  assert.equal(room.media.supporterTrust, 53, '50 plus one plus two');
  assert.equal(room.media.reputation, base.media.reputation, 'two different men with the same record start equally unknown');
  for (const s of [base, room]) for (const k of ['boardTrust', 'supporterTrust', 'dressingRoom']) assert.ok(s.media[k] >= 1 && s.media[k] <= 99, `${k} stays a readable score`);
});

test('a first job in your own language is worth part of a dressing room, and one in another tongue costs it', () => {
  assert.equal(C.tongue('England'), 'English');
  assert.equal(C.tongue('Brazil'), 'Portuguese');
  assert.equal(C.tongue('Nowhere'), 'English', 'a country the map has never heard of falls back to English');
  assert.equal(C.languageShift({ nation: 'England', lang: 'English' }, 'Spain'), C.LANGUAGE_FOREIGN, 'an Englishman in Spain starts with a job to do');
  assert.equal(C.languageShift({ nation: 'England', lang: 'Spanish' }, 'Spain'), C.LANGUAGE_AT_HOME, 'a manager who already speaks the room');
  assert.equal(C.languageShift({ nation: 'Ghana', lang: 'Twi' }, 'Ghana'), C.LANGUAGE_FOREIGN, 'English is not the same as the tongue he chose');
  assert.equal(C.languageShift({ nation: 'England' }, 'Nowhere'), 0, 'no language rule is applied to a country the map does not know');
  assert.ok(C.LANGUAGE_AT_HOME > 0 && C.LANGUAGE_FOREIGN < 0, 'one helps, one costs');
});

test('the first appointment reads the language and says so in the post', () => {
  const src = fs.readFileSync(path.join(root, 'src', 'manager-life.js'), 'utf8');
  assert.match(src, /C\.languageShift\(s\.profile,nation\)/, 'the club’s country is measured against the manager’s language when he is appointed');
  assert.match(src, /s\.media\.dressingRoom=Math\.max\(1,Math\.min\(99,\(s\.media\.dressingRoom\?\?50\)\+shift\)\)/, 'the dressing room moves by that amount, inside the readable range');
  assert.match(src, /Your first talks go through the assistant until the words land/, 'a manager working in another tongue is told, in the mail, on the day');
  assert.match(src, /Your first team talk needs no translator/, 'and one who shares the language is told that too');
  assert.match(src, /Character\(\)\.shifts\(p\)/, 'the personality choices are applied when the career is created');
});

test('the create screen offers Personality as a real section, and Next walks through it', () => {
  assert.ok(entry.includes("['personality','Personality','head']"), 'Personality is a section in the file nav');
  assert.ok(entry.includes('data-section="${k}"'), 'and the nav renders it as a real section, not a locked tab');
  assert.ok(!entry.includes('data-entry="cvLater"'), 'the locked tab is gone');
  assert.ok(entry.includes("const CV_FILE=['personal','background','profile','personality','life']"), 'Next visits it in order');
  assert.ok(entry.includes('name="temperament"') && entry.includes('name="pressManner"'), 'both choices are on the panel');
  assert.ok(entry.includes('role="radiogroup" aria-label="Temperament"') && entry.includes('role="radiogroup" aria-label="Press manner"'), 'each choice is a radio group');
  assert.ok(entry.includes('C.TEMPERAMENTS') && entry.includes('C.PRESS_MANNER'), 'the panel reads the one table');
  assert.ok(entry.includes('chip(x.note)') && entry.includes("class=\"cv3-delta"), 'each choice prints what it moves, as a signed delta');
  assert.ok(entry.includes("cvSummaryRow('head','Personality'"), 'the summary names the temperament');
  assert.ok(entry.includes("temperament:'steady',pressManner:'open'"), 'a file opens even-handed unless it says otherwise');
  const css = fs.readFileSync(path.join(root, 'src', 'entry.css'), 'utf8');
  assert.ok(css.includes('.cv3-quad') && css.includes('.cv3-delta'), 'the temperament grid and its consequences are styled');
  assert.ok(css.includes('.cv2-panel{max-height:'), 'a long section scrolls inside its own panel instead of under the Continue bar');
});

test('the manager file keeps the temperament, the manner and the language', () => {
  const p = profile({ lang: 'French', temperament: 'media', pressManner: 'guarded' });
  const s = W.create(p, 'file');
  assert.equal(s.profile.lang, 'French');
  assert.equal(s.profile.temperament, 'media');
  assert.equal(s.profile.pressManner, 'guarded');
  /* Loading a saved manager must bring the choices back with the face and the name. */
  const here = path.join(root, 'src', 'manager-life.js');
  const src = fs.readFileSync(here, 'utf8');
  assert.match(src, /IDENTITY=\[[^\]]*'temperament','pressManner'/, 'the reuse list keeps both choices');
  assert.match(src, /'faceId'/, 'and the chosen face');
  const profileSrc = fs.readFileSync(path.join(root, 'src', 'manager-profile.js'), 'utf8');
  assert.match(profileSrc, /\["Language", p\.lang/, 'the profile lists the language');
  assert.match(profileSrc, /\["Temperament"/, 'and the temperament');
  const built = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(built.includes('TLManagerCharacter'), 'the one-page build carries the module');
});
