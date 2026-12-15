# Avatar audit: every human in Touchline 26

Before touching the character system, this is what is actually there. Everything below was measured
in the working tree at commit `c0b937f` with scripts run against `src/`, not estimated.

---

## 1. What the game is, and what that forces

- **One file.** `index.html`, ~10.7 MiB, built from `src/` by `build.cjs` (concatenation, no bundler).
- **No framework.** Every module is an IIFE that publishes one global (`TLCharacters`, `TLManagerLife`,
  `TLClubUI`, ...) and falls back to `require()` under Node so the tests can load it.
- **Canvas 2D match engine** (`render.js`, `ui.js`), which must not be replaced.
- **Deterministic seeds everywhere.** `TLData.seedFor(string)` + `mulberry32` is the game's identity
  primitive; `TLWorldPeople.person(seed)` already invents a stable human from an id.
- **Saves** are JSON in `localStorage` and Supabase; anything stored must be small and plain.

Consequences for an avatar system: it must be **derived from existing ids** (no side table to keep in
sync), **asset-free** (no texture downloads), and **cheap to produce in bulk** (strings, not canvases).

---

## 2. The cast, and the id each one already has

| Character | How many | Existing key | Is the key stored? | Face today |
|---|---|---|---|---|
| Senior players | 7,304 (`TLManagerLife.pool`) | `p.id` (`rvr_17`) | yes | initials in club pages; 12-combination illustration in scouting/mail |
| Youth / academy / newgens | same pool | `p.id` | yes | same |
| User's manager | 1 | `user:<careerId>` + `profile.faceId` | yes | **photograph** (10-face bank) |
| AI managers | 378 (one per club) | `coach.id` (`<career>:opening:<club>`) | derived, stable | none |
| Staff (16 roles per club) | up to 16 per club | seed `staff:<career>:<club>:<role>:<i>` **exists but is not kept on the member** | **no** | none |
| Board members | 8 per club | `boardroom.person(s, i)` → index + club name | index only | none |
| Journalists | 8 | `j.id` (`maren-solberg`) | static table | initials |
| Referees | 9 | `official-1..9` | static registry | none |
| Agents | 4 agencies | **agency name string only** | name | none |
| Supporters / social handles | unbounded | handle string | derived | initials |
| Household, family, district contacts | per career | `h0`, `kid0`, `mum`, `dad`, `s.id:portrait:<pid>` | yes | **engine** |

So: **the ids exist for nearly everyone, and are missing for three categories** (staff, board members,
agents). Two more (fans, pundits) have no id at all because they have no record yet.

---

## 3. Coverage: where a face actually appears

Of 203 modules, **76 render a human name or avatar**. Of those:

- **6 use the avatar engine** (`characters.js`): `career-entry`, `district-circle`, `district-people`,
  `family-paths`, `household`, `relationships-hub`.
- **2 fabricate a face from 12 combinations** (`W.skins[seed%4]` x `W.faces[seed>>>3%3]`):
  `scout-centre` (player report headline) and `office-organiser` (every inbox sender). 4 skins x 3
  faces = **12 faces for 7,304 players**.
- **23 modules with 4+ person names have no face code at all.** Worst offenders by name count:

| Names rendered | Module | What it shows |
|---|---|---|
| 31 | `world-guide` | every club, town and person in the atlas |
| 15 | `staff-office` | every backroom appointment and report author |
| 13 | `world-hub` | league tables, managers |
| 13 | `squad-room` | squad list |
| 13 | `club-profile` | opponent squads and their coaches |
| 11 | `board-room`, 10 `boardroom` | directors, votes, ownership |
| 8 | `life-hub`, 8 `career-hub` | household, career timeline |
| 7 | `inbox-newsroom` | article bylines |
| 6 | `football-dossiers`, 6 `club-hub`, 6 `assets-hub` | dossiers |
| 5 | `squad-office`, 4 `technical-area`, 4 `team-dynamics`, 4 `fa-hearing`, 4 `contract-queue` | ... |

- **The club pages are the biggest single hole.** `club-ui.js` has a shared `avatar(c, name, id)`
  helper used at **21 call sites across the club modules** (`club-inbox`, `club-people`, `club-squad`,
  `club-player`, `club-recruitment`, `club-office`, `club-identity`, `club-readiness`,
  `club-matchday-pre`). It asks for `c.portrait(id)` — and **`TLClubData.portrait` does not exist**, so
  every one of those renders two initials in a circle. That is the single highest-leverage fix in the
  game: one function makes 21 screens show faces.

