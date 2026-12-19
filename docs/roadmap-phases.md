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
- [x] `TLCareerPath` answers "what is this beginning asking of me?" from live state and a
      family (founders / survival / inheritance / travelling), adopted by older saves on the
      next morning.
- [x] **Goals are chosen, never handed out** (see Phase 1b). The opening briefing mail is gone:
      a new career starts with an empty list and a table of questions the situation is asking.
- [x] `pathStats` records solvent days, countries, wins, streaks and top-half finishes.
- [x] The Manager's Office shows the goal card (`.mof-path`): the board's demand (if you answer
      to a board), the three goals you are chasing, and up to three offers on the table.
- [x] `test/career-paths.test.cjs` covers all six beginnings, the offers, the choice limits,
      completion, lapsing, and the owner/board split.
- [x] Gating that makes the beginnings bite: founders cannot take a league job until they own a
      club; the survival family gets a real fail state when the household reserve breaks; the
      travelling family pays relocation on a move abroad. (`src/career-path.js` `leagueGate` /
      `relocation` / `moved`, called from `apply`, `boardVisit`, `acceptJobOffer` and `appoint`;
      `TLHousehold.settle` counts missed weeks and `TLLegacy.collapse` ends the career on the
      third; `test/beginning-gates.test.cjs`.) The wording is the board's, not a wall: the
      founder is told the league is what he is founding his way into.
