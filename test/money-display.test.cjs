/* The world's money.
   A career keeps one neutral unit, the luma, and a luma is a pound sterling, so the balance
   a manager has does not change when he changes country: only the words around it do. These
   assertions hold the three promises of that: twenty countries, their real currencies at
   real rates, the same amount stated in each, and money already written into an old report
   re-stated in the money the manager reads today. */
const test = require('node:test');
const a = require('node:assert/strict');
const L = require('../src/luma');
const C = require('../src/currency');
const Atlas = require('../src/meridian');

test('every country in the world is played in its own real currency', () => {
  a.equal(C.nations.length, Atlas.countries.length, 'one currency for each of the twenty countries');
  for (const c of Atlas.countries) {
    const row = C.table[c.name];
    a.ok(row, `${c.name} has a currency`);
    a.match(row.code, /^[A-Z]{3}$/, `${c.name}'s code is an ISO 4217 code`);
    a.match(row.symbol, /\S/, `${c.name}'s money has a symbol`);
    a.match(row.name, /\S/, `${c.name}'s money has a name`);
    a.ok(row.rate > 0, `${c.name}'s money is worth something against sterling`);
  }
  a.equal(C.table.England.code, 'GBP');
  a.equal(C.table.Ghana.code, 'GHS');
  a.equal(C.table.Nigeria.code, 'NGN');
  a.equal(C.table.Japan.code, 'JPY');
  a.equal(C.table.Poland.code, 'PLN');
  a.equal(C.table.Brazil.code, 'BRL');
  a.equal(C.table['Saudi Arabia'].code, 'SAR');
  for (const sharing of ['France', 'Spain', 'Germany', 'Italy', 'Netherlands', 'Portugal']) {
    a.equal(C.table[sharing].code, 'EUR', `${sharing} is paid in euros`);
  }
  a.ok(C.read, 'the rate carries the day it was read');
  /* A box where a currency should be is not money. The bundled fonts draw £ € $ ¥ ¢ and ł,
     so no symbol outside that set is allowed into the table. */
  for (const [nation, row] of Object.entries(C.table)) {
    a.doesNotMatch(row.symbol, /[₵₦₺₽₹₴₸₩฿]/, `${nation}'s symbol is one the fonts can draw`);
    a.match(row.symbol, /^[£€$¥¢łA-Za-z]+$/, `${nation}'s symbol is letters or a supported glyph`);
  }
});

test('one balance is one amount of money, stated in the money of the country', () => {
  /* Sterling is the unit, so England is the one place the number cannot drift. */
  a.equal(C.format(1200, 'England'), '£1,200');
  a.equal(C.format(-12500, 'England'), '−£12,500');
  a.equal(C.convert(1200, 'England'), 1200);
  /* Every other country buys more of its own units for the same luma. */
  a.equal(C.format(1200, 'Ghana'), 'GH¢18,420');
  a.equal(C.format(1200, 'Nigeria'), 'NGN 2,142,000');
  a.equal(C.format(1200, 'Japan'), '¥246,000');
  a.equal(C.format(1200, 'Poland'), '6,420 zł');
  a.equal(C.format(1200, 'Turkey'), '78,480 TL');
  a.equal(C.format(1200, 'Saudi Arabia'), 'SR 5,784');
  a.equal(C.format(-40, 'Kenya'), '−KSh 6,760');
  a.equal(C.format(80, 'United States'), '$103');
  a.equal(C.convert(1000, 'Ghana'), 15350);
  a.equal(C.format(-10, 'Ghana'), '−GH¢154');
  a.equal(C.convert(-10, 'Ghana'), -154);
  /* The same money, two countries: the amount behind the label is identical. */
  a.ok(Math.abs(C.convert(1000, 'Egypt') / C.rate('Egypt') - 1000) < 0.5, 'the conversion is one amount, not two');
  a.equal(C.format(0, 'Brazil'), 'R$0');
  a.equal(C.format(NaN, 'England'), '·', 'no number is not a currency');
});

test('a career is played in the money of the country the manager works in', () => {
  a.equal(C.nationOf({ profile: { nation: 'Ghana' } }), 'Ghana');
  a.equal(C.nationOf({ profile: { nation: 'Ghana' }, lastPost: { nation: 'Japan' } }), 'Japan', 'a manager who moved is paid where he works');
  a.equal(C.nationOf({ profile: { nation: 'Atlantis' } }), C.get(), 'an unknown country keeps the money on screen');
  a.equal(C.nationOf(null), C.get());
  C.set('Nigeria');
  a.equal(C.get(), 'Nigeria');
  a.equal(L.format(100), 'NGN 178,500', 'everything printed reads the same country');
  a.equal(L.format(100, 'England'), '£100', 'and any caller can name its own');
  C.set('England');
  a.equal(C.get(), 'England');
  C.set('Mars');
  a.equal(C.get(), 'England', 'a country with no money falls back to sterling');
});

test('money already written into an old report is stated in the money read today', () => {
  C.set('England');
  a.equal(L.format(1000000), '£1,000,000');
  a.equal(L.format(-12500), '−£12,500');
  a.equal(L.inText('2026: L1250000 and £5000, then L4,000.'), '2026: £1,250,000 and £5,000, then £4,000.');
  a.equal(L.inText('The fee is L1500.'), 'The fee is £1,500.');
  C.set('Ghana');
  a.equal(L.inText('A fee of L1500 and a wage of GH¢18,420.'), 'A fee of GH¢23,025 and a wage of GH¢18,420.', 'the old unit is converted, the new one is left alone');
  a.equal(L.inText('2026 season, 12 goals, 4,000.50'), '2026 season, 12 goals, 4,000.50', 'numbers that are not money are not touched');
  C.set('England');
});

test('the screen never states a store figure: the save keeps its whole units', () => {
  /* Nothing in the currency layer writes. It only reads a balance and a country. */
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'currency.js'), 'utf8');
  a.doesNotMatch(source, /\.(cash|fund|wage|balance)\s*[-+]?=/, 'no balance is written by formatting');
  const save = { cash: 1234, fund: 5678, profile: { nation: 'Ghana' } };
  a.equal(C.format(save.cash, 'Ghana'), 'GH¢18,942');
  a.equal(save.cash, 1234, 'and stating it changed nothing');
  a.equal(save.fund, 5678);
});

test('the onboarding states the money of the country the career will be played in', () => {
  const entry = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'career-entry.js'), 'utf8');
  a.match(entry, /function clubNation\(\)\{[^}]*members[^}]*\}/, 'a taken-over club knows its country');
  a.match(entry, /function moneyNation\(\)\{return \(chosenAmbition\(\)\.id==='existing'&&clubNation\(\)\)\|\|p\.nation;\}/, 'founding pays in the manager’s country, a takeover in the club’s');
  a.doesNotMatch(entry, /W\.money\([^)]*,p\.nation\)/, 'no screen states the manager’s home money for a club he will be paid by');
});
