/* Every letter has somewhere to go.

   The inbox is the spine of the game, so a letter that ends in a button which does nothing - or
   a letter with no button at all - is a hole in it. This test takes one real shape per sender in
   the codebase, runs it through `classify` and `mailActions`, and asserts three things: the letter
   lands on a page, the page is a real page in the Manager's Office, and every command the letter
   offers is a real command in `manager-life`. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

/* The inbox module is browser code: it reads the manager desk off the window at load. */
global.window = globalThis;
global.TLManagerLife = require('../src/manager-life.js');
global.TLClubUI = { esc: v => String(v == null ? '' : v), art: () => '', icon: () => '', card: () => '' };
global.TLCareerEntry = { portrait: () => '<svg aria-label="Portrait"></svg>' };
global.TLData = require('../src/data.js');
require('../src/office-organiser.js');
const O = global.TLOfficeOrganiser;

const deskSource = fs.readFileSync(path.join(__dirname, '../src/manager-desk.js'), 'utf8');
const lifeSource = fs.readFileSync(path.join(__dirname, '../src/manager-life.js'), 'utf8');
const pages = new Set([...deskSource.matchAll(/case '([a-zA-Z]+)'/g)].map(m => m[1]));
const commands = new Set([...lifeSource.matchAll(/case '([a-zA-Z]+)'/g)].map(m => m[1]));

function career(extra) {
  return {
    id: 'inbox-test', day: 40, profile: { name: 'Inbox Test', nation: 'Vasmark' },
    mail: [], plans: [], club: null, pressConferences: [], network: { updates: [] },
    neighbourhood: {}, bids: {}, media: { reputation: 50 }, ...extra,
  };
}

