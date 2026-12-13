# Meridian Football Universe · Foundation 3.0

`src/world-atlas.js` is the canonical content pack. `src/meridian.js` only assembles it into the
universe every screen reads, so there is one place to change the world and no second copy to drift.
Nothing in it borrows a real country, a real city, a real club, a real badge or a real person: the
nations, the settlements, the club names, the flags and the naming traditions are invented.

## What the world is made of

- **Twenty nations, five continents.** Europe five, Africa five, North America four, Asia three,
  South America three. Each nation carries an adjective, a capital, five settlements, invented
  naming traditions (three per nation: given names and surnames), a flag drawn in code and one
  derby between the capital's club and the second city's.
- **380 clubs.** Five founding clubs sit in the nation's settlements and are named the way clubs
  are named (United, Rovers, Athletic, Sporting, FC, City, Town, Wanderers, Albion, County,
  Rangers, Thistle) with an invented word in front - never a city. Fourteen more make a national
  field, so nineteen clubs exist per nation and the twentieth place is open for admission.
- **Three major associations** (Ambara, Costera, Kaitan) run a full national league from the first
  season; the rest begin as district fields of five and grow.
- **People.** `src/world-people.js` invents a person from a seed and a place. Most of a club's
  squad is local (about 55%), a fifth arrives from the same continent, the rest from anywhere, and
  the name follows the family's origins rather than the shirt: clubs abroad field mixed squads and
  a Kavoran family in Ardenia keeps Kavoran names. Names are drawn from 60 naming traditions
  (439 given names, 453 surnames), which is enough for a world of millions without a fixed list.
- **The founding catalogue.** `npm run build` inlines `src/world-players.json`, materialised by
  `scripts/export-catalogue.cjs` from `supabase/migrations/202611250001_world_players_v2.sql`,
  which `scripts/seed-atlas.cjs` generates from the atlas: 2,880 people, twenty-four per founding
  club plus twenty-four trialists per nation, with nation and club independent by design.

## The starter club office

`src/club-data.js` is the snapshot behind the club-office screens, and it reads the same world as
everything else. Its nationality table is built from the atlas, so a code printed beside a player
is one of the twenty nations; scouting prospects are generated per club (`prospects` in the module)
rather than listed by hand, and the name follows the club's country; the scouting regions are the
five continents the world map pins; the leagues in focus are Vasmarki, Norvenne and Ambaran; and
the starter club plays in Avrenne. Its squads come from `data.js`, so they are mixed the same way.

One bug is worth recording because it hid the diaspora rule. `clubNation()` in `world-people.js`
returned a country code when it was handed a club id, but the country *name* when it was handed a
club name — and squads are built from names. `heritage()` then weighted an unknown key and fell
back to the whole world, so every named club fielded a squad with no local majority at all: a
Vasmarki club could field no Vasmarki. Named clubs now resolve to a code, `genSquad` passes the
club's country as `home`, and the 55/20/25 weighting holds for every club in the game.

## Current field and future structure

The field is real: nineteen clubs per nation, sixteen per national league plus the open twentieth
place, and the map accounts for all twenty nations, their borders and their grounds. What is still
target, not field, is the full three-division (960-club) pyramid described in the divisions list;
`docs/roadmap-phases.md` carries that work.

The continental competitions keep their names. Europe's Champions Cup is designed for 32 entrants
from four countries; the other continents have names and no approved field size yet, and the World
Club Championship is designed for 32.

## Atlas first

The map is drawn, not surveyed: `src/atlas-map.js` places each continent as a ring of national
territories, so a nation borders exactly two others whatever the size of the continent, and every
settlement carries coordinates inside its own country. Approved geography changes go through
`src/world-atlas.js` alone.
