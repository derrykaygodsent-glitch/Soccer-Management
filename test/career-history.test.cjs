/* Career history states the handover before it happens, keeps one row per spell, and offers the
   job back at a club you left. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

globalThis.TLClubUI = { art: () => '', esc: t => String(t) };
const W = require('../src/manager-life');
const S = require('../src/club-succession');

const start = () => {
  const s = W.create({ name: 'Ari', age: 55, nation: 'Vasmark', job: 'Unemployed', path: 'apply', gender: 'Male', face: 'Oval', skin: 'Tan', marital: 'Married', children: ['Girl'] }, 'wellbeing');
  s.club = { name: 'Ironhollow United', owner: false, appointed: 40 };
  s.roster = ['p1', 'p2'];
  s.staff = [];
  s.contracts = {};
  s.fund = 120;
  s.cash = 900;
  s.careerSpells = [
    { club: 'Cattlemen Rovers', nation: 'Vasmark', from: 2, until: 30, founder: true, players: [['p1', 'Ana']] },
    { club: 'Ironbark Rovers', nation: 'Vasmark', from: 35, until: 38, founder: false, players: [['p2', 'Ben']], retired: true },
  ];
  s.formerClubs = {
    'Ironbark Rovers': { nation: 'Vasmark', day: 38, club: { name: 'Ironbark Rovers', governance: { estate: { name: 'Kessu Park' } } }, contracts: {}, loans: {}, roster: [], staff: [], wageDebts: [], trained: null, plans: [], events: [{ day: 39, text: 'Retained Ben.' }] },
  };
  s.marketFunds = { 'Ironbark Rovers': 5000 };
  return s;
};

test('the handover is stated as a split before anyone takes it', () => {
  const html = S.render(start());
  assert.match(html, /class="history-card history-current"/, 'the club in charge leads the page');
  assert.match(html, /Stays at Ironhollow United/, 'what the club keeps is named against the club');
  assert.match(html, /Travels with you/, 'and what leaves with the manager');
  assert.match(html, /Your family, your wallet L900 and your coaching licence/, 'including the wallet, which is not the club treasury');
  assert.match(html, /data-life="clubResign"/, 'the deliberate leave button is still the only way out');
});

test('a spell is one row with written dates, its record and the file it kept', () => {
  const html = S.render(start());
  assert.equal((html.match(/class="history-spell"/g) || []).length, 2, 'one row per spell');
  assert.match(html, /\d{1,2} \w{3} \d{4} to \d{1,2} \w{3} \d{4}/, 'spell dates bracket the job');
  assert.match(html, /Founder/, 'a founded club is marked');
  assert.match(html, /left the game/, 'a spell that ended in retirement says so');
  assert.match(html, /Treasury L5,000/, 'a club that kept going shows the money it kept');
  assert.match(html, /Kessu Park/, 'and the ground');
  assert.match(html, /data-wire-stream="spell" data-wire-key="spell:Ironbark-Rovers:35" data-wire-size="12" data-wire-size-phone="8" data-wire-noun="players"/, 'each squad pages on its own key');
  assert.match(html, /Where are they now\? · 1 player</, 'and counts in the singular when it is one');
});

test('the rail counts the career instead of describing it', () => {
  const html = S.render(start());
  assert.match(html, /3 clubs · 3 spells/, 'the header counts clubs managed and spells served');
  assert.match(html, /Clubs managed<\/dt><dd>3/, 'the rail repeats the count');
  assert.match(html, /Managerial spells<\/dt><dd>3/);
  assert.match(html, /Seasons finished<\/dt><dd>0/, 'no finished seasons is a stated zero');
});

test('the job at an old club can be taken back, and only when you are free', () => {
  const jobless = start();
  jobless.club = null;
  const html = S.render(jobless);
  assert.match(html, /class="history-card history-return"/, 'the return card appears for a manager between jobs');
  assert.match(html, /data-life="clubRestore" data-v="Ironbark Rovers">Return to Ironbark Rovers/, 'naming the club, not a placeholder');
  assert.equal(S.restore(start(), 'Ironbark Rovers'), false, 'a manager in work cannot restore an old file over the current job');
  assert.equal(S.restore(jobless, 'Cattlemen Rovers'), false, 'and no file means no return');

  const life = fs.readFileSync(path.join(__dirname, '..', 'src', 'manager-life.js'), 'utf8');
  assert.match(life, /case 'clubRestore':if\(!Succ\.restore\(s,v\)\)throw Error\(/, 'the desk routes the command, refusing when the return is not available');
  const render = S.render(start());
  assert.doesNotMatch(render, /history-return/, 'and no return card is shown to a manager in work');
});

test('an empty history teaches what will be written there', () => {
  const s = start();
  s.careerSpells = [];
  s.formerClubs = {};
  const html = S.render(s);
  assert.match(html, /No previous managerial spells yet\./, 'the empty state is honest');
  assert.match(html, /Every club you leave is written here with its final dates, its record and its squad/, 'and says what will land here');
  assert.doesNotMatch(html, /history-return/, 'nothing to return to');
});

test('the desk puts the counts beside the spells', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'office.css'), 'utf8');
  const block = css.slice(css.indexOf('Career history'));
  assert.match(block, /@media\(min-width:1000px\)[\s\S]{0,200}\.history-grid\{grid-template-columns:minmax\(0,1fr\) 296px/, 'two columns from 1000px');
  assert.match(block, /\.history-split\{grid-template-columns:1fr 1fr\}/, 'the handover split sits side by side on a desk');
  assert.match(block, /@media\(max-width:600px\)[\s\S]{0,400}\.history-facts\{grid-template-columns:1fr 1fr;/, 'a phone folds the counts two-up');
});
