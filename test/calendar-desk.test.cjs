/* The calendar is one diary for the football, the career and the home. These tests state
   what each view has to show: the type of appointment, the time it takes, the journey it
   needs and the hours that are still free. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'calendar-desk.js'), 'utf8');
const iso = day => new Date(Date.UTC(2026, 6, 1) + day * 864e5).toISOString().slice(0, 10);
const DAY = 88;

global.TLClubUI = {
  esc: value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]),
  icon: () => '',
};

const PLACES = { home: ['Home'], market: ['Market exchange'], office: ['Association office'] };
const JOBS = { porter: ['Market porter', 'market', 'porter', 4, 22] };

global.TLManagerLife = {
  money: n => `L${Math.round(Number(n) || 0).toLocaleString('en-US')}`,
  date: d => new Date(Date.UTC(2026, 6, 1) + d * 864e5).toISOString().slice(0, 10),
  iso,
  pool: [{ id: 'p1', name: 'Player 1', club: 'Kay FC' }],
  nations: { Ghana: ['Kay FC', 'Dormaa Ahenkro Teachers'] },
  act: {},
};

global.TLFASeason = {
  fixtures: (s, nation, year) => (year === 2027
    ? [{ day: DAY, team: 'Dormaa Ahenkro Teachers', host: 'Kay FC', key: 'k0', kickoff: '16:00' }]
    : []),
  leagueName: () => 'Ghana Premier League',
  windowInfo: () => ({ year: 2027, open: DAY + 20, lock: DAY + 80, opening: DAY + 90 }),
  rate: (s, nation, base) => 40,
};
global.TLCups = { circuit: () => [] };
global.TLTurnover = { season: () => 2027 };
global.TLCareerClock = { matchday: () => null };
global.TLGuide = { decision: () => null };
global.TLEstate = { venue: () => ({ name: 'Kay Park' }) };

global.TLDistrictLife = {
  state: s => s.districtLife,
  places: PLACES,
  jobs: JOBS,
  route: (s, place) => (place === 'market' ? { hours: 1, fare: 12, energy: 8 } : { hours: 0, fare: 0, energy: 0 }),
};

const SHIFT = { id: 'shift:porter', label: 'Market porter', duration: 4, start: 7, end: 14, place: 'market' };
const SCOUT = { id: 'scouting', label: 'Scout players', duration: 1, start: 8, end: 21 };
global.TLOfficePlanner = {
  option: id => (id === 'shift:porter' ? SHIFT : id === 'scouting' ? SCOUT : null),
  choices: () => [SHIFT, SCOUT],
  slots: (s, day) => day === DAY + 1 ? [] : [
    { hour: 9, end: 13, depart: 8, trip: { hours: 1, fare: 12, energy: 8 } },
    { hour: 13, end: 17, depart: 12, trip: { hours: 1, fare: 12, energy: 8 } },
  ],
  entries: s => s.appointments || [],
  today: () => undefined,
};

const Desk = require('../src/calendar-desk');

const save = (over = {}) => ({
  day: DAY,
  cash: 1860,
  profile: { nation: 'Ghana', name: 'Derrick' },
  club: { name: 'Kay FC', owner: false, stadium: 'Kay Park' },
  roster: ['p1'],
  contracts: { p1: { name: 'Player 1', club: 'Kay FC', end: DAY + 20, wage: 400 } },
  plans: [
    { kind: 'mandate', id: 'Kay FC', due: DAY },
    { kind: 'training', id: 'Team practice', due: DAY },
  ],
  appointments: [{ day: DAY, hour: 10, id: 'shift:porter' }],
  districtLife: { place: 'home', hour: 8, energy: 78, trust: 4, contacts: [], done: [], history: [] },
  people: {},
  bids: {},
  enterprise: {},
  pressConferences: [],
  practices: [],
  neighbourhood: {},
  legacy: {},
  ...over,
});

const html = (s, ui) => Desk.render(s, ui);
const cellFor = (out, day) => {
  const at = out.indexOf(`data-cal="${day}" aria-pressed`);
  const from = out.lastIndexOf('<button', at), to = out.indexOf('</button>', at);
  return out.slice(from, to);
};
const count = (hay, needle) => hay.split(needle).length - 1;

test('the month shows the time, the type and the order of a day, matchday first', () => {
  const s = save();
  const out = html(s, { calView: 'month', day: DAY });
  const cell = cellFor(out, DAY);
  assert.match(cell, /cd-label[^>]*data-kind="fixture"/);
  assert.match(cell, /16:00/);                       // the kick-off is on the month, not only a dot
  assert.match(cell, /Dormaa Ahenkro Teachers v Kay FC/);
  assert.match(cell, /cd-count">4</);                // four commitments on the date
  // the fixture outranks the board review that sits on the same date
  assert.ok(cell.indexOf('Dormaa Ahenkro Teachers v Kay FC') < cell.indexOf('Board progress review'));
  assert.match(out, /Matchdays, deadlines, bookings and commitments/);
});

test('selecting a date moves the day agenda with it', () => {
  const s = save();
  const out = html(s, { calView: 'month', day: DAY + 1 });
  assert.match(out, /cd-agenda-head[\s\S]*?Monday/);
  assert.ok(out.includes('cd-cell'), 'the month board still renders');
});

test('the week is a time grid: durations, journeys and the hours left free', () => {
  const s = save();
  const out = html(s, { calView: 'week', day: DAY });
  assert.match(out, /class="cd-wk"/);
  assert.match(out, /06:00/);                        // the hour scale
  assert.match(out, /07:00/);
  assert.match(out, /class="cd-wblk"[^>]*data-kind="booking"/);
  assert.match(out, /data-kind="travel"/);           // the journey to the market is a block
  assert.match(out, /data-span="4"/);                // a four hour shift is four rows tall
  assert.match(out, /7h booked/);                   // the shift, its journey and the fixture
  assert.match(out, /h free/);
});

test('the day timeline shows duration, journeys and the gaps between appointments', () => {
  const s = save();
  const out = html(s, { calView: 'day', day: DAY });
  assert.match(out, /cd-day-strip/);
  assert.match(out, /10:00–14:00/);
  assert.match(out, /class="cd-gap"/);               // free time is drawn, not implied
  assert.match(out, /Free/);
  assert.match(out, /data-kind="travel"/);
  assert.match(out, /Travel to Market exchange/);
  assert.match(out, /data-span="4"/);
  assert.ok(!out.includes('continues'), 'an appointment is not repeated for every hour it covers');
});

test('two appointments in the same hour are marked, not hidden', () => {
  const s = save({
    appointments: [
      { day: DAY, hour: 10, id: 'shift:porter' },
      { day: DAY, hour: 10, id: 'scouting' },
    ],
  });
  const out = html(s, { calView: 'day', day: DAY });
  assert.match(out, /data-clash="1"/);
  assert.match(out, /1 overlap/);
  assert.match(out, /style="margin-left/);             // the two keep their own column of time
});

test('opening an entry from another day brings that day with it', () => {
  const s = save();
  const fixture = Desk.events(s).find(e => e.kind === 'fixture');
  const out = html(s, { calView: 'week', day: DAY + 3, ev: fixture.id });
  assert.match(out, /cd-agenda-head[\s\S]*?Sunday/, 'the agenda follows the entry, not the old date');
  assert.match(out, /cd-detail/);
});

test('the detail card reads the save: fixture, booking and deadline', () => {
  const s = save();
  const fixture = Desk.events(s).find(e => e.kind === 'fixture');
  const booking = Desk.events(s).find(e => e.kind === 'booking');
  const fixCard = html(s, { calView: 'day', day: DAY, ev: fixture.id });
  assert.match(fixCard, /Ghana Premier League/);
  assert.match(fixCard, /Kay Park/);
  assert.match(fixCard, /Dormaa Ahenkro Teachers · at home/);
  assert.match(fixCard, /Team sheet and tactics/);
  const bookCard = html(s, { calView: 'day', day: DAY, ev: booking.id });
  assert.match(bookCard, /Leave 09:00 · 1h · L12 fare/);
  assert.match(bookCard, /L40 for the shift/);
  assert.match(bookCard, /Remove booking/);
});

test('agenda opens with a selectable week, day schedule and one booking entry point', () => {
  const out = html(save(), {});
  assert.match(out, /data-view="agenda"/);
  assert.strictEqual(count(out, 'class="cd-date-strip"'), 1);
  assert.match(out, /data-cal-book>Book time/);
  assert.match(out, /cd-agenda-head[\s\S]*?Sunday/);
  assert.doesNotMatch(out, /data-appointment/);
});

test('booking shows one summary with exact times, the planner itinerary, energy and cost', () => {
  const out = html(save(), { calBooking: true, day: DAY, pick: 'shift:porter' });
  assert.match(out, /4h shift at Market exchange/);
  assert.match(out, /09:00–13:00/);
  assert.match(out, /Leave 08:00 · 1h · L12 fare/);
  assert.match(out, /22 energy \+ 8 for travel/);
  assert.match(out, /L40 pay/);
  assert.match(out, /data-cal-slot="9" aria-pressed="true"/);
  assert.match(out, /data-appointment/);
  assert.doesNotMatch(out, /class="cd-month"|class="cd-agenda"/);
});

test('booking offers dates and grouped activities before showing confirmation', () => {
  const out = html(save(), { calBooking: true });
  assert.match(out, /data-cal-book-date/);
  assert.match(out, /data-cal-activity/);
  assert.match(out, /optgroup label="Work opportunities"/);
  assert.match(out, /data-cal-pick="shift:porter"/);
  assert.doesNotMatch(out, /data-appointment/);
});

test('changing the slot changes the summary and the submitted time', () => {
  const out = html(save(), { calBooking: true, day: DAY, pick: 'shift:porter', slot: 13 });
  assert.match(out, /13:00–17:00/);
  assert.match(out, /Leave 12:00/);
  assert.match(out, /name="hour" value="13"/);
});

test('past and fully booked dates do not have a confirmation button', () => {
  const booking = { calBooking: true, pick: 'shift:porter' };
  const past = html(save(), { ...booking, day: DAY - 1 });
  assert.match(past, /Choose today or a future date/);
  assert.doesNotMatch(past, /data-appointment/);
  const full = html(save(), { ...booking, day: DAY + 1 });
  assert.match(full, /No reachable start times/);
  assert.doesNotMatch(full, /data-appointment/);
});

test('the desk keeps the view and event hooks, and no arrow glyphs', () => {
  const out = html(save(), { calView: 'week', day: DAY });
  for (const hook of ['data-cal-view', 'data-cal-event', 'data-cal="', 'data-cal-cat']) assert.ok(out.includes(hook), `${hook} is still emitted`);
  assert.ok(!/[\u2190-\u21ff‹›➜➤⟶▶▸►⮕]/.test(source), 'no arrow glyphs in the calendar source');
  assert.ok(!/gradient|backdrop-filter/i.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'calendar-desk.css'), 'utf8')), 'no gradients or glass in the calendar skin');
});
