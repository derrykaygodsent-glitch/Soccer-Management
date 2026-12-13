/* Recruitment reads one table of terms. The scouting board, the player file and the
   negotiation desk must never quote different wages or different expiry dates for the
   same footballer: TLContracts.deal is that table, and both desks read it. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/player-contracts');
const M = require('../src/transfer-market');

const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');

const target = (over = {}) => ({ id: 'tgt-1', name: 'Kofi Boateng', age: 24, pos: 'MC', nation: 'Ambara', club: 'Dubara Harbour', value: 41000, attrs: {}, ...over });

test('the market records one set of terms per player and never re-rolls them', () => {
  const s = { id: 'career-1', day: 40, club: { name: 'Golden Coast United' }, roster: [], contracts: {}, plans: [], mail: [] };
  const p = target();
  const first = C.deal(s, p);
  const second = C.deal(s, { ...p });
  assert.ok(Number.isFinite(first.wage) && first.wage > 0, 'a wage is on file');
  assert.ok(Number.isFinite(first.end) && first.end > s.day, 'an expiry is on file');
  assert.deepEqual(second, first, 'the same player keeps the same terms');
  const other = C.deal(s, target({ id: 'tgt-2' }));
  assert.notEqual(other.wage + ':' + other.end, first.wage + ':' + first.end, 'different players are priced separately');
});

test('our own contracts win over the market record, so a signed player keeps his deal', () => {
  const p = target();
  const s = { id: 'career-2', day: 40, club: { name: 'Golden Coast United' }, roster: [p.id], plans: [], mail: [] };
  C.deal(s, p);
  const market = { ...s.marketDeals['Dubara Harbour|tgt-1'] };
  s.contracts = { [p.id]: { wage: market.wage + 100, end: market.end + 30 } };
  assert.deepEqual(C.deal(s, p), s.contracts[p.id], 'the contract on file is the record');
  assert.notDeepEqual(C.deal(s, p), market);
});

test('the negotiation desk quotes from the stored record rather than inventing a second number', () => {
  const s = { id: 'career-3', day: 40, club: { name: 'Golden Coast United', owner: 'Ama' }, profile: { nation: 'Ambara' }, roster: [], contracts: {}, plans: [], mail: [], worldVersion: 1 };
  const p = target();
  const record = C.deal(s, p);
  const terms = M.ambition(s, p, []);
  assert.equal(terms.wage, record.wage, 'no rival interest means the stored wage is the quote');
});

test('both recruitment surfaces read the shared table', () => {
  const scout = read('scout-centre.js');
  const market = read('transfer-market.js');
  assert.match(scout, /const termsOf = \(s, x\) => .*\.deal\(s, x\)/, 'the board resolves terms through the shared record');
  assert.match(scout, /const wageOf = \(s, x\) => \{ const c = termsOf\(s, x\)/, 'the wage column uses it');
  assert.match(scout, /const expiryOf = \(s, x\) => \{ const c = termsOf\(s, x\)/, 'so does the expiry column');
  assert.match(scout, /contract === 'expiring' \? \(termsOf\(s, p\)\?\.end <= s\.day \+ 180\)/, 'the expiring filter agrees with the column');
  assert.match(scout, /expiryTitle\(s, p\)/, 'an estimate is labelled as an estimate');
  assert.match(market, /const record=C\.deal\(s,p\);const normal=record&&Number\.isFinite\(record\.wage\)\?record\.wage:C\.quote\(p,s\);/, 'the desk quotes the same record');
});
