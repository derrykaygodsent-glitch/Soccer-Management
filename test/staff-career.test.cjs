/* The staff game: a desk at somebody else's club, work that is adopted or shelved, blame that
   only follows a real fall in the table, and the manager's job at the end of it. */
const test = require('node:test');
const assert = require('node:assert');
const W = require('../src/manager-life.js');
const S = require('../src/staff-career.js');
const CP = require('../src/career-path.js');

let seq = 0;
function career(id) {
  const s = W.create({
    name: 'Desk ' + (++seq), age: 33, gender: 'Female', nation: 'Vasmark', job: 'Unemployed',
    marital: 'Single', children: [], face: 'Oval', skin: 'Brown', path: 'apply', ambition: 'staff',
  }, id || 'staff-' + seq);
  W.activate(s);
  return s;
}
function post(s, extra) {
  const nation = s.profile.nation;
  const club = W.nations[nation][0];
  return { club, nation, role: 'analysis', label: 'Performance analyst', wage: 180, appointed: 0, trust: 40, credit: 0, ignored: 0, adopted: 0, delivered: 0, blames: 0, expect: null, review: 9999, payDay: 9999, task: null, next: 9999, offer: null, leads: [], ...extra };
}

test('the staff desk is a family game: the beginning is in the survival family, and the vacancies are real clubs', () => {
  const s = career('staff-shape');
  assert.equal(CP.familyOf(s), 'survival', 'a staff career lives on the same household as the unemployed one');
  const list = S.vacancies(s);
  assert.ok(list.length >= 1 && list.length <= 3);
  for (const v of list) {
    assert.ok(W.nations[v.nation].includes(v.club), 'the vacancy is a club in the world');
    assert.ok(S.ROLES[v.role] && v.label === S.ROLES[v.role].label);
    assert.ok(v.wage > 0, 'the post pays a wage');
  }
  assert.deepEqual(S.vacancies(career('staff-shape')), list, 'the desk is seeded by the career, not drawn twice');
  assert.notDeepEqual(S.vacancies({ ...s, day: s.day + 7 }).map(v => v.club + v.role), list.map(v => v.club + v.role), 'and it turns with the week');
  assert.deepEqual(S.vacancies({ ...s, club: { name: 'Anywhere' } }), [], 'a manager in post is not offered a backroom desk');
});

test('an application is answered by the department, and a department that says yes gives you the desk', () => {
  let hired = null;
  for (let i = 0; i < 40 && !hired; i++) {
    let s = career('staff-apply-' + i);
    s.media.reputation = 78;
    const v = S.vacancies(s)[0];
    s = W.act(s, 'staffApply', v.club);
    assert.equal(s.club, null);
    assert.ok(s.mail.some(m => /Application received/.test(m.text)));
    s = W.act(W.act(s, 'advance'), 'advance');
    if (s.staffPost) hired = { s, v };
  }
  assert.ok(hired, 'some department in forty takes the file');
  assert.equal(hired.s.staffPost.club, hired.v.club);
  assert.equal(hired.s.staffPost.role, hired.v.role);
  assert.equal(hired.s.staffPost.wage, hired.v.wage);
  assert.ok(hired.s.mail.some(m => /taken on as/.test(m.text)), 'and says so in the inbox');
});

test('work is taken, argued for, and then either adopted or shelved; an adopted piece pays a wage and moves the record', () => {
  let s = career('staff-work');
  s.staffPost = post(s, { role: 'scouting', label: 'First-team scout', trust: 88, payDay: 1 });
  s.media.reputation = 88;
  s = W.act(s, 'staffTake');
  assert.ok(s.staffPost.task, 'the piece sits on the desk');
  assert.equal(s.staffPost.task.due, s.day + 3);
  assert.throws(() => W.act(s, 'staffTake'), /Finish the piece on your desk/);
  s = W.act(s, 'staffPush');
  assert.equal(s.staffPost.task.pushed, true);
  assert.throws(() => W.act(s, 'staffPush'), /already made that case/);
  const before = s.cash;
  s = W.act(W.act(W.act(s, 'advance'), 'advance'), 'advance');
  assert.equal(s.staffPost.task, null, 'the piece was resolved on its due day');
  assert.equal(s.staffPost.adopted, 1);
  assert.equal(s.staffPost.credit, 1);
  assert.equal(s.staffPost.delivered, 1);
  assert.ok(s.mail.some(m => /adopted by the chief scout/.test(m.text)), 'adoption is written down in the words of the department');
  assert.ok(s.cash > before, 'and the wage lands in personal money');
  assert.ok(s.media.reputation > 88, 'used work travels with your name');
});

test('a review blames a fall the club can check, and three of them end the post', () => {
  let s = career('staff-blame');
  /* expect -20 means every table position is a fall of more than four places, so each review
     is the blame case; the club's real rank still comes from the live table. */
  s.staffPost = post(s, { expect: -20, trust: 40, delivered: 2, adopted: 0, review: 1 });
  for (let i = 0; i < 3 && s.staffPost; i++) {
    s = W.act(s, 'advance');
    if (s.staffPost) s = { ...s, staffPost: { ...s.staffPost, review: s.day } };
  }
  assert.equal(s.staffPost, undefined, 'the post is gone');
  assert.equal(s.staffHistory.length, 1);
  assert.equal(s.staffHistory[0].reason, 'Blamed for the run');
  assert.equal(s.staffHistory[0].blames, 3);
  assert.ok(s.mail.some(m => /ended your post after three reviews/.test(m.text)));
});

test('enough used work in front of a board with no manager is the manager job itself', () => {
  let s = career('staff-promotion');
  const nation = s.profile.nation;
  const club = W.nations[nation][0];               /* the world's technical area leaves this one open */
  s.staffPost = post(s, { club, nation, credit: 3, adopted: 3, delivered: 4, ignored: 1, trust: 60 });
  s = W.act(s, 'advance');
  const offer = s.mail.find(m => m.offerClub === club);
  assert.ok(offer, 'the board offers the job it watched you earn');
  assert.match(offer.text, /manager’s job/);
  s = W.act(s, 'acceptJobOffer', club);
  assert.equal(s.club.name, club);
  assert.equal(s.club.owner, false);
  assert.equal(s.staffPost, undefined, 'the desk is handed over with the dugout');
});

test('handing in notice is recorded, and a manager in work is never shown the staff desk', () => {
  let s = career('staff-leave');
  s.staffPost = post(s, { credit: 1 });
  s = W.act(s, 'staffLeave');
  assert.equal(s.staffPost, undefined);
  assert.equal(s.staffHistory[0].reason, 'Resigned');
  assert.equal(S.render(s).includes('Staff posts'), true, 'the desk is offered again to an unattached manager');
  assert.equal(S.render({ ...s, club: { name: 'In Post FC', owner: false } }), '', 'but not to one in a job');
});
