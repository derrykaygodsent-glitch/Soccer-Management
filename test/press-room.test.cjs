/* The press room is a room.

   A conference is not answered in the letter that announces it. The letter offers two things -
   decline it, or walk in - and the walking-in is a screen of its own: the panel seated on one
   side, one journalist asking at a time, the offered answers on the floor, and one door back to
   the inbox once the last question has been answered. This test holds that shape. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.TLClubUI = {
  esc: value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]),
  art: () => '',
};
global.TLManagerLife = { date: day => `Day ${day}`, iso: day => `Day ${day}`, pool: [] };

global.window = globalThis;   /* the inbox and the reducer are browser modules */

const Media = require('../src/media-conference.js');
const Press = require('../src/football-press.js');
const Room = require('../src/press-room.js');
require('../src/office-organiser.js');
const Inbox = global.TLOfficeOrganiser;   /* the inbox module publishes onto the window */
const Envelope = require('../src/mail-envelope.js');
const W = require('../src/manager-life.js');

const desk = fs.readFileSync(path.join(__dirname, '../src/manager-desk.js'), 'utf8');
const life = fs.readFileSync(path.join(__dirname, '../src/manager-life.js'), 'utf8');
const head = fs.readFileSync(path.join(__dirname, '../src/screen-head.js'), 'utf8');

function career() {
  return {
    id: 'press-room', day: 40,
    profile: { name: 'Jordan Boateng', nation: 'Ghana' },
    club: { name: 'Harbour FC' }, mail: []
  };
}

function call(state) {
  const conference = Press.open(state, 'postmatch', {
    club: 'Harbour FC', nation: 'Ghana', opponent: 'Cedar Town', score: [3, 1],
    performer: { id: 'p1', name: 'A. Mensah' }, performerGoals: 3, hatTrick: true
  }, 'post:cedar');
  return conference;
}

test('the invitation is a letter with two answers: decline it, or enter the room', () => {
  const state = career();
  const conference = call(state);
  const letter = state.mail.find(m => m.pressConferenceId === conference.id);
  assert.ok(letter, 'the invitation is delivered to the inbox');
  const buttons = Envelope.buttons(state, letter, { page: 'inbox', reply: true });
  assert.deepEqual(buttons.map(b => b.cmd), ['mediaDecline', 'mediaEnter']);
  assert.deepEqual(buttons.map(b => b.v), [conference.id, conference.id]);
  assert.equal(buttons[0].label, 'Decline');
  assert.equal(buttons[1].label, 'Enter press room');
  /* the letter opens as a letter, not straight into the room: the two buttons are on it */
  assert.equal(Inbox.classify(letter)[3], 'inbox');
  const briefing = Inbox.pressBriefing(state, letter);
  assert.match(briefing, /data-life="mediaDecline"/, 'declining is offered where the panel is described');
  assert.match(briefing, /data-life="mediaEnter"/, 'and so is walking in');
  assert.match(briefing, /Enter press room/);
  assert.doesNotMatch(briefing, /mediaMode|Send Assistant/, 'the old inline controls are retired');
});

test('entering holds the conference, leaving releases it, and declining settles the letter', () => {
  let state = career();
  const conference = call(state);
  assert.ok(!state.pressFocus, 'nothing is held until the manager walks in');

  state = W.act(state, 'mediaEnter', conference.id);
  const held = state.pressConferences.find(c => c.id === conference.id);
  assert.equal(state.pressFocus, conference.id);
  assert.equal(Press.focus(state).id, conference.id, 'the room holds the conference the manager walked into');
  const letter = state.mail.find(m => m.pressConferenceId === conference.id);
  assert.equal(letter.opened, true, 'walking in reads the invitation');
  assert.equal(Inbox.pending(state, letter), true, 'the invitation is still to be answered');

  state = W.act(state, 'mediaLeave');
  assert.ok(!state.pressFocus, 'leaving the room releases the conference without settling it');
  assert.equal(Inbox.pending(state, state.mail.find(m => m.pressConferenceId === conference.id)), true);

  state = W.act(state, 'mediaDecline', conference.id);
  const declined = state.pressConferences.find(c => c.id === conference.id);
  assert.equal(declined.status, 'declined');
  assert.equal(declined.declinedDay, state.day);
  const settled = state.mail.find(m => m.pressConferenceId === conference.id);
  assert.equal(Inbox.pending(state, settled), false, 'a declined invitation is settled');
  assert.ok(state.mail.some(m => m.from === 'Press office' && /^Declined · /.test(m.subject)));
  assert.equal(Press.focus(state), null, 'a declined conference is not held and not offered');
  assert.deepEqual(Envelope.buttons(state, settled, { page: 'inbox', reply: false }).map(b => b.cmd), ['go']);
});