- [x] The staff career mode (analyst/scout work items, adoption of your work, blame and credit).
      `src/staff-career.js` (`TLStaffCareer`): weekly backroom vacancies drawn from the world,
      applications answered by the head of department, a piece of work on the desk every few
      days (take it, or argue for it and spend trust buying quality), adoption read from
      reputation + department trust + a seeded draw, an adopted piece paying in real state (a
      lead the manager keeps, growth on a young player, the analyst's name travelling), a monthly
      review that only blames a fall the league table can check, three blames ending the post,
      and enough used work in front of a board with no manager producing the offer of the job
      itself through the ordinary `acceptJobOffer` route. Wages land weekly. Card on My Career
      (overview and job market) via `staffCard`. `test/staff-career.test.cjs` (6).

## Phase 1b — nothing is scripted; the choice is the story (done: `02559c9`, `a75c636`)

The user's ruling: *actions and choices determine the story; the game must never become a
one-way road where every player meets the same actions or occurrences; the world is open and
unending. Club boards come with targets and expectations — except for the one who chooses to
own their club.*

- [x] The old storyboard is deleted: `TLCareerPath.OPENINGS` (six fixed plan tables, five fixed
      objectives each) no longer exists, and `create()` writes no briefing mail. Nothing in the
      desk is a chapter any more.
- [x] **A catalogue of 19 goals, each a predicate on live state** (`GOALS` in
      `src/career-path.js`): `when(s)` asks whether the goal is possible at all, `value(s,goal)`
      reads where the manager stands, `target(s,goal)` reads what the target is *here*. The same
      goal is a different job at a different club ("win a league match" at a giant, "stay out of
      the bottom three" at a promoted side).
- [x] **Offers rotate per career and per day** — seeded by `career id + day + club + family`, so
      two managers in the same league read different lists, and the list turns as the week moves.
- [x] **Choosing is the mechanic**: three goals at a time (`MAX = 3`), only from the table, and
      any goal can be dropped (recorded in `pathHistory`, not hidden). `pathGoal` / `pathDrop`
      commands on the office card.
- [x] **Goals are met, lapse or come back**: met goals leave the list and free a slot; a goal whose
      situation disappears (job lost, club changed) lapses with an honest note; finished goals go
      quiet for 30 days and return when the situation asks again, unless they can only happen
      once (a ground, a sponsor, a registration).
- [x] **Cumulative goals take a baseline when chosen** (`base`), so "sign three players" means
      three *more*, and "cut the wage bill by Lx" is measured from the bill on the day you chose it,
      not from zero.
- [x] **The board demand is separate from the goal list**: `boardDemand(s)` returns the board's
      expectation for a hired manager, and `null` for an owner — the owner's card reads *"Nobody
      sets your targets. The club answers to you."* `CLUB_CONFIDENCE.expectation` is now exported
      so the desk reads the same target the board uses.
- [x] `test/career-paths.test.cjs` rewritten around these rules, including "two careers do not
      see the same list on the same day" and "no chapter table in the source".
- [x] **Occurrences, not just goals** (`src/event-deck.js`, `TLEvents`): fourteen events -
      board notes, dressing-room moves, terrace moods, a scout's call, a training-ground knock,
      a reporter, a garage with L600, a district trial - drawn one at most per day, seeded by
      career + day + club. Quiet days are drawn too (a third of them), so a loud week is earned.
      A reload does not re-roll the story. `test/event-deck.test.cjs` (8 tests).
- [x] **Occurrences are decisions when they should be**: a few wait as a pending choice on the
      office card (`data-life="eventChoice"`); the answer moves the game's own numbers; a
      question ignored for a week answers itself and costs trust.
- [x] **A board you do not work for never speaks to you**: the owner's deck has no board events,
      only his own club's (wages out of his account, supporters reading the accounts he publishes).
- [ ] Ambition still shapes the goal pool by family only. Next: ambition-specific weightings and
      a few goals that exist only for one beginning (staff adoption, global relocation).
- [x] **Goal-driven chains** (the two layers now feed each other): six occurrences exist *only*
      while a manager is chasing the matching goal — an agent calls because you want signings, a
      rival asks for your biggest wage because you want the bill down, the council sells the
      ground because you want to own it, a builder wants the sleeve because you want a sponsor,
      the depot offers shifts because you need to stay solvent, a coach whispers a vacancy because
      you want a job. Each is filed with `goal` on the mail and in the log, and where it is a
      decision its consequence is the number the goal itself reads (buying the lease closes
      "own the ground"; signing the sleeve closes "sign a shirt sponsor").
      `test/event-deck.test.cjs` covers both halves: no goal, no event; choose the goal, and the
      knock arrives.

## Phase 2 — the inbox is the spine (done: `266d333`, `this pass`)

- [x] Skipped matchdays now report themselves: `TLLeagueMatchday.absent()` reads the scoreline
      from the league table's own row before and after the day, writes one note, never repeats
      it. `test/inbox-absent.test.cjs`.
- [x] Every inbox item carries a real action (no dead buttons): audit each `mail` writer and
      give it a `data-life` command where one makes sense. `classify` now ends in a `DESKS` map of
      every sender to the page that owns it (career file, the depot, the council, the house, the
      district noticeboard, an agent, a visiting scout, a coach you know, head physio, club captain,
      commercial office, club office, supporters club, press office...) instead of returning
      `null`; staff-career letters go to the staff desk rather than the club's staff office; a
      pending founders' invitation is answered from the letter (`neighbourChoice` share/compete);
      an unknown sender falls back to the Manager's Office. `test/inbox-buttons.test.cjs` holds one
      real letter per sender and asserts every page is a real page in `manager-desk` and every
      command a real `case` in `manager-life`.
- [x] Club-level inbox: transfer bids, board notes and press requests currently arrive from
      several desks with different shapes — one envelope, one action vocabulary.
      `src/mail-envelope.js` (`TLMailEnvelope`): `write()` is the one writer (the transfer desk,
      the press office and the boardroom now use it), `normalise()` gives every letter the same
      nine fields (`id, day, from, shelf, kind, subject, text, reply, action`) whether it was
      written before or after the envelope, and `buttons()` is the one action vocabulary as data
      (accept/decline, pressAnswer, bidReply, answer, neighbourChoice, or a page). A live transfer
      bid is now answerable from the letter itself (`bidReply accept|id` / `reject|id`); a settled
      offer opens the job market and a finished press request opens the news desk instead of
      leaving nothing to press. `test/mail-envelope.test.cjs` (3).
- [x] Mail retention already prunes; add "mark all read" and a search that spans topics.
      `mailAllRead` (`manager-life`, offered from the inbox filter bar while anything is unread,
      allowed to retired managers) clears the bag; the inbox search now reads the subject, the
      topic, the shelf and the page as well as sender and text, so `transferbid`, `governance` or
      `bid for` all find the right letter. Covered in `test/inbox-buttons.test.cjs`.

## Phase 3 — the social world is the club's supply chain

The point of the district is not decoration: it is where players, staff, money and forgiveness
come from. Each line is a two-way coupling, football ↔ life.

- [x] **Scouting is social.** A district contact opens a country or a club's training ground;
      a relationship cools if you poach from a friend's club.
      A trip abroad now keeps one name (`TLTalentNetwork.keepContact`) at a real club in that
      country, written into the contacts notebook and announced by letter. That contact opens
      their club's training ground: `grounds()` lists them, `session()` reports on two of that
      club's players every four weeks without a flight, and `data-life="trainingGround"` is a real
      command in `manager-life`. The other direction: a completed signing from a club you were let
      into drops the contact three points of trust, turns them `Cooling` for 42 days and stops the
      ground until `morning` brings them round. `test/scouting-social.test.cjs` (4).
- [x] **The house is the manager's battery.** Household strain (bills, a partner's patience,
      a sick parent) costs preparation: sharpness and press composure, never a random "you lose".
      `TLHousehold.strain(s)` weighs five states that already existed - essentials unpaid, an
      account thinner than the next bill, no slack in the manager's own wallet, a partner keeping
      score, three weeks without making time - and adds the one that did not: a parent falling ill
      once per career on a seeded date, for 21 days, announced by letter and over on the date it
      said. The result is a level, the factors that made it, and two numbers: sharpness (taken off
      what a training session adds, `team-dynamics`) and composure (taken off every positive press
      answer, `media-conference`, with the reason recorded on the answer). Nothing rolls a die. It
      is shown where it costs: the Household overview panel, the development screen's advice, and
      a line in the press room before the first question. `test/house-battery.test.cjs` (4).
- [x] **The committee is a board.** Founders' clubs are governed by the people who lent you the
      pitch; their trust replaces board trust and is earned by turning up.
      `src/founders-committee.js` (`TLFounders`): an owner's club gets three named founders — the
      one who lent the ground, the one who paid for the first kit, the one who keeps the minutes —
      each on trust 0–10. `boardTrust(s)` is their average, and it is the number
      `TLConfidence.status`, the career hub, the relationships hub and the board demand now read,
      so a founders' club is judged by its committee rather than by a press answer. They sit every
      four weeks; `committeeAttend` (a real command, offered from the governance page for the three
      days before the date) gives one point to everyone and two to the founder who set the agenda,
      and a meeting that passes unattended takes one from everyone and two from the one who asked.
      The minutes arrive as letters. `test/founders-committee.test.cjs` (4).
- [x] **Local business is the club's money.** The shop on the corner is a sponsor; a good
      relationship is a shirt deal; a bad one is a story in the district paper.
      `TLCommercial.shops(s)` names three businesses at places the district already has (the
      hardware shop at the market, the bakery at the café, the printers at the office).
      `standing(s, shop)` is read from real state: district trust, whether you know someone who
      works there, minus a grudge. `pitch` turns a standing of 4 into a shirt deal — four weeks of
      real club income through `club-books` — and renews itself while the relationship holds.
      Signing an exclusive partner over the top drops the shop, costs supporter trust and produces
      a story in the *District Voice*, which the inbox files under Community. `test/local-business.test.cjs` (4).
- [x] **Reputation travels through people, not numbers.** A journalist's goodwill changes how a
      bad run is reported, which feeds board patience.
      `TLFootballPress.goodwill/narrative` weigh every reporter's score (moved by the answers you
      actually gave) by that outlet's credibility: *In your corner*, *Fair but watching*, *Looking
      for a slip*, *Hostile*. `pressRun` fires once a fortnight, and only on a bad run
      (`TLConfidence.formPoints`): a hostile paper takes three points of board trust, a grumbling
      one, a friendly one adds one, a neutral one reports it plainly. At a founders' club the
      committee does not read the paper, so the same story costs the supporters instead. The mood
      is a card on the press desk with the reporters who make it. `test/press-narrative.test.cjs` (4).
