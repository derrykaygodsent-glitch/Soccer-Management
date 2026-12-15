# Touchline 26 — making it one game

A plan written after auditing the code that exists today, not from a feature list.
The goal is the one in the brief: start a career, sign a player, play a match, watch
the world answer, save, reload, and lose nothing.

## 1. What the codebase actually is

- **157 modules** in `src/` (156 of them in the bundle; `offline-worker.js` is shipped
  beside it), no framework, no runtime dependencies. `build.cjs` concatenates them into
  one `index.html` (10.23 MB / 10,234 KiB with art, the crest book and 7,304 player rows
  embedded) that runs offline.
- **One career.** The whole save is a plain object `s` in `localStorage`
  (`touchline.careers.v2`), beside two world stores: `pool` (every player) and
  `nations` (every club per country). Screens are pure render functions over `s`:
  `TLManagerDesk` mounts one page at a time from `s` and a small page-state object.
- **651 node tests** in 143 files (`npm test`), plus Playwright probes under `/tmp` and `scripts/`.
- There is no per-screen store, no Redux, no React. The brief's "typed data
  structures, React components, separate integration branch" describes a different
  codebase. Adopting it would be a rewrite, and a rewrite is how we lose the match
  engine, the transfer negotiations and eleven months of decisions.

## 2. The loops that already run (verified today)

`change('advance')` in `src/manager-life.js` (lines 95–115) already does, in order:

| Step | Module |
| --- | --- |
| staff work and reports | `staff-office.js` |
| personal enterprise, supporters network | `personal-enterprise.js`, `supporters-network.js` |
| scouting travel and field reports | `scouting-travel.js` |
| season rollover, promotion, retirement, youth intake | `season-turnover.js` |
| every other league's fixtures and table | `season-state.js` (`B.tick`) |
| scheduled plans: training, applications, contract talks, transfers, replies, diary, board mandates | `manager-life.js` |
| wages, arrears, departures, expiring deals | `player-contracts.js` |
| ground upkeep, gate receipts | `club-estate.js`, `assets-hub.js` |
| rival transfers, scout bids, press | `transfer-market.js`, `football-press.js` |
| fixtures, previews, reminders | `fa-season.js`, `kit` |

And a played match does reach the model: `league-matchday.js` `settle()` writes
`s.leagueScores[f.key]`, dressing-room morale, board knowledge, an FA record, the
terrace reaction and a real match report into the inbox — from the engine's own
match object, not from a separate roll.

**Conclusion: the simulation is not missing. What is missing is proof that the
seams hold, and a handful of systems that still stand apart.**

## 3. What the audit already found

1. **A parallel, unreachable club desk.** `TLClubDesk.create` is never called.
   Ten modules — 161.9 KiB — hang off it and are never mounted: `club-desk`,
   `club-state`, `club-finance`, `club-identity`, `club-inbox`, `club-people`,
   `club-player`, `club-recruitment`, `club-squad`, `club-tactics`. Inside them sits
   a **second Scouting Centre** and a **static prospect catalogue**: eight invented
   players at Porto Norte, Antwerp Union, Bergen FK with fixed values, wages, grades
   and "Extensive/Good/Reasonable" knowledge. No screen can reach it, but it ships in
   every build and it is exactly the "placeholder data presented as gameplay" the
   brief warns about.
2. **Two truths about a contract.** Wages and expiry exist only for players at your
   own club (`s.contracts`). Every other player's wage and expiry render as `·`, so
   the transfer market cannot reason about what a rival is paying, and the scout
   board shows two dead columns.
3. **No single read model for a season.** Finances, board confidence, reputation and
   results each recompute from different stores at different times. That is why it is
   hard to answer "how is this season going" in one place.
4. **Screens without a working exit.** A few panels describe work (assignments,
   enquiries) whose next step lives on another page. Every one of those needs an
   action that changes `s`.

## 4. How to proceed: prove the loop before extending it

The brief's §11 acceptance list is already an executable specification. Turn it into
tests before touching gameplay:

**`test/career-loop.test.cjs`** — drives `TLManagerLife` directly, no browser:

1. new career → club founded
2. advance a day → wages paid, table moves, mail arrives
3. scout a country → a report lands in the inbox and `fieldNotes` grows
4. shortlist the reported player → `shortlist` grows
5. enquiry → negotiation plan → contract → `contracts[id]` exists, `roster` grows,
   `fund` drops by fee and wage
6. select him, play a league fixture through the engine → `leagueScores` written,
   table re-ranked, gate receipts booked, match report mailed
7. advance a week → fitness/morale moved, no duplicate mails
8. save → reload → every one of the above still true

**`test/career-season.test.cjs`** — a scripted three-month run of `advance` that
asserts no exception, no repeated event and a monotonic calendar. It is the guard
rail for every change after that.

Every milestone below is "make the next assertion in that file pass", so progress is
visible and no system gets broken quietly.

## 5. Phases

**Phase 0 — the harness and the dead weight (this week)**
- Write both tests; run them; publish the list of seams that fail.
- Delete the ten orphan modules and the static prospect catalogue; keep the live
  helpers (`club-ui`, `club-hub`, crests, art). Smaller build, one Scouting Centre.
- Add `TLSeasonLedger(s)`: one function that answers fixtures, results, table,
  income, wages, balance, board mood — so every screen reads the same numbers.

