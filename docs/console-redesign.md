# The console redesign: the language (25 November 2026)

This is the contract for the redesign that starts at the front door. It fixes the language before any screen is
repainted, so thirty seven destinations cannot drift apart. Where it disagrees with older CSS, this wins, and the
older CSS is deleted as each screen moves.

## What the owner decided

- **Look and flows.** The visual language changes, and the shell, the navigation and the daily loop are rebuilt
  around it. The game logic is not rewritten.
- **Start at the front door.** Splash, career centre, manager file, world guide.
- **Game console feel.** Hardware, HUD, drawn scenes, chunky numbers, motion that reports state.
- **Two deliberate layouts.** The phone is composed for the phone, not a desktop squeezer.

## The three ideas

1. **The screen is a viewfinder.** Full bleed art, or a drawn scene, sits behind the interface. The interface floats
   on the image. There is never a web page inside a frame.
2. **The HUD is the interface.** Money, time, energy, standing and dates read like instrument readouts: a small caps
   label above a large tabular figure, with nothing drawn around either. Proven on the district screen.
3. **One focus.** A console always has a cursor. Exactly one element on a screen is the thing to press, and it is
   lime. Everything else is quiet type. If the eye cannot find the cursor in one second, the screen is wrong.

## Tokens

**Colour roles, four and no more.**

| Role | Value | Use |
|---|---|---|
| Ink | `#07131e` | the ground, page and scene shadows |
| Action | `#d7f889` | the one primary action, and "you are here" markers |
| Information | `#91e2d4` | state, selection trails, links that are not actions |
| Attention | `#a8bdf5` | warnings, deadlines, anything the player must notice |
| Neutrals | `#f1f8ec` to `#7d968c` | type, in five steps: display, body, meta, quiet, ghost |

No gold, amber or brass. No second accent invented for a new screen.

**Type. Inter variable, one family, retired alternatives.** The condensed face (Barlow Condensed) leaves the product,
not only the world screens: it is the face the owner rejected.

| Step | Size and weight | Use |
|---|---|---|
| Display | clamp(34px, 4.4vw, 56px), 750, tracking `-0.03em` | the one big line per screen |
| Title | clamp(24px, 2.6vw, 34px), 750, `-0.025em` | section leads, panel heads |
| Section | 22px, 750, `-0.02em` | section heads |
| Body | 13.5px, 1.5, 400 | prose and notes, measure 66ch |
| Meta | 11px, 650, tracking `.16em`, upper case | kickers, labels above figures |
| Figure | 28px, 750, tabular | HUD numbers, money, scores |

**Space.** 4px base. Layout gaps at 24, 32 and 48. Screen gutter `clamp(16px, 3vw, 40px)`. Vertical rhythm is a
single scale: 4, 8, 12, 18, 26, 38, 56.

**Surfaces, three devices.**

1. **The photograph.** A cinematic still carries the screen. This comes first, always.
2. **The glass.** A translucent panel that holds an object: a hub, a continue block, a tile. Panels may carry a
   hairline at 13 per cent white and a matched corner radius. This is the owner's ruling of 25 November: cards are
   fine where the whole screen is beautiful. The earlier ban on cards and borders is relaxed by that answer, and the
   flat variant is kept behind `#careerStart.is-flat` in case they want it back.
3. **The grid.** Tables, and only tables, keep ruled rows and cells. A rule used as decoration is still wrong.

**Motion, six named moves and nothing else.**

| Name | What it does | Time |
|---|---|---|
| `boot` | the logotype and the first screen settling in | 420ms |
| `advance` | a screen entering: 8px rise and fade | 180ms |
| `focus` | the cursor moving between targets | 120ms |
| `tick` | a figure changing | 90ms |
| `press` | a button acknowledging a press at scale `.985` | 60ms |
| `whisper` | ambient drift in a scene image | 40s loop |

`prefers-reduced-motion` turns all six into instant states except `whisper`, which stops.

## The world