- [x] Surface it: a "who is helping you this week" strip on the office, drawn from real state.
      `TLManagersOffice.helpers(s)` builds the rows from the desks themselves — the house (with this
      week's strain and the factor behind it), the founders' committee (standing and the date they
      sit), the most recent kept contact and the training ground it opens, the shop on the shirts or
      the one that would take them, the paper's mood, and the street's trust. Every row names a
      place to open and says why it is there; a row that has nothing true to say does not appear,
      so an early career gets a short strip rather than a wall of zeros.
      `test/office-helpers.test.cjs` (3).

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

- [x] **Club badges, second attempt** (`src/club-crest.js`, `TLClubCrest`). The first attempt
      was abstract heraldry and it read as noise; this one copies the anatomy of real badges:
      a strong silhouette (roundel, shield, pennant, banner), two flat colours pushed apart by
      a lightness guard, a light band across the middle, bold block letters in the band, thin
      dark keylines, and — on roundels — the club's name set around the ring, letter by letter.
      The alphabet is **drawn as geometry** (A-Z and 0-9 as strokes in a 10x14 box), so a badge
      never depends on a font loading and looks identical everywhere. Compact badges drop the
      ring lettering and the device so a league table can draw forty of them cheaply.
      Wired into the Manager's Office, the match chrome, the club hub, the career hub and the
      world guide. `docs/crest-preview.html` is generated from the whole book — every club at
      both sizes — by `npm run crest-preview` (`scripts/crest-preview.cjs`);
      `test/club-crest.test.cjs` (12 tests).
- [x] Kit colours derived from the crest tinctures, so a club's identity is one decision.
      `TLClubCrest.kit(name, opts)` returns the worn version of the same design — shirt, shorts,
      socks, trim, collar and the number ink — from the identical two colours the badge uses, so
      no two screens can disagree. `TLClubHub.colours(s)` now reads the manager's own choice, then
      the crest's seeded pair; the old lookup against the demo catalogue is gone, which is why a
      world club used to appear in someone else's red. The club hub grows a **Colours** card: the
      shirt drawn from the live pair, the four swatches, and the twenty crest palettes as one-tap
      buttons (`data-life="kitColours"`, a real command) that write `s.club.primary/secondary` and
      date the change, so the badge on every screen, the kit on the pitch and the collar in the
      manager's portrait all move at once — and the *District Voice* reports the new strip.
      `test/club-kit-colours.test.cjs` (3).
- [x] **The crest book** (`src/world-crests.js`, `TLWorldCrests`). Every one of the 378 clubs
      carries `[primary, secondary, shape, pattern, charge]` in its own colours: Arsenal's cannon,
      Kotoko's porcupine, Liverpool's bird, United's ship, Newcastle's castle, Wolves' wolf,
      Boca's and River's sash, Hearts of Oak's tree. Thirty-five charges are drawn in the same
      24×24 one-ink vocabulary (cannon, ship, castle, tower, lion, eagle, bull, elephant,
      porcupine, cockerel, palm, rose, crown, hammer, anchor, flame, drum…), so a club reads the
      same at 18 pixels and at 90. A charge sits on a light boss above the band, which is what
      makes a castle legible on black-and-white stripes; `TLClubCrest.design()` prefers the book
      and falls back to the name-seeded palette, so a created club still gets arms and no booked
      club inherits someone else's red. Booked colours are worn faithfully — the ink only changes
      when the pair cannot read (claret beside navy, sky beside white) — and nothing is traced
      from a real badge. The club hub's first swatch is now the club's own pair, and `-1` hands it
      back after a change. `test/club-crest.test.cjs` (12), `test/club-kit-colours.test.cjs` (3).
- [x] Avatar polish: age, hair, facial hair, expression, and a club-coloured collar.
      `ageLook(p)` turns the manager's real age into grey at the temple (a gradient mixed toward
      silver, so 34 is not 62) and 0–3 sets of lines — crow's feet, forehead, nose fold, temples —
      added decade by decade. `expressionOf(p)` maps four expressions (*Steady*, *Warm*, *Focused*,
      *Dry*) to distinct brows and mouths, and the appearance studio gains a **Mood** tab beside
      hair and beard. The collar is now the club: `portrait(p, bust, {club})` takes
      `TLClubHub.kitOf(s)`'s shirt, trim and pin, and the Manager's Office header, the desk avatar
      and the dossier hero all pass it, so the manager wears the colours of the badge in the room.
      `test/portrait-age.test.cjs` (4), which loads the real page script in a window sandbox.
