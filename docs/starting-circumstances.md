# Starting circumstances, revised

The third step of the entry flow used to offer six situations and a difficulty dial. It now offers
four situations, each carrying real numbers, and no dial. Difficulty only ever moved starting money
by a factor (1.15, 1, 0.85 or 0.7), which is exactly what the money half of a situation already does,
so keeping both meant one screen asking the same question twice.

## The four starts

| Start | Money | Housing | Weekly income | Owed | Standing | Patience |
| --- | --- | --- | --- | --- | --- | --- |
| Modest Life | steady | rented flat | none | nothing | the background's | normal |
| With a Side Business | steady | rented flat | a paid post plus a kit stall trading from day one | nothing | +3 | normal |
| High Expectations | comfortable | owned home | a salaried post, the best paid of the four | nothing | +6 | less |
| A Tough Start | thin | family home | none | arrears, one eighth paid every week from the wallet | the background's | a little more, on the takeover road |

Money and rent are unchanged from before: the situation still sets `money` and `home`, and those are
the factors the household bill and the starting wallet already read. What is new is that the three
non-plain starts now also write `post`, `venture`, `debt`, `connections` and `patience` into the
career (see `src/ambitions.js`, `effectsOf`, applied in `src/manager-life.js` `create()`).

## The questions

**Do the side business, the high expectations and the tough start come with pre-made careers?**
No. A career, in this game, is a club that employs the manager; it still has to be offered and
accepted, and nothing about a starting situation invents one. What three of the starts can do is
pre-arrange *work outside football*: a part-time coaching post, a kit stall, a salaried post. The
manager's own background (Unemployed, Former footballer, Former international, Corporate official,
Community coach) is chosen one step earlier and a situation never overwrites it.

**With a side business, does he genuinely get a job and extra income at the start?**
Yes, and it is the clearest difference between that card and Modest Life. The post pays every seven
days from day seven (`enterprise.post.weekly`), and the kit stall is already open: it pays weekly
takings through the same settlement the player would get if he had paid the setup cost himself,
flagged `inherited` so nothing is charged for it. Modest Life has neither. He starts with a cushion
and must find shifts, then a club, before money arrives on its own.

**Why is it High Expectations if he already has good finances and connections?**
Because the expectation is the price of the advantages, not a contradiction of them. He starts on
1.5 times the money, owns his home, carries six points of standing and the best paid post of the four.
In return the people above him were promised a name: a board that appointed him gives him eight
points less rope (`boardTrust -8` on the takeover road) and founders who backed him expect it to
show (`supporterTrust -8` on the own-club road). It is not a harder game; it is a shorter leash.

**Is A Tough Start effectively the hardest difficulty?**
It is the hardest start, by every measure that bites early: the thinnest wallet, a family sofa, no
post and arrears that take money out of the wallet every week until they are gone. Miss a payment
and five per cent of it is added to what he owes. It is not a difficulty setting, though: it changes
the first weeks, the letters and the pressure, not the maths of the whole career. That is why the
dial could go: the four starts are the difficulty, and they say so in numbers on the screen.

**How does any of this change between managing an existing club and starting your own?**
The personal half does not change: a post pays the same, a stall trades the same, arrears are owed to
the same people. What changes is who holds him to the start he chose.

- Takeover road (`path: 'apply'`): a board appointed him. The board carries the wage bill and the
  expectation, and a bad run costs him the job. High Expectations lowers `boardTrust`; A Tough Start
  raises it slightly, because a manager who has already survived something is given a little longer.
- Own-club road (`path: 'found'`): there is no board above him, so nobody sacks him for a bad month.
  The founders' committee, the supporters and the district hold him to it instead, and every bill is
  his. High Expectations lowers `supporterTrust`; the arrears of A Tough Start compete with the club's
  first bills, which is why the same situation feels heavier when he owns the club.

The screen says this in the "Your Road" panel, which changes with the ambition rather than asking for
a difficulty.

## On the screen

- The four cards are the choice and nothing more: an icon, a name, a line and a photograph. The
  numbers each start changes are in the panel beside it, so the list stays readable.
- Only the controls that carry no words hold a caption: the pencil (what it changes, and that the
  file is kept) and the two i-in-a-circle marks on the home district and the road. Hover or keyboard
  focus opens one caption for the whole flow, placed by script outside the panels that clip their own
  photographs, so nothing is swallowed by an overflow rule.
- A chosen card keeps its red gradient under the mouse, on keyboard focus and while pressed. The
  global `#careerEntry button:hover` rule used to win over the selected state.
- Difficulty is gone: no panel, no handler, no factor in the starting money, no mention on the
  review. Old saves that carry `difficulty` simply ignore it.
- **Save and continue** is the button on the Create Manager page, because that is the page that
  creates the thing worth keeping. It validates the file, writes the manager profile to
  `touchline.manager.draft.v2` on the device, and only then opens the circumstances. Starting
  Circumstances is simply **Continue**; it still writes the profile before it moves on, so a manager
  edited with the pencil on that screen is not lost either. The review is the last step and starts the
  career.
- **Back walks the flow backwards.** From the circumstances it returns to the manager page on the
  same section it was left on, with every field as it was, and from the review it returns to the
  circumstances with the situation still selected. It never drops the player on the manager picker.
- A manager saved this way is offered in the picker on the Create Manager page ("Saved managers"), so
  a profile can be reused for another career without being rebuilt. The picker and the Manager file
  screen both mark a profile saved without a career and both can **delete** it, after a question.
  Deleting a profile never touches a career: a career that has started keeps its own copy of its
  manager inside its save, and careers are deleted only from Local saves.

## On a phone, and after a reload

The onboarding is a desktop sheet that had to stop pretending a phone is a wide screen. At 1080px and
below the columns stack, and the promise bar stops being sticky: it is the last thing on the page
instead of a translucent strip lying across the panels. At 620px and below the long promise sentence
and its icon are dropped, and the action becomes a full-width button. The cloud, full screen and new
tab utilities are hidden everywhere in the flow; they belong to the door and the desk, not to the
middle of a form. Fact labels are allowed a second line rather than being cut to
"Relationship Stat...". Both the circumstances and the review scroll their whole content at every
width, which was checked at 390x844, 768x1024, 1024x768, 1280x800 and 1440x900.

Reloading is now part of the contract. The splash belongs to the career centre: it is the only place
that opens at the door, because it is where the flow ends. Every other screen of the flow writes
itself to `sessionStorage` under `touchline.entry.flow.v2` as it paints (and again as the player
types), carrying the ambition, the club, the league, the circumstances, the path, the manager file and
the section. On load, `flowRead()` puts all of it back and renders the screen that was open; only when
there is nothing to come back to does `splash()` run. The scope is the tab: a reload of the tab
resumes, a new tab starts at the door. Reaching the career centre, or creating the career, clears the
record, so the next visit begins with the ident.
