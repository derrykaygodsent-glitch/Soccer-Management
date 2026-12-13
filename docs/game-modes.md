# The six beginnings, designed as six games

Every player picks a starting ambition before the first day. Today that choice changes money,
reputation and one line of opening mail — the road underneath is the same two roads (`found`
or `apply`). This note designs each beginning as **its own game**: what you are looking at on
day one, what you can actually do, what you are judged by, and what ends the run. Section 7
says exactly what is built and what is still design.

The rule for all six: the touchline gives you the score, the social world gives you the people
who make the score possible. No beginning should be a reskin of another.

**And nothing below is a script.** The day-one paragraphs describe the *situation* a beginning
puts you in, not a sequence of events every player will meet. Once you are in it, the desk offers
what that situation makes possible this week — a rotating, career-seeded table of goals — and you
choose three to chase. Two managers who pick "Start from the Grassroots" will not see the same
list, the same order, or the same outcomes; the sections below are therefore written as *what the
beginning asks of you and what judges you*, never as chapters. Boards demand a league position;
an owner answers to nobody but the club's life.

---

## 1. Start from the Grassroots — the founders' game

**Day one.** No club, no players, no ground. A founders' file, a district, and neighbours who
know your face. Your household account is real and thin.

**What you do.** Walk the district for trialists (each one has a day job, so availability is a
weekly rota, not a transfer list); borrow a pitch from the council; raise the L5,000 filing fee
through gate collections, a sponsor from the high street, and your own pocket; sit an FA hearing
that asks about facilities, safeguarding and a treasurer.

**What judges you.** Not a board — a committee of founding members. Their trust is built from
turning up, paying bills on time and not losing 5–0 in public. The league table is the only
scoreline that matters, and it starts at the bottom of the pyramid.

**What ends the run.** Running out of money before the hearing; a failed hearing twice; losing
the committee. The league itself stays closed until the club exists: no board hires a founder who
has not founded (`leagueGate`). Promotion out of the bottom division opens the next chapter: wages, contracts,
a real transfer window.

**Which systems carry it.** `register`/`draft`/FA hearing, `Field` trials with travel cost,
`Household` reserve, gate receipts on friendlies, `TLConfidence` (committee variant),
`TLPreSeason` for the first pre-season.

---

## 2. Find a Job in Football — the staff game

**Day one.** Employed by a club, but not as the manager: an analyst, a scout, a youth coach.
You have a desk, a boss and no authority.

**What you do.** Produce work that the manager can ignore or use: opposition reports before
matches, scouting lists, training-block plans. Every piece of work is scored by whether the
first team's results move after it. Reputation accrues through the people you persuade, not the
tables you top.

**What judges you.** Your head of department's trust, the number of your recommendations that
were adopted, and the club's results in the games your work touched.

**What ends the run.** Being blamed for a bad run, or being offered the manager's job — which
is the point. This is the deliberate slow road into `apply`: you arrive at a vacancy with a
reputation built rather than claimed.

**Status.** Built (`src/staff-career.js`, `TLStaffCareer`, §16 of the integration plan). The
backroom desks open this week's vacancies, a department answers the application, the piece on the
desk is adopted or shelved on reputation and trust, and the reviews blame a fall in the table the
world can check. Three blames end the post; enough used work in front of a managerless board is
the job itself, accepted through the ordinary offer route. The ambition card now reads: "Analysis,
scouting and coaching desks are open now... the manager's job at that club is the way out." 

---

## 3. Start Unemployed — the survival game

**Day one.** No club, no income, an open calendar and every door shut. Household bills land
every seven days whether or not anybody answers your application.

**What you do.** Apply to vacancies and wait — applications are cheap, interviews are not:
travel to another district costs money you do not have. In between you take district work
(a shift at the market, coaching a school side), keep the household solvent, and decide whether
to take a job beneath you or hold out for one that fits.

**What judges you.** Money and patience. The game tracks how long you stay solvent, how many
doors you knocked on, and whether the job you finally take is one you would have wanted on day
one.

**What ends the run.** The household account failing — three weekly bills the reserve cannot cover
and the home goes with the career (`TLLegacy.collapse`) — or accepting a post. Time spent unemployed is remembered: clubs ask about the gap at interview.