**Phase 1 — the recruitment chain, end to end**
Scout → report (with the scout's uncertainty) → shortlist → enquiry → negotiation
(fee, instalments, wage, agent) → contract → registration → squad → wages. Give AI
players generated deals so wage and expiry are real, and let rival clubs react.

**Phase 2 — selection, medical and the engine**
Fitness, injury, suspension, registration and tactical fit must decide who can play,
and the engine must read the same values the squad screen shows. Matchday money,
board reaction and morale follow the result.

**Phase 3 — a living world**
Rival deals, dismissals and appointments, promotions and cups generated from world
state (table position, funds, squad age), never from a random ticker.

**Phase 4 — career consequences**
Reputation, board confidence, job security and offers computed from the ledger and
results, with the interview and appointment chain already in place.

**Phase 5 — the season proof**
Play a full season in the harness, save, reload, begin the next one, verify no
duplicates and no lost history.

## 6. Rules this work holds to

- No fake data on a live screen. If a number cannot be derived, it shows `·`.
- No new page without an action that changes `s`.
- Never break the engine, the negotiations or the 516 tests.
- Deploy after each accepted phase; every phase is a commit that can be reverted.
- UI work stays colour-only unless a screen is explicitly being rebuilt, as with the
  Scouting Centre.

## 7. Where this differs from the brief that was sent

- Not a React/TypeScript rewrite; the stack is one namespace and one career object.
- No separate integration branch: this session works on
  `arena/35fc6963-soccer-management`, which is already isolated from `main`, and every
  commit is pushed, so the work is never lost and main is never touched.
- The audit is by executing the game, not by reading interfaces — a screen that exists
  proves nothing; a test that passes does.

## Progress log — what is now wired (verified)

Everything below is implemented and covered by `test/career-loop.test.cjs`,
`test/career-season.test.cjs` and `scripts/season-probe.cjs`.

### 0. Correction to the audit
The ten `club-*` modules listed as orphans in §2 are **not** dead: `club-desk.js` and its
siblings render the clubhouse, and `test/clubhouse.test.cjs` fails without them. They were
restored to `build.cjs`. `club-data.js`'s static `prospects` array is still inert data; it
was left alone rather than risk the clubhouse tests.

### 1. A club you inherit is a real club
- `TLContracts.inherit` (player-contracts.js) gives every inherited player a wage, a pay day
  and an expiry, sized against the club's own money. The wage line is live from day one.
- `TLContracts.deal` gives players at other clubs a stored wage and expiry (`s.marketDeals`),
  generated once from a seed so every screen reads the same numbers.
- `TLEstate.adopt` (club-estate.js) gives an appointed club a ground with a capacity, so
  `venue()` resolves and the estate screens are no longer empty.

### 2. Money moves, and it is booked
- Gate receipts now fire on **home** fixtures (`Estate.gate` looked for the wrong side; it
  matched `f.team` and paid an "away gate"). `league-matchday.settle` calls it.
- `Estate.upkeep` was already called from `advance`; it now has a governance record to act on.
- `TLBooks` (club-books.js) posts every payment by season: gate, wages, upkeep, fees, prize.
  It also writes a labelled journal row, so the finance screens show "Matchday gate receipts"
  and "Wages paid" instead of one anonymous line per command.
- Prize money is paid at the close of a season from the final table, into the season just
  finished, with a letter from the FA that quotes the board's review.

### 3. Results count
- `district()` looked up a played result by a key built from the *fixture index*, which never
  matched the key `settle` writes. Recorded results are now looked up by day and the two
  clubs, so the table, the archive, the board and the ledger all read the match that was
  actually played.
- `settle` activates the returned career, so `W.table()` cannot answer from a stale record.
- `settle` refreshes confidence on the day of the match (no waiting for the next Continue).

### 4. The season talks to the board
- `TLConfidence` (club-confidence.js) derives board trust, supporter trust and dressing-room
  mood from the table, the last five results, the money in the account and the squad's own
  mood. Before a ball is kicked it reads the previous finish instead of the alphabetical
  table; a manager who ended 18th starts the next season with the board watching.

### 5. One read model
- `TLSeasonLedger` (season-ledger.js) is the single description of the season: position,
  form, money in and out by line, contract bill and expiries, board status, next fixture.
  It feeds `Ledger.summary()` (used by tests) and the new **Season** card on the Finance
  screen, which shows position, form, gate receipts, wage bill, board confidence, expiring
  contracts and the next fixture.

### 6. Harness
`scripts/headless.cjs` owns the only harness logic: how to run ninety minutes of the real
engine without a screen (coarse steps, with a fine fallback when a set piece is waiting for
players to take up position), how to get a career to a job, and how to get to a fixture.
`scripts/season-probe.cjs` plays a full season and prints the ledger, the books and the
save/reload checks.

### Measured, full season (Asante Kotoko, season 2026)
36 matches through the engine, 64 goals, 98 s headless, no errors. Save/reload mid-season
identical on day, table, fund, contracts, mail and books. Rollover to 2027 archived the
table, paid £2,000 prize money for 18th of 19, and the next season's fixture was reachable
and playable. Books: gate £67,922, wages £34,665, upkeep £20,202.

### 7. The off-season (closed)
The rollover lands on day 248 and the next opener on day 391; the 140 days between used to
tick with nothing to play. `TLPreSeason` (pre-season.js) now owns that window:

- at the turn of the season the club arranges four friendlies, at `opening − 84, 63, 42, 14`,
  drawn deterministically from the new division, avoiding league matchdays and repeating
  opponents; the secretary writes the schedule to the inbox;
- every morning the desk puts the friendly of the day on the board, so the calendar stops on
  it, `TLDistrictView`/Matches offer it, and the existing friendly path in the match engine
  plays it — ninety minutes, a report, dressing-room and board consequences;
- `L.fixture()` asks for the friendly before the league, so Continue, the ledger's "next
  fixture" and the season probe all see it without a second code path;
- the result ticks the diary entry where the result is made (`TLPreSeason.settled` inside
  `L.settle`), so a reload cannot replay a friendly;
- no league points, no gate: friendlies are friendlies.

Measured: four friendlies in the gap (days 299/320/341/369 in 2027), each finished through
the engine, `leagueScores` unchanged, `friendlyHistory` 4 entries, the league opener still
found on day 391. `test/off-season.test.cjs` covers the arrangement, a played friendly, the
league arriving afterwards and the wiring in the daily loop.

### 8. Recruitment: one table of terms (closed)
`TLContracts.deal(s,p)` is the record: the contract on file for our own players, otherwise a
seeded market record (`s.marketDeals`) of wage and expiry. Both surfaces read it now:

- the scouting board's Wage and Expiry columns resolve through `termsOf()` → `deal()`, so a
  player at another club shows real terms instead of "No contract on file", labelled as an
  estimate when the selling club has not published them (the same rule as the preferred-foot
  estimate: derived, never invented);
- the "expiring" filter uses the same record, so filter and column can never disagree;
- the negotiation desk (`TLMarket.ambition`) quotes from the stored record rather than
  `quote()` directly, so the wage on the board is the wage the deal starts from; rival
  interest is added on top and shown as such.
`test/recruitment-merge.test.cjs` pins the record's stability, the precedence of a real
contract, the shared quote, and that both files read the shared table.

### 9. The world database (closed)
Supabase project `touchline-26` (`dainetwhnjeucsyezlgf`) was idle enough to be paused for
inactivity, and a single-player offline game gives it no reason to wake.

- `touchline_save` now writes three things in one call: the save slot (unchanged contract,
  optimistic revision, ten-slot cap), the last three revisions to `touchline_career_history`,
  and a public projection to `touchline_leaderboard` (manager, club, nation, day, season,
  matches, board trust, seasons). Verified end to end in a rolled-back transaction: slot,
  history row and ladder row all written for a career snapshot.
- `/api/keepalive` is a Vercel function: it counts careers, world players, ladder rows and
  beats from the last day (reading `content-range`, not the rows asked for), writes one
  `touchline_heartbeat`, and prunes beats older than a week. `vercel.json` schedules it daily
  at 06:17 UTC and `.github/workflows/keepalive.yml` calls the same endpoint as a second
  heartbeat, so the project sees real reads and writes even in a quiet week.
- The cloud locker shows the **world ladder**: the same public table, so a manager can see
  who else is saving to this world. It reads with the publishable key; no private row is
  exposed (the leaderboard has no payload column).
- The ladder is **cached in the game** (§27), the world tables are **rebuildable from the
  repository** (`supabase/migrations/202611250002_world_database.sql`), and the heartbeat
  prune goes through `touchline_prune_heartbeats` because a plain delete matched no rows.

### 10. The beginnings - and the removal of the script (closed, then reopened as 12)
The ambition picker had six entries but only two roads. A first `TLCareerPath` gave each beginning
a briefing and a fixed chapter of five objectives - which turned out to be exactly the one-way road
the brief forbids: every manager of a beginning met the same five lines in the same order. That
version is gone; see §12. Design: `docs/game-modes.md`. Roadmap: `docs/roadmap-phases.md`.

### 12. Nothing is scripted: goals are chosen, events are drawn (closed)
`src/career-path.js` is now a catalogue of goals rather than a storyboard.

- **No chapter tables.** `OPENINGS` and the briefing mail are deleted; `create()` leaves
  `pathGoals` empty. Nothing in the file is a sequence.
- **Goals are predicates.** Each of the 19 goals answers `when(s)` (is it possible at all),
  `value(s,goal)` (where you stand) and `target(s,goal)` (what the target is *here*), so the same
  goal is a different job at a different club.
- **Offers rotate.** The table is seeded by career id, day, club and family, so two careers in the
  same league read different lists, and the list turns with the week.
- **Choice is the mechanic.** Three goals at a time, only from the table, droppable; `pathGoal`
  and `pathDrop` are real commands on the office card.
- **Goals are met, lapse, and return.** Met goals free a slot; goals whose situation disappears
  lapse with a note; finished goals go quiet for 30 days then come back, unless they are
  `once` (a ground, a sponsor, a registration). Cumulative goals carry a `base` taken at choice,
  so "sign three players" means three more.
- **The board is not the goal list.** `boardDemand(s)` returns the board's expectation for a
  hired manager and `null` for an owner, whose card reads *"Nobody sets your targets."*
  `CLUB_CONFIDENCE.expectation` is exported so the desk and the board read one rule.
- Test: `test/career-paths.test.cjs` (7 tests, incl. "two careers do not see the same list on the
  same day" and "no chapter table in the source").

### 13. What happens to you: occurrences drawn per career (closed)
`src/event-deck.js` (`TLEvents`) is the other half of divergence: `morning(s)` draws at most one
occurrence a day from fourteen events, seeded by career id + day + club, and each event carries
`when` (possible at all), `weight` (likely here), `gap` (its own cooldown), a channel (one voice
per channel per few days) and an `act` that changes real state. A third of days are drawn quiet.

- Decisions: `pressInvite`, `sponsorInterest`, `trialKnock` set `events.pending`, render as
  `data-life="eventChoice"` buttons on the office card, and their answers move trust, cash or the
  club account. A question left a week answers itself, at the cost of trust.
- Owner split: a hired manager's deck has board events; an owner's has none, only his own club's.
- Determinism: same career id + day + club draws the same story, so a reload cannot re-roll it.
- Surface: `TLEvents.card(s)` is appended to the Career File card (`eventsCard` in
  `src/managers-office.js`), and the office CSS rule `.ev-deck`.
- Test: `test/event-deck.test.cjs` (11 tests).

### 14. Club badges (closed, reworked)
First version was procedural heraldry (shields divided per pale, charges, tinctures). Judged not
good enough: at small sizes the charges turned to mud and the divisions read as flags. The
rework copies the anatomy of real badges instead - silhouette, two flat colours, a band, block
letters - and draws its own alphabet as geometry, so nothing depends on a font. Compact variants
(no ring lettering, no device) are what tables use. Roundels carry the club's name around the
ring. See `docs/crest-preview.html`.

### 14b. The world, rebuilt (closed)
The content under the badges was rejected for the same reason the badges were: invented-but-
recognisable real places (`Gana`, `Tamale`, `Accra`), clubs named after their city, and squads of
one nationality per country. Replaced wholesale:

- `src/world-atlas.js` - 20 invented nations, 100 settlements, 380 clubs, 60 naming traditions,
  procedural flags and one derby per nation. Clubs are named from invented words plus football
  suffixes; no city names, no real club likenesses.
- `src/world-people.js` - seed a person, get a name, a nationality and a tribe. Clubs abroad field
  mixed squads (55% local, 20% same continent, 25% from anywhere); the name follows family origin,
  not the shirt; 439 given names x 453 surnames scale past millions with no fixed pool.
- `src/meridian.js` - now only assembles the atlas (`clubNation`, `majorAssociations` for Ghana,
  Mexico and Japan, and the playable-club list per season).
- The founding catalogue: `scripts/seed-atlas.cjs` generates
  `supabase/migrations/202611250001_world_players_v2.sql`; `scripts/export-catalogue.cjs` exports
  `src/world-players.json` from it. 2,880 people, 24 per founding club plus trialists, nation and
  club independent.
- `src/data.js` name pools come from the atlas; the real footballer surnames (Haaland, Vidic,
  Zidane, Foden) are gone, and the attribute stream is preserved by a placeholder draw so squads
  still rate exactly as before.
- Journalists (`src/media-conference.js`) and local papers (`src/football-press.js`) are invented
  people and capital-city titles; staff candidates come from `world-people`.

Bugs the rebuild surfaced and fixed: a pre-season opponent walk that could loop for ever when the
league size shared a factor with its stride; appointments offered at clubs with no fixtures left
(`seniorFor` now hands the market only the season's playable clubs); scouting, trials and scout
targets that tested a player's nationality rather than the country he plays in (`p.home`).
Tests: 556 total, including `test/meridian.test.cjs` (5), `test/club-crest.test.cjs` (7).

### 14a. Club crests (superseded)
`src/club-crest.js` (`TLClubCrest`) draws a coat of arms per club from the club's name and
colours: one of three shields, one of eight field divisions, one of nine charges, clipped to the
shield, with a metal-or-colour charge in a tincture chosen for contrast (`readable`). The same
name always gives the same arms; different names give different arms (tested over sixteen clubs).
Around 700 characters per crest, no network, no images. It replaced the letter-in-a-box badges in
`club-hub.js`, `career-hub.js` and `world-hub.js`, and now draws the Manager's Office shield
(`office.crest`) and the match chrome (`ui.crest`). A club with its own emblem glyph wears it as
the charge, so `office.crest('Akoma United', '◇')` keeps the glyph the club was registered with.
Test: `test/club-crest.test.cjs` (7 tests, including "a charge is visible" across eight club
colours and "the built page carries the generator").

### 11. The inbox gap (closed)
A matchday the manager skipped was played by the league and never reported. `TLLeagueMatchday.absent()`
runs on the day, before the clock moves: if the fixture has no result on file it reads the club's
row in the league table before and after the day (goals for/against, points) and writes one note
with the real scoreline and what it meant. Never repeated; a fixture the manager attends produces
nothing. Test: `test/inbox-absent.test.cjs`.

### 15. The beginnings bite (closed)
The six beginnings shared a world but not yet a consequence: a founder could be hired into the
league before founding anything, the survival household's reserve breaking only paused the direct
debits, and the global journey moved country for free. Three rules, all read from state the career
already keeps, none of them a wall with a lock on it:

- **Founders** (`leagueGate` in `src/career-path.js`): no board hears an application, an interview
  request or an offer until the manager has founded a club (`s.founded`, `s.club.owner`, or a club
  in `formerClubs` - a founder who lost his club has still founded one). The message is the board
  speaking: *a founder earns the league with a club of his own.* The founding route itself is
  untouched, and `apply`/`boardVisit`/`acceptJobOffer` all check the same gate.
- **Survival** (`TLHousehold.settle` + `TLLegacy.collapse`): a week the reserve cannot cover is
  counted (`household.misses`), mailed in plain words, and costs partner trust. Three weeks
  running and the home goes with the career: `legacy.status = 'Retired'` with
  `exit.collapsed = 'household'`, the bill stops, and the legacy card says why. Other families keep
  the old behaviour - the payments pause and nothing is taken.
- **Travelling** (`relocation` / `moved`): an appointment in another country charges the
  destination's cost of living (`TLFASeason.rate`, L130 base) out of personal cash, then the
  household reserve; an offer the manager cannot afford is refused with the shortfall named rather
  than silently financed. The move is written to the inbox and `s.lastPost` records where he now
  works, so the next move is measured from there.

Tests: `test/beginning-gates.test.cjs` (4, including one that walks the calendar to the third
missed bill), plus the existing application loop now sets `s.founded` because that career is a
founder's. 564 total; bundle 9,548.4 KiB.

### 16. The staff game (closed)
`src/staff-career.js` (`TLStaffCareer`) makes "Find a Job in Football" its own game instead of the
unemployed beginning with better pocket money. A manager with no club is offered up to three
backroom desks a week - performance analyst, first-team scout, youth coach - seeded by career, week
and nation so two managers read different vacancies and the list turns as the week does. Nothing
about the post is scripted:

- **The application** is answered two days later by the head of department (`resolveApplications`),
  odds read from reputation and the licence, and the answer is mail. The post then pays a weekly
  wage into personal money, which matters because the staff beginning sits in the survival family
  and its household is the one that can break.
- **The work** is drawn from the role (`take`), and the manager may `push` it - argue the case in
  the department meeting for +9 quality at the cost of 3 trust, once per piece. It resolves three
  days later: `quality = 38 + reputation/3 + trust/5 + seeded 0-22 (+9 pushed)`, adopted against
  `58 - trust/8`. Adoption raises trust and credit and puts one usable thing in the world: a scout's
  report adds the player to `fieldNotes`, a coach's block adds a real attribute point to a young
  player at that club (`playerGrowth`), an analyst's report is counted in `insight` and travels with
  the reputation. A shelved piece costs 2 trust and is written down as shelved.
- **Blame** comes from a monthly review that compares the club's live league position with the one
  it held when the manager arrived: a fall of four places or more with under half the work used is
  a blame. Three blames end the post, cut reputation by four and leave a line in `staffHistory`.
- **Credit** is the way out: three adopted pieces in front of a board whose technical area has no
  manager produces a real offer mail (`offerClub`), so accepting runs through the ordinary
  `acceptJobOffer` - the appointed club takes the staff post with it (`install` clears it).

Wired as `staffApply` / `staffTake` / `staffPush` / `staffLeave` in `manager-life.act`, a morning
call beside the career path, plan labels in the calendar, manager desk and life hub, and a card on
My Career (`staffCard`) in the overview and the job market. Tests: `test/staff-career.test.cjs` (6);
570 total, bundle 9,565.9 KiB.

### 17. Every letter has somewhere to go (closed)
The inbox audit. `classify` in `src/office-organiser.js` returned `null` for any sender it did not
recognise - the letter opened with no button at all, which is the dead end the routine warned
about. `grep` found 44 static senders; the audit maps every one of them to the desk that owns it:

- a `DESKS` table (`Career file`, `Career office`, `A coach you know`, `Managers' desk`, `Press
  office`, `Supporters club`, `Club captain`, `Head physio`, `An agent`, `A visiting scout`, `The
  depot`, `The council`, `District noticeboard`, `Your neighbour`, `The house`, `Household account`,
  `Commercial office`, `Club office`, `Club liaison`) with the page and the label to press;
- the default is now the Manager's Office, never nothing: an unknown sender still lands somewhere;
- staff-career letters (application answered, taken on, adopted, shelved, review, post ended) are
  recognised by their own wording and open the career desk, where the staff card lives - before
  this they fell into the club's staff office, which is a different job;
- a pending founders' invitation is answered inside the letter (`neighbourChoice` share / compete),
  so the two decisions it asks for no longer need a trip to the district page.

The regression test is the point of the exercise: `test/inbox-buttons.test.cjs` keeps one real
letter per sender and per shape the writers produce, runs each through `classify` and
`mailActions`, and asserts that the page is a real `case` in `manager-desk` and every `data-life`
command a real `case` in `manager-life` - a rename in either file now fails the suite instead of
shipping a button that does nothing. It also pins the answers that live in the inbox: job offers,
interview priorities, press answers, the founders' invitation and the staff desk. 573 tests,
9,567.8 KiB.

### 18. One envelope, one vocabulary (closed)
Phase 2's remaining two bullets. Club mail was written by three desks in three shapes -
`topic:'transferBid'` from the transfer market, a bare `pressConferenceId` from the press office,
plain text from the boardroom - and answered by three branches of the inbox, so a bid letter could
not be answered where it was read.

- `src/mail-envelope.js` (`TLMailEnvelope`) is now the single writer and reader:
  `write(s, letter)` keeps every legacy field (so nothing that reads `topic`, `offerClub`,
  `pressConferenceId`, `playerId` breaks) and adds `kind` and `reference`; `normalise(s, m)` gives
  any letter, old or new, the same nine fields (`id, day, from, shelf, kind, subject, text, reply,
  action`); `buttons(s, m, ctx)` returns the action vocabulary as data instead of markup.
- `transfer-market.js`, `football-press.js` and `boardroom.js` write through it. The transfer desk
  stamps each letter with the bid it is about, so a live bid is answerable from the letter itself
  (`bidReply accept|<id>` / `reject|<id>`) and falls back to the negotiation table once it is not
  live. A settled offer opens the job market, a finished press request opens the news desk - the
  two shapes that used to render no button at all.
- `office-organiser.mailActions` is now a renderer: it asks the envelope for the list and keeps the
  three attribute-family buttons (player file, kit list, Terrace) that have their own handlers.

The other bullet: `mailAllRead` (a real command in `manager-life`, offered in the inbox filter bar
while anything is unread, allowed in retirement) clears the bag, and the inbox search now spans
subject, topic, shelf and page as well as sender and text.

Tests: `test/mail-envelope.test.cjs` (3 - the envelope fields, the desks writing through it, and
the vocabulary with every command and page checked against `manager-life` and `manager-desk`), plus
a fourth case in `test/inbox-buttons.test.cjs` for mark-all-read and the wider search. 577 total,
9,573.8 KiB.

### 19. Scouting is social (Phase 3, first bullet)

The district was decoration around the football: contacts gave reputation, reputation gave
introductions, and none of it touched recruitment. Now one line does, in both directions.

- **A trip keeps a name.** `TLFieldwork.morning` used to promise "keep those contacts after you
  return" and keep nothing. On the day you fly home it now calls `TLTalentNetwork.keepContact`,
  which picks a real club in that country (from `TLFASeason.clubs`, seeded per career and country)
  and a named academy coach, and writes them into the same contacts notebook the introductions
  use. The letter arrives through `TLMailEnvelope` with `topic:'scouting'`, so the inbox files it
  under Recruitment with a button that opens scouting.
- **A contact opens a training ground.** `TLTalentNetwork.grounds(s)` lists every kept contact who
  names a club. `session(s, club, pool, mail)` is the only route that asks about a *club* rather
  than a country: two reports on that club's players, ranked by `TLZones.ability`, once every four
  weeks, with no airfare. The existing country route (`connection`) is untouched, and the Scouting
  panel renders both - the ground's button is `data-life="trainingGround"`, a real command.
- **Poaching cools the relationship.** `TLTransfer.settle` calls `poached(s, from, player)` when a
  signing completes. Any kept contact at that club drops three points of trust, goes `Cooling` for
  42 days and says so in a letter of their own; while cooling, `grounds()` shows them with the date
  and no button, and `session` refuses with the same date. `morning` (called daily from fieldwork)
  brings them round on trust 1, with a letter, so the state always has a way back.
- The coupling is one-way on purpose: a signing only cools contacts at the *selling* club (`e.from`)
  and only when the player landed in your roster, so the AI clubs' internal moves and the foreign
  clubs simulated inside `Succ.step` cool nothing. Nothing here punishes a manager who has no
  contact; it only takes away a door they had opened.

Tests: `test/scouting-social.test.cjs` (4 - the kept name and the panel button, a session on one
club and its four-week cooldown, the signing that cools the contact and the calendar that repairs
it, and the negative cases with the wiring asserted by source). 581 total, 9,581.5 KiB.

### 20. The house is the manager's battery (Phase 3, second bullet)

Household life was a parallel game: it cost money and time but never touched the football. Now the
private week is the thing the manager prepares with.

- `TLHousehold.strain(s)` is a ledger, not a die roll: `bills` (essentials unpaid, up to 4),
  `reserve` (the account thinner than the next bill), `wallet` (no slack in the manager's own
  pocket), `partner` (trust at 3 or below, doubled once she has said it), `time` (three weeks
  without making time together), `care` (a parent unwell) and `newborn` (a child born in the last
  60 days). Every factor carries the detail a screen shows - "3 weeks short of L23" - and the sum
  is the level. `sharpness` (cap 4) and `composure` (cap 2) are read straight off it.
- `TLDynamics.train` gives `6 + coachBonus - strain.sharpness` per session, floored at 2: the same
  training adds less, and the sharpness figure on the development screen is where it shows.
  `TLMediaConference.effect` cuts every *positive* answer by `composure` and stamps the answer with
  `strain`/`flat`, so a good answer lands shorter instead of becoming a bad one - strain can never
  take trust away on its own. The press room states it before the first question and the transcript
  keeps it on the answer.
- The one new piece of state: a parent falls ill once per career. `morning` sets the date on the
  household (seeded, `90 + seed % 420`), and only for a career that has a household with a partner
  or children. It lasts 21 days, arrives as a letter, shows as a named strain factor for exactly
  that long, and ends with a letter that says the house is lighter. `careOver` stops it returning.
- Legibility was the point of the bullet, so it is said in three places: the Household overview
  ("THE HOUSE IS THE BATTERY", the factor list with weights and the two costs, plus the button that
  mends money or the one that mends the relationship), the development advice line when a player's
  sharpness is low for household reasons, and the press room warning.

Tests: `test/house-battery.test.cjs` (4 - the ledger and its page, the training cut compared
player-by-player against a calm house, the same answer in the same room with and without strain,
and the parent's illness arriving once, lasting exactly 21 days and never returning). 585 total,
9,587.5 KiB.

### 21. Phase 3 closed: committee, street, paper, strip

The four remaining bullets of Phase 3, each a two-way coupling and each surfacing where it costs.

- `src/founders-committee.js` (`TLFounders`). An owner's club has three named founders with a trust
  of 0-10 each. `boardTrust(s)` is their average and now feeds `TLConfidence.status`, the career
  hub's Board confidence, the relationships hub's "The board" entry and `TLCareerPath.boardDemand`,
  so a founders' club cannot be flattered by a press answer. They sit every four weeks; attending
  (`committeeAttend`) is worth one point to everyone and two to whoever set the agenda - the
  founder who is least convinced, which is how the question rotates - and a missed meeting costs
  the same in reverse. Minutes arrive as letters through the envelope.
- `TLCommercial` local business. Three named shops at district places; `standing` comes from
  district trust, a personal acquaintance and any grudge; `pitch` buys a four-week shirt deal at a
  standing of 4 and pays real club income through `club-books`; a deal renews while the
  relationship holds and a bigger exclusive partner signed over the top produces a *District Voice*
  story that costs supporter trust.
- `TLFootballPress` narrative. `goodwill`/`narrative` read the reporter scores the conferences
  already move, weighted by credibility; `pressRun` writes a fortnightly story about a bad run
  whose tone decides the board cost (-3 hostile to +1 friendly), and at a founders' club costs the
  supporters instead. The mood is a card on the press desk, with the reporters who made it.
- `TLManagersOffice.helpers` - the "Who is helping you this week" strip. Six possible rows, each
  from live state, each opening the desk that answers it; nothing invented and nothing padded.

Tests: `founders-committee` (4), `local-business` (4), `press-narrative` (4), `office-helpers` (3).
600 total, 9,611.4 KiB. The bundle budget note in the Housekeeping list needs revisiting: Phase 3
added ~57 KB against a note that assumed 9.54 MB was the floor.

### 22. Phase 4 opened: one decision makes the badge and the kit

`TLClubCrest.kit` is the crest worn - shirt, shorts, socks, trim, collar, number ink - derived from
the same two tinctures `design()` uses, with a lightness guard so shirt and shorts never collide.
`TLClubHub.colours` lost its dependency on `TLData.CLUBS` (the demo catalogue that painted every
world club in the same red) and now prefers the manager's choice, then the crest's seeded pair. The
club hub's new Colours card draws the shirt from that live pair, shows the four swatches and offers
the twenty palettes as buttons; `kitColours` writes the pair onto `s.club`, dates it, and drops a
*District Voice* line into the inbox. `test/club-kit-colours` (3). Remaining in Phase 4: avatar
polish and the flag accuracy pass.

### 23. Phase 4: the portrait ages, and wears the club

The manager illustration was already a shaded bust; what it lacked was the passage of time and the
shirt. `ageLook` scales one 0–1 value off `profile.age` into temple grey (the hair gradient is mixed
toward silver so the change is gradual, not binary) and three tiers of lines. `expressionOf` picks
one of four brow-and-mouth sets, defaulting to Steady, and is a real choice: the appearance studio
has a Mood tab, and `expression` is written into the profile at creation. The club collar comes
from the same `TLClubHub.kitOf` the badge and the pitch kit use, passed at all three call sites
(`managers-office` header, `manager-desk` avatar, `manager-profile` hero). Remaining in Phase 4:
the flag accuracy pass.

### 24. Phase 4 closed: the flags are audited, not eyeballed

`flagAudit` derives its answers from `flagField`, the same rectangle list the renderer paints, so
"does this flag read" is a question the build can ask. It found six faults and every one was a
drawing mistake rather than a taste: a cream disc on a cream band, gold on cream, red on green, a
canton painted in its own field colour, and two suns that vanished. The crescent now cuts with the
field colour instead of a hardcoded cream and draws its `inner` mark; the Nordic cross moved to the
hoist. `emblemPos`/`emblemAt` let a specification choose the band that can hold its emblem. All 20
are clean, and `test/flags-audit` (4) fails if the audit ever stops catching planted mistakes.
Phase 4 is complete.

### Known, not fixed yet
- Only a scouting trip leaves a contact with a club. A district conversation with a person who
  already works at a club (`s.people[id]`) does not yet name that club, so the training-ground
  route opens through travel only. The next natural step is the district encounter itself naming a
  club, which would make the route reachable without a flight for a manager with no money.
- The envelope is the writer for the three club-level desks; the other forty-odd senders still
  write their `mail` objects directly (they carry no `kind` until `normalise` reads them). Moving
  them onto `write()` is mechanical but touches every module, so it is left for a later pass.
- A staff post is offered to any manager without a club, not only to the staff ambition: the
  founder can work a backroom desk while his club is being built. Deliberate - it is a job in
  football - but worth watching for a career that drifts there instead of founding.
- The review only reads league position and adoption rate. It does not yet weigh the quality of the
  work filed, the club's budget or the head coach's own record, so a club that is falling for other
  reasons can still blame the analyst.
- The relocation fare is a refusal, not a loan: a manager with no money must earn the difference
  (district shifts, a cheaper post) before taking a job abroad. Deliberate, but it needs watching
  in play for a career that stalls with only unaffordable offers on the table.
- Nothing yet draws the three gates as goals on the career desk; they arrive as the board's own
  words when an action is refused, or as mail when a bill is missed.
- A skipped matchday is reported from the table's aggregate (score, outcome) but without the
  per-player statistics a played match produces, because the league simulates it, not the engine.
- Occurrences are drawn per career (`src/event-deck.js`) but from one shared catalogue: two
  careers see different events, not yet *different kinds* of event. The next layer is goal-driven
  chains, where the goal you chose is what puts an event in the deck.
- The event deck deliberately writes into existing state (board trust, dressing room, supporter
  trust, `dressing.people[id].injuredUntil`, cash, fund) so every consequence is already shown by
  a screen that exists. Nothing on the deck needs a new panel to be felt.
- The early off-season (rollover to the first friendly, ~50 days) is filled by the board
  review, the youth intake, renewals and district life rather than by football.

### 12. The world is Earth (real-world canon, in progress)
The invented canon is gone. `src/world-real.js` is the single source of truth: twenty real
nations (England, Spain, Italy, Germany, France, Netherlands, Portugal, Turkey, Poland, Brazil,
Argentina, Colombia, the United States, Mexico, Japan, Saudi Arabia, Ghana, Nigeria, Egypt,
Kenya), each with its real top division (`LEAGUES`), 18–20 real clubs, real grounds, real
conurbations, real flags and real derby pairs. `src/world-atlas.js` builds the places, members,
cups, rivalries and pools from it; `src/world-players.json` was regenerated from the atlas
(7,304 rows: 28 players per club across 378 clubs plus 25 unattached trialists per nation, names
drawn from the nation's own name pools).

What that changed in the rules of the world:
- **Every division is a real league of 18–20 clubs** and plays a double round-robin. A nation's
  competition name comes from the atlas (`A.countries[].league`), so a match card reads
  "Ghana Premier League", not "Ghana District League".
- **The world opens in pre-season.** Day zero moved from 26 October 2026 to **1 July 2026**
  (`season-turnover`, `calendar-desk`, `career-legacy`, `family-paths`, `manager-life`), so a new
  career starts with a transfer window open and a season ahead of it instead of ten rounds into
  somebody else's. `fa-season.weekday` was pinned to the new epoch (0 = Sunday, day zero =
  Wednesday) and the district fallback calendar is weekend-aligned like the real one.
- **Registration is real football.** A free agent can be registered on any day; buying a
  contracted player still waits for the window (`[opening − 60, opening + 10]` and the mid-season
  `[+95, +125]`). Squads file per competition.
- April-to-December leagues (Brazil, the USA, Japan) are allowed their full length instead of
  being squeezed between their April opener and the June cut-off.
- `pre-season.arrange` now accepts a window whose season has not formally turned over yet, and
  puts four friendlies in whatever gap is left rather than insisting on a 100-day summer.
- The gazetteer test file was turned around: it now proves the settlements, capitals and clubs are
  the real ones (`scripts/real-toponyms.cjs` as a recognition list), that each nation has a real
  capital and that every division holds 18–20 clubs.

### 13. The real world reconciled with the game (suite green)
The canon pass is finished: **612 tests, 0 failures** (`npm test`), bundle `Touchline 26 (10145.9 KiB)`.
What the reconciliation turned up, in the order it mattered:
- A career now opens **inside** the atlas: `activate` sets `atlasLeagueFrom` to the current season,
  so the nation's real league is the league from day one, and `F.leagueName` reads
  `A.countries[].league` instead of assuming a "Premier League" suffix. `W.nations` for the atlas
  comes from `members`, not `places` — the settlements' founding clubs alone were cutting Ghana's
  division from eighteen to fifteen.
- **Academies graduate players every year.** `Y.evolve` used to mint a youth only when a veteran
  retired, which starved both the family path and the world after a few seasons; it now tops each
  club back up to a working 24-man squad (at most three graduates a year) and gives every new
  player a unique id (two retirees with the same shirt number used to collide).
- `fa-season.weekday` was pinned to the new day zero, the district fallback calendar was made
  weekend-aligned, and April–December leagues (`Brazil`, `USA`, `Japan`) were allowed their full
  length instead of being squeezed into the two months between their opener and the June cut-off.
- Registration: free agents any day, contracted players in the window, and cup squad lists open
  with the league window rather than sixty-three days before each cup's own first round.
- Family age is now the profile age plus the years since the career opened (`career-legacy.age`),
  which removed an off-by-one introduced by moving day zero.
- Tests that described the invented world were rewritten rather than repaired: the gazetteer file
  now proves the capitals, settlements and clubs are real; the meridian file proves twenty nations,
  real derbies and empty tables before the opener; the league file proves a twenty-club double
  round-robin; the flags file proves the real flags (England's cross, Japan's disc, the Stars and
  Stripes, Ghana's star); the pyramid file now states the one-division-per-nation truth.
- The founding hearing now admits a founder who has reserved the money and sat the hearing — the
  score sits above the weaker of the two rival bids by construction, so a completed file is not
  rejected by a coin toss.
- The house paper is no longer called the *Meridian Wire*: it is the **Touchline Wire**, and the
  consortium's brand list is a set of real airlines and energy names rather than invented ones.

### 25. The crests are the clubs' own, and the map has towns

The badge generator was already honest heraldry, but it was heraldry drawn from a hash: Arsenal
could come out in claret, and a charge was a star, a crescent or a blank. `src/world-crests.js`
is the missing book. All 378 clubs carry `[primary, secondary, shape, pattern, charge]` in their
own colours, and thirty-five charges were added to the 24×24 one-ink vocabulary so a club can say
*cannon*, *ship*, *castle*, *porcupine*, *cockerel*, *palm* or *drum*. `TLClubCrest.design()`
prefers the book and falls back to the name-seeded palette, which is why a created club still gets
stable arms and no booked club inherits someone else's red.

Two drawing problems surfaced once real colours arrived. A charge painted straight onto a striped
field disappeared (Newcastle's castle on black and white), so every charge now sits on a light boss
above the band and is clipped to the silhouette. And a faithful pair can be unreadable (claret
beside navy, sky beside white), so booked clubs keep their field and only the ink changes, by
contrast ratio — never by mixing the club's colour into a washed tint. The kit reads the same pair,
so the badge, shirt, shorts, socks, collar and number cannot disagree; the club hub offers the
club's own colours as the first swatch and `-1` hands them back after a change.

The world also stopped being a list of grounds. `world-crests.js` carries 12–24 football towns per
nation — Obuasi, Tamale, Takoradi, Cape Coast, Ho, Koforidua, Wa, Bolgatanga, Sekondi for Ghana;
Norwich, Ipswich, Hull, Oxford for England — and the atlas files them as `towns` beside the
club-hosting `places`, with `settlements` as the two together. A town answers to the field guide's
search, appears as a pin on the atlas map and can be a manager's birthplace; `places` keep every
meaning they had, so no table, fixture or squad moved. Deduplication is accent-folded, so İzmir is
not added twice and Córdoba in Spain and Córdoba in Argentina are two settlements in two nations.

The last invented content went with it. The starter season is Ligue 1 — Rennes, Paris
Saint-Germain, Lyon, Nantes, Lens, Strasbourg, Toulouse, Monaco, at their real grounds, with
Rennes' real founding year, capacity and honours — the "leagues in focus" tables are the Premier
League, the Bundesliga and the Ghana Premier League with real colours from the book, career entry
offers real languages, corner shops carry the family's name, and `test/world-gazetteer` fails if
any retired name comes back into `src/` or the bundle.

One robustness fix came out of the same week: a pre-season friendly against a club the player pool
has no squad for used to reach the engine with eleven empty slots and crash at kick-off.
`league-matchday` now tops a short squad up, so every fixture starts with eleven players.

### 26. The club's account reads like an account, and the board has a wage figure

The books were already the single place money went, but three things were missing before a manager
could read them the way an owner reads a bank statement.

**The account.** `src/club-statement.js` projects `club-books` into one page: the balance the season
opened with, money in by line, money out by line, what was financed and paid out, and the balance
now. The books now name their sides — trading income, trading costs, money put in (capital, loans)
and money taken out (dividends, repayments) — so `totals()` can report trading separately from
financing and the statement can say what the club earned rather than what it was given. The opening
balance is written down the first time the season posts a movement (`Books.snapshot` is first-write
wins) and never moves again; a save that predates it gets the balance carried back from its own
postings and a line saying so. Everything the books do not carry — a filing fee, a refund, a
scouting charge — lands in one named "other movements" line, so `opening + movement + other` is
exactly the treasury instead of approximately it.

**The wage budget.** The board now has a number. It sets a weekly ceiling the day it hands over the
squad (the wage bill it inherited plus a margin; a founder's club gets the ceiling its raised money
can carry for a year), reviews it when the season turns over, and never quietly raises it mid-season.
`wageBudget()` separates committed (contracts and staff appointments), allowed (the board's figure)
and paid (what the account has actually paid across the weeks played, which arrears can pull away
from committed). Over the ceiling, the board writes a letter once every 28 days and the boardroom
carries the same reading; the finance screen shows the overrun in a week and in a year.

**Directors' loans.** A founder's club can now be funded by the people round the table instead of
only by the founder's wallet. A seated director advances money against the club's estimated value
(20% per director, 50% in total), it posts as a `loan` rather than as capital, it carries no vote
and earns no dividend, and it is repaid from club funds when the account can still carry two weeks
of wages. The statement's financing block therefore reads: capital put in, loans outstanding,
dividends paid, and what the club itself holds.

The pass also closed the gap that made the statement impossible to balance before it: contributions,
director investment, dividends, ground and estate work, staff fees, signing bonuses, agent fees,
licensing and disciplinary bills, scouting travel and honours prize money all post to the books now,
and the sponsor line — which `commercial.js` had been posting as `sponsorship`, a kind the totals
ignored, so club sponsorship revenue was invisible to the season ledger — is read as `sponsor`, with
old saves folded in at read time.

One bug surfaced while wiring the boardroom: a club the manager *joins* rather than founds had its
charter written by `Estate.adopt` with no register, so `equity()` dereferenced `members` and the
boardroom screen threw for every hired club. `Board.charter()` now opens the room on the elected
directors an established club already has, `adopt()` writes that register itself, and a test covers
both the joined club and a charter written before the register existed.

### 27. The ladder is read once a day, and the world database is in the repository

The ladder was re-read every time the locker opened, which is a network round trip for a table
that only changes when somebody else saves. It is now a cache with a clock: `src/world-ladder.js`
(`TLWorldLadder`) keeps the last board it read in `localStorage` under the world it belongs to —
two builds pointing at different projects never show each other's ladder — and serves that copy
instantly. A read happens at most once a day, or when a manager presses **Read the ladder now**;
a device with no signal keeps the board it already has and the panel says when it was read
("Read 3 hours ago"). Rows are kept only if they carry a manager name, so a half-written row can
never reach the page as an invented one, and every name is escaped on the way in. The locker
paints the cached board before the read and again after it; the career hub has its own **World
Ladder** card that marks the manager's own place on it and re-renders when a read lands
(`touchline:ladder`). The count is the board's own: twelve rows, ordered by day, exactly the
query the locker always ran.

The other half of this pass is about where the world lives. `touchline_leaderboard`,
`touchline_heartbeat`, `touchline_career_history` and the save function that writes all three
existed **only in the hosted project** — they were created there directly, in five migrations the
repository never saw, so a fresh checkout could not rebuild the world and no test could exercise
it. `supabase/migrations/202611250002_world_database.sql` captures them: every statement is
idempotent (`if not exists`, `drop policy if exists`, `create or replace`), so applying it to the
hosted project changed nothing and applying it to an empty one produces the same tables,
policies, grants and function. `test/world-database.test.cjs` runs it in PGlite and asserts the
parts the game depends on: a save writes its ladder row and a second save moves it rather than
duplicating it; the board is readable signed out and ordered by day; another account can neither
write a row in your name nor rename you; history keeps the last three revisions and leaves with
the slot; a save with no career id still saves; the heartbeat takes only the three known sources
and its id is generated by the table.

One real bug came out of writing that test. The daily cron "pruned" old beats with a table
`delete` under the browser key, and there is no delete policy on `touchline_heartbeat` — and
should not be, or any visitor could empty it. The request returned `204` and removed nothing, so
the table would have grown by two rows a day forever. The world now has one bounded, audited
exception, `touchline_prune_heartbeats(keep_days integer default 7)`, clamped to 1–90 days and
granted to the browser key; `/api/keepalive` calls it and reports `pruned`, and the test asserts
the endpoint no longer sends a `DELETE` at all.

### 28. The press room is a room

A conference used to be answered inside the letter that announced it: three identical rows of
`pressAnswer` under the briefing, then a card on the media desk for the questions themselves. The
briefing footer had two duplicate `mediaDelegate` buttons and an "Attend Press Conference" that
merely switched a display mode, so the letter could not be declined, and nothing in the game ever
put the manager in the room the reporters were sitting in.

The conference is now a page of its own, `pressroom` (`src/press-room.js`, `TLPressRoom`), in the
World rail next to News & social:

- **The letter offers two answers, not three.** `mail-envelope.js` writes `mediaDecline` (Decline)
  and `mediaEnter` (Enter press room) for a conference that is still `invited`, and nothing once it
  is settled. `office-organiser.pressAnswers` renders that pair in the briefing block, and
  `mailActions` stays quiet underneath so the same two buttons never print twice.
- **Entering is a command, not a view switch.** `football-press.enter(s, id)` holds the conference
  in `s.pressFocus`, `leave(s)` releases it without settling the invitation, and `decline(s, id)`
  marks it `declined` (with `declinedDay`), pushes it into the media history, costs a point of
  reputation and mails "Declined · <title>" from the press office. `mediaEnter`, `mediaLeave` and
  `mediaDecline` are the reducer's cases; `mediaEnter` lands the desk on `pressroom` and marks the
  invitation read, `mediaLeave`/`mediaDecline` return to the inbox.
- **The room shows who is sitting in it.** `TLPressRoom.panel` builds the seats in asking order -
  one seat per journalist, their publication, their standing with the manager (`new`, `+2`, `-1`),
  who holds the floor now, and which seats are answered. A journalist with two questions keeps one
  seat until both are answered. The question itself is `football-press.conferencePanel(..., {hero:
  false})` - the same panel the media desk renders, without the hero the room already has - so the
  offered lines, the optional comment, the transcript and the strain note are the ones the engine
  has always produced. One question is on the floor at any time.
- **The door out is the inbox.** While the session is open the footer offers "Leave the room" (the
  invitation waits in the inbox) and "End the session now"; after the last answer it offers "Exit
  the room" (`mediaLeave`) and the coverage. The room with nothing in it says so, shows media
  reputation, the reporters known and the last session, and points back to the inbox.

`test/press-room.test.cjs` (6) holds the shape: the letter's two commands and their labels, the
briefing printing them and the action row not, enter/leave/decline on the save, the seated panel
with one question at a time, the cursor moving seat to seat and closing the room on the last
answer, and the empty room. 657 tests, 10,254.7 KiB.

### 29. The door plays every time, and can be opened by anything

The ident was a one-shot: `open()` took a `skipIdent` flag, the desk set it whenever the player
had just come back from a career, and `history.replaceState({careerMenu:true})` made a reload land
straight on the career centre. It also could not be answered by the key it advertised — the
"Enter" was a keycap graphic with no handler behind it, and only the small prompt was clickable.

- **Always plays.** `TLCareerEntry.open` lost the flag; the desk no longer passes it. Every
  arrival at the career centre paints the splash first, then the 9.5 s hold, then the menu.
- **Anything opens it.** `splashKey` takes Space, `Spacebar` and Enter (ignoring modifier chords
  and form fields), `splashClick` takes any click on the photograph while leaving the prompt,
  the utilities and any dialog to their own handlers, and `revealMenu` disarms both listeners so
  a second keypress during the 170 ms fade cannot re-enter it.
- **It introduces the name.** The reveal is one gesture: the scrim comes down, the crest and the
  edition line rise, the nine letters of TOUCHLINE rise out of a 14 px blur on a 58 ms stagger,
  the year lands, a red rule draws under the wordmark, then the tagline, the prompt and the footer
  follow at 1.18 s, 1.34 s and 1.5 s. `prefers-reduced-motion` shows the finished frame at once —
  every staged element is pinned to opacity 1 with no animation.
- The prompt now reads **Space / Press to start / or click anywhere**, which is what the screen
  actually accepts.

`test/front-door-reveal.test.cjs` (4) keeps the three promises: no skip switch anywhere, no dead
key, a staggered reveal, and a still frame for reduced motion. 661 tests, 10,258.1 KiB.

### 30. The career centre has two layers, not four

The owner read the career centre as a screen with duplicate navigation: a bar of four actions
(Continue, New career, Load save, Manager file), a column of four hub cards (Life, Career, Club,
Saves) doing the same work as those actions plus a bell, and under both a rail of six tiles that
repeated the lot. The instruction was to delete the rail and to swap the two layers — the career's
own sections belong in the bar, the four ways into a career belong in the cards.

- **The bar is the career.** Life · Career · Club · Saves, each still routing to its page, each
  still disabled with its reason (`Starts with a career`, `Sign for a club first`) until the
  career can open it. The bell is gone: Saves is in the bar.
- **The cards are the ways in.** Continue (with the manager's club, season and day, marked
  `--now` so it reads as the first door), New career, Load save (with the count on the device),
  Manager file. Same labels, same commands, same handlers. With no career on the device the
  Continue card becomes the start of one, as the old empty continue panel did.
- **The rail is deleted.** `.fd-foot`, `.fd-band`, `.fd-continue`, `.fd-tiles`, `.fd-tile` and
  their phone and short-window rules are gone, along with the `apply`/`found` tiles that had no
  handler behind them. The cards carry a real height (`clamp(96px, 8.6vw, 124px)`), and the
  column centres itself, so four cards sit level with the headline instead of stretching thin.
- **The phone is not a grid.** `#careerEntry` is a flex column; the old phone block set
  `grid-template-rows` on it, which never applied, so the rail could not be pushed to the thumb.
  The cards now carry `margin-top:auto` and sit at the bottom of the screen with the photograph
  open above them.

`test/front-door-doors.test.cjs` and `test/front-door.test.cjs` hold the new shape: the bar is
the four sections in order, the cards are the four doors in order, and no `fd-foot`/`fd-tile`/
`fd-bell` markup can come back. 662 tests, 10,250.3 KiB.

### 31. The six beginnings read before they decorate

The owner's note on the new-career page was that the cards and the photograph were crowded and
unreadable, and asked how anyone was meant to find beauty in a choice. Both halves of that were
true: six cards in one row were 210 px wide with 0.68 rem copy, the photograph competed with them
across the whole window, and the chosen path's promise was printed twice — on its card and again
in the footnote.

- **The cards are doors, three across and two down.** Each one is a panel with a portrait of the
  world it opens at its shoulder, the words on the right, and the numeral 01–06 to hold the order.
  The photograph fades into the panel rather than ending on a seam; the panel carries a hairline
  and a shadow so it sits on the photograph instead of sinking into it.
- **The type is chosen to be read.** Titles at 1.04–1.3 rem, the line at 0.84–1 rem, the promise
  at 0.74–0.83 rem over a hairline rule, with the body padded clear of the picture. Hover lifts
  the card and pushes its photograph; the chosen card holds a red ring, a filled tick and a warm
  panel, and the tick stays visible on every card so the state is never a guess.
- **The photograph is lit, not busy.** It is pulled back 8–14% in brightness and saturation and
  lit in three bands — shadow behind the bar and headline, a calm band where the choices sit, and
  the foot falling back into the dark — so the page reads as a stage with six panels on it.
- **The footnote says one thing once.** It keeps the promise that paths can change and no longer
  repeats the chosen card's own line; the card is where that promise belongs now.
- **It narrows without squeezing.** Three across above 1150 px, two across to 1150, one column of
  full-width rows on the phone with the picture at the left and the sentence kept — where the old
  layout hid the sentence entirely and left each card a mostly empty block.

`test/ambitions.test.cjs` still holds the screen to its list and its commands. 662 tests,
10,252.4 KiB.

### 32. Three doors, and the takeover made real

The owner cut the opening down to what he actually wants to build: **Manage an Existing Club**,
**Start Your Own Club**, and **Find a Job in Football**, which is designed but not yet playable and
now says so on its own card. Grassroots, Start Unemployed and the Global Journey are deleted
rather than hidden: each was a different wallet on the same apply road, and a card nobody can play
is worse than no card.

- **No numerals.** The 01–06 corner is gone with the six-beginning set it numbered. Three cards
  stand in one row, each a photograph over its own words, and the rail still numbers the four
  steps of the wizard because that is a sequence, not a choice.
- **The shut door looks shut.** `locked: true` on the ambition gives the card a grayscale
  photograph, a `Not yet` chip with a lock, an `aria-disabled` announcement and a click that does
  nothing; the copy keeps the vision (analyst, scout, coach, targets set above you) and the note
  names what it is waiting for: its own desks, departmental budgets and a sporting director.
- **The takeover is a club picker over the whole atlas.** Every league in `TLMeridian` is a rail on
  the left and its twenty (or eighteen) clubs a grid on the right, each with its crest and its
  city. Nothing is graded: no stars, no budgets, no forecast, and a foot line says so out loud.
  The league rail scrolls with a fade, the grid fills its panel on a desktop and scrolls inside it
  on a phone, and the screen is a sub-page of step one, so Back returns to the three cards.
- **The appointment is real, not copy.** `TLManagerLife.takeover(career, club)` moves the calendar
  to about 45% of the fixture list (a December sacking), records the man in the dugout as
  `Dismissed`, runs the same `appoint` path a board interview uses (squad, budget, bench record,
  mandate event, boardroom charter), and then writes the story into the inbox: the board's letter
  naming the manager they sacked and the position inherited, the press asking who this stranger is,
  and the supporters' club giving him a month. Two `pressEcho` events bring the press back at nine
  and twenty-three days, and the board books its mandated review at twenty-eight.
- **What a club is stays hidden behind its badge.** The brief is read from the board's own
  long-standing target (1 title, 2 top half, 3 survival) and the real table the appointment lands
  in: a giant in the bottom half is told to stop a slide, a small club overachieving is told not
  to break it, and the board's patience is the club's own rather than a number on a card. The
  player's standing is whatever the chosen background already earned (see §33), so the same
  appointment reads differently for an unknown and for an international.
- **Relegation is priced, not played.** The world's major leagues are single tier: there is no
  second division to be relegated into and dropping a club out of a twenty-club ring would break
  the fixture list it shares with nineteen others. So at the season's payout the bottom three are
  billed a failure levy — 22% of the football account for last place, 15% for nineteenth, 9% for
  eighteenth, all of it posted to the ledger as `League fines` — and the board writes the season
  off. District leagues keep their real ladders through `F.seal`.

`test/ambitions.test.cjs` is rewritten for the three doors and `test/takeover.test.cjs` holds the
appointment, the brief, the press echoes, the levy and the refusal cases. 670 tests, 10,271.2 KiB.

## 33. Standing comes from the record, and a new save can pick up an old manager

- **One table decides who knows you.** `src/manager-standing.js` (`TLManagerStanding`) turns the
  chosen *background* into a score, a band and the words for it, and nothing else writes standing:
  the three doors stopped carrying a `reputation`, so `Unemployed` (8) and `Corporate official`
  (12) are not known in football, `Community coach` (30) is known locally, `Former footballer`
  (59) nationally, `Former international` (83) internationally, and a playing background gains up
  to eight points with age. `W.create` writes `media.reputation` from that table and keeps the band
  on `media.standing` and on the profile, so the front door and every later screen read the same
  number.
- **The words follow the band.** `knownAs(score)` gives a label, a press line and a supporters'
  line for each band; the takeover press letter and the supporters' club letter read them, so an
  appointment announces a playing career or a face the game already knows instead of a stranger,
  and the band decides whether the supporters promise a month or ask straight away. All of the
  copy is gender-neutral.
- **The Create Manager screen shows its own working.** The Background panel prints a live
  `Media standing · …` line under the five backgrounds, and the profile summary row reads the same
  value instead of the word `Unknown`, so choosing a background visibly moves the number.
- **A new save can load a manager instead of building one.** The summary card offers `Load a saved
  manager` whenever this device has a manager file; the screen it opens is a rail of files (face,
  name, background, standing, age) on the same four-step header, and picking one runs
  `W.reuseProfile(draft, saved)`: identity only — name, face, nation, gender, age, date and place
  of birth, home nation, language, background and dependants — while the ambition, the road and
  the circumstances stay this career's own. The standing is never copied; it is read again from
  the background, because it is a fact about a person, not a property of a save.

`test/manager-standing.test.cjs` holds the bands, the age effect, the doors' silence, the
appointment copy in all four bands, the gender rule, the merge and the screen's wiring;
`test/ambitions.test.cjs` and `test/takeover.test.cjs` were updated to the new truth. 677 tests,
10,284.5 KiB.

## 34. Real football, from the public domain

The world the game plays in is real: real clubs, real countries, real cities, real calendars. What
was still invented was the football itself — results, tables, squads. `scripts/real-data.cjs` fixes
the first half of that, from **openfootball** (github.com/openfootball, public domain, football.txt),
the only football data source this sandbox can reach: its network allowlist covers GitHub, npm and
PyPI, and nothing else, so a hosted sports API is not an option here. Two commands:

```
node scripts/real-data.cjs fetch    # season files into data/real-cache (gitignored, refetchable)
node scripts/real-data.cjs tables   # src/real-tables.json  (127.6 KiB, 71 seasons, 25,769 matches)
node scripts/real-data.cjs squads   # src/real-squads.json  (258.8 KiB, 78 squads, 2,927 players)
```

- **Results and tables are real.** 24 Premier League seasons (2000/01-2023/24), 14 Bundesliga, 12 La
  Liga, 11 Serie A, 10 Ligue 1. A table is the arithmetic of real fixtures: three points for a win,
  sorted on points then goal difference. `test/real-data.test.cjs` checks every season against
  what everyone remembers — Leicester's 81-point title and Chelsea's tenth place in 2015/16, City's
  100 points in 2017/18, Arsenal's unbeaten 90 in 2003/04, Leverkusen's unbeaten 2023/24, and the
  2019/20 Ligue 1 table that the pandemic cut short at twenty-seven games.
- **Squads are real people at their real clubs,** for the one season openfootball publishes rosters
  (2023/24): 20 Premier League, 20 La Liga, 20 Serie A, 18 Bundesliga. Each player carries a shirt
  number, a real name, a nation, a position, a year of birth and the club they came from. The test
  refuses placeholders and checks the shape of every record.
- **What this means for the question that started it.** In twenty-four real seasons Chelsea's worst
  finish is **twelfth** (44 points, 2022/23), then tenth (50, 2015/16); they have never been in the
  bottom three in this span. So a Chelsea relegation is a thing a simulation may produce, but it
  should be rare — the real record is the calibration, not the script.
- **What is still invented, and named as such.** France has no published squads, and the other
  leagues in the atlas have neither squads nor seasons; those clubs still read from
  `src/world-players.json`. The next step is to source real names for them from
  `openfootball/players` (per-country rosters with real names, positions and birth years, no club),
  so that every player in the game is a real person even where the club affiliation is a game
  fiction, and to read club strength from the real tables instead of from generated history.

`data/real-cache/` is gitignored: the shipped artefacts are the derived JSON, and the raw season
files can be fetched again in a minute.

## 35. The world is staffed with real footballers, and its clubs are as good as their record

- **The squads are the men who played.** openfootball's "-full" season files carry the real
  starting line-up of every match, so `node scripts/real-data.cjs lineups` reads the newest complete
  season (2025/26 today) and takes from it a squad per club: everyone who appeared, how often he
  started, how far forward in the list he plays, and how many he scored. That is 94 clubs and about
  2,400 real players in the five leagues the source covers - Robert Sanchez, Caicedo, Palmer and
  Garnacho in Chelsea's, Donnarumma and Haaland in City's. Names are cleaned of minutes, brackets and
  captain marks, and the club names are mapped onto the ones the world already uses.
- **The players the line-ups do not name are still real people.** The other fifteen nations are
  filled from that nation's own pool in `openfootball/players` (a real name, a real position, a real
  year of birth), so no invented name sits in a real shirt. Where a country's pool is thin, the
  same pool of its continent supplies the man, and his real nationality is kept. The only invented
  names left are the 500 unattached free agents - the people the game itself makes - which is the
  rule the user set.
- **Club strength is read off the real tables.** `scripts/build-world.cjs` weights each club's
  points per game across every season it has (newest three weighted 1 / 0.6 / 0.4), maps that onto
  22-95 with a league coefficient, and writes `src/club-strength.json` with the evidence: points per
  game, last finish, last season, seasons counted. Arsenal, champions of 2025/26 on 85 points, come
  out at 85; Burnley and Wolves, down with 25. The five leagues with real results are measured; the
  other fifteen carry a written, declared estimate (`MODELLED`) rather than a pretence of knowledge.
- **Scouting is the only fiction, and it is calibrated.** Each player's sixteen ratings are drawn
  from the club's real level, the role he actually played and a small deterministic wobble, so
  keepers handle best, centre-halves tackle best, strikers shoot best, and Arsenal's squad rates
  above Burnley's. `test/world-data.test.cjs` holds all of that, plus the older lie that has now
  gone: the previous snapshot put invented men in real shirts (an Ollie Walker in Chelsea's goal),
  and the game no longer hands any atlas club a generated squad to fill a fixture list.
- **Ages are the calendar's, not a random draw.** The season is 2026/27, so a player born in 2001 is
  25. Where a source gives no year of birth, a regular is placed in his mid-twenties and a fringe
  player in his early twenties, and nothing about it is claimed as fact.

The pipeline, in order, each step cached and re-runnable:

```
node scripts/real-data.cjs fetch     # newest season files (2025/26 results, 2026/27 fixtures)
node scripts/real-data.cjs tables    # src/real-tables.json   - 78 seasons, 29,273 real matches
node scripts/real-data.cjs squads    # 2023/24 rosters, as a name/position/birth index (cache)
node scripts/real-data.cjs names     # real names by nation (cache)
node scripts/real-data.cjs index     # name -> position and year of birth (cache)
node scripts/real-data.cjs lineups   # src/real-squads.json   - 2025/26 squads from the line-ups
node scripts/build-world.cjs         # src/world-players.json + src/club-strength.json
```

What is still modelled, and named as such: the level of the fifteen leagues with no published
results, the sub-role of a player inside his line (a winger and a full-back are placed by where they
were listed and what they scored), and every rating. What is real: who plays for whom, which clubs
exist, how strong each measured club really is, and the football that produced those numbers.

## 36. The current season's squads, the published ratings, and a world that updates without touching a save

The 2025/26 line-ups were the best available when they were built, and they were already a season
stale by the time they shipped: the game's clock is December 2026, the 2026/27 season is three months
old, and the summer window has closed. The user's test case was Cucurella — a Chelsea player in the
data and a Real Madrid player in fact.

- **Source.** EA Sports FC 27's published player database, mirrored as public CSV by
  `github.com/mattabelhom/fc-27-players-dataset` and `github.com/LakshmiKanth11/EA_FC_ANALYSIS`.
  Every row carries the overall the game publishes, the club the player is at after the window, age
  from date of birth, position, and the full attribute breakdown (including the goalkeeping set).
  Read-only downloads, no login, no paywall. The snapshot in use is stamped `fc27-2026-09-12`; a
  newer file is only accepted if it states each player's gender and carries goalkeeper attributes,
  because the 11 October mirror does neither and puts Chelsea Women in Chelsea's squad.
- **Club names.** EA says Spurs, Man Utd, Nott'm Forest, Milano FC, Lombardia FC and Bergamo Calcio.
  A written alias table plus a same-country fuzzy pass maps them onto the atlas, so 210 of 378 clubs
  now have their real squad; the rest are clubs in countries the database does not cover (Ghana,
  Nigeria, Kenya, Egypt and much of South America), which keep the national-pool fallback.
- **Ratings.** 1-99 overalls are mapped onto the engine's 1-20 band (60 → 6, 90 → 18) and every
  sub-attribute is read as a deviation from the player's own overall. The result is a narrower,
  truer spread than the old "club level ± wobble": Arsenal's attack 13.0, Burnley's 9.3, instead of
  16 against 6. The published overall travels with the player (`world-players.json` gains a trailing
  `ovr` column, `manager-life` exposes it, the squad table shows it as a badge).
- **Upsets.** A narrower spread alone would make football *too* random, so the league's result model
  was calibrated against real football rather than guessed at. `scripts/upset-audit.cjs` replays the
  exact `district()` goal line and compares with the 1,752 real 2025/26 matches parsed from the
  cache: real football is 44/26/31 home/draw/away, the bottom six at home to the top six win 17%,
  the top six at home to the bottom six win 71%. The shipped line (base .24, slope .044, home edge .025,
  ±.04 on the day) returns 46/25/29, 18/24/58 and 70/19/11, with 2.82 goals a game against the real
  2.78. Burnley beating Arsenal at home is a 1-in-5
  result, not a 1-in-50 one.
- **Never touching a save.** `src/world-version.json` is the manifest (data version, season, source,
  counts, fingerprints of the files it describes). `src/world-version.js` freezes, into each career,
  the rows for the clubs in the manager's nation at creation and for each club he then takes over.
  Activation merges the save's frozen rows over the current database: a transfer window or a rating
  update reaches the next career, never a career in progress. `.github/workflows/world-data.yml`
  refreshes the snapshot weekly, rebuilds the world, runs the tests and commits only when the data
  actually changed.

```
node scripts/ea-data.cjs fetch     # newest public FC27 snapshot into data/ea-cache (skips incomplete files)
node scripts/ea-data.cjs build     # src/ea-players.json + src/world-version.json
node scripts/ea-data.cjs report    # what the file says, and which clubs changed division
node scripts/build-world.cjs       # src/world-players.json + src/club-strength.json
node scripts/upset-audit.cjs 200   # the goals model against real football, 38,000 simulated fixtures
node scripts/calibrate.cjs 12      # the full match engine, fixture by fixture (slow: ~45s a match)
node scripts/engine-audit.cjs 12   # the engine's goals, shots and results; MINUTES=90 plays it whole
```

**Divisions move with the season.** `src/world-divisions.json` carries the twenty clubs each
measured top division actually holds in 2026/27, read from the same database, and `world-atlas.js`
takes that list as its membership: Hull City, Coventry City and Ipswich Town are in the Premier
League with their real squads; Burnley, West Ham and Wolves are not. Spain swaps Mallorca, Girona
and Oviedo for Deportivo, Málaga and Racing Santander; Germany brings Schalke, Paderborn and
Elversberg up for Wolfsburg, St Pauli and Heidenheim; Italy takes Venezia, Frosinone and Monza in
for Verona, Cremonese and Pisa; France takes Le Mans and Troyes in for Nantes and Metz. A ground
whose club went down becomes a town on the map again, and a club that went down keeps its real
record in `club-strength.json` (`member: false`) — the archive is not edited by relegation.

Still modelled, and named as such: clubs in countries EA does not publish (Ghana, Nigeria, Kenya,
Egypt, Japan, and the parts of South America whose leagues the mirror does not carry), the sub-role
of a man inside his line, and the divisions of the nations outside the five measured leagues, whose
membership is still the 2025/26 list while their squads are current.

## 37. The match engine, measured

The league table is a model and it was calibrated against real football: 2.78 goals a game, 44/26/31
home/draw/away, the bottom six at home to the top six winning 17% and losing 67%. The 3D engine -
the thing the manager actually watches - was never put through the same test, so this is that test.

`scripts/engine-audit.cjs` plays a fixture repeatedly and reports goals per ninety, shots and xG,
then turns the goal rates into a result distribution (two Poisson draws, the same arithmetic
`upset-audit.cjs` uses). A full match is 216,000 ticks - about forty seconds of wall clock - so the
audit samples thirty minutes a match and scales to ninety; `MINUTES=90` plays the whole thing.

What it found, over Arsenal/Hull City and Chelsea/Coventry City in both directions:

- **Goals are in the right place, at the low end.** The fixture means range from 1.2 to 4.25 goals a
  game with an average near 2.5 against the real 2.78. Rare events in small samples: statistically
  the engine sits inside the real range, not outside it. No calibration was made to the goal rate,
  because there is no evidence to calibrate against.
- **Home and away were the same afternoon.** In paired fixtures the away side did as well or better
  in every pair: Chelsea scored 2.75 at home to Coventry and 3.25 away; Arsenal scored 1.50 at home
  to Hull and 1.50 at Hull. The engine has no home advantage at all - it is the same fair fight
  whichever end of the ground you attack. That is now fixed at the fixture, not in the physics:
  `src/match-conditions.js` dresses each squad for the match with the crowd (about four per cent,
  home only), the afternoon's own swing (up to four per cent either way, drawn from the fixture key
  so a replay cannot reroll it) and the side's last five results. It is applied in
  `league-matchday.replay`, covers the manager's own matches, and never touches the roster or the
  player database - a shirt for one afternoon, not a change to a man's rating.
- **The weak side is starved, and that is why upsets are thin.** A bottom-six side in these
  fixtures took 0.3 to 2.8 shots per ninety; real bottom-six sides take eight to ten even when they
  lose. The mismatch is not that the underdog's chances are converted too rarely, it is that the
  underdog barely gets a chance at all: the engine's pressing and duels let a much better side pin a
  weaker one for ninety minutes, which no real team manages. This is the honest reason a
  Burnley-shaped side does not steal a win in the 3D engine even though the league model gives it
  one time in six. It is a structural engine change (how a dominant side's press is broken, what a
  weak side does with the ball it does win), not a coefficient, and it should be its own job with
  its own measurement - pasting a fudge factor over it would make the scoreline right and the
  football wrong.

So: the league model was already calibrated and stays as it was; the engine has had its home
disadvantage removed and its afternoon added, and its remaining realism gap is documented with
numbers rather than papered over.

## 38. The weaker side gets its chances

§37 left one thing open and named it: the engine starved the underdog. Two balanced 4-3-3s and a
much better side pinned the weaker one for ninety minutes - Arsenal at home to Hull City took
twenty-one shots to three - so a bottom-six side could never steal anything, while the real thing
does it about once in six.

Three things were wrong, and all three were measured before anything was changed.

**The shot bar was set for a different game.** A shot only became an option if it scored above .27
on the same scale as a pass, and it entered that contest carrying every penalty the situation
deserved. The effect was that the engine took about ten shots a match between both sides (real:
twenty-five) and converted about one in five (real: one in nine). Every shot was a good shot, and
the sides that could not manufacture a *good* shot took none at all. The bar is now .20 and every shot
carries a standing .26 on that same scale, so a speculative effort is a real option:

- Arsenal at home to Hull City: 10.3 shots to 10.5 (was 20.7 to 2.7).
- Hull City at home to Arsenal: 9.3 to 9.5.
- Aston Villa v Newcastle United: 15.3 to 11.8.
- Goals a game, measured over twenty-six full ninety-minute matches: 2.81 (real 2.78).

**The coach sent out the same team against everyone.** The AI's opponent instructions came straight
from the coach's own style, so a promoted side at the Emirates played its own open game and was
carved apart. `src/match-plan.js` reads the two teamsheets, measures the gap in rating points, and
sends out a plan for the opponent in front of it: eight points worse and it defends the box with a
back five and looks to break; four points worse and it drops a line and presses less without
changing shape; eight points better and it pushes up. The manager's own instructions are never
touched - a plan is what the AI does, not what it does to you.

- With the plan, a weak side at home to a strong one wins about one match in five (real: 17%) and
  the favourite's shot share falls from 7:1 to about 1:1.

**The pitch was not the problem.** An early reading of the numbers suggested the side attacking
towards one end had an edge; that turned out to be the audit harness handing each team a different
club style, not the engine. Worth recording, because it is exactly the kind of finding that gets a
coefficient added to it.

What this does not claim: with six to ten full matches a fixture the result splits carry about ten
points either way, so the upset rate is measured to roughly ±10%, not to the point. The favourite's
shot volume is still below real football (ten a match against a deep block, where a real title
side takes fifteen) and the shot share is flatter than real (1:1 where real football is 2:1), which
is why the upsets run a little high rather than a little low. The next lever is the one the engine
does not model yet - sustained possession turning into a *volume* of half-chances rather than a few
good ones - and it should be built, not fudged. The shots and the goals
are the numbers to trust; the W/D/L columns are there to show the direction and the size of the
change, and `scripts/engine-audit.cjs` will tighten them as it is run more.

## 39. How many chances, not just how good they are

§38 fixed the shot *bar* and the coach's *plan*, and left one thing named and open: the favourite
still shot ten times where a real title side shoots fifteen, so the shot share came out 1:1 where
real football is 2:1.

The reason is a hole in the model rather than a number in it. The engine knew how *good* a chance
was - expected goals from distance, angle and pressure - and nothing at all about *how many*
attempts a dominant side gets. A striker judged each situation on its merits and passed up anything
speculative, so a team with 60% of the ball in the opponent's third took exactly as many shots as
the team it was pinning. In real football that is not how it works: a side camped in the last third
keeps trying things - the blocked shot, the scramble, the effort from twenty yards, the header that
goes wide - and that is where fifteen attempts against a low block come from.

So the engine now tracks a **siege**: for each side, the seconds it has held the ball inside the
opponent's third without a breather (it drains when the ball comes away, faster for the side that
lost it, and it tops out at about a minute). The longer the siege, the likelier a player is to have
a go instead of looking for the perfect ball - a bounded bonus on the *decision*, never on the
*chance*. A shot under siege is worth exactly what it was worth before; there are just more of them.
`test/chance-volume.test.cjs` pins both halves of that sentence.

Measured over twenty-two full ninety-minute matches, with the plan and the match-day layer in place:

| | engine | real 2025/26 |
|---|---|---|
| Arsenal v Hull City, shots | 15.1 - 7.3 | ~15 - 8 |
| Hull City v Arsenal, shots | 12.4 - 13.0 | ~8 - 15 |
| Shots a game, both sides | 22 - 27 | ~25 |
| Goals a game | 3.00 | 2.78 |
| Favourite at home | 75% wins | 71% |
| Weak side, either venue | 19% wins | ~17% |

The goals run about eight per cent high, which is inside the error on a sample this size; if it
holds up over more matches the knob is `SIEGE_CAP_PULL` in `engine.js` and the honest way to turn it
is to re-run `scripts/engine-audit.cjs` with more matches, not to trim it by eye.

## 40. The man on the file: create-a-manager, rebuilt

The create-a-manager screen was the one part of the game that did not look like the rest of it. A
player could not see how to move on, could not see where a saved manager was loaded, was made to
guess at five tabs of the file, was read a line of commentary about his own media standing, and was
introduced as "Unemployed" while every other line on the card was football language. Five changes,
all of them in `src/career-entry.js` and `src/entry.css`.

**The face.** The portrait was an inline SVG caricature: a shaded bust with painted-on features.
At the size the create screen shows (about 470px tall) it read as a toy. It is now a photograph:
ten portraits were shot in one studio, on one light, framed one way, and each is cut to the same
3:4 bust by `crop.cjs` (silhouette, then the head measured from its own width, then a fixed crop).
`src/manager-faces.js` holds the bank and decides which face a profile wears; `build.cjs` inlines
the ten JPEGs into the single HTML, so the game is still one file and still works offline. The
bank adds ~365KB to the build.

A profile that predates the bank has no face id, and none is invented for it: the same name, nation
and background always resolve to the same portrait, by hash. The Appearance panel is now the bank
itself - a row of real faces, the chosen one ticked, the shuffle offering another - instead of six
tabs of vector parts (preset / face / hair / beard / mood / extras). The `skin`, `face`, `hair`,
`beard`, `expression` and `accessory` fields stay on the record for older saves and for the small
portraits the desks draw, but the create screen no longer pretends those sliders change the face.

**Getting to the end of the file.** "Randomise" sat where a player expects to move on, and it only
re-rolled the appearance. It is now **Next**: it walks Personal Details, Background, Manager Profile
and Life & Interests in order, one click each, and disappears on the last section so Continue is
the only way on. The shuffle moved into the Appearance header where it belongs.

**Finding the load path.** "Load a saved manager" only appeared in the summary when the device
already had one, which is exactly when a player does not need to be told where it is. It is now a
permanent button in the summary and a permanent "Saved managers" action in the top bar, and the
picker's empty state says there is no file on this device yet. On stacked layouts the footer is
sticky, so Continue is never below the fold (it was 735px below it at 390x844).

**The commentary.** The background panel used to print a live line under the choices: "Media
standing - Not known in football. No record, no club, no name in the game yet." That sentence, the
summary row it echoed, the four-line promise under the footer and the notes on each background are
gone; what is left is what the game knows. The standing machinery itself is untouched - it is still
what a real record is measured with once there is a record.

**"Unemployed".** The record still stores the value the licence form uses, but the create screen
prints **Between clubs**, in the same register as Former footballer and Former international. One
helper (`jobLabel`) does the translation, so the background list, the summary, the saved-manager
cards, the starting-circumstances card and the confirm screen cannot drift apart.

The confirm screen used to print the manager's *standing* under his age - "Not known in football",
a verdict handed down before the career has started. That line is now his background ("Between
clubs"), and no screen in the flow judges the file at all: `TLManagerStanding` is still there, still
what the office reads once there is a record to read.

## 41. Ten faces, one crop; and the form stops lying about two fields

§40 turned the manager into a photograph, and the photograph was wrong. The crop measured each head
with a brightness silhouette against a near-black studio background, which is exactly the case where
that measurement fails: dark hair disappears into the backdrop, shoulders merge into it, and the ten
crops drifted by up to a fifth of the frame. Some faces filled the frame with chin against the edge,
some sat small in it, and two of the women lost the top of the head in the thumbnail. The user's
report was precise - "the second image in particular has a half face; the female faces do not show
complete like the men" - and the cause was one detector trying to be clever about ten photographs.

Ten photographs do not need a detector. They need ten numbers. `scripts/crop-faces.cjs` now carries a
`RECIPE` table: for each portrait, the hair line, the jaw and the middle of the head, as fractions of
the source. From those it cuts the same 420x560 bust every time - hair top 6% down the frame, chin at
62%, the head centred - clamped to whatever the source can actually give. It also writes
`frames.json`: the square each face owns in its own portrait, carried by the build into the bank, so a
thumbnail frames the head the way the head actually sits rather than through one fixed window. The
face strip on the create screen now shows the whole bust (a 3:4 tile holding a 3:4 photograph, no
cropping at all), and the big figure in the dressing room got a stronger burn gradient and more
headroom, so his whole head clears the panel below instead of being cut by it.

Two fields on the create form were decoration, and the user asked about both.

**Preferred language** was recorded on the profile and read by nothing, and it does not and will not
change the language of the interface: the game is written in English. What it can do is the thing
football does - a dressing room speaks one language. `src/manager-character.js` maps each country to
its tongue; the first appointment compares it with the manager's, and moves dressing-room trust by
four (`LANGUAGE_AT_HOME`) or three (`LANGUAGE_FOREIGN`), with a line in the post either way: *"The
dressing room speaks Spanish; you work in French. Your first talks go through the assistant until the
words land."* The select carries a title saying exactly that, so nobody buys a translation that is
not for sale.

**Personality** was a locked tab, because the game only knew a manager's style after a dozen press
answers and there was nothing honest to put behind the lock. It is now a real section with two
choices - how he carries the job (players / board / press / even-handed) and how he takes the
microphone (open / guarded / straight) - and each states the readings it moves at kick-off. The
numbers are the three the career already keeps and the press room already moves: board confidence,
supporter confidence and dressing-room trust. Media reputation is deliberately not on the list: that
is what a record has earned (`manager-standing.js`), and a form cannot award it. The two tests that
guard that sentence caught the first draft trying to, which is the system working.

**The face leaves the create screen.** It was already in the office header and the manager file. It
is now in the press room - the conference presenter and the press-desk header - and on the news wire:
a story filed under the manager's own name carries his portrait in the byline badge instead of a
desk initial, so "Ama Mensah has stepped down as manager of Harbour FC" is illustrated by the man it
happened to. `test/manager-face-surfaces.test.cjs` pins the bank, the frames, the press room and the
wire.

Not done: the bank is six men and four women, because image generation is capped at ten per turn. Two
more portraits would even the set, and `m4`/`m5` were shot tighter than the rest (66% of the frame
against 56%), so their heads still read a shade larger than the others - the frame table absorbs it in
thumbnails, but a re-shoot would fix it properly.

## 42. The portrait is a photograph again

The create screen drew the manager's bust with a radial gradient burned in behind it - a fade from
`#0b0807` at the corners to nothing at the face - plus a CSS mask on the container. The intent was to
dissolve the studio backdrop into the dressing room. What it actually did was shade the face, soften
its edge and leave the bust floating, half-cut, under the Appearance picker: the screen showed a photo
that had been smudged to fit rather than a photo that fits.

The portrait is now one plain `<svg><image>` with no gradient, no mask, no drop shadow and no blur.
The create screen frames it as a card - 3:4, hard 13px corners, a hairline border - sized with
`min(29vh, 262px)` so it never runs under the panels at 1440x900, 1280x720 or on a phone, and it sits
at the top of the scene like a photograph pinned to the wall.

Two pieces of maths keep ten different photographs looking like one set:

- `frames.json` now records `head` as well as `frame` - how much of the portrait's height the head
  fills (0.56 for most, 0.58-0.66 for the four shot tighter). `faceScale()` renders the card's
  photograph at `0.56 / head`, clamped to 0.70-1.08, so a head that was shot larger is shown smaller.
  The card itself never changes size: `--k` shrinks the image inside it and the studio's own backdrop
  fills the difference, so switching faces does not make the frame jump.
- Thumbnails no longer crop the head square into a 3:4 tile, which pushed chins to the edge on the
  tight shots. `portrait(p,'head')` now takes a 3:4 window *centred on the head* and sized from
  `head` so every head fills about 62% of it - the same window shape as every tile it lands in, so
  nothing is cropped twice. The Appearance strip keeps the full bust, which is the framing the user
  picked out of their screenshots: a clean square bust on a dark field.

`test/manager-face-surfaces.test.cjs` now reads the new table shape and asserts the photo treatment:
no `radialGradient`, no `mask-image`/`drop-shadow`/`blur` on the figure, a 3:4 card, an image that
scales inside a fixed frame, and a thumbnail window sized from the head. Suite: 727 passing.

## 43. The manager has a family, and everyone has a face

Ten things came back from the create screen, and they were mostly the same complaint: the file looked
like a form that had been switched off, and the people in it were names rather than people.

**The tabs.** `cv2-navbtn` gained a hover state and a real current state, and `#careerEntry` stops
overriding either. A tab that is not open is dim, not disabled: every one of the five sections opens
with a click or with Next, and the open one keeps its red fill and its red edge on hover instead of
losing them.

**Personality.** The old panel was two lists of radio rows. The new one is two acts. *The job* is a 2x2
grid of temperament cards, each with its own icon, its one-line reading and the signed deltas it moves
(`+8 dressing room`, `-3 board`). *The microphone* is three press tones as horizontal cards. Both are
`role="radiogroup"` over real radio inputs, so the keyboard works and the checked card is the only one
with the accent border. A footnote says the same thing the engine does: these name where you start, not
where you end up. The panel measures 427px of content in a 427px window at 1440x900, so nothing is
clipped; at 1280x720 it scrolls and says so.

**The double reload.** `src/offline.js` reloaded on every `controllerchange`, which on a first visit
fires when the new worker claims the page - so the splash reloaded, then the reloaded page registered
again and reloaded a second time. It now reloads once per build, and only when the page was already
under a worker (`navigator.serviceWorker.controller` at load), keyed on `tl.shell` against
`meta[name=tl-build]`.

**The long bar.** `.cv2-foot` lost its border and its background. The step rail, the Continue button and
the promise line are still there; the box drawn around them is not.

**Home Nation.** The ⓘ is gone. The label carries a dotted underline and the whole row - label, flag,
select - opens the country page; the `<select>` itself still works when you hit it directly. The country
page has a Back to the file link at the top, so no detail screen is a dead end any more.

**True copy.** `src/world-lore.js` was invented prose and is now generated from verified material:
20 nation stories (the Football League's 1888 founding, the FA Cup's 1872, the 1966 final, the 92 clubs,
the Boxing Day fixture list; Brazil's 1970 side and the *jogo bonito*; Nigeria's 1994 squad and the
domestic league's travel problem, and so on) plus 290 district lines, five per nation, keyed by town.
`fa-season.identity()` now resolves a town through `placeOf(nation, town)` instead of a positional
index, so the right ground and the right street appear for the right club.

**Life and Interests.** Choosing Married now builds the household instead of leaving a counter. The
spouse takes the manager's surname rules and the opposite gender, the children take the manager's
surname, the parents take it too, and every one of them is seeded from the manager's own name
(`name:spouse:0`, `name:kid1:0`, `name:mum:0`), so the same file always produces the same family and a
different manager produces a different one. Each person has a shuffle that rolls a new name and a new
face without losing the others, children can be added, removed or typed in, and each child picks Girl
or Boy. The children sit in a two-column grid, the parents sit side by side, and the whole household is
only visible when Married is chosen. `manager-life.IDENTITY` carries `family`, `household.spouseOf()`
returns the spouse the manager named (not a random woman from the household seed), and the pronouns in
the household scenes now follow the spouse's gender.

**Faces for everyone.** `src/characters.js` is a new engine: a flat illustrated portrait, seeded by
`TLData.seedFor`, with skin, hair style per gender and age, brows, eyes, nose, mouth, facial hair,
glasses, jewellery and a shirt, drawn inside a 120x140 viewBox. `TLCharacters.avatar({seed, gender,
age, name, role})` returns one `<svg class="tl-avatar">`, `name()` returns a first and last name per
language group. It is compiled into the single file and used wherever the game shows a person who is
not one of the ten photographs: the woman at the supporters' corner, the household partner, the
children on the family page, the people in the notebook, and every avatar in the relationships desk
(which already routed through `TLDistrictCircle.portrait`). The create screen's family uses the same
engine, so the wife a manager names is drawn identically on the form, at home, and in the family tab.

**Scrolling the file.** The panel is now a flex column with an inner `.cv2-scroll` and a footer strip
that appears only when the section is taller than the panel: `More below`, with a chevron, that scrolls
a screenful and removes itself at the bottom. Before this, a long section simply ended at the panel edge
with no sign that anything was underneath.

Tests: `test/create-manager.test.cjs` keeps its `name="count"` contract (the stepper is a real number
input between the minus and plus buttons, and the caret is restored after the redraw), and
`test/manager-character.test.cjs` now asserts the new hooks (`name="temperament"`, the two radio
groups, `chip(x.note)`, `.cv3-quad`/`.cv3-delta`). `test/character-avatars.test.cjs` is new: one seed
draws one face twice, siblings never share a name, the engine is in the build, every person surface
draws through it, and the family named on the form keeps its names and faces in the career. Suite:
732 passing, build 10746.1 KiB.

**A character foundation, not a finished look.** The avatar engine was rewritten around the seam a 3D
renderer will need: `TLCharacters.spec(key, hints)` returns plain, versioned JSON about a person (skull,
jaw, cheekbones, eyes, brows, nose, mouth, ears, asymmetry, marks, hair, beard, age, light), and
`TLCharacters.head()` is only the SVG skin over it — `render.svg(spec)` takes a spec with no key at all,
so a future `render.gl` replaces one function and no screen changes. Identity is now canonical:
`keyFor(kind, id)` for the key, `hintsFor(name, hints)` for the description, and gender derived from the
first name, so two screens that know different amounts about a person still draw the same person. Faces
are built from six heritage tables keyed to the twenty nations (skin ramps with undertones, hair colours,
nose/eye/lip tendencies, with a minority of each population crossing into another), one clockwise face
contour, hair drawn as a mass behind the head plus a cap whose lower edge is the hairline, a beard
clipped to the face so it follows the jaw without covering the lips, and lips mixed from the skin toward
blood red so every complexion keeps its own mouth. The clubhouse rows stopped printing initials and now
draw the same engine inline at every size — squad, staff, press, board, recruitment, medical,
development, match reports — with one deliberate exception: the manager himself keeps his photograph, so
his row shows the same face as his own file. Journalists in the press room, players in the district
notebook, local contacts in the circle and agents at the contract desk are keyed the same way. Agents are
now people: `TLContracts.agentOf(player)` returns one named agent, with an id and a face, for every
represented player, while `representative()` still answers with the firm because that is what saves
store. `test/character-avatars.test.cjs` grew to eight tests (determinism, the JSON spec seam, the cache,
240 unique drawings, heritage spread, name-derived gender, canonical keys, the single-file build). Suite:
735 passing, build 10768.7 KiB.