test('the room seats the panel and asks one journalist at a time', () => {
  const state = career();
  const conference = call(state);
  Press.enter(state, conference.id);
  const html = Room.render(state);

  assert.match(html, /data-pr-state="invited"/);
  assert.match(html, /SEATED PANEL/);
  const seats = html.match(/class="pr-seat(?: is-[a-z]+)?"/g) || [];
  assert.equal(seats.length, new Set(conference.questions.map(q => q.journalistId)).size, 'one seat per journalist');
  assert.match(html, /is-asking/, 'the journalist holding the floor is named');
  assert.equal((html.match(/class="media-question"/g) || []).length, 1, 'one question on the floor at a time');
  assert.match(html, new RegExp(conference.questions[0].prompt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 30)));
  for (const option of conference.questions[0].options) assert.ok(html.includes(option.label), 'every offered response is on the page');
  assert.match(html, /data-life="mediaAnswer"/);
  assert.match(html, /Leave the room/, 'and a way out that keeps the invitation');
  assert.match(html, /data-v="inbox"/);
});

test('each answer moves the floor on, and the last answer closes the room', () => {
  const state = career();
  const conference = call(state);
  Press.enter(state, conference.id);
  const total = conference.questions.length;
  for (let i = 0; i < total; i++) {
    const question = conference.questions[conference.cursor || 0];
    Press.answer(state, conference.id, question.options[0].id);
    const html = Room.render(state);
    if (i + 1 < total) {
      assert.match(html, new RegExp(`QUESTION ${i + 2} / ${total}`), 'the next journalist takes the floor');
      assert.equal((html.match(/class="media-question"/g) || []).length, 1);
    }
  }
  assert.equal(conference.status, 'answered');
  const html = Room.render(state);
  assert.match(html, /data-pr-state="answered"/);
  assert.match(html, /data-life="mediaLeave"/, 'the exit returns to the inbox');
  assert.match(html, /Exit the room/);
  assert.doesNotMatch(html, /data-life="mediaAnswer"/, 'no question is left open');
  assert.match(html, /Coverage:/);
});

test('an empty room says so and points back to the inbox', () => {
  const html = Room.render(career());
  assert.match(html, /data-pr-state="empty"/);
  assert.match(html, /Nobody is waiting/);
  assert.match(html, /data-v="inbox"/);
  assert.match(html, /MEDIA REPUTATION/);
});

test('the room is a page in the desk, the rail and the reducer', () => {
  assert.match(desk, /case 'pressroom':return g\.TLPressRoom\.render\(s\)/);
  assert.match(desk, /cmd==='mediaEnter'\)page='pressroom'/);
  assert.match(head, /\['pressroom', 'Press room'\]/, 'the rail carries a door into the room');
  assert.match(head, /pressroom: \{ go: 'inbox', label: 'Return to the inbox' \}/);
  for (const command of ['mediaEnter', 'mediaLeave', 'mediaDecline']) {
    assert.match(life, new RegExp(`case '${command}'`), `${command} is a real command`);
  }
  /* the four answers a conference can have are all named on the page */
  for (const status of ['invited', 'answered', 'delegated', 'ended', 'declined']) {
    assert.ok(Room.masthead({ profile: {}, club: {} }, { id: 'x', day: 1, status, questions: [] }).includes(
      { invited: 'Panel seated', answered: 'Session complete', delegated: 'Assistant took it', ended: 'Ended early', declined: 'Declined' }[status]
    ), `the masthead names "${status}"`);
  }
  assert.equal(Media.byId[Media.create('post:x', 'postmatch', { score: [1, 0] }).questions[0].journalistId].name.length > 0, true);
});
