# Touchline 26 — the routine: phases, status and what is left

This is the working list for everything outstanding, in the order it will be built. It is
updated as work lands, so a phase can be picked up without re-reading the conversation.
`docs/integration-plan.md` holds the completed integration work and its measurements;
`docs/game-modes.md` holds the design of the six beginnings; `docs/3d-and-art-plan.md` holds
the 3D/art verdict.

**Rule of the routine:** every phase finishes green (`npm test`), is deployed, and is written
back here before the next one starts. Nothing is "designed and abandoned".

---

## Phase 1 — the beginnings (in progress)

The ambition you pick has to be a different *game*, not different pocket money.

- [x] Six ambitions exist in `src/ambitions.js` (grassroots, staff, unemployed, existing, own, global).
- [x] `src/career-path.js` (`TLCareerPath`): a briefing, a chapter of five-or-fewer objectives
      and a family (founders / survival / inheritance / travelling) per beginning, read from
      state the game already keeps; adopted by older saves on the next morning.
- [x] Milestones write to the inbox once each; `pathStats` records solvent days, countries,
      wins, streaks and top-half finishes.
- [x] The Manager's Office shows a **Career File** card (`.mof-path`) with progress.
- [x] `test/career-paths.test.cjs` covers all six beginnings, the counters and adoption.
- [ ] Second chapter per family (promotion, first sacking, first country change).
- [ ] Gating that makes the beginnings bite: founders cannot take a league job until they own a
      club; the survival family gets a real fail state when the household reserve breaks; the
      travelling family pays relocation on a move abroad.
- [ ] The staff career mode (analyst/scout work items, adoption of your work, blame and credit).

## Phase 2 — the inbox is the spine (in progress)

- [x] Skipped matchdays now report themselves: `TLLeagueMatchday.absent()` reads the scoreline
      from the league table's own row before and after the day, writes one note, never repeats
      it. `test/inbox-absent.test.cjs`.
- [ ] Every inbox item carries a real action (no dead buttons): audit each `mail` writer and
      give it a `data-life` command where one makes sense.
- [ ] Club-level inbox: transfer bids, board notes and press requests currently arrive from
      several desks with different shapes — one envelope, one action vocabulary.
- [ ] Mail retention already prunes; add "mark all read" and a search that spans topics.

## Phase 3 — the social world is the club's supply chain

The point of the district is not decoration: it is where players, staff, money and forgiveness
come from. Each line is a two-way coupling, football ↔ life.

- [ ] **Scouting is social.** A district contact opens a country or a club's training ground;
      a relationship cools if you poach from a friend's club.
- [ ] **The house is the manager's battery.** Household strain (bills, a partner's patience,
      a sick parent) costs preparation: sharpness and press composure, never a random "you lose".
- [ ] **The committee is a board.** Founders' clubs are governed by the people who lent you the
      pitch; their trust replaces board trust and is earned by turning up.
- [ ] **Local business is the club's money.** The shop on the corner is a sponsor; a good
      relationship is a shirt deal; a bad one is a story in the district paper.
- [ ] **Reputation travels through people, not numbers.** A journalist's goodwill changes how a
      bad run is reported, which feeds board patience.
- [ ] Surface it: a "who is helping you this week" strip on the office, drawn from real state.

## Phase 4 — visual identity: crests, avatars, flags

What already exists (verified, not assumed):

- **Flags**: all 20 nations in `src/meridian.js` have real flag specifications (bands, cantons,
  emblems) and `TLWorldGuide.flagSvg` renders them as SVG — Ghana's star, Nigeria's bicolour,
  Japan's disc, Canada's leaf, Kenya's five bands, India's wheel.
- **Avatars**: `TLScoutCentre.face()` already calls the procedural portrait (skin, face shape,
  build, kit) seeded from the player id, so every player has a portrait rather than initials.
- **Country history**: each nation carries a written history and story in the atlas and the
  world guide.

What is left:

- [ ] **Club crests (the big one).** Procedural heraldry: 6 shield shapes × 8 divisions ×
      charges × club tinctures, ~1 KB of SVG per club, seeded from the club id, replacing the
      current emblem-glyph initials; used in headers, tables, programme covers and the atlas.
- [ ] Kit colours derived from the crest tinctures, so a club's identity is one decision.
- [ ] Avatar polish: age, hair, facial hair, expression, and a club-coloured collar.
- [ ] Flag accuracy pass: check each of the 20 against the real design and fix the details
      (star placement, crescent orientation, canton size).

## Phase 5 — clubs with real accounts

- [x] `club-books` posts every payment by season and line; `season-ledger` is the single read
  model; gate receipts, wages, upkeep, prize money and fees all flow through them.
- [ ] A club statement that reads like an account (opening balance, movements, closing balance)
  rather than a list of totals.
- [ ] Wage budget vs actual, with the board's view of the overrun.
- [ ] Owner's equity and directors' loans for a founded club (the estate and board desks already
  hold the pieces).

## Phase 6 — the world database and the ladder

- [x] `touchline_save` writes the slot, three revisions of history and a public ladder row.
- [x] `/api/keepalive` reads the world, writes a heartbeat, prunes old beats; daily Vercel cron.
- [x] The locker shows the world ladder.
- [ ] Nightly ladder refresh in the game (read the ladder when the locker opens, cache it).
- [ ] If the pause notice returns: move the cron to every six hours and add a second endpoint
  that writes a small "world tick" row.

## Phase 7 — 3D (gated, see `docs/3d-and-art-plan.md`)

- [ ] Stage 0 is Phase 4 above (no 3D). Stage 1 hero scene, Stage 2 matchday atmosphere,
  Stage 3 walkable district. Each starts only when the previous one's gate is met.

## Housekeeping

- [ ] `docs/integration-plan.md` and this file are updated in the same commit as the work.
- [ ] A flaky appointment in the headless harness (a career occasionally gets no job) — the
  harness retries; the root cause is worth a look.
- [ ] Keep the bundle budget: 9.45 MB today, and Phase 4 must add < 100 KB.