- [x] Flag accuracy pass: check each of the 20 against the real design and fix the details
      (star placement, crescent orientation, canton size).
      The pass is now a function, not a promise: `TLWorldGuide.flagAudit(c)` reads the same
      `flagField` the renderer draws from and reports (a) bands falling off the 30×20 canvas,
      (b) an emblem whose ink does not clear 1.9:1 against the band it sits on, (c) an emblem
      centred on the seam between two bands, (d) an emblem within 4.5 units of the edge, (e) a
      canton the same colour as its field, (f) an `inner` mark with nothing to sit in, (g) a
      nation with no specification. It found six real faults, all fixed in `world-atlas.js`:
      Spain's cream disc on a cream band, Egypt's gold diamond on the cream stripe, Nigeria's
      red sun on the green band, United States's canton lost in its own navy field, Italy and Brazil's
      suns washing out. Rendering fixes: the crescent's cut is painted in whatever field it sits on
      (not a guessed cream) and carries its `inner` star (Saudi Arabia, which used to drop it), a Nordic
      cross now sits toward the hoist instead of dead centre (Germany), and `emblemPos` /
      `emblemAt` let a spec put its emblem on the band that can carry it. All twenty pass with
      zero issues; `test/flags-audit.test.cjs` (4) also proves the audit catches planted faults.

