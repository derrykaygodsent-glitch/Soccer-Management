/* People are a private network: who you know, what you promised, and where they are. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const read = (dir, name) => fs.readFileSync(path.join(__dirname, '..', dir, name), 'utf8');

global.TLClubUI = {
  esc: value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]),
  art: () => '',
};
global.TLMeridian = { countries: [] };
global.TLFASeason = { rate: (s, nation, n) => n };
global.TLData = { seedFor: v => String(v).length };
global.TLManagerLife = {
  pool: [{ id: 'a' }, { id: 'b' }],
  money: n => `₥${n}`,
  date: day => new Date(Date.UTC(2026, 10, 1) + day * 864e5).toISOString().slice(0, 10),
  iso: day => new Date(Date.UTC(2026, 10, 1) + day * 864e5).toISOString().slice(0, 10),
};
global.TLDistrictLife = { state: () => ({ place: 'cafe', hour: 10 }) };

const People = require('../src/district-people');

function career(extra = {}) {
  return {
    id: 'people-test',
    day: 100,
    profile: { nation: 'Zandora' },
    roster: [],
    approached: {},
    people: {
      a: { name: 'Dario Novak', town: 'Kintaba', place: 'cafe', status: 'In touch', trust: 2, log: [[90, 'You covered the course fees.']] },
      b: { name: 'Luca Novak', town: 'Koroba', place: 'ground', status: 'Promised', trust: 0, due: 95, cost: 35, log: [[80, 'You promised the boot money within two days.']] },
      c: { name: 'Nico Daro', town: 'Kintaba', place: 'market', status: 'Away on trial', until: 105, log: [[70, 'I’m spending a week on trial with Densari Teachers.']] },
    },
    ...extra,
  };
}

test('the page counts the network before it lists it', () => {
  const html = People.render(career(), 'people');
  assert.match(html, /<small>People in touch<\/small><b>3<\/b>/);
  assert.match(html, /<small>Promises open<\/small><b>1<\/b>/);
  assert.match(html, /1 past the date/, 'an overdue promise is named as one');
  assert.match(html, /3 local contacts · 1 promise open/);
  for (const name of ['Dario Novak', 'Luca Novak', 'Nico Daro']) assert.ok(html.includes(name), `${name} is in the book`);
  assert.match(html, /class="person-status person-status-promised">Promised</);
  assert.match(html, /class="person-status person-status-trial">Away on trial</);
  assert.match(html, /Past the date · was due /, 'an overdue promise says so on the card');
});

test('the network filters by status and by place, and says how many each holds', () => {
  const all = People.render(career(), 'people');
  const chips = [...all.matchAll(/data-people-status="(\w+)" aria-pressed="(\w+)">([^<]+)(?:<small>(\d+)<\/small>)?/g)].map(m => [m[1], m[3], m[4]]);
  assert.deepEqual(chips, [['all', 'Everyone', '3'], ['promised', 'Promised', '1'], ['touch', 'In touch', '1'], ['trial', 'Away on trial', '1']], 'status chips carry their own counts');
  assert.match(all, /data-people-place="Kintaba" aria-pressed="false">Kintaba</);
  const promised = People.render(career(), 'people', { status: 'promised' });
  assert.match(promised, /data-people-status="promised" aria-pressed="true"/);
  assert.ok(promised.includes('Luca Novak'));
  assert.ok(!promised.includes('Dario Novak'), 'the other contacts are filtered out');
  const kintaba = People.render(career(), 'people', { status: 'all', place: 'Kintaba' });
  assert.match(kintaba, /data-people-place="Kintaba" aria-pressed="true"/);
  assert.ok(kintaba.includes('Dario Novak') && kintaba.includes('Nico Daro'));
  assert.ok(!kintaba.includes('Luca Novak'));
  assert.match(People.render(career(), 'people', { status: 'nonsense', place: 'Nowhere' }), /data-people-status="all" aria-pressed="true"/, 'an unknown filter falls back to everyone');
});

test('a long book turns pages instead of unrolling', () => {
  const many = {};
  for (let i = 0; i < 30; i++) many[`p${i}`] = { name: `Person ${i}`, town: 'Kintaba', place: 'cafe', status: 'In touch', log: [[90, 'Met in the market.']] };
  const html = People.render(career({ people: many }), 'people');
  assert.match(html, /data-wire-stream="people" data-wire-key="people:list" data-wire-size="12" data-wire-size-phone="8" data-wire-noun="contacts"/);
  assert.equal((html.match(/class="person-card"/g) || []).length, 30, 'every contact stays in the document');
});

test('an empty network, and a district visit, are told the truth', () => {
  const empty = People.render(career({ people: {} }), 'people');
  assert.match(empty, /Nobody in the book yet/);
  assert.match(empty, /Meet people face to face/);
  assert.doesNotMatch(empty, /data-wire-stream/, 'no pager where there is nothing to page');
  const district = People.render(career(), 'district');
  assert.doesNotMatch(district, /people-desk/, 'the district keeps its own embedding');
  assert.doesNotMatch(district, /Luca Novak/, 'only promises at this place are listed');
  global.TLDistrictLife = { state: () => ({ place: 'ground', hour: 10 }) };
  try {
    const here = People.render(career(), 'district');
    assert.match(here, /Luca Novak/);
    assert.match(here, /Return to ground by /);
  } finally {
    global.TLDistrictLife = { state: () => ({ place: 'cafe', hour: 10 }) };
  }
});

test('the shell remembers the filter and keeps focus on the chip that was pressed', () => {
  const desk = read('src', 'manager-desk.js');
  assert.match(desk, /let peopleView=\{status:'all',place:''\}/);
  assert.match(desk, /case 'people':return g\.TLPeople\.render\(s,'people',peopleView\)/);
  assert.match(desk, /if\(b\.dataset\.peopleStatus\)\{peopleView\.status=b\.dataset\.peopleStatus;draw\(\);/);
  assert.match(desk, /if\(b\.hasAttribute\('data-people-place'\)\)\{peopleView\.place=b\.dataset\.peoplePlace;draw\(\);/);
  assert.match(desk, /if\(!e\.detail\)root\.querySelector\(`\[data-people-status=/, 'only a keyboard press moves focus');
  const css = read('src', 'office.css');
  for (const rule of ['.people-desk', '.people-summary', '.people-nav', '.person-card', '.person-status']) assert.ok(css.includes(rule), `${rule} is styled`);
  assert.match(css, /@media\(min-width:1000px\)\{\s*\.people-list\{grid-template-columns:repeat\(2,/, 'a desk gets two people across');
});