Twenty nations, each a close cousin of a country you already know: Vasmark, Avrenne, Caltera, Norvenne, Ambara, Kavora,
Sondala, Zeyra, Ardenia, Costera, Vespara, Islena, Kaitan, Soraya, Namsan, Belcrest, Verdanza, Altamira, Pampura, Marenya.
The spelling is ours, the flags are drawn from a spec of bands, a canton and one emblem in `src/meridian.js`, and the
five towns of each nation carry clubs that belong to it. Recognition first: a player should place Ambara or Vasmark at a
glance from the code, the flag and the cities.

## The imagery

This is a game about a beautiful life in football, so the pictures are bright, wealthy and inhabited: a stadium plaza at
golden hour with fans walking in, a sunny training ground, a boardroom with a stadium in the window, a perfect pitch
under a white roof, a gleaming trophy hall, a coastal skyline. Register: sunlight, clean lines, generous space, no
readable text and no logos in frame. Nothing in the set may read as hardship; that reading was rejected outright.

The main menu background is the owner's own still, supplied directly and kept at `src/media/world-hero.jpg`: a manager on a
bridge above a stadium district at golden hour, the crowd arriving below. The rest of the set is generated in that
register. They live in `src/media/world-*.jpg`, sized for their job (760 by 507 for thumbnails, 1680 wide
for the hero) and embedded once each by `build.cjs`. They are the reference's register, not the reference's pictures.

**Fonts.** Inter carries every word of the interface. Kalam 700 is used for exactly one thing, the painted third line
of the main menu headline, because the reference's accent line is a brush script and nothing in the build had one.

## The kit

Nine primitives, no more. Every screen is assembled from these, so a new screen cannot invent a tenth.

- **Kicker.** Small caps label, at most one per block.
- **Display.** The single big line, once per screen.
- **Figure.** Label above figure. Used in rows on the glass.
- **Prompt.** The console "press to start": key cap, verb, and a breathing underline only on the splash.
- **SlotRow.** A saved career or a selectable record: portrait or crest, name, club, date, last played.
  Focusable, full width, no background.
- **Action.** One lime button, plus ghost text actions beside it.
- **Scene.** Full bleed media, gradient, time tint, optional HUD.
- **Rail.** Destinations: a vertical list on desktop, a horizontal strip on the phone.
- **Table.** The ruled surface, for standings, ledgers, fixtures.

## The front door, screen by screen

### 1. Boot
The entry room in the dark, drifting (`whisper`). Bottom left: the logotype and the build stamp in ghost type.
Bottom right: `Press to start` with a key cap, settling with `boot`. Nothing else on screen, no menu, no buttons
in the corner. Phone: logotype top left, the prompt pinned to the bottom as a full width tap target, safe area
respected.

### 2. Career centre
The console save select. The most recent career is focused, named in the display step, with its club, its date
(`13 Nov 2027`) and its hours. Other careers sit under it as `SlotRow`s, dimmed. `New career` is a ghost line at the
foot. No card, no table. Phone: the same list, 64px rows, one thumb reachable primary pinned at the bottom.

### 3. Manager file
Character creation. Desktop: the portrait large on the left third, studio controls as two columns on the right,
the portrait updating in place as faces, hair and accessories change. Phone: a fixed portrait band under the header,
controls scrolling beneath, one action at the foot.