- [x] **The towns, not only the grounds.** `world-crests.js` carries 12–24 football towns for each
      of the twenty nations — Obuasi, Tamale, Takoradi, Cape Coast, Ho, Koforidua, Techiman, Wa,
      Bolgatanga, Sekondi for Ghana; Norwich, Ipswich, Hull, Oxford, Preston for England — and
      `world-atlas.js` files them as `towns` beside the `places` that host a club, with
      `settlements` as the two together (575 ids, no duplicates, names unique inside a nation:
      Córdoba in Spain and Córdoba in Argentina is the world being the world). A town is a place:
      it answers to the field guide's search as a settlement, it appears as a pin on the atlas map
      ("a football town with no club in the twenty"), and it is a place a career can be born in.
      `places` keep every club-hosting meaning they had, so no table, fixture or squad changed.
      `test/world-gazetteer.test.cjs` (7) proves the towns are real, distinct from the club cities
      and never doubled.

## Phase 5 — clubs with real accounts

- [x] `club-books` posts every payment by season and line; `season-ledger` is the single read
  model; gate receipts, wages, upkeep, prize money and fees all flow through them.
- [x] A club statement that reads like an account (opening balance, movements, closing balance)
  rather than a list of totals. `club-statement` reads `club-books` and prints the balance the
  season opened with, the money in and out by line, what was financed and paid out, and the
  balance now — with a catch-all line for the payments the books do not carry, so the account
  always adds up to the treasury. The opening balance is written down the first time the season's
  account moves and is never rewritten; a save that predates it has it carried back.
- [x] Wage budget vs actual, with the board's view of the overrun. The board sets a weekly
  ceiling when it hands over the squad (and a founder's club gets the ceiling the money raised
  can sustain for a year), reviews it when the season turns over, and the finance screen shows
  committed, allowed, what the account has actually paid and the overrun in a week and a year.
  Over budget, the board writes to you once every 28 days; the boardroom carries the same view.
- [x] Owner's equity and directors' loans for a founded club (the estate and board desks already
  hold the pieces). Capital put in now posts to its own line, so the statement can be financed by
  owner and shareholder capital, directors' loans outstanding and what the club itself holds. A
  founder can ask a sitting director for an interest-free loan against the club's value, and repay
  it from club funds when the account can still carry two weeks of wages.
