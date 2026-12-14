'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const Press = require('../src/football-press');
const Media = require('../src/media-conference');
const Confidence = require('../src/club-confidence');

global.TLClubUI = { esc: v => String(v), art: () => '' };
const source = file => fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8');

const start = (id, owner = false) => {
  const s = W.create({
    name: 'Nia Bell', age: 33, gender: 'Female', nation: 'Ambara', job: 'Community coach',
    marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'found',
  }, id);
  W.activate(s);
  s.club = { name: W.nations.Ambara[0], owner, appointed: 0 };
  s.press = { posts: [], pairs: {} };
  s.leagueScores ||= {};
  return s;
};
/* A fortnight of losses, in the record the confidence screens read. */
const badRun = s => {
  const Y = require('../src/season-turnover');
  const year = Y.season(s.day);
  for (let round = 1; round <= 4; round++) s.leagueScores[`${year}|${s.profile.nation}|1|${round}|1`] = { score: [0, 2] };
  return Confidence.formPoints(s);
};
const relations = (s, score) => {
  s.media = { boardTrust: 50, supporterTrust: 50, dressingRoom: 50, journalists: {}, personality: {}, history: [] };
  for (const who of ['maren-solberg', 'bastien-aubert']) s.media.journalists[who] = { score, interactions: 3 };
  return s;
};

test('the paper’s mood is read from the reporters you have actually dealt with', () => {
  const s = relations(start('narrative'), 0);
  assert.equal(Press.goodwill(s).score, 0);
  assert.equal(Press.narrative(s).label, 'Fair but watching');
  s.media.journalists['maren-solberg'].score = 5;
  s.media.journalists['bastien-aubert'].score = 4;
  const warm = Press.narrative(s);
  assert.equal(warm.tone, 'friendly');
  assert.equal(warm.label, 'In your corner');
  assert.equal(warm.allies, 2);
  s.media.journalists['maren-solberg'].score = -6;
  s.media.journalists['bastien-aubert'].score = -5;
  const cold = Press.narrative(s);
  assert.equal(cold.tone, 'hostile');
  assert.equal(cold.hostile, 2);
  // No relationships, no opinion: the paper is neutral rather than pretending.
  assert.equal(Press.narrative(start('narrative-empty')).tone, 'neutral');
  assert.ok(Media.journalists.length > 2, 'the reporters are the real ones');
});

test('a bad run is written by the paper’s mood, and the writing feeds the board', () => {
  const hostile = relations(start('run-hostile'), -6);
  const form = badRun(hostile);
  assert.ok(form.played >= 3 && form.points <= 2, 'the run is genuinely bad');
  const story = Press.pressRun(hostile);
  assert.ok(story, 'the paper writes about a bad run');
  assert.equal(story.tone, 'hostile');
  assert.equal(story.change, -3);
  assert.equal(hostile.media.boardTrust, 47, 'a hostile paper costs the manager board trust');
  const letter = hostile.mail.find(m => m.from === 'Meridian Wire' && m.topic === 'pressrun');
  assert.ok(letter, 'the report arrives in the inbox');
  assert.equal(letter.kind, 'notice');
  assert.match(letter.text, /run out of explanations/);
  // Fortnightly, not daily.
  assert.equal(Press.pressRun(hostile), null);

  const friendly = relations(start('run-friendly'), 6);
  badRun(friendly);
  const kind = Press.pressRun(friendly);
  assert.equal(kind.tone, 'friendly');
  assert.equal(kind.change, 1);
  assert.equal(friendly.media.boardTrust, 51, 'and a friendly one buys patience');
  assert.match(kind.text, /deserves the next month/);

  // A good run is not a story at all, however hostile the paper.
  const winning = relations(start('run-winning'), -6);
  const Y = require('../src/season-turnover');
  const year = Y.season(winning.day);
  for (let round = 1; round <= 4; round++) winning.leagueScores[`${year}|${winning.profile.nation}|1|${round}|1`] = { score: [3, 0] };
  assert.equal(Press.pressRun(winning), null);
  assert.equal(winning.media.boardTrust, 50);
});

test('at a founders’ club the paper costs the street, not the committee', () => {
  const s = relations(start('run-founders', true), -6);
  badRun(s);
  const story = Press.pressRun(s);
  assert.equal(story.change, -3);
  assert.equal(s.media.boardTrust, 50, 'the committee does not read the paper');
  assert.equal(s.media.supporterTrust, 47, 'the supporters do');
  assert.match(story.text, /supporters read it over breakfast/);
});

test('the mood is a card on the press desk, and the clock runs on every advance', () => {
  const s = relations(start('narrative-card'), -6);
  const card = Press.narrativeCard(s);
  assert.match(card, /THE PAPER’S MOOD/);
  assert.match(card, /Hostile/);
  assert.match(card, /Maren Solberg/);
  assert.match(card, /would enjoy this/);
  const owned = relations(start('narrative-card-owned', true), -6);
  assert.match(Press.narrativeCard(owned), /the committee does not read the paper/);
  assert.equal(Press.narrativeCard(start('narrative-card-plain')).includes('would not'), false);
  // Wired: the card sits on the desk, the command chain runs the fortnightly report, the inbox files it.
  assert.match(source('football-press.js'), /section class="media-desk">\$\{narrativeCard\(s\)\}/);
  assert.ok(source('manager-life.js').includes('Press.pressRun(s,mail)'));
  assert.ok(source('office-organiser.js').includes("m.topic==='pressrun'"));
});
