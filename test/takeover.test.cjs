/* The takeover door. A club that is already playing its season hands the job to a manager
   nobody has heard of, and what the player inherits is the world's own: the table, the squad,
   the board's target and the mood in the room. These tests hold that to account. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const W = require('../src/manager-life'), F = require('../src/fa-season'), CP = require('../src/career-path');

let seq = 0;
const profile = extra => ({
  name: 'Ama Boateng', age: 34, gender: 'Male', nation: 'Ghana', job: 'Corporate official', marital: 'Single', children: [],
  skin: 'Brown', face: 'Oval', hair: 'Short crop', beard: 'None', height: 178, build: 'Medium', attire: 'Track jacket', accessory: 'None',
  ambition: 'existing', path: 'apply', circumstances: { money: 'steady', home: 'rented' }, ...extra
});
const made = extra => W.create(profile(extra), 'take-' + process.pid + '-' + (++seq));

test('a takeover puts the manager in charge of the club that was chosen, mid season', () => {
  const s = W.takeover(made(), 'Chelsea');
  assert.equal(s.club.name, 'Chelsea', 'the badge on the door is the club he runs');
  assert.equal(W.nations.England.includes('Chelsea'), true, 'and it is a club of this world');
  assert.ok(s.roster.length >= 11, 'with a squad, not a stub');
  assert.ok(s.fund > 0, 'and the club account');
  const dates = F.dates(s, 'England', 2026), opening = dates[0], closing = dates[dates.length - 1];
  assert.ok(s.day > opening && s.day < closing, 'the appointment lands inside the season, not before it');
  assert.ok(s.day >= 120, 'late enough that a table exists to inherit');
  assert.equal(s.profile.path, 'apply');
  assert.equal(s.boardIntroductions, false, 'a takeover is an appointment, not a round of board introductions');
});

test('the manager before him was sacked, and the appointment is on the record', () => {
  const s = W.takeover(made(), W.nations.England[4]), bench = s.benches[W.nations.England[4]];
  const sacking = bench.find(b => b.reason === 'Dismissed'), hiring = bench.find(b => b.coach?.id === 'user:' + s.id);
  assert.ok(sacking, 'the dismissal is recorded');
  assert.equal(sacking.coach, null, 'the dugout is empty between the two');
  assert.ok(sacking.former?.name, 'and the man who lost the job is named');
  assert.ok(hiring, 'the appointment is recorded');
  assert.equal(sacking.day, s.day);
  assert.equal(hiring.day, s.day);
});

test('nothing about what he has inherited is written on the badge: it is in the table and the inbox', () => {
  const s = W.takeover(made(), W.nations.England[4]), rows = W.table('England', s.day);
  const row = rows.find(r => r.name === s.club.name);
  assert.ok(row, 'the club has its own row');
  assert.ok(row.p > 10, 'with the season already played');
  assert.equal(s.club.expectation.rank, row.rank, 'the job brief reads the real table');
  assert.equal(s.club.expectation.of, rows.length);
  assert.equal(s.club.expectation.points, row.pts);
  assert.ok(s.club.expectation.brief, 'the board wrote its expectation down');
  assert.ok(s.club.expectation.par >= 1 && s.club.expectation.par <= rows.length, 'and has a par it can be judged against');
  const press = s.mail.find(m => m.from === 'Touchline Press');
  assert.ok(press, 'the press asks who he is');
  assert.match(press.text, /no record to read|does not know|never heard/i);
  assert.match(press.text, new RegExp(`${row.rank}(st|nd|rd|th)`), 'and names the position he inherits');
  assert.ok(!/star|rating|prestige/i.test(press.text), 'no grade is quoted at him');
  const board = s.mail.find(m => m.from === 'Board');
  assert.match(board.text, /dismissed/i);
  assert.ok(board.text.includes(s.club.name), 'the board names the club he is taking over');
});

test('the board patience is the club\'s own: a title brief buys less rope than a survival one', () => {
  const giants = W.takeover(made(), 'Chelsea');
  assert.ok(giants.media.boardTrust >= 0 && giants.media.boardTrust <= 100);
  assert.ok(giants.media.dressingRoom < 55, 'a squad that just lost its manager is not settled');
  const title = W.takeoverBrief({ rank: 15, of: 20, target: 1 });
  const survival = W.takeoverBrief({ rank: 2, of: 20, target: 3 });
  assert.match(title.board, /expects the title/i);
  assert.match(title.board, /stop a slide/i, 'a giant in the bottom half is asked to repair, not rebuild');
  assert.match(title.press, /stranger|nobody/i);
  assert.match(survival.board, /survival/i);
  assert.match(survival.board, /above it/i, 'a small club overachieving is told not to break it');
  assert.ok(title.trust < survival.trust, 'the title brief is the shorter leash');
});

test('the appointment stays a story for weeks', () => {
  const s = W.takeover(made(), 'Chelsea');
  const echoes = s.plans.filter(p => p.kind === 'pressEcho');
  assert.equal(echoes.length, 2, 'the press comes back twice');
  assert.ok(echoes.every(p => p.id === 'Chelsea'), 'about this club');
  assert.ok(echoes[0].due > s.day && echoes[1].due > echoes[0].due, 'at two later dates');
  assert.ok(s.plans.some(p => p.kind === 'mandate'), 'and the board books its first review');
});

test('a takeover only happens into a club of this world, and only once', () => {
  assert.throws(() => W.takeover(made(), 'Not A Football Club'), /not playing in this world/);
  assert.throws(() => W.takeover(made(), ''), /not playing in this world/);
  const s = W.takeover(made(), 'Chelsea');
  assert.throws(() => W.takeover(s, 'Arsenal'), /already in charge/);
});

test('every league in the atlas can be taken over, and the family is the inheritance one', () => {
  for (const country of ['Spain', 'Japan', 'Ghana']) {
    const club = W.atlas.countries.find(c => c.name === country).members[0].name;
    const s = W.takeover(made({ nation: country }), club);
    assert.equal(s.club.name, club, `${club} can be taken over`);
    assert.equal(CP.familyOf(s), 'inheritance', `${country} is an inherited job, not a founding one`);
  }
});

test('the bottom three pay a levy, because the major leagues have no division to drop into', () => {
  const finish = rank => {
    const s = W.takeover(made(), 'Chelsea');
    const others = W.nations.England.filter(c => c !== 'Chelsea');
    const rows = others.map((c, i) => [c, 38, 10, 82 - i * 2]);
    rows.splice(rank - 1, 0, ['Chelsea', 38, -40, 90 - rank * 4]);
    const before = s.fund, trust = s.media.boardTrust, mails = [];
    W.prizeMoney(s, { nations: { England: { table: rows.slice(0, 20) } } }, 2027, (from, text) => mails.push({ from, text }));
    return { s, before, trust, mails };
  };
  const last = finish(20);
  assert.ok(last.s.media.lastSeason.fine > 10000, 'last place pays a very good amount');
  assert.ok(last.s.fund < last.before, 'and it comes out of the football account, not a note in the file');
  assert.equal(last.s.media.lastSeason.bottom, 1);
  assert.ok(last.s.media.boardTrust < last.trust, 'the board writes the season off');
  const levy = last.mails.find(m => m.from === 'Board' && /levy/.test(m.text));
  assert.ok(levy, 'the club is told, in money');
  assert.match(levy.text, /last place pays the most/i);

  const eighteenth = finish(18);
  assert.ok(eighteenth.s.media.lastSeason.fine > 0, 'the third from bottom pays too');
  assert.ok(eighteenth.s.media.lastSeason.fine < last.s.media.lastSeason.fine, 'but less than the bottom club');

  const midtable = finish(10);
  assert.equal(midtable.s.media.lastSeason.fine, undefined, 'the rest of the table is not billed');
  assert.ok(midtable.s.fund > midtable.before, 'and is paid its prize money instead');
});
