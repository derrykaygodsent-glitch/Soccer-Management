const { test } = require('node:test'),
  a = require('node:assert/strict');

const R = require('../src/mail-retention.js');

const letter = (id, day, extra = {}) => ({ mailId: id, day, from: 'League office', text: `Letter ${id}.`, opened: true, ...extra });

test('a read letter is cleared four weeks after it was posted', () => {
  const mail = [letter('old', 10), letter('recent', 40)];
  const { keep, removed } = R.plan(mail, { day: 40 });
  a.deepEqual(removed.map(m => m.mailId), ['old']);
  a.deepEqual(keep.map(m => m.mailId), ['recent']);
});

test('an unread letter is never cleared, however old', () => {
  const mail = [letter('unread', 5, { opened: false })];
  a.equal(R.plan(mail, { day: 400 }).keep.length, 1);
});

test('a letter that still wants an answer is never cleared', () => {
  const mail = [letter('offer', 5, { offerClub: 'Vale' })];
  const { keep } = R.plan(mail, { day: 400, isPending: m => !!m.offerClub });
  a.equal(keep.length, 1, 'the unanswered offer stays on the desk');
});

test('nothing younger than a week goes, even under the cap', () => {
  const mail = Array.from({ length: 40 }, (_, i) => letter('d' + i, 38 + (i % 3)));
  const { keep } = R.plan(mail, { day: 40 });
  a.equal(keep.length, 40, 'a busy week keeps every letter it just received');
});

test('the bag is held to its cap, oldest read letters first', () => {
  const mail = Array.from({ length: 40 }, (_, i) => letter('d' + i, 10 + i)); /* day 10..49 */
  const { keep, removed } = R.plan(mail, { day: 49 });
  a.equal(keep.length, R.CAP);
  a.deepEqual(keep.map(m => m.mailId), mail.slice(40 - R.CAP).map(m => m.mailId), 'the newest survive');
  a.equal(removed.length, 40 - R.CAP);
  a.ok(removed.every(m => m.opened), 'only read letters were cleared');
});

test('the cap never takes an unread or pending letter to make room', () => {
  const mail = [
    ...Array.from({ length: 30 }, (_, i) => letter('read' + i, 20 + i)),        /* 30 read */
    ...Array.from({ length: 5 }, (_, i) => letter('new' + i, 45, { opened: false })),
    letter('offer', 10, { offerClub: 'Vale' })
  ];
  const { keep } = R.plan(mail, { day: 49, isPending: m => !!m.offerClub });
  a.ok(keep.filter(m => !m.opened).length === 5, 'every unread letter is still there');
  a.ok(keep.some(m => m.mailId === 'offer'), 'the offer is still there');
  a.ok(keep.length <= mail.length);
});

test('the letter being read is protected from the sweep', () => {
  const mail = [letter('open', 4), letter('other', 4)];
  const { keep } = R.plan(mail, { day: 90, protect: ['open'] });
  a.deepEqual(keep.map(m => m.mailId), ['open']);
});

test('a letter with no date is measured against today, not cleared', () => {
  const mail = [{ mailId: 'x', from: 'Office', text: 'Undated.', opened: true }];
  a.equal(R.plan(mail, { day: 90 }).keep.length, 1);
});

test('a predicate that throws keeps the letter', () => {
  const mail = [letter('a', 1)];
  const { keep } = R.plan(mail, { day: 400, isPending: () => { throw new Error('no'); } });
  a.equal(keep.length, 1);
});

test('apply mutates the save and reports the count', () => {
  const s = { day: 60, mail: [letter('a', 1), letter('b', 59), letter('c', 2, { opened: false })] };
  a.equal(R.apply(s, {}), 1);
  a.deepEqual(s.mail.map(m => m.mailId), ['b', 'c']);
  a.equal(R.apply(s, {}), 0, 'running it twice changes nothing more');
});

test('a save with no mail is left alone', () => {
  a.equal(R.apply({ day: 9 }, {}), 0);
  a.equal(R.apply(null, {}), 0);
  a.deepEqual(R.plan(undefined, { day: 3 }).keep, []);
});