/* One letter per sender and per shape the writers actually produce. */
const letters = [
  { from: 'Ironhollow United', text: 'You have been offered the manager’s job.', offerClub: 'Ironhollow United' },
  { from: 'Ironhollow United', text: 'Interview invitation: the board is ready to hear your plans.' },
  { from: 'Ironhollow United', text: 'Your application was not successful. The board appointed someone else.' },
  { from: 'Club secretary', text: 'Application received for the Performance analyst post at Larkspur City. The head of analysis answers within two days.' },
  { from: 'Larkspur City', text: 'You are taken on as Performance analyst at L180 a week, reporting to the head of analysis.' },
  { from: 'Larkspur City', text: 'Opposition report adopted by the head of analysis. The head coach changed the shape for the weekend.' },
  { from: 'Larkspur City', text: 'Target report filed and not used. The chief scout went with the staff’s own plan.' },
  { from: 'Larkspur City', text: 'Monthly review: the first team has dropped 5 places since you arrived and none of your work has been used.' },
  { from: 'Larkspur City', text: 'The department has ended your post after three reviews.' },
  { from: 'Career file', topic: 'path', text: 'Win a league match - done. The slot is free: pick the next thing you want.' },
  { from: 'Career office', topic: 'legacy', text: 'Retired from football management. Your family and the football calendar continue.' },
  { from: 'Household account', topic: 'household', text: 'A second week without essentials. One more and the household is gone.' },
  { from: 'The house', text: 'The electricity bill arrived before the wages did.' },
  { from: 'Family & home', text: 'Your partner wants to talk about the week.' },
  { from: 'District noticeboard', text: 'An open trial at the community ground on Saturday.' },
  { from: 'District desk', topic: 'neighbourhood', text: 'The founders’ rival is organising a youth open day. You can share costs, compete for host or leave it to them.' },
  { from: 'The depot', text: 'A week of night shifts came up at the depot and they asked for you first.' },
  { from: 'The council', text: 'The council is selling the freehold of the ground you play on.' },
  { from: 'Your neighbour', text: 'Your neighbour paid you for a week of helping at the shop.' },
  { from: 'A coach you know', text: 'A club are about to lose their manager and nobody has applied yet.' },
  { from: 'An agent', text: 'An agent has a player who wants games and is willing to come cheap.' },
  { from: 'A visiting scout', text: 'A scout from a bigger club watched a player and asked for a name to call.' },
  { from: 'Head physio', text: 'A defender went down in training: 12 days out.' },
  { from: 'Club captain', text: 'The captain called a players-only meeting and it went your way.' },
  { from: 'Club office', text: 'Nobody above you asked for a report this week. The club is yours to run.' },
  { from: 'Press office', topic: 'Media', text: 'You completed a press conference. Coverage: the board backs the manager.' },
  { from: 'Supporters club', text: 'The terrace sang your name last month.' },
  { from: 'Commercial office', text: 'A builder wants the sleeve for L1,500.' },
  { from: 'Club commercial desk', text: 'The shirt sponsor has paid the first instalment.' },
  { from: 'Club accountant', text: 'Payroll cleared this week.' },
  { from: 'Personal account', text: 'Your personal balance was updated.' },
  { from: 'Board secretary', text: 'The board meets next week to review the mandate.' },
  { from: 'Club directors', text: 'First-month review: the club is solvent.' },
  { from: 'Founding members', text: 'The founding committee met and approved the accounts.' },
  { from: 'Club accounts', text: 'The weekly ledger is closed.' },
  { from: 'District office', text: 'Your manager file is open. Check the vacancies.' },
  { from: 'Community ground', text: 'A trial afternoon at the community ground.' },
  { from: 'Registration office', kit: 'Squad numbers', text: 'Squad numbers must be filed before the deadline.' },
  { from: 'Scouting notebook', text: 'Your trip to Ambara filed two leads.' },
  { from: 'Player representative', text: 'My client is open to a conversation about terms.' },
  { from: 'Transfer desk', topic: 'transferBid', text: 'Ironhollow United have approached for your winger.' },
  { from: 'League office', text: 'Vasmark Division Two: round 12 results.' },
  { from: 'Cup office', text: 'Cup draw: you are away in the second round.' },
  { from: 'Competition office', text: 'Your club has been awarded the division’s fair play mark.' },
  { from: 'Season office', text: 'The annual season review is ready.' },
  { from: 'Meridian Wire', text: 'The district’s Saturday football briefing.' },
  { from: 'Managers’ desk', text: 'You stepped down from Ironhollow United.' },
  { from: 'Managers’ desk', text: 'A manager vacancy has opened at Larkspur City and applications are invited.' },
  { from: 'Managers’ desk', text: 'Larkspur City appointed a new manager.' },
  { from: 'National FA', text: 'Club registration decision: your founding application was approved.' },
  { from: 'National FA licensing manager', text: 'The club licence renews in four weeks.' },
  { from: 'Independent National FA appeals panel', text: 'Your appeal was heard.' },
  { from: 'Terrace · Trial requests', text: 'Someone replied to your post about a trial.' },
  { from: 'Training ground', text: 'Team practice completed.' },
  { from: 'Match commissioner', text: 'The fixture passed its inspection.' },
  { from: 'Match correspondent', text: 'A report on your last match.' },
  { from: 'Preseason', text: 'Your first friendly is arranged.' },
  { from: 'Supporters Network', text: 'Your profile is verified.' },
  { from: 'Club liaison', topic: 'footballMemory', text: 'Your promise to the supporters is due.' },
  { from: 'Nobody Anyone Has Heard Of', text: 'A letter from a sender the game has never written before.' },
];

test('every letter in the game lands on a real desk', () => {
  const unknown = [];
  for (const m of letters) {
    const c = O.classify(m);
    const page = c[3];
    if (!page) { unknown.push(`${m.from} :: ${m.text.slice(0, 48)}`); continue; }
    assert.ok(pages.has(page), `${m.from} points at a page the desk does not have: ${page}`);
  }
  assert.deepEqual(unknown, [], 'no letter may end without a page to open');
});