---

## 4. Identity: what already works, and what breaks

**Works.** Seeded generation means a face needs no storage: same id, same drawing, across sessions,
screens, saves and loads. The household proves it end to end (`name:spouse:0` etc. survive save/load
because the seed is the name).

**Breaks today.**

1. **The same person can have two faces.** `district-people.face()` seeds `person:<id>`, while
   `district-circle.portrait()` seeds `<career>:portrait:<id>`. A contact met in the district and the
   same contact in the notebook are drawn differently.
2. **Two rival engines.** The 12-combination manager illustration (scouting/inbox) and `characters.js`
   produce different faces for the same player id.
3. **No central lookup.** Every surface builds its own seed string; there is no `TLCharacters.for(id)`
   to call, which is exactly why coverage drifted.
4. **Three categories have no durable id**, so they cannot have a permanent face until we store one:
   staff (`candidate()` throws the seed away), board (`{i,name,role}`), agents (agency names).

---

## 5. Quality: the measured variation budget

This is the number that matters, and it is worse than it looks from the outside.

| Dimension | Variation today |
|---|---|
| Head silhouette | **1 per body type** — measured: 3,000 avatars produced **3** distinct skulls (male, female, child) |
| Jawline / cheekbones / forehead | none — one `facePath()` |
| Nose | **1 shape** for everyone |
| Mouth | **1 shape**, only lip colour varies |
| Ears | 1 ellipse |
| Eye shape / spacing | 1 shape; only iris colour (8) and age lines |
| Skin tone | 8 tones, picked at random |
| Hair | 11 styles x 12 colours (9 for the young) |
| Facial hair | 5 styles |
| Age | 3 signals (greying, one forehead line, one eye line) |
| Asymmetry | none |
| Ethnicity | **affects names only** — a Japanese player can be drawn pale with an afro |

Painted, the engine looks varied: 3,000 avatars gave 3,999 distinct strings. Unpainted, it is a
three-skull world: **352 distinct drawings and 3 silhouettes**. The paint is doing all the work, which
is precisely why generated squads read as copies.

---

## 6. Performance

Measured on this machine, Node:

- **29 µs** per avatar, **3.4 KB** average SVG string.
- 7,304 players = **24.8 MB** if every one were mounted at once.
- There is **no cache**: the same player re-rendered on every redraw.
- The UI already paginates its long lists (`data-wire-size="12"`, 12-25 rows per screen), so the
  practical budget is ~100 faces per screen (~340 KB) — fine, **if** we cache and never bulk-mount.

Plan: an LRU string cache keyed `id|variant`, a shared `<defs>` pool for the handful of gradients, and
rendering only what a screen shows.

---

## 7. The seam that makes a 3D upgrade possible later

The reason the current system cannot be upgraded is that screens call a *drawing function*. Split it:

```
TLCharacters.spec(key, hints)   -> plain JSON-safe object (the identity)
TLCharacters.head(key, opts)    -> rendered output for the current renderer
TLCharacters.render.svg(spec)   -> today
TLCharacters.render.gl(spec)    -> later: three.js / WebGL, same inputs
```

A spec is ~40 numbers: skull width/height, jaw angle, cheek, brow ridge, eye spacing/canthal tilt,
nose bridge/length/tip, lip thickness, skin base + undertone, hair style/hairline/recession/colour,
beard density/style, age, and two small asymmetry offsets. Any renderer can consume it; screens only
ever call `head()`. When 3D arrives it is one new renderer module plus a switch, and **no character
database, screen or save needs to change**. The spec is also small enough to store if we ever want to
freeze an appearance rather than derive it.

---

## 8. Proposed phases

- **P0 (no visual change):** the seam and the cache — `spec()`, `head()`, `render.svg()`, canonical
  `keyFor(kind,id)`, LRU cache. Fix the three competing seed paths and the two rival engines so one id
  means one face. Tests: determinism, cache, one-face-per-id.
- **P1 (geometry):** a real head builder — skull, jaw, cheekbones, forehead, brow ridge, eye sockets,
  nose bridge/tip/nostril, lip shape, ears; mild asymmetry; age as continuous parameters. This is what
  takes the silhouette count from 3 to effectively unbounded.
