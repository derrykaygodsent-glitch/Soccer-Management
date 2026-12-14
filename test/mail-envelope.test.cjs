/* One envelope, one vocabulary.

   Club mail was written by several desks in several shapes and answered by several branches of the
   inbox. `src/mail-envelope.js` is now the single place where a letter says what it is (`kind`,
   `shelf`, `reference`) and what can be pressed (`buttons`). This test holds that line: the three
   club desks normalise to the same fields, their letters share the vocabulary the inbox renders,
   and every command and page in that vocabulary is real. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../src/mail-envelope.js');
const W = require('../src/manager-life.js');
const Market = require('../src/transfer-market.js');

const desk = fs.readFileSync(path.join(__dirname, '../src/manager-desk.js'), 'utf8');
const life = fs.readFileSync(path.join(__dirname, '../src/manager-life.js'), 'utf8');
const pages = new Set([...desk.matchAll(/case '([a-zA-Z]+)'/g)].map(m => m[1]));
const commands = new Set([...life.matchAll(/case '([a-zA-Z]+)'/g)].map(m => m[1]));

function career(extra) {
  const s = W.create({ name: 'Envelope', age: 35, gender: 'Male', nation: 'England', job: 'Unemployed', marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'apply', ambition: 'existing' }, 'envelope-1');
  W.activate(s);
  return { ...s, club: { name: W.nations.England[0], owner: false }, bids: {}, ...extra };
}

test('transfer bids, board notes and press requests reach the same envelope', () => {
  const s = career();
  const bid = E.write(s, { from: 'Transfer desk', kind: 'bid', topic: 'transferBid', reference: 'Rui Sallo', text: 'A club offered for your striker.' });
  const board = E.write(s, { from: 'Board secretary', kind: 'board', text: 'The board meets next week.' });
  const press = E.write(s, { from: 'Touchline Wire', kind: 'press', reference: 'pc', ref: { pressConferenceId: 'pc' }, subject: 'Press conference request · post-match', text: 'The press want a word.' });
  const keys = ['id', 'day', 'from', 'shelf', 'kind', 'subject', 'text', 'reply', 'action'];
  for (const m of [bid, board, press]) {
    assert.deepEqual(Object.keys(E.normalise(s, m)).sort(), [...keys].sort(), `${m.from} has the one envelope`);
  }
  assert.deepEqual([bid.kind, board.kind, press.kind], ['bid', 'board', 'press'], 'the writer records what the letter is');
  assert.deepEqual([bid.reference, press.reference], ['Rui Sallo', 'pc'], 'and what it is about');
  assert.deepEqual([E.normalise(s, bid).shelf, E.normalise(s, board).shelf, E.normalise(s, press).shelf], ['Club business', 'Governance', 'Media']);
  assert.match(E.normalise(s, press).subject, /^Press conference request/, 'the subject survives the envelope');
  /* old letters written before the envelope normalise the same way */
  const legacy = E.normalise(s, { day: 3, from: 'Transfer desk', topic: 'transferBid', text: 'Old letter.' });
  assert.equal(legacy.kind, 'bid');
  assert.equal(legacy.shelf, 'Club business');
});

test('the club desks write through the one writer', () => {
  for (const file of ['transfer-market.js', 'football-press.js', 'boardroom.js']) {
    const src = fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');
    assert.match(src, /TLMailEnvelope/, `${file} must write its mail through the envelope`);
  }
  const s = career({ day: 30 });
  s.bids = { 'p1': { name: 'Rui Sallo', from: s.club.name, to: 'Girona', status: 'open', deadline: 20, price: 4000, cap: 5000, opened: 10, log: [] } };
  Market.scoutBids(s, []);
  assert.equal(s.mail[0].kind, 'bid', 'the transfer desk stamps its letters');
  assert.equal(s.mail[0].topic, 'transferBid', 'and keeps the field the rest of the game reads');
  assert.equal(s.mail[0].reference, 'Rui Sallo');
});

test('the vocabulary is the inbox’s: offers, bids, press, interviews and pages, every one real', () => {
  const s = career({
    day: 40,
    interview: 'Arsenal',
    pressConferences: [{ id: 'pc1', status: 'invited', questions: [] }],
    bids: { p1: { id: 'p1', name: 'Rui Sallo', from: W.nations.England[0], to: 'Girona', status: 'open', deadline: 50, price: 4000, cap: 5000, opened: 10, log: [] } },
  });
  const buttons = (m, ctx = {}) => E.buttons(s, m, { page: 'bids', label: 'Open negotiation table', reply: true, ...ctx });

  const bid = { from: 'Transfer desk', topic: 'transferBid', text: 'Girona offered L4,000 for Rui Sallo.' };
  assert.deepEqual(buttons(bid).map(b => b.cmd + ':' + b.v), ['bidReply:accept|p1', 'bidReply:reject|p1', 'go:bids'], 'a bid can be answered where it is read');

  /* a bid that is no longer live falls back to the negotiation table instead of a dead button */
  s.bids.p1.status = 'agreed';
  assert.deepEqual(buttons(bid).map(b => b.cmd + ':' + b.v), ['go:bids']);

  const board = { from: 'Board secretary', text: 'The board meets next week.' };
  assert.deepEqual(buttons(board, { page: 'vision' }).map(b => b.cmd + ':' + b.v), ['go:vision']);

  const press = { from: 'Touchline Wire', pressConferenceId: 'pc1', text: 'The press want a word.' };
  assert.deepEqual(buttons(press, { page: 'inbox' }).map(b => b.cmd + ':' + b.v), ['mediaDecline:pc1', 'mediaEnter:pc1'], 'an invitation is declined or walked into');
  assert.deepEqual(buttons(press, { page: 'inbox' }).map(b => b.label), ['Decline', 'Enter press room']);
  assert.deepEqual(buttons(press, { page: 'inbox', reply: false }).map(b => b.cmd + ':' + b.v), ['go:social'], 'a finished press request still opens the news desk');

  const offer = { from: 'Arsenal', offerClub: 'Arsenal', text: 'The job is yours.' };
  assert.deepEqual(buttons(offer).map(b => b.cmd), ['acceptJobOffer', 'declineJobOffer']);
  const handled = { ...offer, offerHandled: 'accepted' };
  assert.deepEqual(buttons(handled).map(b => b.cmd + ':' + b.v), ['go:jobs'], 'a settled offer opens the job market');

  const interview = { from: 'Arsenal', text: 'Interview invitation: the board is ready.' };
  assert.deepEqual(buttons(interview).map(b => b.cmd), ['answer', 'answer', 'answer', 'go']);

  /* every command and page the vocabulary can produce exists elsewhere in the game */
  for (const m of [bid, board, press, offer, handled, interview]) {
    for (const b of buttons(m)) {
      if (b.cmd === 'go') assert.ok(pages.has(b.v), `no such page: ${b.v}`);
      else assert.ok(commands.has(b.cmd), `no such command: ${b.cmd}`);
    }
  }
});