**Which systems carry it.** `jobApplications` and interview mail, travel cost in `Field.quote`,
`District` jobs and shifts, `Household.settle`, `Promise`/press reputation.

---

## 4. Manage an Existing Club — the inheritance game

**Day one.** A badge, a board, a squad you did not choose and an expectation you inherit. The
board's target comes from the club's stature, not from your ambition.

**What you do.** The full management loop immediately: pick a captain, set the shape, survive
the transfer window with a budget that is already spent, handle the two players whose contracts
expire in ten weeks, and answer for the board's target every Sunday.

**What judges you.** Board trust against the expectation set at appointment; the dressing room
(captain, cliques, minutes); the supporters (style as much as points).

**What ends the run.** Falling far enough below the target for long enough. Sacking is a scene,
not a menu: the board meets, the press writes, and your record travels with you.

**Which systems carry it.** `TLConfidence.expectation`, `TLBoard` meetings, `contract-queue`,
`TLDynamics` (dressing room), `TLPress`, `TLSeasonLedger` for the verdict.

---

## 5. Start Your Own Club — the project game

**Day one.** Money and a name, no history. This is grassroots with capital: you choose the
town, the badge, the colours and the first five signings.

**What you do.** Spend deliberately: a ground, a coach, eleven players, and a reserve for the
first winter. You are owner and manager, so the board is you — the pressure comes from the
accounts and from the town.

**What judges you.** Solvency, promotion, and whether the club still exists in five years.

**What ends the run.** Insolvency, or the club outgrowing you.

**Status.** The founders' file and the FA hearing exist; what is missing is *capital* as a path
difference (grassroots has none, this one has some) and an owner's dashboard (equity,
directors, ground ownership — `board-room`/`club-estate` already hold most of it).

---

## 6. The Global Journey — the travelling game

**Day one.** Freedom: no club, some money, a passport and a world of vacancies. Nothing ties
you to your home country.

**What you do.** Take short-term work wherever it is offered — a second-division side in another
country, a national youth post, a rescue job in March. Moving costs money, adaptation costs
points, and every country you manage in writes a line in your record.

**What judges you.** Range. The game counts countries managed, matches abroad, and whether you
left each club better than you found it.

**What ends the run.** A career that never settles, or one that settles too early.

**Which systems carry it.** `atlas` nations and clubs, `apply` across nations, travel and
relocation costs, `formerClubs`, press reputation crossing borders.

---

## 7. What is built now, and what is next

| Beginning | Road | Day-one state | Questions the situation asks | Still to build |
|---|---|---|---|---|
| Grassroots | `found` | founders' file, thin cash | register the club, raise the fee, win a match, sign players, keep the household afloat | committee trust, rota-based availability |
| Find a job (staff) | `apply` | open file | a backroom desk, work that gets used, reviews that blame or praise, the manager's job at the end | more roles (physio, set-piece analyst), the department's own agenda |
| Unemployed | `apply` | no club, bills weekly | a job, an interview, solvent weeks, a move abroad | the sacking and eviction scenes that follow a collapse |
| Existing club | `apply` | immediate vacancies | the board's target, first win, top half, wage bill, dressing room | sacking scene |
| Own club | `found` | founders' file, capital | profit, a sponsor, owning the ground, signings - plus *no* board target | owner dashboard, capital as a difference |
| Global | `apply` | open file, travel | a job, a job abroad, a second country, wins away | adaptation, short-term contracts |

Nothing in that column is a chapter: the goals listed are examples of what the situation can
offer, and which three appear on any given morning is decided by the career (see §0 and
`src/event-deck.js`). The engine is `src/career-path.js` (`TLCareerPath`) for goals and
`src/event-deck.js` (`TLEvents`) for what happens to you, tested in
`test/career-paths.test.cjs` and `test/event-deck.test.cjs`. The three rules that make the
beginnings bite - a founder is not hired into the league before he has founded a club, a survival
household that misses three weekly bills ends the career, a travelling manager pays to move
country - live in the same module (`leagueGate`, `relocation`, `moved`) and are tested in
`test/beginning-gates.test.cjs`. It is additive: a career that
predates it starts with an empty goal list and an empty event log, and adopts both on the next
morning; a career whose ambition is unknown falls back to the road it is already on.