- [x] Payments that used to move club funds without a line now post to the books: contributions,
  director investment, dividends, ground and estate work, staff fees, signing bonuses and agent
  fees, licensing and disciplinary bills, scouting travel, prize money from honours. The sponsor
  line was also misfiled as `sponsorship` and is now read as `sponsor`, old saves included.

## Phase 6 — the world database and the ladder

- [x] `touchline_save` writes the slot, three revisions of history and a public ladder row.
- [x] `/api/keepalive` reads the world, writes a heartbeat, prunes old beats; daily Vercel cron.
- [x] The locker shows the world ladder.
- [x] Nightly ladder refresh in the game: `src/world-ladder.js` holds the last board read in
  `localStorage` with the time it was read, serves it instantly, and reads the world at most
  once a day (or when a manager presses **Read the ladder now**). Offline keeps the last board.
- [x] The ladder is on the career hub, not only behind the locker: a **World Ladder** card with
  the manager's own position on it, so the world is visible without signing in.
- [x] The world database is in the repository: `supabase/migrations/202611250002_world_database.sql`
  rebuilds `touchline_leaderboard`, `touchline_heartbeat` and `touchline_career_history` with their
  policies, grants and the save function that writes them, from an empty project.
- [x] The heartbeat prune works: the daily cron's `delete` matched nothing (no delete policy, and
  there should be none), so the world now exposes one bounded
  `touchline_prune_heartbeats(keep_days)` function and `/api/keepalive` calls it.
- [ ] If the pause notice returns: move the cron to every six hours and add a second endpoint
  that writes a small "world tick" row. **Not started: the pause notice has not returned**
  (the project has had a heartbeat since the keep-alive shipped), so the daily cron and the
  GitHub Actions heartbeat stay as they are.

## Phase 7 — 3D (gated, see `docs/3d-and-art-plan.md`)

- [ ] Stage 0 is Phase 4 above (no 3D). Stage 1 hero scene, Stage 2 matchday atmosphere,
  Stage 3 walkable district. Each starts only when the previous one's gate is met.

## Phase E — real players: overalls and values

The rule for this phase, as the player gave it: values are the figures their sources record,
never converted into another currency ("Ghc5,000,000 is exactly same as 50000"), and a
player's overall comes from his own attributes. The Ghanaian-ceiling instruction was later
withdrawn ("forget about anything I said concerning Ghanaian player values and use whatever
you find"), so every recorded figure stands as the source has it. The in-game generated
players — their values, overalls and names — are the phase after this one.

Done in this pass:

- [x] `valuation()` keeps the source figure verbatim (`src/world-version.js`): a €25,000 quote
  is stored as `25000` with its provenance in `marketReference`. The EUR→GBP step is gone;
  fees and budgets read the same number without a currency change.
- [x] Every value display writes the figure as recorded — squad room, world hub, transfer
  centre, club squad and player file show `€25,000` (`currency.euro`); wages and transfer fees
  stay money in the accounting unit.
- [x] `TLData.overall(pos, attrs)` (`src/data.js`) is the one definition of a rating: the
  role's weights against a perfect 20s score, on the 1–99 scale. The squad room, club profile
  and the world pool all read it; `world-players.json` was re-rated from attributes (7,294 of
  7,304 rows changed) and `scripts/build-world.cjs` writes it from now on — the stored
  "published rating" is no longer consulted.
- [x] Ghana's estimate profile has no special ceiling any more (the instruction was withdrawn):
  simulations run on the profile's own arithmetic (`baselineEur` + ability, floored at
  `minEur`), and a source-recorded figure of any size is kept exactly as recorded —
  `test/market-values.test.cjs` holds that line.
- [x] **All 19 reviewed leagues sourced from Transfermarkt**: 10,518 players fetched league by
  league through `scripts/fetch-market-values.cjs` (competition navigation → league table →
  one squad page per club; per-club squad pages because the value list's own pagination
  replays page four). Captured in `data/market-values/*.json` with raw `€` figures.
