# The Meridian voice

Touchline 26 is one fictional world: a football management game that also lets a career be *lived* (BitLife), a town be *walked* (a free-world open map in the GTA / Watch Dogs sense), and a season be *managed*. Every piece of prose the game shows has to serve that one world.

## What replaced the old placeholders

`src/fa-season.js` used to describe nations with logistics: trains, ferries, factories, "people fish for a living". That reads like a gazetteer, not a story, and it told a player nothing about why anyone would want to manage there. The nation text and the 100 settlement lines now live in **`src/world-lore.js`**, and `fa-season` reads them (`L.story(nation)`, `L.districts`). Numeric league data is untouched, only the words moved.

## Rules for new lore

1. **Football is the lens.** A nation is described by how it plays, who owns the club, what a derby costs. Not by what its ports export.
2. **Concrete over general.** A year (`closed in '09`), a street, a competition, a family, a debt. Never "many people work in…".
3. **Someone is to blame.** Every nation has a grievance, a mill that closed, a family that sold the ground, a union that owns the club, money that arrives on boats. Grudges are what make players care, and what make other clubs hate them.
4. **Money and power are visible, crime is implied.** Vice is texture: the police van at the tunnel, the briefcases at the port, the ticket men. Never a crime system in prose.
5. **Love or hatred, not neutrality.** If a paragraph cannot make a player want to sign for a place or refuse to, rewrite it.
6. **The capital line is a different fact from the nation line.** No repeated sentence, the capital gets its own detail (a bell, a staircase, a station clock, a museum).
7. **Short.** A nation story is three sentences; a settlement line is one, because both are rendered inline on screens that also carry fixtures, money and names.
8. **Nothing is explained.** No glossaries, no "as you know". The world is allowed to mention things the player has not seen yet.

## The twenty

Europa, **Valdoria** (closed ironworks, two banks of one river), **Estavelle** (cathedral cities, member-owned clubs), **Caldria** (football after dark, port money), **Monteluce** (hill towns, family dynasties).
Afrania, **Zandora** (market committees, barefoot trials), **Nembala** (river festivals, one match to be seen), **Kordane** (union docks, works teams), **Tavira** (co-operatives, the harvest decides the away end).
Nordica, **Norvaska** (six weeks without sun, indoor football), **Westmark** (mill money, loudest terrace), **Dravonia** (one railway, eleven grudges), **Ravensk** (cold water, spring seasons, whaling money).
Pacifica, **Azmara** (six families, four hundred schools), **Veloria** (shipyards to screens, school football), **Sorelia** (universities, analytics, student ultras), **Kintaro** (island leagues, ferries, mainland contempt).
Sudamerica, **Meridia** (valley heat, ticket men who sell everything), **Solmera** (fruit, seasonal pickers, co-operative grounds), **Bellvaria** (mountain markets, steep stands, money that never watches), **Orvessa** (colonial port, carnival football, boats off the manifest).

## Next content that has to speak this way

The free-world layer (district life, the manager's own street), the BitLife layer (family, money, reputation) and the dugout (press, board, dressing room) should quote the same world: the same families, the same closed mill, the same strike of '04. When a new screen needs a place description, take it from `TLWorldLore` first and write into `src/world-lore.js`, never a new gazetteer inside a screen file.

## Punctuation and palette (standing rule)

No em dashes and no en dashes, anywhere: not in copy, not in table cells, not in docs. Where a dash would go, use a comma or a colon. Ranges read as words or as a plain hyphen: `13 to 14 Nov 2027`, `07:00-18:00`, `2026-27`, and a score is `2-1`. An empty value prints a middle dot, never a dash.

Dates read as a person writes them: **`13 Nov 2027`**, the same shape the top bar prints. `TLManagerLife.date(day)` is that string and is what copy, mail, tables and headings use. Machine-readable dates come from `TLManagerLife.iso(day)`, which is what `<time datetime="...">` attributes and any parsing use. A stored day is always a number; never format a date by slicing a string.

No gold, amber or brass anywhere in the interface. The palette is the four tokens only: lime for the one action, teal for information, periwinkle (`--ui-attention`) for attention and warnings, and ink and neutrals for everything else. Two exceptions stay because they are emblems rather than accents, not decoration: the referee's yellow card, and the stripes inside a national flag.