### 4. World guide
The dossier stays (owner's decision): two panes, continent rail, nation list, dossier. Console framing means the
continent rail is `Kicker` lines, nations are focusable rows with a lime edge on the chosen one, and the story types
at 118ms per word. No stage, no wipes, no timer bar. Phone: the list is full width, the dossier replaces it on
selection and a single back line returns.

## Shell rules

- One lime element per screen. The lime is the action, or the "you are here" marker, never both.
- Every screen states where you are in one line of `Kicker` at the top left, and its name once in `Display`.
- Numbers are tabular, and in columns they align right.
- Chronology reads `13 Nov 2027`. Machine readable dates live in `<time datetime>` only.
- Nothing is drawn around content. No card, no frame, no rule outside a table.
- Copy keeps the voice rules in `world-voice.md`: no dashes, no gold, fiction that reads like a book.

## Order of work

1. **Splash and career centre**, painted with the kit, desktop and phone.
2. **Manager file and world guide.**
3. **Shell chrome:** top bar, rail, the daily desk, the inbox.
4. **The club screens**, then **matchday**, then the last two world layer screens (the Wire, Health and legacy).
5. **Retire the old CSS** as each screen moves: `entry.css`, the `org-*` rules and the `sq-*` rules are deleted
   screen by screen, not left underneath.

**Done so far.** The splash and the main menu (front door) are on this language. The main menu is the composition of
the owner's reference: bar with mark, nav, identity chip and badge, three line headline with a painted accent line,
accent barred paragraph, four hubs with photographs, the continue panel and a strip of photo tiles. On the phone it is
its own arrangement: photograph band, headline, continue at the thumb, hubs with pictures and no sentences, tiles as a
scroll strip.

## The doors

The career centre is a set of doors, and each one has to do the thing its label says.

| Door | Opens | Without the prerequisite |
|---|---|---|
| Continue | the latest career | disabled, "No career on this device yet" |
| New career | the two roads: apply for a job, or found a club | always open |
| Load save | career files: local, recovery, cloud, export | always open |
| Manager file | choose a manager you built, or create one | always open |
| Life | the household page of the latest career | disabled, "Starts with a career" |
| Career | the job market page | disabled, "Starts with a career" |
| Club | the club page | disabled, "Sign for a club first" |
| Saves | career files | always open |

The three career cards open a named page inside the career through the desk's own
`enter(career,{view:{page}})` route, so Life lands on Household and Career lands on the
job market rather than on a separate front door screen. A locked card keeps its card,
its photograph and its place; it loses the arrow, dims the photograph and prints the
reason in the description line. Nothing disappears, because a first timer should see
what the game contains and what it will give them.


## The six beginnings

The career setup is one journey in four steps: Starting ambition, Create manager, Starting circumstances, Confirm and start. A beginning is not a label. It sets the road you take, the money you arrive with, your standing with boards, and whether a board already knows your name.

| Beginning | Road | Starting money | Standing |
|---|---|---|---|
| Start from the Grassroots | found a club | 0.6 of your background pay | 44 |
| Find a Job in Football | apply | 0.8 | 46 |
| Start Unemployed | apply | 0.55 | 40 |
| Manage an Existing Club | apply | 1.25 | 58 |
| Start Your Own Club | found a club | 1 | 50 |
| The Global Journey | apply | 1.5 | 52 |

Starting circumstances then scale what you carry in: money (thin, steady, comfortable at 0.7, 1, 1.5) and where you live (family home, rented flat, your own place at 0.7, 1, 1.3 of the weekly household bill). Both are applied when the career is created, printed on the confirm screen before you begin, and stored on the profile so the manager file can show where you started and where you live.

Two beginnings need systems the game does not have yet, and say so on their cards rather than pretending: staff roles for Find a Job in Football, and short term contracts abroad for The Global Journey. Both open the manager route in the meantime. When those systems exist, the cards stop needing the note.

The six beginnings sit on the owner's overlook: the town below in its evening lights, the ground lit in the distance, the manager looking out at it. It is the page's own photograph, not the shared front door still, and the copy column is graded dark over it so every card and heading stays legible.

The screen itself follows the reference sheet. A bar across the top carries the Touchline 26 mark, the four steps as numbered chips with the current one filled, and Back at the far right. Under it a two tone headline (the last word in the accent italic) and one sentence of lead. Then one row of six cards: photograph above, tick circle in the corner, name, the sentence that describes the start, and for two of them a smaller reach line saying which nearby road opens now. At the foot, the promise that you can change paths later, with Custom start beside Continue. Continue lands on Create manager; Custom start opens the hub of pages.

## Creating the manager

The create manager page is drawn to the reference sheet, colour for colour except the accent, which stays lime: a bar across the top with the mark, the four step rail (step one ticked, step two filled, steps three and four outlined) and Back at the right; the headline Create your Manager at the left with the lime rule and one sentence under it; the Appearance card at the right with its five tabs (Preset, Face, Hair, Beard, Extras) and the portrait carousel with arrows and a lime tick on the chosen look; the manager file below in three columns (the five file sections at the left, Personal Details in the middle, Profile Summary at the right); and the promise bar at the foot with Randomise and Continue.

The manager himself stands behind the cards, head above them and shoulders behind, as the sheet draws him. The room behind is the dressing room photograph, warmed, with the sheet's dark grade so every card reads.

Personal Details holds the sheet's fields: full name, preferred language, nationality, home nation, date of birth with the age beside it, place of birth and gender. Background holds the four work backgrounds, Life and Interests holds marital status and children, and Manager Profile repeats the read only facts. Personality is drawn but deactivated, because there are no traits to choose yet.

Two things differ from the sheet on purpose. The rail separates its steps with dots instead of dashes, because dividing lines are not allowed in this build. The summary lists its four rows without rules between them, for the same reason.

The front door no longer offers two roads. Its tiles that used to promise one now open the six beginnings with the matching card already chosen: Find a job chooses Find a Job in Football, Start a club chooses Start Your Own Club, and the third tile is named Starting ambition.

## Starting circumstances

The circumstances page is drawn to its own reference sheet, the accent the only change: the four step rail with steps one and two ticked and step three filled, Back at the right; the headline Set your Starting Circumstances in two lines with the accent on the last word and the lime rule under it; one sentence on what the choice shapes; and then the sheet's three columns.

The middle column carries the six situations under the headline: Modest Life, Comfortable Start, Family Responsibilities, With a Side Business, High Expectations and A Tough Start. Each row is a radio card with a drawn icon, a title, a single line of copy and a full height photograph at its right end that fades into the card, with the radio itself sitting over the photograph. The card that is chosen fills with lime and its radio carries the lime dot.

The left column carries the manager card, pinned to the foot of the page the way the sheet draws it: the name, the flag and the age of the manager, the licence crest, the chosen starting ambition and the pencil that reopens the manager file.

The right column carries three panels. Your Starting Situation lists starting money, housing, current job, dependants, relationship status and health, with the household photograph fading in from the right. Difficulty offers Story, Balanced, Hard and Legend, each with its line and its information dot. World and Location sets the starting country with its flag, the starting city and the home district, over the city photograph. Money, housing and the cities follow the chosen situation and country, so the panel and the household bill always agree.

Difficulty is honest about what it does: it multiplies the money the manager arrives with, 1.15 down to 0.7, and it moves nothing else yet.

Two things differ from the sheet on purpose. The step rail separates its steps with dots instead of dashes, and the rows and panels are separated by space rather than rules, because dividing lines are not allowed in this build. The row photographs are narrower than the sheet's so that every situation line stays on one line at every window size.

## Confirming the journey

The fourth page is the only one in these five that is read rather than filled in, so it is built as a review: the headline and its one sentence at the left, six cards at the right, and the promise bar across the foot.

The headline is Confirm over Your Journey, the second word in the accent, over the lime rule, with the sheet's sentence below it. The left column is deliberately wide, 40.5 of the 100, so the headline and the sentence sit in open air over the landscape rather than inside a panel.

The manager card comes first and spans both card columns: the portrait, the name, the flag and nationality with the age, and the licence crest watermarked at the right. Below it the cards fall into two columns. Starting Ambition and Starting Situation take the left, Life Circumstance, World and Location and Difficulty the right.

Starting Situation is the busiest card, so it carries six facts, starting money, housing, current job, dependants, relationship and health, spaced at the sheet's generous rhythm over the room photograph. World and Location carries three, the country with its flag, the city and the home district, over the city at dusk. Difficulty prints the level in its colour next to the scales, then the long line the difficulty option carries, which is why each of the four options now has a sentence of its own in `src/ambitions.js` as well as its short line on the circumstances page.

The foot is the sheet's closing promise: the information dot, the sentence that says the settings can still be adjusted in the game, and Start My Journey with the play mark drawn in place. The button submits the same form as every other step, so the last press creates the career it has just described.

Two details are worth writing down because they are not obvious from the sheet. The start button's triangle is drawn rather than typed, because no character survives across both of the build's fonts. And the long lines under Lifestyle, Ambition and Difficulty are allowed to wrap to two lines at narrow windows, but the fact values never do: the facts column gives up width to the photograph before it gives up a name, since a truncated "Unemployed" would be a lie about the starting state.