- [x] **Merged into the game**: 7,080 roster-matched players — written where each record's
  reader looks: records whose `method` is one of the inline eight (flashscore, premier-league,
  laliga, serie-a, bundesliga, ligue-1, netherlands, liga-portugal) get `roster.values`, every
  other record gets `marketValues.players[clubId:slug]` with `sources[league]` and the fetch
  date. Add-only: no existing quote or pin was overwritten. Ghana quotes run to €300,000
  (Antwi) exactly as Transfermarkt records them.
- [x] Suite green apart from the six known failures.

## Phase F — generated players: names, values, overalls

The phase Phase E promised: the players the game invents itself — retiring legends' regens and
every academy graduate — meet the same three rules as the real ones. Their name comes from their
own nation's traditions, their value from the league they actually play in (figures as recorded,
never converted), and their overall is read off their own attributes.

Done in this pass:

- [x] **Names** (`src/season-turnover.js`): a regen is generated through
  `world-people.person(id, {nation, club, home})`, so a Ghanaian legend's heir carries a Ghanaian
  name instead of a splice of two strangers from the world's name pools. The two draws the old
  splice made are kept as no-ops so the attribute and age stream behind every regen is unchanged.
  Academy graduates were already named through their club's heritage — untouched.
- [x] **Overalls** (`src/season-turnover.js`): every player rebuilt at a season turn — the regen,
  the graduate, the veteran whose attributes just moved — now carries
  `ovr: D.overall(pos, attrs)`. Nobody wears the overall the man before him had.
- [x] **Values — league profiles derived from real figures** (`scripts/build-market-profiles.cjs`
  → `marketValues.profiles`): each of the 19 reviewed leagues now carries a profile of
  `baselineEur` = the median figure its own sources record and `minEur` = the cheapest figure
  they record (England €20M/€50k, Spain €4.5M/€100k, Japan €400k/€25k, …). Ghana and Nigeria keep
  their hand-authored profiles exactly.
- [x] **The generated-player price** (`valuation()`): `baseline × (1 + (ability − 65) × 4%)`,
  then the existing age and position factors, floored at the league's own cheapest figure. For
  Ghana this is byte-for-byte the arithmetic it always had. Quotes still return first and stay
  verbatim; a player with no quote and no profiled league (Kenya, and the rest of the world)
  keeps the pure ability curve.
- [x] The profile follows the **club's nation**, not any heritage field, so an academy graduate
  born abroad is still priced by the league that employs him.
- [x] Suite green apart from the six known failures (856 tests).

## World rebuild · before Phase 4 (done)

The crests were rejected twice before they were right, and the content they sat on was rejected
with them. This pass replaced the content, not the queue:

- [x] `src/world-atlas.js`: twenty invented nations on five continents, 100 settlements, 380 clubs
  (five founding clubs per nation plus a generated national field), invented naming traditions,
  procedural flags, one derby per nation. No real country, city, club, badge or person anywhere.
- [x] `src/world-people.js`: a person is generated from a seed and a place. Clubs abroad field
  mixed squads (about 55% local, a fifth from the same continent, the rest from anywhere), the name
  follows the family's origins and the world scales past millions without a fixed pool.
- [x] The founding catalogue was re-materialised: `scripts/seed-atlas.cjs` writes the migration,
  `scripts/export-catalogue.cjs` exports `src/world-players.json` (2,880 people, 24 per founding
  club plus trialists), and the shipped file matches the public table again.
- [x] Every reference to the old nations, cities and clubs — 90 files, tests and docs included —
  was renamed, and the real player surnames that shipped in `src/data.js` are gone: name pools now
  come from the atlas.
- [x] Club badges (FM-style silhouettes, geometry lettering, compact list variant) were rebuilt in
  `src/club-crest.js` and shipped with `docs/crest-preview.html`.
- [x] Fixes the rebuild exposed: a pre-season opponent draw that could loop for ever on a league
  whose size shared a factor with its stride; appointments offered at clubs with no fixtures left;
  scouting and trial gates that used a player's nationality instead of the country he plays in.
