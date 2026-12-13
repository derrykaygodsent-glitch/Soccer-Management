/* The career journal reads as a desk page: vitals in metres, the record you would leave behind
   before you leave it, and a log that pages rather than stacking to the floor. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

globalThis.TLClubUI = { art: () => '', esc: t => String(t) };
const W = require('../src/manager-life');
const L = require('../src/career-legacy');

const start = () => {
  const s = W.create({ name: 'Ari', age: 55, nation: 'Vasmark', job: 'Unemployed', path: 'apply', gender: 'Male', face: 'Oval', skin: 'Tan', marital: 'Married', children: ['Girl'] }, 'wellbeing');
  s.club = { name: 'Ironhollow United', owner: false };
  s.roster = ['p1', 'p2'];
  s.staff = ['coach1'];
  s.people = { a: {}, b: {}, c: {} };
  return s;
};
const retire = s => {
  s.legacy = {
    status: 'Retired', strain: 0, until: 0, mortality: false,
    exit: { day: s.day, age: 65, club: 'Ironhollow United', owner: false, players: 2, staff: 1, practice: 4, seasons: 3, contacts: 3 },
    history: [{ day: s.day - 9, text: 'Several demanding days have caught up with you.' }],
  };
  return s;
};

test('the journal shows wellbeing as metres, not a sentence', () => {
  const html = L.render(start());
  assert.match(html, /class="legacy-desk"/, 'the page has its own desk shell');
  assert.match(html, /class="legacy-meter" role="img" aria-label="Energy \d+ of 100"/, 'energy is a measured bar');
  assert.match(html, /class="legacy-pips" role="img" aria-label="Strain \d+ of 10"/, 'strain is ten pips');
  assert.match(html, /Fit for the week/, 'the condition is named in words too');
  assert.match(html, /Visit district/, 'and the way out to rest is still there');
});

test('the record you would leave is shown before you leave it', () => {
  const html = L.render(start());
  assert.match(html, /The record would read: <b>0<\/b> completed seasons · <b>0<\/b> district sessions · <b>3<\/b> remembered contacts/, 'counts are previewed from the live save');
  assert.match(html, /data-life="careerRetire"/, 'retirement stays one deliberate click');
  assert.doesNotMatch(html, /legacy-mortality/, 'later-life mortality is not offered while active');
  assert.doesNotMatch(html, /legacy-retired/, 'and there is no exit card to read yet');
});

test('retirement turns the page into the legacy it left behind', () => {
  const html = L.render(retire(start()));
  assert.match(html, /class="legacy-card legacy-retired"/, 'the exit record leads');
  assert.match(html, /Retired at 65/, 'with the age at departure');
  assert.match(html, /3 completed seasons · 4 district sessions · 3 remembered contacts/, 'and what the career held');
  assert.match(html, /data-life="go" data-v="succession"/, 'career history is one link away');
  assert.match(html, /data-life="legacyMortality" data-v="on"/, 'the optional later-life chapter can still be turned on');
  assert.doesNotMatch(html, /data-life="careerRetire"/, 'retirement is not offered twice');
  assert.doesNotMatch(html, /legacy-vitals/, 'wellbeing metres belong to the active manager');
});

test('a memorial save keeps the record and drops the living controls', () => {
  const s = retire(start());
  s.legacy.status = 'Memorial';
  s.legacy.endDay = s.day;
  const html = L.render(s);
  assert.match(html, /MEMORIAL|Memorial/, 'the state is named');
  assert.match(html, /class="legacy-card legacy-retired"/, 'the record stays');
  assert.doesNotMatch(html, /legacy-vitals/, 'no vitals for a manager who has died');
});

test('the personal record pages, and an empty record offers no pager', () => {
  const s = retire(start());
  s.legacy.history = Array.from({ length: 20 }, (_, i) => ({ day: s.day - i, text: `Notice ${i}` }));
  const full = L.render(s);
  assert.match(full, /class="legacy-log" data-wire-stream="record" data-wire-key="legacy:record" data-wire-size="12" data-wire-size-phone="8" data-wire-noun="entries"/, 'twelve entries on a desk, eight on a phone');
  assert.match(full, /<span>\d{1,2} \w{3} \d{4}<\/span>/, 'each entry carries a written date, not a machine one');
  const empty = start();
  const html = L.render(empty);
  assert.doesNotMatch(html, /data-wire-stream/, 'nothing to page where nothing has happened');
  assert.match(html, /No health notices or retirement milestones yet/, 'the empty state says what will appear');
});

test('the desk puts the record rail beside the journal', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'office.css'), 'utf8');
  const block = css.slice(css.indexOf('Health & legacy'));
  assert.match(block, /@media\(min-width:1000px\)[\s\S]{0,200}\.legacy-grid\{grid-template-columns:minmax\(0,1fr\) 296px/, 'two columns from 1000px');
  assert.match(block, /\.legacy-facts/, 'the rail carries the counts');
  assert.match(block, /@media\(max-width:600px\)[\s\S]{0,400}\.legacy-facts\{grid-template-columns:1fr 1fr;/, 'a phone folds the counts two-up instead of five deep');
});