- **P2 (realism):** skin palettes with undertones keyed to population; hair textures, hairlines,
  recession and baldness patterns; beards/blow; brows; eye shapes and epicanthic fold; glasses.
- **P3 (integration):** `TLClubData.portrait` and the 21 call sites; staff, board, agents, referees,
  journalists, AI managers, bylines; id backfill (store the staff seed, give board members and agents
  ids) so their faces are permanent.
- **P4 (proof):** a coverage test that fails if a person-rendering module has no face code, a
  save/load identity test, a 7,304-player performance budget test, and screenshots at 1440/1280/390.

Each phase is a separate commit with the suite green and the build size reported.

---

## 9. Decisions I need before P3

1. **Your own manager** stays a photograph from the ten-face bank (turn 7's decision). AI managers,
   staff, board, media and everyone else get generated heads. Confirm.
2. **Agents** are currently four agency names, not people. Should each agency get one named agent with
   a permanent face (a small new character record with an id), or stay a faceless agency?
3. **Supporters and social handles** can be seeded by handle and drawn, but they are unbounded. Give
   them faces (readable, seeded, no storage) or leave them as handles?

---

## 10. What shipped (turn 10, after the decisions)

The three questions in §9 were answered: the manager keeps the face bank, every represented player
gets **one named agent** with an id and a face, and supporters stay handles. The engine was rewritten
around the seam this document asked for and the wiring was done as P0 + part of P3.

- **The seam.** `TLCharacters.spec(key, hints)` returns plain JSON (versioned `v: 2`): skull, jaw,
  chin, cheekbones, forehead, crown, eye spacing/size/tilt/fold/hood/iris, brow thickness/arch/angle,
  nose bridge/width/length/tip/nostril, mouth width/upper/lower/cupid's bow, ears, two-sided asymmetry,
  marks (glasses, earring, freckles), hair (style, colour, hairline, recession, density), beard
  (style, density, colour), age and the studio background. `TLCharacters.head(key, hints)` returns the
  SVG for that spec; `TLCharacters.render.svg(spec)` takes a spec with no key at all. A `render.gl`
  replaces one function and no screen changes.
- **Identity.** `keyFor(kind, id, extra)` is the only way a screen may name a person, and
  `hintsFor(name, hints)` is the only way it may describe one. Gender is derived from the first name
  (two name banks plus the cast names the fixture data already uses), so a screen that knows only a
  name still draws the right person.
- **Heritage.** Six heritage tables (European, African, East Asian, South Asian, Middle Eastern, Latin)
  carry skin ramps with undertones, hair colours, nose/eye/lip tendencies. Every nation maps to one,
  and a minority of each population crosses into another, so a squad is not one complexion.
- **The drawing.** A single clockwise face contour (mixed-side Beziers folded the path in the first
  attempt and the fill cancelled out); hair as a solid mass behind the head plus a cap whose lower edge
  *is* the hairline; a beard clipped to the face so it follows the jaw and never covers the lips; skin
  shading built from the face's own contours (temple, cheekbone, cheek hollow, jaw, forehead sheen) and
  lips mixed from the skin toward blood red. Everything is drawn in a 120x140 frame and scaled by the
  container, so one drawing serves 24px rows and a 420px portrait.
- **Coverage.** `TLClubUI.avatar()` now draws a head inline instead of printing initials, which reaches
  all 21 clubhouse call sites at once (squad, staff, press, board, recruitment, medical, development,
  match reports). The manager is the exception by design: if the name matches the career profile the
  row shows his **photograph**. The press room's seated panel draws each journalist by
  `keyFor('journalist', id)`, the district notebook by `keyFor('player', id)`, the supporters' circle by
  `keyFor('contact', …)`, and the contract desk by `keyFor('agent', …)`.
- **Agents.** `TLContracts.agentOf(player)` returns `{id, name, agency}` — one named person per
  represented player, seeded from the player's id, with a face, while `representative()` still answers
  with the firm name because that is what saves already store.
- **Tests.** `test/character-avatars.test.cjs` (8 tests) covers determinism, the JSON spec seam, the
  LRU cache, 240 unique drawings, heritage and skin spread, name-derived gender, canonical keys and the
  single-file build. Suite: 735 passing, build 10768.7 KiB.