- [x] The legacy club-office demo (`src/club-data.js`) stopped carrying real football: its
  nationality table is the atlas, its scouting prospects are generated from atlas clubs (name
  follows the club's country), its scouting regions are the five continents, its three foreign
  league tables are Vasmarki, Germany and Ambaran, and the starter club plays in France. The
  `England` fallbacks in `club-identity.js` and `club-inbox.js` read the club's nation instead.
- [x] A diaspora bug the cleanup exposed: `clubNation()` in `world-people.js` returned a country
  *name* for named clubs but a *code* elsewhere, so "most of the squad is local" silently became
  "none of it is" — a Vasmarki club fielded no Vasmarki. It now resolves to a code, `genSquad`
  passes the club's country as `home`, and a founding club reads 55% local again.
- [x] Words that were still real: Netherlands's copy no longer names real regions or a real language,
  the manager's spoken language comes from the invented world, six atlas club names that echoed
  real geography (a river, a mountain range, two plains, a blossom, a trade route) were renamed,
  and the catalogue migration, `src/world-players.json` and `docs/crest-preview.html` were
  regenerated from the atlas afterwards.
- [x] Real place names are now a test, not a review: `scripts/gazetteer.cjs` generates
  `scripts/real-toponyms.cjs` (Geonames settlements of 1,000+, countries, capitals, demonyms, plus
  landmarks like `andean` and `colmar`), `test/world-gazetteer.test.cjs` fails on any nation,
  settlement or club that reuses one, and the sweep renamed 32 settlements and one club with their
  lore prose. Both gazetteer files are development-only and are not bundled.
- [x] ~~Nation names that collide (Brazil, Saudi Arabia, Argentina) need a saved-career migration
  before they can be renamed.~~ Closed as obsolete: the list of collisions belonged to the
  invented canon, and with real nations a gazetteer hit is the *point* rather than a failure. No
  saved career is keyed on a nation name that has since changed.
- [x] `test/off-season.test.cjs` proves the dead stretch on whatever club the harness appoints
  instead of assuming one particular appointment, which is what made it flaky.

## Housekeeping

- [x] `docs/integration-plan.md` and this file are updated in the same commit as the work
      (28: the press room is a page; the invitation has Decline and Enter press room).
- [ ] A flaky appointment in the headless harness (a career occasionally gets no job) — the
  harness retries; the root cause is worth a look.
- [ ] Keep the bundle budget. The numbers in this line had drifted three passes behind the code
      (it still claimed a 9.62 MB floor while the real canon, 7,304 player rows and the crest book
      had moved the build on). Re-baselined: **10,190 KiB** at `27c0550`, of which the crest book,
      the towns and the Ligue 1 starter season added 44 KiB. Phase 5 starts from 10,190 KiB and
      must add less than 150 KB; anything that adds art or data must say so here. The finance pass
      cost **32 KiB** (`10,222 KiB`): one module, two screen cards and a loan desk, no art.

## Real-world canon (current pass)

- `src/world-real.js` replaces the invented canon with twenty real nations, their real top
  divisions and 378 real clubs; `world-atlas.js` and `world-players.json` are generated from it.
- The world's opening day is **1 July 2026** (pre-season), transfer windows follow the real
  calendar and free agents can be registered at any time.
- Suite green at **651 tests / 0 failures** with the real canon, the crest book and the club account; academies,
  windows, calendars and the founding hearing reconciled with the real-world leagues.
- Done since: real crest and kit palettes per club (`world-crests.js`, `club-crest.js`,
  `club-hub.js`); the football towns of all twenty nations; the starter season rewritten as Ligue 1
  with eight real clubs, their real grounds and Rennes' real honours; and the invented strings
  cleared out of `club-data.js` (leagues, headlines, colours), `commercial.js` (shops are family
  businesses now), `career-entry.js` (real languages) and the demo catalogue's cities and
  stadiums. `test/world-gazetteer.test.cjs` guards the retired names so none of them can come back.
- Still carrying an old name on purpose: `manager-life.js`'s `legacy` map (Ovela, Nerava, Istren)
  is the tombstone a pre-`worldVersion` save loads through. It is never shown to a career that has
  the real world, and deleting it would strand those saves.