test('every letter offers at least one button, and every button is a real command or a real page', () => {
  const s = career({
    interview: 'Ironhollow United',
    pressConferences: [{ id: 'pc1', status: 'invited', questions: [] }],
    neighbourhood: { invite: { cause: 'youth open day', due: 45, choice: null } },
    club: { name: 'Ironhollow United', owner: false },
    kit: null,
  });
  const dead = [];
  for (const m of letters) {
    const c = O.classify(m);
    const html = O.mailActions(s, m, c, null);
    assert.match(html, /<button/, `${m.from} offers nothing to press`);
    for (const [, cmd, v] of html.matchAll(/data-life="([a-zA-Z]+)" data-v="([^"]*)"/g)) {
      if (cmd === 'go') { assert.ok(pages.has(v), `${m.from} navigates to a page that does not exist: ${v}`); continue; }
      if (!commands.has(cmd)) dead.push(`${m.from} → ${cmd}`);
    }
  }
  assert.deepEqual(dead, [], 'a button must call a command manager-life actually handles');
});

test('the letters that can be answered are answered from the inbox itself', () => {
  const s = career({
    interview: 'Ironhollow United',
    pressConferences: [{ id: 'pc1', status: 'invited', questions: [] }],
    neighbourhood: { invite: { cause: 'youth open day', due: 45, choice: null } },
  });
  const buttons = m => [...O.mailActions(s, m, O.classify(m), null).matchAll(/data-life="([a-zA-Z]+)" data-v="([^"]*)"/g)].map(x => x[1] + ':' + x[2]);

  const offer = { from: 'Ironhollow United', text: 'The manager’s job is yours.', offerClub: 'Ironhollow United' };
  assert.deepEqual(buttons(offer), ['acceptJobOffer:Ironhollow United', 'declineJobOffer:Ironhollow United']);

  const interview = { from: 'Ironhollow United', text: 'Interview invitation: the board is ready to hear your plans.' };
  assert.ok(buttons(interview).includes('answer:budget'), 'the interview can be answered without leaving the letter');

  const press = { from: 'Ironhollow United', pressConferenceId: 'pc1', text: 'The press want a word.' };
  assert.deepEqual(buttons(press), ['pressAnswer:pc1|interested', 'pressAnswer:pc1|measured', 'pressAnswer:pc1|no-comment']);

  const invite = { from: 'District desk', topic: 'neighbourhood', day: 40, text: 'The founders’ rival is organising a youth open day.' };
  assert.deepEqual(buttons(invite).slice(0, 2), ['neighbourChoice:share', 'neighbourChoice:compete'], 'the founders’ invitation is answered where it is read');

  const staff = { from: 'Larkspur City', text: 'Opposition report adopted by the head of analysis.' };
  assert.deepEqual(buttons(staff), ['go:career'], 'a staff career letter opens the desk the work lives on');
});

test('the inbox can be cleared and searched by topic, subject and shelf', () => {
  const W = require('../src/manager-life.js');
  let s = W.create({ name: 'Inbox Read', age: 34, gender: 'Female', nation: 'Vasmark', job: 'Unemployed', marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'apply', ambition: 'existing' }, 'inbox-read');
  W.activate(s);
  s.mail.unshift({ day: s.day, from: 'Transfer desk', topic: 'transferBid', subject: 'Bid for Rui Sallo', text: 'Larkspur City offered L4,000 for Rui Sallo.' });
  s.mail.unshift({ day: s.day, from: 'Board secretary', text: 'The board meets next week.' });
  O.ensureMailIds(s);

  const all = O.inbox(s, {});
  assert.match(all, /data-life="mailAllRead"/, 'an unread inbox offers to clear it');

  const bid = O.inbox(s, { query: 'transferbid' });
  assert.match(bid, /Rui Sallo/, 'a topic can be searched');
  assert.doesNotMatch(bid, /The board meets next week/, 'and the other letter drops out');
  const shelf = O.inbox(s, { query: 'governance' });
  assert.match(shelf, /The board meets next week/, 'a shelf can be searched');
  const subject = O.inbox(s, { query: 'bid for' });
  assert.match(subject, /Rui Sallo/, 'so can the subject line');

  const read = W.act(s, 'mailAllRead');
  assert.ok(read.mail.every(m => m.opened), 'mark all read marks everything read');
  assert.doesNotMatch(O.inbox(read, {}), /data-life="mailAllRead"/, 'and the offer disappears when there is nothing unread');
});
