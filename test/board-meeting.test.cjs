/* The board's demand, called as a meeting.

   The inbox must write one invitation for a live demand, the clock must wait on it, the
   letter must offer Attend and Skip, and the meeting page must take the answers and put
   them on the record. Answers change nothing the game computes; this file is where that
   boundary is written down. */
const test = require('node:test');
const assert = require('node:assert');

global.window = globalThis;
global.TLManagerLife = require('../src/manager-life.js');
global.TLClubUI = { esc: v => String(v == null ? '' : v), art: () => '', icon: () => '', card: () => '' };
global.TLCareerEntry = { portrait: () => '<svg aria-label="Portrait"></svg>' };
global.TLData = require('../src/data.js');
require('../src/office-organiser.js');
const O = global.TLOfficeOrganiser;
require('../src/career-guide.js');
const Guide = global.TLGuide;
require('../src/board-meeting.js');
const Meeting = global.TLBoardMeeting;

const DEMAND = { want: 4, rank: 7, of: 20, trust: 50, state: 'outside', text: 'The board expects 4th or better of 20.' };
global.TLCareerPath = {
  boardDemand: () => DEMAND,
  ordinal: n => ({ 1: '1st', 2: '2nd', 3: '3rd' }[n] || `${n}th`),
};

function career(extra) {
  return {
    id: 'board-meeting-test', day: 40, profile: { name: 'Board Test', nation: 'Ghana' },
    club: { name: 'Asante Kotoko', owner: false }, mail: [], plans: [],
    pressConferences: [], bids: {}, neighbourhood: {}, ...extra,
  };
}
const meetings = s => s.mail.filter(m => m.topic === 'boardMeeting');

test('one invitation for a live demand, refreshed while it waits', () => {
  const s = career();
  O.ensureBoardMeeting(s);
  assert.equal(meetings(s).length, 1, 'the demand is called once');
  const m = meetings(s)[0];
  assert.equal(m.from, 'Board secretary');
  assert.equal(m.topic, 'boardMeeting');
  assert.equal(m.club, 'Asante Kotoko');
  assert.equal(m.subject, 'Board meeting: the club’s demand');
  assert.deepEqual(m.demand, DEMAND, 'the letter carries the demand snapshot');
  assert.ok(m.mailId, 'the letter has an id for the pager');
  O.ensureBoardMeeting(s);
  assert.equal(meetings(s).length, 1, 'a second pass writes nothing');
  m.demand.trust = 40;
  O.ensureBoardMeeting(s);
  assert.equal(meetings(s).length, 1, 'still one letter');
  assert.equal(meetings(s)[0].demand.trust, 50, 'the open letter is refreshed from the board');
});

test('the invitation is compulsory, and offers Attend and Skip', () => {
  const s = career();
  O.ensureBoardMeeting(s);
  const m = meetings(s)[0];
  assert.equal(O.pending(s, m), true, 'the clock waits on it');
  assert.deepEqual(O.classify(m), ['Board meeting', 'briefing', 'Governance', 'boardMeeting', 'Attend meeting']);
  const row = O.mailActions(s, m, O.classify(m), null);
  assert.match(row, /data-life="go" data-v="boardMeeting"/, 'Attend opens the meeting page');
  assert.match(row, />Attend meeting</, 'the button says what it does');
  assert.match(row, /data-board-meeting="skip"/, 'Skip sits beside it');
  m.meeting = { status: 'skipped', day: s.day };
  assert.equal(O.pending(s, m), false, 'a skipped meeting stops waiting');
  const after = O.mailActions(s, m, O.classify(m), null);
  assert.doesNotMatch(after, /data-board-meeting="skip"/, 'no second skip');
  assert.match(after, /Read the meeting record/, 'the record stays reachable');
});

test('Continue consults the inbox after every other stop', () => {
  const s = career();
  O.ensureBoardMeeting(s);
  const task = Guide.decision(s, () => false);
  assert.equal(task[0], 'inbox', 'a compulsory letter stops the clock');
  assert.equal(task[3], 'inbox', 'and the destination is the inbox');
  assert.match(task[2], /1 message needs your attention/, 'the notice counts what waits');
  meetings(s)[0].meeting = { status: 'held', day: s.day, answers: { target: 'commit', report: 'weekly' } };
  assert.equal(Guide.decision(s, () => false), null, 'answered, the calendar moves again');
});

test('the meeting page asks, then keeps the answers on the record', () => {
  const s = career();
  O.ensureBoardMeeting(s);
  const m = Meeting.meeting(s);
  const qs = Meeting.questions(s, m);
  assert.equal(qs.length, 2, 'two questions');
  assert.equal(qs[0].options.length, 3, 'three ways to answer each');
  const before = Meeting.render(s);
  assert.match(before, /QUESTION/, 'the questions are on the page');
  assert.match(before, /data-meeting-answer="target\|commit"/, 'options are buttons');
  assert.match(before, /The board expects 4th of 20/, 'the demand is worded from the snapshot');
  assert.match(before, /The calendar waits on this room/, 'the page says why it blocks');
  m.meeting = { answers: { target: 'commit' } };
  const half = Meeting.render(s);
  assert.match(half, /Your answer/, 'an answered question turns into the record');
  assert.match(half, /Commit: we finish where the board expects\./, 'the answer is kept in words');
  m.meeting = { status: 'held', day: s.day, answers: { target: 'commit', report: 'weekly' } };
  const done = Meeting.render(s);
  assert.match(done, /The meeting is over\. Your answers are on the record\./, 'held says so');
  assert.doesNotMatch(done, /data-meeting-answer/, 'a held meeting asks nothing more');
  m.meeting = { status: 'skipped', day: s.day };
  assert.match(Meeting.render(s), /The board has noted your absence/, 'a skip is on the record too');
});
