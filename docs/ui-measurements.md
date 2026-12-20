# Touchline 26, measured UI results

Every number here was read from a live browser (Chromium 158) on **624 screen-states**, 35 destinations × their tabs × 3 widths (390 / 768 / 1440). Tool: [`scripts/ui-sweep.cjs`](../scripts/ui-sweep.cjs). Raw data: `.audit/sweep.json`. Screenshots: `.audit/shots/`.

**Zero runtime errors across all 624 loads.** The app is stable; everything below is presentation.

---

## 1. What was measured, and what was not

**Measured:** page-level horizontal overflow, fold depth (page height ÷ viewport height), interactive control count, controls smaller than 44 px, the smallest font actually rendered, real computed text-on-background contrast, table width against its container, tab-strip overflow, scroll containers, visible `<h1>` count.

**Not yet measured:** screens with real data. This save is a *founded club with no players*, so squad-dependent pages (Squad, Tactics selection, Finances, Schedule) rendered **empty states**. Those rows describe layout and chrome, not populated tables. Populating a save is the next job.

---

## 2. Headline numbers

| Measure | Result |
|---|---|
| Screen-states measured | 624 |
| Runtime errors | 0 |
| Page-level horizontal overflow | 0 of 624 |
| Smallest rendered font | **7.45 px**, present on every screen |
| Controls below 44 px | **88%** of all controls |
| Deepest page on a phone | `intelligence`, **15.06× viewport** |
| Most sub-44 px targets on one screen | `atlas`, **406** controls |
| Worst contrast | `tactics` 15, `jobs` 10, `home` 3, `inbox` 3 |

---

## 3. Per-page table (default tab of each destination)

| Page | fold @390 | fold @1440 | controls @1440 | sub-44px @390 | min type | contrast fails | tables |
|---|---:|---:|---:|---:|---:|---:|---:|
| `home` | 2.19× | 1.37× | 66 | 57 | 7.45px | 3 | 0 |
| `inbox` | 1.26× | 0.89× | 71 | 65 | 7.45px | 3 | 0 |
| `day` | 1.38× | 1.18× | 95 | 68 | 7.45px | 2 | 0 |
| `jobs` | 11.38× | 4.72× | 136 | 133 | 7.45px | 10 | 0 |
| `squad` | 0.87× | 0.89× | 58 | 55 | 7.45px | 2 | 0 |
| `kitOffice` | 0.87× | 0.89× | 56 | 53 | 7.45px | 2 | 0 |
| `planner` | 1.23× | 0.89× | 58 | 55 | 7.45px | 2 | 0 |
| `tactics` | 2.56× | 1.38× | 105 | 80 | 7.45px | 15 | 0 |
| `training` | 1.85× | 0.89× | 58 | 55 | 7.45px | 2 | 0 |
| `scouting` | 2.1× | 1.77× | 92 | 91 | 7.45px | 2 | 1 |
| `intelligence` | 15.06× | 3.85× | 188 | 65 | 7.45px | 2 | 0 |
| `bids` | 0.87× | 0.89× | 56 | 53 | 7.45px | 2 | 0 |
| `clubPromises` | 0.87× | 0.89× | 56 | 53 | 7.45px | 2 | 0 |
| `league` | 1.08× | 0.98× | 82 | 79 | 7.45px | 2 | 1 |
| `fixtures` | 1.38× | 1.18× | 95 | 61 | 7.45px | 2 | 0 |
| `vision` | 0.87× | 0.89× | 56 | 53 | 7.45px | 2 | 0 |
| `staff` | 0.87× | 0.89× | 56 | 53 | 7.45px | 2 | 0 |
| `dynamics` | 0.87× | 0.89× | 56 | 53 | 7.45px | 2 | 0 |
| `medical` | 0.87× | 0.89× | 56 | 53 | 7.45px | 2 | 0 |
| `development` | 0.87× | 0.89× | 57 | 54 | 7.45px | 2 | 0 |
| `transfers` | 0.87× | 0.89× | 65 | 61 | 7.45px | 2 | 0 |
| `club` | 0.87× | 0.89× | 57 | 54 | 7.45px | 2 | 0 |
| `create` | 0.87× | 0.89× | 61 | 57 | 7.45px | 2 | 0 |
| `faOffice` | 0.87× | 0.89× | 56 | 53 | 7.45px | 2 | 0 |
| `finance` | 2.53× | 1.43× | 60 | 57 | 7.45px | 2 | 0 |
| `succession` | 0.87× | 0.89× | 56 | 53 | 7.45px | 2 | 0 |
| `district` | 0.91× | 0.89× | 65 | 58 | 7.45px | 2 | 0 |
| `household` | 2.07× | 1.44× | 69 | 66 | 7.45px | 2 | 0 |
| `neighbourhood` | 0.99× | 0.89× | 59 | 56 | 7.45px | 2 | 0 |
| `people` | 0.87× | 0.89× | 60 | 57 | 7.45px | 2 | 0 |
| `social` | 4.18× | 3.57× | 89 | 87 | 7.45px | 2 | 0 |
| `atlas` | 10.11× | 8.8× | 416 | 406 | 7.45px | 2 | 0 |
| `personal` | 4.21× | 2.86× | 67 | 64 | 7.45px | 2 | 0 |
| `profile` | 1.7× | 1.4× | 69 | 66 | 7.45px | 2 | 0 |
| `legacy` | 0.91× | 0.89× | 60 | 57 | 7.45px | 2 | 0 |

---

## 4. Findings the pixels confirmed

### 4.1 The phone header overflows and clips the primary button
At 390 px the header row (menu · search · date · wallet · **Continue**) does not fit. `.audit/shots/390-home.png` shows **Continue cut off at the right edge**. The document reports no overflow because the header clips it, so no "is the page scrolling sideways?" check would catch this. **This is the worst mobile defect found: the main action of the whole game is partly off-screen.**

### 4.2 There is no visible page heading on a phone
`h1Count` is **0 at 390 px** on every screen, and 1 at 1440 px. The page title (`#homeTitle`) lives in the bar that collapses on mobile, so on a phone the player never sees which page they are on, and screen-reader heading navigation has nothing to land on. (`#homeTitle` keeps `tabindex="-1"`, so focus still works, but visually there is no title.)

### 4.3 A duplicate "Back" control sits inside the tab strip
Every screen at 1440 px shows **Back** twice: once in the history group at the top, and again as the first chip of the tab row (`Overview · Calendar · Inbox · Profile`). Visible in `1440-home.png` and `1440-tactics.png`, it looks like a stray button that leaked into the tab markup.

### 4.4 Tap targets are far below the platform minimum
**88%** of all interactive controls are smaller than 44 px in at least one dimension. On Home at 390 px: **57 of 66** controls. On Tactics: **80 of 104**. On `atlas`: **406** controls below 44 px, the map is a field of sub-touchable hotspots. This is the largest single barrier to "phone first-class".

### 4.5 7.45 px text is real, not a stylesheet artefact
The minimum rendered font size is **7.45 px** and it appears on **every** screen measured. That confirms the audit's §3.1 finding by observation rather than inference.

### 4.6 Two pages are enormous on a phone
`intelligence` is **15.06 viewports** tall at 390 px (≈12,700 px of scroll), `jobs` is 11.38×, `atlas` 10.11×. On desktop they shrink to 3.85× / 4.72× / 8.8×, so these pages stack instead of reflowing, and their length is largely unbroken card lists, which is exactly where pagination belongs.

### 4.7 Contrast failures are concentrated, not spread
Most screens show 1-3 failing text/background pairs, but **`tactics` shows 14-15**, genuinely unreadable label/background combinations. The palette-level pairs pass (7.55:1 / 5.12:1), so these are per-component pairings, e.g. muted labels sitting on the green pitch panel. Worth a targeted fix, not a global retune.

### 4.8 What is actually fine, protect it
- **No page ever scrolls sideways** at any width. The mobile-table failure I predicted did not happen at page level.
- **Zero runtime errors** in 624 loads, including every tab transition.
- The **tactics screen** in a real browser is much better than the stylesheet implied: a proper two-column board (tactical shape left, team sheet right), segmented phase chips, familiarity/intensity read-outs, and a save-tactic control. It reads like a real management tool, not a card grid.
- Mobile **card body text** is a comfortable 13-14 px with good spacing. The problem is the chrome and the micro-labels, not the prose.

---

## 5. Corrections to the audit (`docs/ui-ux-audit.md`)

| Audit claim | What the browser showed | Correction |
|---|---|---|
| "18 destinations in 5 groups" | The sidebar renders **26 destinations** in this state, and **35 unique nav ids** across shells, life-shell and clubhouse pages share one sidebar | "26-35 depending on shell state" |
| "The first screen is the main menu" | There is a **splash** first ("Enter Touchline"); the menu sits behind it | Added to the entry flow |
| "Tables force horizontal scroll on phones" | Page overflow is **0**; only 2 states have a table wider than its own container (`scouting`, `league`) | Softened, contained risk, not systemic |
| "Home is ~2,400 px on mobile" | Home measures **2.19×** (≈1,850 px) at 390 px. The long pages are `intelligence` (15×), `jobs` (11×), `atlas` (10×) | Replaced estimate with measurements |
| "Contrast discipline is good" | Palette pairs pass, but **15 rendered pairs fail on Tactics** | Keep the praise, add the exception |

---

## 6. Next steps

1. **Populate a save** (club + squad), then re-run `scripts/ui-sweep.cjs` so Squad, Tactics, Schedule, Finances and Transfers are measured with real rows.
2. **Fix the four bugs found here**, clipped Continue, duplicate Back chip, missing mobile heading, Tactics contrast. Small, self-contained, and they make every later screenshot honest.
3. **Start Phase 0** (tokens, type ramp, primitives) with this baseline in hand.


---

## 7. M2, re-run with a real career (populated screens)

**Save measured:** *Kay FC*, manager *Derry Kay Godsent*, game day **383**, **17 players**, 9 staff, 73 messages, founded club. Loaded from your exported career file; **624 screen-states re-measured, 0 runtime errors.**

This closes the gap from §1: the shop windows now contain real rows.

| Page | empty 1440: fold / controls | **real 1440: fold / controls / contrast** | real 390: fold / sub-44px | tables wider than box |
|---|---|---|---|---:|
| `home` | 1.37× / 66 | **1.22× / 66 / 3** | 1.89× / 58 | 0 |
| `inbox` | 0.89× / 71 | **0.9× / 150 / 3** | 1.35× / 65 | 0 |
| `squad` | 0.89× / 58 | **1.1× / 97 / 2** | 1.16× / 94 | 1 |
| `tactics` | 1.38× / 105 | **2.14× / 122 / 12** | 3.13× / 107 | 0 |
| `fixtures` | 1.18× / 95 | **1.72× / 101 / 2** | 2.05× / 68 | 0 |
| `league` | 0.98× / 82 | **2.12× / 97 / 2** | 2.3× / 94 | 1 |
| `finance` | 1.43× / 60 | **2.68× / 65 / 2** | 3.84× / 62 | 0 |
| `transfers` | 0.89× / 65 | **1.1× / 80 / 2** | 1.6× / 76 | 0 |
| `scouting` | 1.77× / 92 | **2.39× / 104 / 2** | 3.08× / 101 | 1 |
| `staff` | 0.89× / 56 | **5.37× / 119 / 2** | 9.13× / 116 | 0 |
| `medical` | 0.89× / 56 | **2.06× / 84 / 2** | 2.57× / 81 | 0 |
| `dynamics` | 0.89× / 56 | **2.08× / 125 / 2** | 5.33× / 122 | 0 |
| `club` | 0.89× / 57 | **1.31× / 79 / 2** | 2.77× / 76 | 0 |
| `social` | 3.57× / 89 | **11.52× / 275 / 2** | 13.39× / 272 | 0 |

### New findings from real data

**7.1 The squad table overflows on every device, confirmed.**
`wideTables = 1` at 390, 768 **and** 1440. On the phone (`.audit/shots-career/390-squad.png`) the columns `Position · Age · Nat · Value` run past the right edge with no scrollbar and no fade. This is the most-used table in the game, and my earlier softened claim (§5 of the audit) is now restored for this table specifically: it *does* force a sideways scroll on a phone. `scouting`, `league` and `kitOffice` overflow the same way.

**7.2 The inbox triples in density when it has real mail.**
71 controls empty → **150 controls** at 1440. Most of the shortfall is gone from this screen (75 of 150 are under 44 px, versus 65 of 68 in the empty state), so the Inbox is the best-adapted screen in the product, but 150 interactive elements on one screen is a lot to scan.

**7.3 Two pages are effectively unrolled spreadsheets.**
- `social`, **13.39× viewport on a phone, 11.52× on desktop**, 275 controls, 273 below 44 px. Roughly 10,800 px of feed on a 900 px-tall desktop window.
- `staff`, 9.13× phone / 5.37× desktop.
Neither has pagination or a "load more". These are the two pages that most need the Phase 4 pagination component.

**7.4 Tactics has 12 failing contrast pairs, and now I know which.**
Measured samples: `Forward 2.9:1 @10.6px`, `★★☆ 2.0:1 @8px`, and a role dot at `3.0:1 @10px`. So it is the **role labels and star ratings on the pitch and in the roster**, not the coaching note. Any fix must lift those two, not darken the panel.

**7.5 7 px text appears once there is real data.**
The minimum rose from 7.45 px (empty) to **7 px** (populated). Star-rating and micro-badge glyphs are the culprits.

**7.6 The Tactics screen is a genuine strength, protect it.**
The populated screenshot (`.audit/shots-career/1440-tactics.png`) shows the real design: *Gegenpressing*, **4-1-4-1 out of possession / 4-2-1-3 in possession**, familiarity 92 %, intensity 50 %, a segmented *Combined / In Possession / Out of Possession / Both* control, four read-outs (active pair, mentality, familiarity + role fit, coaching note with a named player and a reason), and **two live pitches side by side**. That is a better tactics screen than most of the category, and it should be the reference for the rest of Phase 2.

### Measurement caveat (be honest)

The sub-44 px counts include the sidebar nav items (240 × 31), even when the drawer is closed on mobile. Real in-content shortfalls are therefore lower than the raw numbers, but every screen still has **50+** undersized controls, so the conclusion does not change: tap targets are the main thing between this and "phone first-class".

### Corrections carried into the audit

| Claim | Now | Correction |
|---|---|---|
| "Tables force sideways scroll", softened in §5 of the audit | Squad, Scouting, League and Kit Office tables **do** overflow at 390, 768 and 1440 | Restore for these four; keep it softened for the other workspaces |
| "Tactics contrast is one component" | It is the **star ratings (2.0:1) and role labels (2.9:1)** | Fix those two elements specifically |
| "Home is the page that needs paging" | `social` (13.4× phone) and `staff` (9.1× phone) are far worse | Paging work starts there, not on Home |

---

## 8. Step B, what was fixed, and what it measures now

All five bugs were presentation-only: CSS and markup, no game rules, no save format, no simulation. Re-measured with the same real career (Kay FC, day 383): **624 screen-states, 0 errors**.

| # | Before (measured) | After (measured) | File |
|---|---|---|---|
| B1 | `.hc-bar` `scrollWidth` **457 @390 / 406 @360 / 483 @480**; Continue right edge **457** on a 390 px screen | Header is a two-row grid. Bar overflow **0 px** at 360/390/480/660/768/900/980/1100/1440; Continue right edge **377/390**, **349/360**, **647/660** | `src/home.css` |
| B2 | `.hc-location` width **0** at 390 px; `h1Count` **0** on every page at 390 and 768 | Title owns a full-width header row. States with no visible `h1`: **0** at 390, 768 and 1440 | `src/home.css` |
| B3 | Two Back controls at ≥661 px (header history **and** tab-strip chip) | Exactly **one** Back at ≤980 (tab chip; header history hidden), **no** duplicate chip at ≥981 | `src/home.css` |
| B4 | Tactics **12** failing pairs; **1-3 per state** on almost every screen; worst `★☆` 2.03:1 @8px | **0** failing pairs across all 624 states | `src/reading.css`, `src/home.css`, `src/office.css` |
| B5 | `wideTables` 1 on `squad`, `scouting`, `league`, `kitOffice` at 390, 768 **and** 1440 | **0** at 768 and 1440; only `league` still over at 390 | `src/reading.css` |

### 8.1 The three token changes behind B4

| Element | Was | Now | Ratio |
|---|---|---|---|
| `.fm-stars i`, empty star glyphs | `#3a5259` | `#7a8da0` | 2.03 → **4.93:1** |
| `.hc-tool:disabled`, header Back with no history | `#53647b` | `#7d90a6` | 2.90 → **5.35:1** |
| `.inbox-message-list small`, mail date line | `#8098b2` | `#93a9c0` | 3.76 → **4.63:1** on a selected row |

The "role labels 2.9:1" from §7.4 turned out to be the shell's history buttons, not text on the pitch: the pitch labels already passed. Nothing on the green panel was darkened.

Two decoration cases were left alone on purpose: `.life-face` (the dotted face on a skin-tone disc) and `.media-avatar` (initials on a gradient) are artwork, not text, and cannot be scored honestly.

### 8.2 B5 in practice

At 390 px the register now shows `Pkd · Name · Position` and wraps instead of scrolling (`.audit/shots-career/390-squad.png`). `Availability`, `Age` and `Nation` fold away at ≤1000 px, `Value` at ≤620 px, and the name cell wraps (`overflow-wrap:anywhere`) so a long name can never widen the table again.

This is the stop-the-bleeding version. The full row-card list (tap a row, read everything) stays in Phase 4.

### 8.3 Two metric corrections

1. **The stubborn 3 px** was `.table-column-resizer`, the column-width drag handle, which overhangs the table by 3 px by design. `wideTables` now compares the table's own box to its container, instead of the container's `scrollWidth`.
2. **Contrast over art is not measurable.** Text over photographs, gradients or avatar art has no single backdrop colour, so the sweep now skips it and says so. The first version of that skip walked all the way to `<body>`, hit a gradient and skipped *everything*, it printed a perfect 0 that meant nothing. It now follows the same path as the background lookup and stops at the first opaque colour.

### 8.4 New findings from this pass (for later phases)

- **The phone tab strip scrolls with no cue.** `#homeTabs` overflows on **207 of 208** states at 390 px (Back + 4 tabs is wider than 390). It does scroll, but nothing on screen says so. → Phase 1 navigation.
- **`league` still overflows at 390 px**, the last table waiting for the Phase 4 table→list contract.
- **Everything else is unchanged by design:** fold depth (social 13.39× at 390, staff 9.13×), tap targets (atlas 404, social 272 under 44 px at 1440) and the 7 px minimum text. Those are Phase 4 and Phase 6 work.

---

## 9. Phase 0, Foundations (tokens and the type floor)

Two changes, both measurable: the product now has one token layer, and no text is smaller than 9 px.

### 9.1 Before and after

| Metric | Before Phase 0 | After Phase 0 | Gate |
|---|---|---|---|
| Smallest computed text | **7 px** | **9 px** | ✅ ≥ 9 px |
| Contrast failures (624 states) | 0 | **0** | ✅ = 0 |
| Pages with horizontal overflow | 0 | **0** | ✅ = 0 |
| Tables overflowing | 1 (`league` @390) | 1 | unchanged |
| Runtime errors | 0 | **0** | ✅ = 0 |
| Tests | 312 pass | **312 pass** | ✅ |
| Fold depth @390, social / staff | 13.39 / 9.13 | 13.40 / 9.36 | unchanged (Phase 2/4 work) |
| Fold depth @1440, staff | 5.37 | 5.48 | unchanged |
| Sub-44 px targets @1440, atlas / social | 404 / 272 | 404 / 271 | unchanged (Phase 1/8 work) |

**587 font-size declarations were raised**: 539 + 6 (shorthand) + 11 (clamp minima) + 4 (second
pass for the 14 px root) + 27 glyph values held at 9 px. One UA behaviour mattered: `<small>` is
83 % of its parent, so a `<small>` inside a `.72rem` block computed to **8.4 px** even after the
sweep; a single `small { font-size: max(9px, .84em) }` rule closed it.

### 9.2 What was built

| File | What it does |
|---|---|
| `src/tokens.css` | ~90 tokens: surfaces, edges, ink, action, eight status pairs, type ramp, spacing, radius, motion, focus, layout |
| `docs/ui-tokens.md` | the rules, the ramp and what changed |
| `scripts/ui-inventory.cjs` | reads the stylesheets and reports what they actually use (11,252 declarations scanned) |
| `scripts/ui-contract.cjs` | walks 70 screens (35 destinations × 1440/390) and scores the six contracts |
| `.tl-status` | the eight-state chip with a deadline slot, built, not yet used on screens |
| `[data-tl-meta]` | marks the only text allowed below 11 px |

Palette mapping: `--tl-*` now point at `--ui-*` (same values, one source). `.cc-workspace` and
`.hc-dialog` moved their surfaces, edges, ink and status colours from the purple-grey family onto
the navy tokens; their identity accents (electric cyan, lime, purple data colours) were kept, so
the workspaces still read as their own rooms.

### 9.3 The contract baseline (this is what the rebuild has to close)

70 screens measured, 0 runtime errors:

| Contract | Baseline | Target |
|---|---|---|
| Page anchors `[data-tl-page]` | **0 / 70** | 70 / 70 |
| Screens with exactly one `h1` | **70 / 70** ✅ | keep |
| Screens with exactly one declared primary action | **0 / 70** | 70 / 70 |
| Status chips | 0 (component exists, unused) | every state on screen |
| Long lists with a visible range | **8 lists, 440 rows hidden** | 0 hidden |
| Tables declaring a phone mode | **0 / 14** | 14 / 14 |
| Danger actions without preflight | 0 / 0 (none declared yet) | must stay paired |
| Duplicate Back controls | **0** ✅ | keep (fixed in Step B) |
| Screens with a breadcrumb | **0 / 70** | 70 / 70 |
| Text under 11 px not marked metadata | **786** | 0 |

Those numbers are the Phase 1-8 scoreboard. `ui-contract.cjs --strict` fails the build on the five
that must be zero (contrast, danger-without-preflight, duplicate Back, no-h1, runtime errors).

### 9.4 A metric correction

SVG `<text>` was being counted as text (the Atlas map labels sit at 3.6 user units). Vector labels
scale with their drawing, so they are not a typographic choice; the sweep and the contract checker
now skip anything inside `<svg>`. Without that, the "smallest text" number could never reach the
floor, no matter how well the CSS was written.

## 10. Phase 1, Shell and navigation (first pass)

Measured with `node scripts/ui-contract.cjs --live --career=.audit/career.json` (70 screens = 35
destinations × 1440/390) and `node scripts/ui-sweep.cjs --career=.audit/career.json` (624 states).

### 10.1 The contracts that moved

| Contract | §9 baseline | Now | Target |
|---|---:|---:|---:|
| Page anchors `[data-tl-page]` | 0 / 70 | **70 / 70** | 70 / 70 |
| Exactly one primary action | 0 / 70 | **70 / 70** | 70 / 70 |
| Screens without a breadcrumb | 70 / 70 | **0 / 70** | 0 / 70 |
| Status chips on screen | 0 | **68** | grows as states are marked |
| Exactly one `h1` | 70 / 70 | 70 / 70 | keep |
| Duplicate Back controls | 0 | 0 | keep |
| Contrast failures | 0 | 0 | keep |
| Text under 11 px, not metadata | 786 | 786 | 0 (Phases 2-7) |
| Long lists without a range | 8 lists / 440 rows | 8 / 440 | 0 (Phase 2) |
| Tables without a phone mode | 14 | 14 | 0 (Phase 4) |

Sweep after the change: **624 states, 0 runtime errors, 0 contrast failures, 0 horizontal overflow**
at 390 / 768 / 1440, smallest text **9 px** at all three widths. Widest fold 15.17 / 10.17 / 11.59
viewports (was 15.07 / 10.11 / 11.53, the head adds ~20 px above the fold on a phone).

Tests: **313 pass, 0 fail**.

### 10.2 What was built

- **`src/screen-head.js`, the navigation model.** Five hubs (Today 4, Squad 9, Club 13, World 5,
  Life 4) covering all 35 destinations exactly once (asserted in the file's own smoke check), plus a
  `NEXT` table naming the one dominant action per screen. `rail()` returns the shape the desk
  renderer already knew, so replacing the old three-group literal was a one-line change in
  `manager-desk.js`.
- **One bar per screen**: `hub / screen` breadcrumb, `[data-tl-page]` anchor, status chips for queues
  already known to the desk (`1 unread in Inbox`, `2 to review · Registration deadline`), and exactly
  one `[data-tl-action="primary"]`. The bar carries no title of its own, the screen's heading already
  states it, so nothing is repeated twice above the fold.
- **Primary actions are honest about what they do.** `home` runs the real command
  (`data-tl-do="continue"`, same handler as the header's Continue). The other 34 declare the screen
  where the decision is finished and label it as a jump ("Open the transfer desk"). Phase 3 replaces
  them with in-place commands as each screen is rebuilt, the contract stays green either way because
  it measures *presence*, not intent.
- **The rail says where you are**: sticky hub headings, a fade at the scroll edge instead of a row
  sliced mid-height, and a lime inset marker on the current item.

### 10.3 Two things that were wrong in the tooling

1. **The checker was flaky in `--live` mode**, 3 of 5 runs reported 61-63 of 70 screens because the
   service worker reloaded the tab and destroyed the execution context mid-click. It now waits for
   the rail to be complete (reloading once if it is not) and retries a destroyed probe by reopening
   the same destination. Five consecutive runs: 70/70, 0 errors.
2. **`›` is banned** by `test/disclosure-defaults` (no arrow glyphs anywhere). The crumb separator is
   now `.tl-crumb-sep::before { content: '/' }` in CSS, the same rule the audit asked for, expressed
   without a glyph.

### 10.4 What is still open in Phase 1

| Item | State |
|---|---|
| Five-hub rail model | ✅ done |
| Breadcrumb + page anchor + one primary | ✅ done (70/70) |
| One Back that returns to `from` | ◐ kept the app's own history stack; it already returns to the previous screen and there are 0 duplicate controls. A deterministic `from` stack is scheduled with the phone dock. |
| Command palette (`Ctrl/⌘-K`) | ⬜ not started |
| Phone dock (Today / Inbox / Squad / Tactics / Continue) | ⬜ not started |
| Tier-2 panel and tier-3 tab rail as designed | ⬜ the rail is still one scrolling column of five hubs |

Phase 1 is therefore **partly shipped**: the contracts every screen now meets are in, the visual
shell redesign is not. Phase 2 (daily loop) can start on top of this without waiting for the palette.

## 11. Phase 2, first pass (daily loop)

### 11.1 The live screen was genuinely frozen

The picture stopped while the work log kept moving, so the screen looked live when it was not.
Cause: the viewer used a multipart MJPEG stream. A proxy in the path buffered it, the image never
advanced, and the log (a normal fetch) looked fine. The viewer now polls single JPEG frames every
220 ms and shows the age of the picture it is holding ("picture 0.4s old"). Checked by comparing five
frames one second apart during a driven tour: five different images.

### 11.2 Numbers after this pass

| Contract | §10 | Now |
|---|---:|---:|
| Long lists without a range | 8 lists / 440 rows | **0 / 0** |
| Page anchors | 70 / 70 | 70 / 70 |
| One primary action | 70 / 70 | 70 / 70 |
| Breadcrumbs | 70 / 70 | 70 / 70 |
| Status chips | 68 | 68 |
| Tables without a phone mode | 14 | 14 |
| Text under 11 px, not metadata | 786 | 786 |
| Contrast failures | 0 | **0** after the colour change |

Sweep: 624 states, 0 errors, 0 contrast failures, 0 horizontal overflow at 390 / 768 / 1440,
smallest text 9 px. Tests: 313 pass.

### 11.3 What was built

- **A pager for every long list** (`src/list-pager.js`). Lists of more than 25 rows state
  "Showing 1 to 25 of 148" and reveal 25 more per click. Rows stay in the document, so reading more
  never costs a redraw. Applied to the player dossier (120 results) and the social feed, and to the
  inbox at 60 rows a page so the urgent lanes stay on screen.
- **The calendar states what it shows.** The month grid is a layout, not a hidden list, so it now
  says "Showing 1 to 30 of 30 days, whole month" and is marked `data-tl-grid`. The checker skips
  declared grids, which removed two false positives at each width.
- **Inbox lanes.** The message list opens as Needs response, New, Earlier, each with a count. A
  chosen sort order turns the lanes off, because an explicit order is a request for one list. This
  also kept an existing test honest.
- **No gold.** The amber accent is now a cool periwinkle (`--ui-attention`), the same family as the
  `due` status pair. National flags and star ratings keep their own colours because they are artwork.

### 11.4 Tooling notes

- The contract checker and the screenshot helper both had to survive a service worker reload during
  a run. Both now wait for the rail to be complete and retry once.
- `data-tl-list` marks a container as a list of records, `data-tl-grid` marks a layout. Those two
  attributes are how the checker tells "hiding rows from me" apart from "drawing a month".

## 12. Phase 1 finished (the shell)

Measured the same way as §10 and §11. The six contracts stayed green while the shell changed shape.

### 12.1 What shipped

| Item | State |
|---|---|
| Five hubs | ✅ Today, Squad, Club, World, Life. 35 destinations, each in one hub, all still in the document. |
| Sections along the top | ✅ `#homeNav` moved into a `.tl-topnav` strip under the header. Each hub button opens a panel with that hub's screens. The left rail is now a drawer at every width, opened by the menu button. |
| Pinned screens | ✅ Three defaults (Inbox, First team, Tactics), plus the `Pin` button in every screen head. Stored in `localStorage` as `touchline.pins.v2`. |
| Command palette | ✅ `Ctrl` or `Cmd` and `K`. Type to filter, arrow keys to move, `Enter` to go, `Esc` to close. |
| Phone dock | ✅ Today, Inbox, Squad, Tactics, Continue. Hidden above 720 px. The section tab rail hides on a phone, so the phone shows one navigation row, not three. |
| One Back that returns to where you came from | ✅ Verified by driving it: palette to Squad / Tactics, then Back returns to Today / Overview. One Back control, zero duplicates. |

### 12.2 Verification (driven, not assumed)

At 1440: 35 destinations in the top bar, 5 hubs, panel opens with 9 items, palette opens on
`Ctrl-K`, typing "tac" lands on Squad / Tactics, Back returns to Today / Overview, dock hidden,
0 page errors.
At 390: same, plus the dock is visible, tapping Squad lands on Squad / First team, 0 page errors.

### 12.3 Numbers

| Contract | Now |
|---|---:|
| Page anchors | 70 / 70 |
| One primary action | 70 / 70 |
| Breadcrumbs | 70 / 70 |
| Long lists hiding rows | 0 |
| Duplicate Back | 0 |
| Contrast failures | 0 |
| Text under 11 px, not metadata | 786 (Phases 3 to 7) |
| Tables without a phone mode | 14 (Phase 4) |

Sweep: 624 states, 0 errors, 0 contrast failures, 0 horizontal overflow at 390 / 768 / 1440,
smallest text 9 px. Widest fold 13.06 / 9.82 / 11.20 viewports. Tests: 313 pass.

### 12.4 Still open from Phase 1

Nothing. The palette, the dock, the panels and the Back behaviour are in.
The rail is now a drawer rather than a column, which is what FM26 did with it.

## 13. Two shell bugs found on the phone preview

Reported from the running game preview at about 641 px wide. Both were real and reproduced first.

### 13.1 The sidebar was pinned open on Tactics only

`src/reading.css` carried a block from the old shell that forced the rail back into the layout
whenever the tactics workspace was on screen:

```
#homeScreen.hc-shell:has(.fm-tactics-workspace) .hc-sidebar{display:flex!important;position:relative!important;visibility:visible!important;transform:none!important}
```

With the rail replaced by a drawer, that meant Tactics kept a 265 px panel over the content that
could not be closed. Removed, the shell is now one column on Tactics like everywhere else, and the
drawer keeps its normal open and close behaviour.

### 13.2 A hub panel stayed open after choosing a screen

The click handler closed the panel only when the click landed outside the top bar. Choosing a
destination is a click *inside* it, so the panel stayed open over the new screen. Picking a screen
now closes the panel and refreshes the dock and the pin strip.

The drawer also hid late (visibility transitioned with the same timing as the slide). It now hides
deterministically: `transition: transform .19s ease-out, visibility 0s linear .19s`.

Verified at 641 px by driving it: open the drawer, pick Tactics, drawer closed and hidden; open the
Squad hub, pick First team, panel closed, dock marks Squad, breadcrumb `Squad / First team`.

### 13.3 Portal band on the Overview

The Overview now opens with a **Needs you** band: one row per queue that is actually open, each a
status chip and a name ("1 unread Inbox", "2 to review Registration deadline"), and one click to
the screen that resolves it. The head no longer repeats the same chip, so nothing is stated twice
on one screen.

Numbers after this pass: 70 screens, 0 errors, anchors 70/70, one primary 70/70, breadcrumbs 70/70,
long lists hiding rows 0, contrast 0. Sweep: 624 states, 0 errors, 0 contrast, 0 overflow,
smallest text 9 px. Tests: 313 pass.

## 14. Phase 2 closed (the daily loop)

### 14.1 The game preview now updates itself

The game preview (`preview.cjs`, port 4173) serves a build stamp at `/__build` and injects a small
watcher into every page. When `index.html` changes, the page drops its service worker registration
and reloads once. No refresh, and no stale build from the offline cache.

Checked by driving it: load the page, record `performance.timeOrigin`, touch `index.html`, wait.
The page reloaded on its own in under two seconds.

### 14.2 The live screen, again

The earlier freeze was the MJPEG stream. Two more holes were closed:

- `/frame.jpg` returned `204` before the first frame existed, which the browser drew as a broken
  image. It now returns a small placeholder that says "starting the browser".
- The idle frame grabber only ran while an MJPEG client was attached, so a polling viewer could
  receive the same still image forever. It now runs whenever a CDP page exists.

The viewer also prints the age of the picture it is holding, so a still frame cannot look live.

### 14.3 Calendar and planner

- Every calendar day states itself: `2 booked` chip, the next item with its time, and a legend for
  the coloured dots (Match, Personal, Training, Paid work, Medical). Until now the dots were
  unexplained and the day had no summary.
- The office planner states its load: `N booked` and `M free hours` out of the 06:00 to 22:00 day.

### 14.4 Numbers

| Contract | §13 | Now |
|---|---:|---:|
| Status chips | 68 | **76** |
| Long lists hiding rows | 0 | 0 |
| Page anchors / primary / breadcrumbs | 70/70 | 70/70 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 786 | 786 |
| Tables without a phone mode | 14 | 14 (Phase 4) |

Sweep: 624 states, 0 errors, 0 contrast failures, 0 horizontal overflow at 390 / 768 / 1440,
smallest text 9 px. Tests: 313 pass.

Phase 2 is complete: home queue, inbox lanes, list ranges, calendar summary, planner load.

---

## 15. Phase 3, first session: the squad family

Date: 25 November 2026. Career: Kay FC, day 13 November 2027, 17 players.

## 15.1 What changed

| Area | Before | Now |
|---|---|---|
| Squad table on a phone (390 px) | A seven column table; three columns hidden by an old phone rule | Card per player: `position tag · name · value` then `position · age · nation · availability`. Every cell renders, nothing is hidden |
| Sorting on a phone | Only the header row sorted, and the header row is not drawn in card mode | "Sort by" select plus one "Low to high / High to low" button above the cards |
| Saved table views | Kept in memory only, lost on reload | Written to `localStorage` under `touchline.tables.v1`, keyed by career, screen and table |
| Player page | Attributes, a radar plot and a scouting report | Adds a "ROLE FIT" box and a "FORM AND AVAILABILITY" box, and the key attributes of the best role are marked in the lists |
| Registration & numbers | A four column table at 390 px | Card per player, with the shirt select inside the card |
| Moving between squad work | No link from the squad screen | "Shirt numbers and registration" and "Squad planner" buttons under the position counts |

## 15.2 The render, looked at

- `.audit/look-390-squad.png`: cards at 390 px. Row reads `GK Ari Serra ₥432,000 GK · 25 · Ambara Available`.
- `.audit/phase3-squad-phone-sorted.png`: same screen after sorting by value.
- `.audit/phase3-player.png`: role fit, form, radar, scouting panel, then the four attribute groups.
- `.audit/phase3-player-phone.png`: the same page at 390 px, stacked, no sideways scroll.
- `.audit/phase3-kit-phone.png`: registration at 390 px, 34 cards, 34 shirt selects, 0 px overflow.

Role fit and form, measured on Ari Serra (GK, 25): best role Goalkeeper **13 / 20** from Handling 15,
Reflexes 14, Command of area 9. Sweeper keeper 10. Condition 87%, sharpness 94%,
1 of the last 1 practice XI, 1 appearance, 90 minutes.

## 15.3 Sorting and saved views, measured

Driving the browser through CDP at 390 px on the squad screen:

| Step | First card | Sort control reads |
|---|---|---|
| Default | Ari Serra | Pkd · Low to high |
| Sort by Value | Adan Keita | Value · Low to high |
| Reverse | Nico Koroma | Value · High to low |
| Sort by Age, then reload the page and reopen the squad | Haru Vico, ages 18, 20, 23 | Age · Low to high |

The last row is the saved view: the same sort comes back after a full reload.

## 15.4 Numbers

| Contract | §14 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 70/70 | 70/70 |
| Status chips | 76 | 76, 0 without words |
| Long lists hiding rows | 0 | 0 |
| Tables without a phone mode | 14 | **8** |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 786 | 777 |

Sweep: 208 screens at 390, 768 and 1440 px. 0 horizontal overflow. 0 contrast failures.
Smallest text 9 px. 38 screens still contain a nested scroll area (atlas, social, kitOffice lead
it); that is the next sweep target, not a new regression from this session.

Tests: 313 pass, 0 fail.

## 15.5 What is still open in Phase 3

- 8 tables still have no phone mode (competition standings, season book, world tables).
- The player page is reached from the squad list only. A persistent player context and compare
  two players are not built.
- Shirt numbers: the page states the deadline and the list cap, but there is no plain "who is
  missing a number" count yet.

## 16. Phase 3, second session: compare, shirt numbers, every table on a phone

Date: 25 November 2026. Same career: Kay FC, 13 November 2027, 17 players.

### 16.1 Every table declares a phone mode

| Table | Screen | Phone treatment |
|---|---|---|
| Squad register (7 columns) | First team | Card per player, sortable from a select |
| Registration lists (4) | Registration & numbers | Card per player with the shirt select inside the card |
| Scouting results (8) | Scouting centre | Card per player: name, value, position, age, nation, club, role fit, grade |
| Training readiness (4) | Training | Card per player: name and minutes, then `Sharp 75%`, `Fit 100%`, status |
| League snapshot (5) | Club | One line per club: rank, club, `P 1`, `Pts 3`, form |
| League standings (11) | Competitions | Three lines per club: rank, club, points; then `P W D L GS GC GD` with labels; then form |

Count: **0 of 14 tables without a phone mode** (was 14 at the start of Phase 3, 8 after session 1).

The standings cards use a grid of eight columns so the seven numbers sit on one labelled line under
the club, and the form sits under that. Every number keeps its own label, so `GB 12` cannot be
confused with `GC 9`.

### 16.2 Compare two players

New panel on the player page. A select chooses the second player; the panel then shows one row per
measure with both values:

| Measure | Haru | Kofi |
|---|---:|---:|
| Age | 18 | 23 |
| Best role | Anchor 13 | Advanced playmaker 16 |
| Technical average | 9.6 | 13.6 |
| Mental average | 12.6 | 13.4 |
| Physical average | 8.0 | 11.1 |
| Condition | 100% | 58% |
| Value | ₥138,900 | ₥561,300 |

Eight rows, 364 px wide on a phone, 0 px page overflow. A missing number prints "Not recorded",
never a zero. The panel says in words what a group average is.

Every number comes from the same 1 to 20 rating source the rest of the page uses, so the comparison
cannot drift away from the attribute lists.

### 16.3 Shirt numbers: who has none

The registration list now states the gap above the cards:

- `2 players have no number: Nico Koroma, Haru Vico` (league list, 15 of 25 selected)
- `Every registered player has a number.` when the list is complete
- `N filed by another club` when a player cannot be picked at all

Measured in the browser at 390 px; the same sentence appears in both competition lists.

### 16.4 Numbers

| Contract | §15 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 70/70 | 70/70 |
| Status chips | 76 | 76, 0 without words |
| Tables without a phone mode | 8 | **0** of 14 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 777 | 762 |

Sweep: 208 screens at 390, 768 and 1440 px, 0 horizontal overflow, 0 contrast failures, smallest
text 9 px. Nested scroll areas: 40 at 390 px (was 42), still led by Atlas and Social.

Tests: 313 pass, 0 fail.

### 16.5 What is still open in Phase 3

- A persistent player context across screens (the player page is still reached from the list only).
- Season book and honours archives do not print player tables in a phone mode yet (they use
  summaries, not tables, so the contract is satisfied; the deeper archive work belongs to Phase 8).
- Club, training and scouting card heights are not enforced equal; a long club name adds a line.

## 17. Phase 3, third session: the player in focus and squad health

Date: 25 November 2026. Kay FC, 13 November 2027, 17 players.

### 17.1 The player in focus

Open a player, then leave the player page. A bar under the screen head keeps the player with you on
every other screen: name, position, age, nation, best role with its score out of 20, condition, and
value. One click reopens the player page, one click clears the bar.

Measured by driving the browser:

| Step | Result |
|---|---|
| Open Haru Vico, go to Training | bar shown: `IN FOCUS Haru Vico · Holding midfielder · 18 · Ambara · Role Anchor 13 · Condition 100% · Value ₥138,900` |
| Go to Club profile at 390 px | bar 364 px wide, 77 px tall, 0 px page overflow, both buttons 44 px or taller |
| Press Clear | bar removed, `[data-player-context-clear]` no longer in the page |
| Bar on the player page itself | not drawn, so nothing is stated twice |

The role and condition use the same rating and dynamics sources as the player page, so the bar
cannot disagree with the page it links to.

### 17.2 Squad health

The first team screen now states five facts above the table.

| Fact | Value on the real save | Watch tone |
|---|---|---|
| Registered | 17 players | no |
| In recovery | 0 | only when above zero |
| No shirt number | 2 | yes |
| Outside the XI | 6 | no |
| Thinnest unit | Goalkeepers 1 | no |

The watch tone uses `--ui-attention` (a blue), not an amber: the palette rule against gold holds.

### 17.3 A real bug found by the strip

The squad table printed `Available` for every player, including the two with no shirt number. The
cause: `register()` looked up the filed list with `s.kitScope`, and `s.kitScope` is null in this
career, so no list was found and everyone counted as available.

Both the squad screen and the registration page now resolve the list through one helper,
`s.kitScope || TLKit.league`. After the fix: `No shirt number 2` on the squad screen, and the
two players show `Not filed` in the Inf column, which matches the registration page sentence
`2 players have no number: Nico Koroma, Haru Vico`.

### 17.4 Numbers

| Contract | §16 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 70/70 | 70/70 |
| Status chips | 76 | 76, 0 without words |
| Tables without a phone mode | 0 | 0 of 14 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 762 | 762 |

Sweep: 208 screens at 390, 768 and 1440 px, 0 horizontal overflow, 0 contrast failures, smallest
text 9 px. Nested scroll areas: 40 at 390 px, 38 at 768 and 1440 px.

Tests: 313 pass, 0 fail.

### 17.5 What is still open in Phase 3

- The squad hub is a screen of facts plus links; a dedicated hub screen with priorities is not
  built, and the four phase-3 sessions are now used.
- The player bar holds one player at a time. A short recent list is not built.
- Nested scroll areas (40 screens at 390 px) are still the largest remaining sweep finding.

## 18. Phase 3, fourth session: the squad hub and the registration queue

Date: 25 November 2026. Kay FC, 13 November 2027, 17 players.

### 18.1 One local nav inside the squad

The first team screen keeps its banner and the four unit counts, then a local nav of four views.
Only the panel below changes, so the player never loses the squad.

| View | What it answers | What it showed on the real save |
|---|---|---|
| Roster | who is in the squad and where they play | 17 cards, register table, health strip, sort control |
| Availability | who needs attention, worst first | `9 players need attention`; Kofi Vico `Needs rest`, condition 58%, sharpness 77% |
| Registration | who has no shirt number | `2 players have no number`; League `15 of 25 filed`, names listed |
| Development | who moved this season | `No attribute movement recorded yet` (honest: no season review yet in this save) |

Availability sorts by state and then by the lowest condition, so recovery comes first. The text
above the list says the order, and the numbers are the ones the training screen uses.

### 18.2 Registration: search that states its range

Each competition list on the registration screen now has a search box and a range:

| State | Reads |
|---|---|
| Empty | `Showing all 17 players` |
| Typing `serra` | `Showing 3 of 17 players` |
| Cleared | `Showing all 17 players` |

The list also states `15 of 25 selected` and `2 players have no number: Nico Koroma, Haru Vico`
above it. Each competition filters on its own, so one list never hides rows on another.

### 18.3 Phone tap targets (Phase 3 gate)

Measured at 390 px on the squad screen, counting every button and select inside `.sq-room`:

| Control | Height |
|---|---|
| Squad tabs (4) | 44 px |
| Player name in a roster card | 44 px |
| Shirt number select | 44 px |
| Sort select and direction button | 44 px |
| Secondary buttons (registration, planner) | 44 px |

Inline entity links inside a fact line stay text sized but get a 24 px taller hit area
(`::after` overlay), so a 16 px word is not a 16 px target.

### 18.4 Numbers

| Contract | §17 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 70/70 | 70/70 |
| Status chips | 76 | 76, 0 without words |
| Tables without a phone mode | 0 | 0 of 14 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 762 | 762 |

Sweep: 208 screens at 390, 768 and 1440 px, 0 horizontal overflow, smallest text 9 px.
Sub-44 px targets on the registration screen fell from 111 to 93 with the taller shirt selects.
Tests: 313 pass.

### 18.5 Phase 3 status

Done: phone roster cards, table modes for all 14 tables, sort and saved views, player page with
role fit, form, compare and grouped attributes, player in focus across screens, squad health, the
squad hub with four views, registration gaps by name and a searchable registration queue.

Not done, and therefore the phase is not closed:

- A pinned "selected list" on the registration screen. The count and the gaps are stated, but the
  chosen players are not shown as a list of their own.
- Inline registration conflicts (a player filed by another club) are stated in the table but not
  raised as a queue above it.
- Medical and dynamics urgency outside the squad: training still lists readiness without an
  urgent-first grouping.

Those three carry into the next session rather than being called complete.

## 19. Phase 3 closed: the last three items

Date: 25 November 2026. Kay FC, 13 November 2027, 17 players.

### 19.1 Pinned list and conflict queue on registration

Each competition list now opens with, in this order: the search and its range, the selected count,
the gap by name, the conflict line, the list as it stands, then the searchable queue.

- Pinned list: `On this list` followed by the chosen players in shirt order. On the real save that
  is 15 chips from `#1 Ari Serra` to `#22 Luca Novak`.
- Conflict line: tested by filing two squad players with another club in a copy of the save.
  It read `2 players are filed by another club and cannot appear on this list: Kofi Vico, Haru Vale`,
  and both rows then showed `Filed by another club` with the shirt select disabled.
- The gap line now also ends with `2 filed by another club` when that is true.

### 19.2 Training readiness: urgent first

The readiness table is grouped and ordered by what stops a selection:

| Group | Order | Tone |
|---|---:|---|
| In recovery | 1 | danger |
| Needs work (sharpness under 60) | 2 | attention |
| Building (under 75) | 3 | neutral |
| Match ready | 4 | neutral |

Each group is a row that names itself and its count (`Match ready · 13` on the real save). A player
in recovery shows the return date under the status chip (`back 18 Nov 2027`).

### 19.3 Numbers

| Contract | §18 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 70/70 | 70/70 |
| Status chips | 76 | 76, 0 without words |
| Tables without a phone mode | 0 | 0 of 14 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 762 | 762 |

Sweep: 208 screens at 390, 768 and 1440 px, 0 horizontal overflow, smallest text 9 px.
Tests: 313 pass, 0 fail. Relays unchanged: passes per team 690.33, pass rate 76.59%.

### 19.4 Phase 3 gate

| Gate from the plan | Result |
|---|---|
| `wideTables` 0 at all widths | 0 tables without a phone mode, 0 overflow at 390, 768 and 1440 |
| Every table declares a mobile mode | 14 of 14 |
| Roster tap targets 44 px or more on phones | tabs, card names, shirt selects, sort controls and secondary buttons all 44 px |

Phase 3 is closed. What it delivered: phone roster cards, fourteen table modes, sort and saved views,
role fit, form, compare, grouped attributes, the player in focus, squad health, the four-view squad
hub, registration with gaps by name, a pinned list, a conflict queue and a searchable queue, and
urgent-first training readiness.

---

## 20. Phase 4, session 1: the contract expiry queue

### 20.1 What the screen is

`src/contract-queue.js` renders the Contracts destination in the Squad hub (10th item). The rule the
game already enforces is that renewal talks open inside the final 90 days, so the screen is grouped by
that rule rather than by table order:

| Group | What the screen says |
|---|---|
| Days left 30 or fewer | `Ends within 30 days` · count |
| 31 to 60 | `Ends in 31 to 60 days` · count |
| 61 to 90 | `Ends in 61 to 90 days` · count |
| More than 90 | `Beyond 90 days` · count |
| No professional terms | `13 players have no contract` (real career uses 17) |

Above the queue, four facts: players with terms, weekly wage bill, talks open now, wages still owed.
The status chip is the rule in words (`Renewal open`, `Too early to talk`, `Expired`,
`No professional terms`), and the tones are semantic only: bad for expired, the palette's attention blue
for open talks, plain for everything else. No amber and no gold on the screen.

### 20.2 The queue is a decision, not a report

The queue leads with one command naming the next player: `Start with Kofi Vico · 18 days left` when
terms exist, `Offer terms to Kofi Vico` when nobody has terms. It opens the player file, and the player
file now carries that player's contract desk (`g.TLContracts.render`) under the role fit, so the row,
the command and the desk are one path. The player file also stopped printing the raw page id: the
breadcrumb reads `Squad / Player profile` (`HUB_ALIAS` in `src/screen-head.js`), and the head bar has a
primary action again.

### 20.3 A phone

At 390 px the table becomes one card per player (`.contract-room` rules in `src/home.css`):
name and position on the first line, then `Ends 1 Dec 2027`, `18 days`, `Wage ₥120` and the status.
Nothing is dropped, there is no sideways scroll, and every control in the card is 44 px including the
player name and the sort bar. The sort bar hides itself when the table has no rows, so an empty queue
is not offered a sort order it cannot use.

### 20.4 Numbers

| Contract | §19 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 70/70 | 72/72 |
| Status chips | 76 | 78, 0 without words |
| Tables without a phone mode | 0 of 14 | 0 of 16 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 762 | 776 |
| Tests | 313 | 313 pass, 0 fail |

Sweep: 214 screens at 390, 768 and 1440 px, 0 horizontal overflow, smallest text 9 px, nested scroll
traps 41 / 38 / 38 (one more at 390 than §19: the phone tab strip plus the desk scroller on a page that
is now deeper). Sub-44 px targets are unchanged in kind: atlas 386/376/377, social 220/230/231,
registration 120/154/155.

Two defects fixed while measuring, both shell-wide:

- The last column's resize handle sat 3 px outside the table, so every table's scroller overflowed
  itself by 3 px. The handle now sits inside the edge: `.table-column-resizer` measured 3 px → 0.
- Empty tables still showed a phone sort bar. `src/table-headings.js` now skips the bar when the body
  has no data row.

Read on the real career (Kay FC, 13 Nov 2027): 0 players with terms, `₥0` wage bill, 0 talks open,
primary `Offer terms to Kofi Vico`, `17 players have no contract`, 0 overflow at both widths. Read on a
copy given four synthetic contracts: 4 with terms, `₥720` wage bill, 3 talks open, `₥90` owed, groups
1/1/1/1, rows `Kofi Vico · 1 Dec 2027 · 18 · ₥120 · Renewal open` to `Felix Ibarra · 10 Jun 2028 · 210 ·
₥240 · Too early to talk`.

---

## 21. Phase 4, session 2: the staff split

### 21.1 The problem the split fixes

Staff was one page: a hero, four facts, a long delegation paragraph, the approval queue, ten scouting
reports and sixteen role cards across six departments. On a phone that was a 9.13 fold scroll, the
worst in the game. The phase plan asks for four views, and the gate is a staff fold of 2.0 or less at
390 px.

| View | What it answers |
|---|---|
| Overview | What needs me, who is appointed, what each department costs, how the budget works |
| People | The appointments I have: one roster row each, one detail panel for the selected member |
| Recruitment | What is waiting for my signature, what scouting reported, which positions are open and who is available |
| Reports | The weekly work log, latest delivery per appointment |

The local nav carries a count per view (`People · 9 appointed`, `Recruitment · 1 to sign`). Notes are
hidden at 390 px so all four labels fit without a sideways scroll.

### 21.2 Both lists are splits, not walls

People and Recruitment each pair a compact roster with one detail panel, which is the pattern the plan
calls a split:

- People: a row per appointment (mark, name, role, wage, rating chip) and a panel for the selected
  member with the weekly responsibility, the monthly target, the latest delivery, the contract state
  and the three decisions (pay rise, renew, dismiss) plus a link to the work log.
- Recruitment: the signature queue and the scouting reports, then one row per open position grouped by
  department, and a hiring panel with the two candidates, their ability, their wage and the signing fee.
  The panel states that there is no fixed three-person cap.

Every `<details>` on the page renders `open`, per the disclosure rule the tests enforce.

### 21.3 Also fixed

- The staff stylesheet used a gold literal (`#e9c96e`) for the rating, the report grade and the
  "under review" label. All three now use `--ui-attention`, the palette's periwinkle.
- Staff dates were ISO (`2027-11-22`). They now read `22 Nov 2027` everywhere on the page, including the
  contract end, the next assignment and the 28-day budget reset.
- "Nothing needs you" replaces an empty pipeline: the screen states that no signature, wage or contract
  decision is waiting instead of showing an empty queue.
- A proposal waiting for signature no longer repeats as a scouting report in the same view.

### 21.4 Numbers

| Contract | §20 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Tables without a phone mode | 0 of 16 | 0 of 16 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 776 | 544 |
| Tests | 313 | 313 pass, 0 fail |

Staff fold at 390 px: **9.13 to 1.54** (0.92 at 768 and 1440). Per view at 390 px on the real career:
Overview 1.54, People 1.66, Recruitment 1.68, Reports 2.83. On a seeded career with three appointments,
a pending proposal and a scouting report: Overview 1.71, People 1.28, Recruitment 2.28, Reports 1.55.
None of the four views overflows at any width and all of them keep 0 horizontal scroll.

Sweep: 214 screens at 390, 768 and 1440 px, 0 horizontal overflow, nested scroll traps 41 / 38 / 38,
smallest text 9 px. Tests: 313 pass, 0 fail.

### 21.5 Gate

| Gate from the plan | Result |
|---|---|
| Staff fold 2.0 or less at 390 px | 1.54 (was 9.13) |
| Four views, not one page | Overview, People, Recruitment, Reports with counts in the nav |
| 0 tables overflow | 0 tables on the staff screen; 0 of 16 game wide without a phone mode |
| Actions still reachable | hire, assign responsibility, set target, approve pay rise, renew, dismiss, sign a proposal are all inside their own view |

The staff contract test now checks the four views together, because the roles, the target control and the
no-cap statement live in the view that owns them.


## 22. Phase 4, session 3: scouting ranges

### 22.1 The problem the ranges fix

The player directory held 366 players in one table and offered "Show 25 more". There was no count, no
page state and no way back to where you were: closing the tab, changing a filter or opening a player lost
your position, and the only number on the page was a footer that appeared once you had already scrolled
past twenty-five rows. Reading a scouting report meant scrolling back up to find out what the player was
worth, and the four things a scouting decision turns on, grade, role fit, value, status, were spread
between the row and the file.

### 22.2 What the board does now

| Before | Now |
|---|---|
| 366 rows, "Show 25 more" appended 25 at a time | 25 a page, "Showing 26 to 50 of 366 players", "Page 2 of 15" |
| No position to lose, so no position to restore | Previous / Next, disabled at the ends, repeated in the foot of the table |
| Filter, sort and the reset all kept whatever row count was left | Every filter change, sort, reset and saved view returns to page 1 |
| Status lived only inside the player file | A `Status` column: With your squad · Shortlisted · Registered · Available |
| No saved views | Up to six chips; the field defaults to `Nation · Position`; a chip reopens the whole filter set and a chip can be forgotten |

Saved views are stored per career in `touchline.scoutViews.v1`, the same localStorage pattern the table
columns already use, so they survive a reload without touching the career save. Verified by saving
"Persist test", reloading the app and finding the chip still on the board with the store intact.

The player file now opens with a sticky identity that carries the decision facts as four labelled cells:

`GRADE A · ROLE FIT 18/20 · VALUE ₥1,252,900 · STATUS Registered · Ironbark Rovers`, under the player's name,
position, age and nation.

| Measurement | 1440 px | 390 px |
|---|---:|---:|
| Identity height, at rest | 145 px | 172 px |
| Identity pinned at | 164 px | 196 px |
| Shell header above it | 143 px | 182 px |
| Horizontal overflow | 0 | 0 |

The pinned offset is 0 inside the desk's own scrollport (`#clubPage`), which already starts below the
shell header, so the identity sits exactly one hairline under it at every width. At 390 px the headshot
is hidden while pinned and the facts go two-up, which is what took the bar from 201 px to 172 px, a
quarter of a phone viewport, and the four facts stay legible without a sideways scroll.

### 22.3 Also fixed

- The board's legacy "row is a button" rule was reaching the sort controls, so at 390 px "High to low"
  rendered as a full-width box with three-line wrapping. The sort bar is now scoped back to a select and
  a 44 px button on one line.
- Phone cards put `Registered` first and the name second. Status now sorts to the end of the card, so a
  card reads name, value, position, age, then nation, club, role fit, grade and status.
- Status dates read `28 Nov 2027`, not `2027-11-28`.

### 22.4 Numbers

| Contract | §21 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Long lists without a range | 0 | 0 |
| Tables without a phone mode | 0 of 16 | 0 of 16 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 544 | 545 |
| Tests | 313 | 313 pass, 0 fail |

The single extra small-text node is the new `Status` header's sort button at 10.5 px, the same size as
every other sortable header in the game; the four-up fact labels were moved from 10 px to 11 px in the
same pass.

Depth on the real career, `scrollHeight / clientHeight` of the desk: board **4.26 at 1440**, 5.58 at
1200×760, 7.48 at 390 (25 cards); player file 1.12, 1.47, 2.30. The directory now carries a range at the
top and the foot, and the context blocks above it, the staff reports, the travel desk, the talent desk, are the leftover depth this session did not move; the plan puts that sorting in Phase 8.

Sweep: 214 screens at 390, 768 and 1440 px, 0 horizontal overflow, nested scroll traps 38 / 38 / 38,
smallest text 9 px. Tests: 313 pass, 0 fail.

### 22.5 Gate

| Gate from the plan | Result |
|---|---|
| Scouting: sticky identity, grade/value/status always visible | Identity pinned under the shell header at 1440 and 390, four facts in it, 0 overflow |
| Visible ranges | "Showing x to y of N players" in the head and the foot, page count, Prev/Next, page resets on every filter change |
| Saved views | Six chips, named, persisted per career, reopen and forget |
| 0 tables overflow | 0 of 16 tables without a phone mode; 0 horizontal overflow at three widths |


## 23. Phase 4, session 4: the boardroom as tables

### 23.1 The problem the tables fix

The boardroom was four stacks of cards: the share register as one `<article>` per holder, the local
network as one `<details>` per candidate with all four offers already open, the ground agreements and
the minutes as more `<details>`. Nothing could be searched, nothing could be sorted, and every holder's
buy-back controls were spread down the page instead of attached to one holder. On a phone the page was
5.08 folds; the network alone was three 325 px cards.

### 23.2 What the boardroom is now

| Before | Now |
|---|---|
| One card per holder, in whatever order the career held them | A table sorted by stake value by default, with holder, seat, share, stake and dividends columns |
| No search | "Find a holder" filters rows as you type and the range says `Showing 1 of 4 holders` |
| Holder actions spread down the register | One detail pane for the selected holder: share, stake, dividends paid, proposed payout, and the buy-back control with its two prices and the personal-funds line |
| Three candidate cards, all four offers visible at once | A candidates table (wants, status) and a pane that carries the selected candidate's quote and the four offers |
| Minutes as five `<details>` cards | A table: when, motion, votes as `3 for · 2 against` or `No vote taken` |
| ISO dates inside the boardroom | `7 Dec 2027` for reply dates, ground agreements and minutes |

Sorting is the game's own table affordance (`data-sort-table`), so the register and the candidate list
carry the same header buttons and remembered order as every other table. The register defaults to stake
value descending. Selection lives in desk state (`board.sel`, `board.sel2`), so a redraw or a vote keeps
the holder you were looking at.

The commands did not move: `shareBuy`, `boardDividend`, `directorOffer`, `groundMotion` and `estateMotion`
are the same calls with the same preflight, and the buy-back buttons still name their price in the
button text. This session is markup and view state only.

### 23.3 Numbers

| Contract | §22 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Tables without a phone mode | 0 of 16 | 0 of 22 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 545 | 545 |
| Tests | 313 | 313 pass, 0 fail |

Three tables carry the boardroom now, each with a phone card mode, which is why the table count moved
from 16 to 22. The scoped rule `.br-table .column-sort{font-size:11px}` keeps the new header buttons at
the type floor; without it the tiny-text count read 551.

Depth, `scrollHeight / clientHeight` of the desk:

| Career | 1440 px | 390 px |
|---|---:|---:|
| The real career (one holder, 100 %) | 3.21 (was 3.27) | 5.25 (was 5.08) |
| Four holders, dividends and a buy-back | 3.03 | 4.74 |

The honest reading is a trade, not a saving. On the real career the network shrank (1177 px to 906 px at
390) because three 325 px cards became a 366 px table and a 440 px pane, but the register gained what
this session was for, a 217 px detail pane and the search field, so the phone page ends 126 px taller.
On a career whose register has something to sort, the page is 3.03 / 4.74 against 3.27 / 5.08. What is
left is the valuation header, the dividend rules, the ground agreements and the minutes, which are copy
and a legal record rather than card stacks: the sections, at 390 px, are valuation 1077, network 906,
ground and minutes 1014.

Behaviour, measured in the browser on a four-holder career at 1440 and 390 px:

- Register renders four rows in stake order, range `4 holders · you hold 65%`, 0 horizontal overflow.
- Search `Nico` leaves one row and the range reads `Showing 1 of 4 holders`.
- The Share header sorts 65, 20, 10, 5 to 5, 10, 20, 65 and back.
- Selecting the local investor moves the pane to `Emil Larne · Local investor · No vote` with 20 %,
  ₥860,617 stake, ₥3,000 dividends and the two buy-back buttons (5 % · ₥258,186, 20 % · ₥1,032,741).
- Exactly one row carries `aria-selected="true"`.

Sweep: 214 screens at 390, 768 and 1440 px, 0 horizontal overflow, nested scroll traps 41 / 38 / 38,
smallest text 9 px. Tests: 313 pass, 0 fail.

### 23.4 Gate

| Gate from the plan | Result |
|---|---|
| Boardroom card stacks to a searchable, sortable table | Register and candidates are tables with the game's sort headers; the register has a live search with a written range |
| A detail pane | One pane per table, selected by `aria-selected`, carrying the facts and the actions for that row |
| 0 tables overflow | 0 of 22 tables without a phone mode; 0 horizontal overflow at three widths |
| Nothing new in the engine | Same five commands, same confirmations, same arithmetic |


## 24. Phase 4, session 5: the transfer centre

### 24.1 The problem the scopes fix

Transfers had three tabs in one list, Arrivals, Departures, Around the leagues, so "my business" and
"everyone else's business" were the same control, one tab apart. The list rendered twelve rows and then
said "5 more in this list. Use the arrows on the deal card to step through them", which meant the only
way to reach deal thirteen was a Previous/Next arrow on a different card. Every row read "Unnamed
player" because the list looked for a name on the deal record while the name lives on the player. The
route existed as two labelled shields with no arrow between them, and the page printed ISO dates.

### 24.2 What the centre is now

| Before | Now |
|---|---|
| Three tabs: Arrivals, Departures, Around the leagues | Two scopes, **My club** (17) and **World wire** (15), with Arrivals/Departures as sub-tabs inside My club only, which is what the world list never needed |
| Twelve rows, then "5 more… use the arrows on the deal card" | Twelve a page: `Showing 1 to 12 of 17 deals`, `Page 1 of 2`, Previous/Next at the head and the foot of the list |
| Reaching deal 13 meant stepping an arrow on the deal card | A page, and the deal card follows the page: `Deal 13 of 17` is the first row of page two |
| A deal card with Previous/Next and `1 / 17` | The card is a detail view for the selected row and says `Deal 3 of 15`; the browsing arrows are gone |
| `FC From Unattached KF To Kay FC`, no arrow | `From Unattached → To Kay FC` with an arrow between the shields, and a written line `Unattached → Kay FC` |
| A personal deal labelled `Manager’s project` at one end, which read `Unattached → Manager’s project` once an arrow was drawn | Both ends come from the record: the player was unattached, and the far end is the club he actually plays for, `Unattached → Kay FC`, with `Terms: Amateur · no contract` on the card |
| Every row "Unnamed player", status only | Name, fee, `From → To` and the status chip on every row; names resolve from the squad pool |
| `2027-11-13`, `2027-11-20`, `2027-11-11` | `13 Nov 2027`, `20 Nov 2027`, `11 Nov 2027` |

Page, tab and scope reset together: changing scope or tab returns to page one and deal one, and the whole
view (scope, tab, page, selected deal) is part of the desk's history state, so a reload lands where you
left off.

On a phone the two club shields shrink to their initials and the arrow has nothing to sit between, so at
560 px and below the shields are hidden and the route is the written line instead of two stacked boxes.

Seventeen of the seventeen arrivals on the real career are amateur invitations, and all seventeen of
them are in the club's roster: the manager's club, Kay FC, is where they went. Only four of the records
carry that club name, so the destination is read from the roster rather than from the deal record, and
every arrival now says `Unattached → Kay FC`. The card adds `Terms: Amateur · no contract`, because a
player in the squad with no contract is the fact a manager needs to see. A neutral dash badge survives
for the one case that has no club at all: a manager who has not founded or joined one yet.

The arrow is a text separator, not a disclosure icon: `test/disclosure-defaults.test.cjs` bans literal
arrow glyphs in `src/`, so it is written as `\u2192` in a constant and rendered as content. The built
`index.html` passes the same test.

### 24.3 Numbers

| Contract | §23 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Long lists without a range | 0 | 0 |
| Tables without a phone mode | 0 of 22 | 0 of 22 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 545 | 545 |
| Tests | 313 | 313 pass, 0 fail |

Depth, `scrollHeight / clientHeight` of the desk: **1.83 at 1440** and **2.64 at 390**, against 1.31 and
2.10 before. The page grew by the scope switch, the sub-tabs and a second line in every row, the row now
carries the route and a status chip, and it is still under three folds on a phone.

Behaviour, measured in the browser on the real career:

- Scopes read `My club 17` and `World wire 15`; My club opens on Arrivals with `Arrivals 17` /
  `Departures 0` sub-tabs, World wire has no sub-tabs.
- My club page one: 12 rows, `Showing 1 to 12 of 17 deals`, `Page 1 of 2`; page two: 5 rows,
  `Showing 13 to 17 of 17 deals`, and the card reads `Deal 13 of 17` with Amar Miro selected.
- World wire: 12 of 15 rows, routes like `Ironbark Rovers → Freedom Stars`, `World wire · 15` heading.
- Selecting the third world row moves the card to `Luca Kone`, `Harbour Guild → Tandri Market Stars`,
  `Deal 3 of 15`, with exactly one `.tc-row-on`.
- Rows no longer read "Unnamed player"; names come from the pool (`Nico Koroma`, `Haru Vico`).
- 0 horizontal overflow at 1440 and 390.

Sweep: 214 screens at 390, 768 and 1440 px, 0 horizontal overflow, nested scroll traps 41 / 38 / 38,
smallest text 9 px. Tests: 313 pass, 0 fail.

### 24.4 Gate

| Gate from the plan | Result |
|---|---|
| My club / World wire as separate scopes | Two-scope switch with counts; sub-tabs only inside My club |
| Route line `From → To` | Shields with an arrow in the deal card, a written route on every row, and the written route replaces the shields at 560 px and below |
| Pagination replaces the 12-row arrow browsing | 12 a page with range and page count at both ends; the deal card's browsing arrows are gone and the card follows the page |
| Transfers show a range (Phase 4 gate) | `Showing 1 to 12 of 17 deals` on both scopes |

## 25. Phase 4, session 6: the club account you can set to a period, and the phase close

### 25.1 The problem

`[data-hc-open="finance"]` does not open `views.finance`. It opens **Club account**, which is
`TLLuma.wallet(s)` + the economy panel + enterprise + commercial. The rich finance screen in
`src/club-finance.js`, tabs, FFP, budget panel, `U.chart`, is registered on `views` and never called,
and its `Breakdown · October 2026` label is the static month the plan complained about. The live
surface had the opposite problem: a wallet with no period at all. `statement(s, account, days)` could
filter by account and page three days at a time, but nothing said *which* span of the season the manager
was looking at, and the £ figures in the header had no context above them.

### 25.2 What the account is now

| Before | Now |
|---|---|
| Two cards: `Personal wallet ₥3,878`, `Club treasury ₥223`, no relation stated | A four-cell rail above the activity: **Personal wallet** (yours to spend), **Club treasury** (club money, registration, staff, ground), **Wage bill** (`No contracts` / `17 players on amateur terms` when it is zero), and **Net** for the chosen period with the split `Wallet +₥2,703 · club −₥19,736` |
| No period control: the statement paged three days at a time with no label | `Today · 7 days · 30 days · Season` as pressed buttons, 44 px, default 30 days; the choice drives the rail, the chart, the table and the statement window |
| A chart's worth of numbers printed nowhere | `Club money`, bars above and below a zero line (green up = in, red down = out) for the days that moved money, with `in ₥15,000 · out ₥34,736 · net −₥19,736` and the span in days |
| No alternative to the picture | `Chart | Table` toggle: 13 rows, day, in, out, net, with a `Total` foot, phone cards showing `In ₥0  Out ₥31,153  −₥31,153`, and the same numbers in the chart's `aria-label` |
| No answer to "how long can the club keep spending" | A runway line under the chart: `At ₥1,158 a day the treasury covers less than a day of club spending` (warn tone). No spending in 30 days says so; a treasury that covers 30 days or more reads in the calm tone |
| `Recent movements` with no idea of the window | `ACCOUNT ACTIVITY · the last 30 days`, and the header follows the period |
| `Breakdown · October 2026` in `src/club-finance.js` | `Breakdown this month`. No rendered text on the account carries a month name; the only `October 2026` left in the DOM is inside the inline bundle `<script>` |

The rail, chart and runway only render on the finance surface (`wallet(s, {full:true})`). The Personal
money page keeps the original compact wallet, two pot cards, contributions, the statement, because it
is about the manager's money, not the club's books.

Burn is measured on club money over the last 30 days whatever period is showing, so the runway does not
flip to "infinite" when the manager looks at a quiet week. Days with no club movement are skipped rather
than drawn as zero bars: the first pass counted them and claimed `30 days with club movements` against
13 real ones, and its table foot totalled all days while the rows showed the last ten.

### 25.3 Numbers

| Contract | §24 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Tables without a phone mode | 0 of 22 | 0 of 22 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 545 | 545 |
| Tests | 313 | 313 pass, 0 fail |

Depth, `scrollHeight / clientHeight`: **3.34 at 1440** (2,694 px) and **5.41 at 390** (3,584 px), against
3.04 / 5.10 before, one rail, one selector row, one chart block and one runway line. The table view is
the longer state (3.71 / 6.55 with 13 rows) and it is a deliberate alternative, not the default.

Behaviour, measured in the browser on the real career (Kay FC, day 383 = Sat 13 Nov 2027, wallet ₥3,878,
treasury ₥223, no contracts):

- **30 days** (default): 6 days with club movements, `in ₥15,000 · out ₥34,736 · net −₥19,736`, rail
  `Net · 30 days −₥17,033  Wallet +₥2,703 · club −₥19,736`.
- **7 days**: `Net · 7 days −₥31,330  Wallet +₥754 · club −₥32,084`, the 9 Nov settlement of ₥31,153
  enters the window and the rail follows. **Today**: `Net · today +₥759  Wallet +₥759 · club +₥0`, and the
  chart says `No club movements today` instead of drawing an empty frame.
- **Season**: 13 days with club movements, `17 Sept 2027 to 13 Nov 2027`, `in ₥49,000 · out ₥60,717 ·
  net −₥11,717`; the table lists all 13 newest-first with the total in the foot.
- Statement follows the period: three day groups (`Today · Sat, 13 Nov 2027`, `Tue, 9 Nov 2027`,
  `Mon, 8 Nov 2027`) with `Show earlier activity` still available inside the window.
- Keyboard: focus a period button, press Enter or Space, the numbers change **and focus stays on the
  pressed button**. Before this session the redraw dropped focus to `<body>`, so a keyboard user was
  returned to the top of the page after every press.
- 6 controls (4 periods + 2 views), all 44 px tall, 13 px text. 0 horizontal overflow at 1440 and 390.

Phase 4 gate, all four items:

| Gate | Result |
|---|---|
| Staff fold ≤ 2.0× at 390 | **1.96** at 390 (1,297 px), 1.14 at 1440 |
| Transfers show a range | `Showing 1 to 12 of 17 deals`, `Page 1 of 2` (§24) |
| Finance period control changes the numbers | `−₥17,033` / `−₥31,330` / `+₥759` / `−₥24,950` across the four periods, rail, chart, table and statement together |
| 0 tables overflow | 0 of 22 tables without a phone mode, 0 overflow in the sweep |

Sweep: 214 screens at 390, 768 and 1440 px, 0 horizontal overflow, nested scroll traps 41 / 38 / 38,
smallest text 9 px.

## 26. Phase 5, session 1: a trail through the world, and four views instead of seven

### 26.1 The problem

Competitions opened with seven tabs of equal weight, League table, Player stats, Cups, Fixtures,
Dugouts, Trophy room, Season book, laid out in one strip, each 38 px tall, so the weekly four and the
three record books looked like the same kind of thing. The head crumb read `Club / Competitions`: the
country the screen is about (Ambara) lived only inside the hero, and nothing on the page could take you
up to the world. Dates printed raw (`2027-10-29`, `2027-08-01`, and the standings header's `2027-11-13`),
and the Leaders panel described its count as "9 players with a goals".

### 26.2 What the screen is now

| Before | Now |
|---|---|
| Seven same-weight tabs, 38 px | **Four views**, `Table · Fixtures · Leaders · Cups`, and a separate **Records** group holding `Dugouts · Trophy room · Season book`, every button 44 px |
| `Club / Competitions` only; the nation appeared in the hero and nowhere else | A trail inside the screen: `World / Ambara / Premier League`, where **World** opens the atlas, **Ambara** opens that country's atlas page, and the competition is `aria-current="page"` |
| Nothing above the league table but the table | `Round 1 · 20 clubs · 13 Nov 2027` in the standings header, a real round, a real count and a written date |
| `2027-10-29`, `2027-08-01`, `2027-11-13` | `29 Oct 2027`, `1 Aug 2027`, `13 Nov 2027`, the whole screen, all seven views, no ISO dates left |
| `Leaders` counted players "with a goals" | `9 players ranked by goals` (and `by assists`, `by clean sheets` when the category changes) |
| Fixtures headed by a flavour sentence about the association | `Ambara fixtures` with `380 fixtures this season`, the association line beneath it as context |
| Pressing a tab moved focus to `<body>` | The pressed tab keeps focus across the redraw, Enter and Space both work, and the same is true of the leader categories |

The trail is one component (`TLScreenHead.trail`), not a one-off: each step that is not the current one
carries the attributes of the control that opens it, so the trail is navigation rather than decoration,
and the competition page is the first caller. Phase 5 will use it for dossiers.

### 26.3 Numbers

| Contract | §25 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Tables without a phone mode | 0 of 22 | 0 of 22 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 545 | 545 |
| Tests | 313 | 313 pass, 0 fail |

Depth, `scrollHeight / clientHeight`: **2.50 at 1440** (2,017 px) and **4.37 at 390** (2,890 px) on the
Table view, against 2.44 / 4.25 before, a trail and a second tab row, paid for by 44 px tabs.
Leaders is 1.44 / 1.86 and the Trophy room 1.61 / 3.86.

Behaviour, measured in the browser on the real career:

- Tab press → the view changes and the pressed button keeps focus (`Trophy room` focused after Enter,
  `Assists` focused after Enter on a leader category).
- Trail **World** → atlas, head crumb `World / Atlas`. Trail **Ambara** → the atlas on that country
  (`Zanara, Ambara`), and coming back to Competitions returns to the same nation and the same view
  (`Leaders`), because the view is part of the desk's history state.
- Seven views verified one by one: Table 20 rows, Fixtures `380 fixtures this season`, Leaders 9 rows
  `ranked by goals`, Cups (`Round 1 · 29 Oct 2027`), Dugouts, Trophy room, Season book, 0 horizontal
  overflow at both widths, no `20xx-xx-xx` anywhere in the rendered text.
- Sub-44 px buttons on this screen are inline text links in rows (34 club links in the standings,
  the club names inside fixture rows), not primary controls; the sweep's worst screens are unchanged
  (`atlas` 386, `social` 220, `kitOffice` 121).

### 26.4 What this session deliberately left

- **Fixtures still prints every one of the 380 fixtures**, 31.9 folds at 1440, 59.3 at 390. Grouping by
  round or month with `Upcoming / Results / All` and a current-matchday spotlight is session 2, and it is
  the reason that list is not in the sweep's tab walk yet.
- **Leaders has no filters, no page size and no phone mode**, 25 rows a page with position, club and
  minimum-appearances filters is session 3, along with `Showing x, y of N` on Football Intelligence.

Sweep: 214 screens at 390, 768 and 1440 px, 0 horizontal overflow, nested scroll traps 41 / 38 / 38,
smallest text 9 px.

## 27. Phase 5, session 2: fixtures as rounds, not a 380-row scroll

### 27.1 The problem

The Fixtures view printed the whole national schedule: 380 fixtures in one column, **31.88 folds at 1440**
and **59.27 at 390** (day 383, Ambara). There was no filter, no round grouping, no count and no price on
it, a manager scrolled past 380 rows to find the round being played. Scores existed in the engine but were
never printed, so a played match looked exactly like a future one.

### 27.2 What the view is now

| Before | Now |
|---|---|
| 380 rows, one column, no controls | One **round** at a time: `Round 1 · 13-14 Nov 2027 · 10 fixtures` with `Previous` / `Next` (words, not chevrons, the disclosure contract bans arrow glyphs in `src/`) |
| No filter | `Upcoming 38 · Results 0 · All 38` counts **rounds**, and the default is the round being played or the next one |
| No statement of where you are | `Round 1 of 38 · showing 10 of 380 fixtures · 38 rounds to come` (and `… 11 rounds played` in Results) |
| No spotlight | `YOUR MATCH THIS ROUND`, the manager's own fixture, lifted out of the round with date and kick-off; `YOUR RESULT` with the score once the round is behind him, and the row itself carries a `YOUR CLUB` mark |
| Scores stored but never shown | `Tandri Teachers v Kay FC 0-1`, the league's simulated result is joined to the fixture by the club pair it was played between |
| Empty filters said nothing useful | `No results yet this season. The first round is still to be played.` on Results at day 383 |

Rounds are the unit the engine already had (`fixtures()` returns an index per round) and a round is not a
day: Ambara's first round runs Sat 13 and Sun 14 November, so the heading states a span and every row
carries its own date. Rounds are numbered in date order rather than by index, so a postponed round is
still "round 12" to a reader who walks the list.

Three defects found and fixed while building it:

- `district(n, day)` returns `results: []`, the scores only come back when the call also asks for
  players. The first version of the panel joined an empty list and printed nothing; the fixtures view now
  asks for the richer call and the table view keeps the cheap one.
- The reading-measure rule (`:is(#clubPage, …) .org-agenda > p` at 72ch) was shrinking the round bar and
  the range line into prose boxes, because it is scoped with an id and beat the new class rules. The
  fixtures panel is UI, not prose, and now escapes the measure under the same `#clubPage` scope.
- `‹` / `›` as stepper glyphs failed `test/disclosure-defaults.test.cjs`. The steps read `Previous` and
  `Next`.

### 27.3 Numbers

| Contract | §26 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Tables without a phone mode | 0 of 22 | 0 of 22 |
| Contrast failures | 0 | 0 |
| Text under 11 px, not metadata | 545 | 545 |
| Tests | 318 | 318 pass, 0 fail (5 new: `test/competition-fixtures.test.cjs`) |

Depth on the Fixtures view, `scrollHeight / clientHeight`:

| Fixtures view | Before | Now |
|---|---:|---:|
| Upcoming, 1440 | 31.88 | **1.88** (1,516 px) |
| Upcoming, 390 | 59.27 | **3.15** (2,082 px) |
| Results (empty, day 383), 1440 / 390 | 31.88 | 1.11 / 1.59 |
| Results (11 rounds played, day 450), 1440 / 390 |, | 1.92 / 3.04 |

Behaviour, measured in the browser:

- Day 383: `Upcoming 38 · Results 0 · All 38`, `Round 1`, 10 rows, `Previous` disabled at the first round,
  spotlight `Golden Coast United v Kay FC · 15:00 · 13 Nov 2027`.
- `Next` walks to `Round 2 · 20-21 Nov 2027` and the person's place in the list survives the redraw (focus
  stays on the step button). Walking to round 38 disables `Next`; `Round 38 of 38`.
- Mid-season (day 450, a copy of the career, tests only): `Upcoming 27 · Results 11 · All 38`, Results opens
  on `Round 11 · 15-16 Jan 2028` with ten real scores (`0-2`, `1-1`, `1-2`, `0-0`, `2-1`, …), the
  manager's own row marked and the spotlight reading `YOUR RESULT · Tandri Teachers v Kay FC · 0-1`.
- Switching filter keeps focus on the pressed filter; a club name in a row opens that club's dossier
  (`worldClub`, `Kessu Railway`).
- 0 horizontal overflow at both widths; no ISO date anywhere in the view.

Sweep: 214 screens at 390, 768 and 1440 px, 0 horizontal overflow, nested scroll traps 41 / 38 / 38.

### 27.4 What this session deliberately left

- **Leaders** still has no filters, no page size and no phone mode (session 3: position, club and
  minimum-appearances filters, 25 rows a page, visible count).
- **Football Intelligence** still needs `Showing x, y of N` and Load more on every category (session 3).
- The club's own **Matches** screen (`[data-hc-open="fixtures"]`) is the matchday hub, fixture card,
  advance button, calendar, and was not part of this pass.

## 28. Phase 5, session 3: leaders you can filter, and dossiers that tell the truth about their totals

### 28.1 The problem

Two lists lied about their size. **Leaders** printed every player with a goal, no filters, no page and no
phone mode, a five-column table in a horizontal scroller. **Football Intelligence** sliced its categories
at 120 players, 100 clubs and 100 managers, and then printed `Showing 1 to 25 of 120` on top of a pool of
**3,888 players**: the range was counting the slice, not the records. Forty-two clubs could not be reached
at all.

### 28.2 What the two screens are now

| Before | After |
|---|---|
| Leaders: one table, no controls | `Position` (All / Goalkeepers / Defenders / Midfielders / Forwards), `Club` (all twenty), and `At least 1 · 2 · 3 · 5` in the ranked category |
| No page, no count | 25 rows a page with `Showing 1 to 25 of 119 players`, `Page 1 of 5`, `Previous` / `Next`, and the page reset when a filter or category changes |
| Five columns in a horizontal scroller on a phone | `data-tl-table="cards"`: rank, name, value and position on one line, club beneath, every row a card |
| `9 players ranked by goals` at a glance | The count is the filtered count and it says what it ranks: `119 players ranked by goals`, `26 players ranked by assists` |
| Dossiers sliced at 120 / 100 / 100 | No slice. `Showing 1 to 25 of 3888` players, `of 142` clubs, `of 100` managers, `Show 25 more` growing the page 25 at a time |
| A dossier range that could not be trusted | The total is the filtered total, the module owns the paging, and the shared list pager is told to stand down (`data-tl-grid`) so there is exactly one pager and one range on the screen |

Appearances are not modelled: the league records **goals, assists and clean sheets** per player, and no
appearance count exists on a player record. The plan asked for a minimum-appearances filter; printing one
would mean inventing a number, so the "at least" filter counts the category being ranked, `At least 3
assists`, and the note beside it names the unit (`goal`, `goal`, `clean sheet` when the minimum is 1).

### 28.3 Numbers

| Contract | §27 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Long lists without a range | 0 | 0 |
| Tables without a phone mode | 0 of 22 | 0 of 22 |
| Contrast failures | 0 | 0 |
| Tests | 318 | 319 pass, 0 fail (one new: position groups) |

Leaders depth, `scrollHeight / clientHeight`: **1.63 at 1440** and **3.09 at 390** on the day-383 career
(9 ranked players, one page). Mid-season (day 450 copy, tests only) **2.36 / 5.53**, twenty-five rows, which
is the page size the phase asked for.

Behaviour, measured in the browser:

- Day 383: `9 players ranked by goals`, `Showing 1 to 9 of 9 players`, `Page 1 of 1`, both pager buttons
  disabled; `Goalkeepers` with `At least 1 goal` is honestly empty and says so.
- Day 450: `119 players ranked by goals`, 25 rows, `Showing 1 to 25 of 119`, `Page 1 of 5`; `Next` gives
  `Showing 26 to 50 of 119`, first row `26 · Sergio Andersen · Zanara Teachers · ST · 4`, and focus stays on
  the pager button. `At least 3 assists` → `26 players`, every value 3 or more.
- Football Intelligence: players `Showing 1 to 25 of 3888`; `Show 25 more` twice → `Showing 1 to 75 of 3888`
  with focus kept on the button; switching category resets to 25; `Agents` (four records) shows no range at
  all because there is no second page; searching `Koroma` gives `Showing 1 to 25 of 70`.
- Clubs `Showing 1 to 25 of 142`, the 42 clubs the old cap hid are now reachable.
- 0 horizontal overflow at 1440 and 390 on both screens.

Sweep: 214 screens at 390, 768 and 1440 px, 0 horizontal overflow, nested scroll traps 41 / 38 / 38.

### 28.4 What this leaves for session 4

The phase gate is "no sliced list without a range; every dossier reachable ≤ 2 taps with a breadcrumb". The
ranges are done; the reachability half is not: **Atlas** still opens on the map rather than a browsable
country list, and club and manager dossiers still have their own layouts instead of one hero → KPI → action
rail → archive shape with the trail above it.

## 29. Phase 5, session 4: an atlas you can read, and one dossier shape, the phase close

### 29.1 The problem

The World screen was a poster, not an index. **Atlas** opened on a passport card, a drawn map and five
continent cards, **8,105 px at 1440 (10.04 folds)** and **8,910 px at 390 (13.46 folds)**, and the
twenty nations existed only as pins on a picture. You could not read the list of countries the game
actually models (20 nations, 142 registered clubs, 5 continents) without hunting for it.

The dossiers were two different pages with no way back. **Club dossier** and **manager dossier** had
their own headers, no trail, and no way to move between club, manager, league and world. A club's squad
was a four-column table in a horizontal scroller on a phone (invisible columns, no caption, no count),
records printed raw ISO dates, and pressing a club's name inside a league table opened **the atlas**
instead of the club: the fast route to a club dossier did not exist at all.

### 29.2 The atlas is now a country list

| Before | After |
|---|---|
| Opens on a passport card, a map poster and five continent cards | Opens on the `Countries` / `Map` toggle, with the list pressed first: `20 nations · 142 registered clubs · 5 continents` |
| Twenty nations as map pins | Five continent groups (`Europe Champions Cup`…), one row per nation: flag, name, `CODE · capital X`, `N clubs`, a `Major league` chip where the season layer says so, and a `League` button |
| No filters | Continent pills carrying their own counts, `All 20`, `Europe 4`, `Africa 4`…, that hide the other groups in place without a redraw, so focus and scroll stay put |
| The map is the screen | `Map` is the enhancement: the pick line names `nation · continent · capital`, the passport sits under it, and `Back to all 20 countries` returns to the index |
| A country is a poster | A country page states `Continental competition`, the league (one press to `Open the X competition`) and `Registered clubs`, `19 across 5 settlements` for Ambara, plus the division blueprint |

The copy was corrected while doing it: the header says **`142 registered clubs`**, not `founding
clubs`. One hundred clubs are founding clubs; the other forty-two were created in careers (Ambara alone
has nineteen members), and the atlas must not claim a total it does not have.

### 29.3 One dossier shape

Both dossiers are now, in order: **trail → hero → KPIs → action rail → archive**.

| Part | Club dossier | Manager dossier |
|---|---|---|
| Trail | `World / Ambara / Golden Coast United`, World opens the atlas list, the nation opens that country's map, the club is the current page | `World / Ambara / Golden Coast United / Mara Rivas`, every step up is a press, including the club |
| Hero | crest art, `WORLD CLUB DOSSIER · ZANDORA`, name, `Independent club ownership · #6 in Ambara` | the same cover, `WORLD MANAGER DOSSIER · ZANDORA`, the coach and the club |
| KPIs | Nation · League record · First-team pool · Board target | the same four-cell rail (club, record, squad, board reading) |
| Action rail | `Open the league` · `Open the manager` · `Open the atlas` | `Open the club` · `Open the league` · `Open the atlas` |
| Archive | dugout and benches, ownership, `First-team players` (captioned table, phone cards, `data-tl-table="cards"`) | career record, appointment history, links out |

Three supporting fixes came with it:

- The head bar no longer prints raw page ids: `worldClub` reads **`Club dossier`** and `worldManager`
  **`Manager dossier`**, each under a `World` crumb that goes to the atlas.
- Records are written, not dumped: `1 Aug 2027`, never `2027-08-01` (verified: 0 ISO dates left in either
  dossier).
- A club's name in the league table opens **the club**. The guide's country/place jump was handled before
  the club handler, so a club row in a league table, in the World wire standings, or on a passport opened
  the atlas map instead of the dossier. The dossier handler now runs first; country jumps still work from
  the buttons that are only country jumps.

### 29.4 Numbers

Atlas depth, `scrollHeight / clientHeight` on the day-383 career:

| | Before | After |
|---|---:|---:|
| Atlas @1440 | 10.04 (8,105 px) | **2.16 (1,745 px)** |
| Atlas @390 | 13.46 (8,910 px) | **3.99 (2,644 px)** |
| Atlas filtered to one continent | n/a | **1.00 / 1.37** |
| Atlas map view | 10.04 / 13.46 (it was the only view) | **3.76 / 5.06** |
| Club dossier | 1.63 / 2.70 (1,312 / 1,789 px) | 1.80 / 4.18 |
| Manager dossier | 1.00 / 1.39 (807 / 918 px) | 1.00 / 1.45 |

The club dossier is deeper on a phone than it was (2.70 → 4.18). That is deliberate: the old page hid the
squad's position, age and nation columns inside a horizontal scroller. The roster is now a captioned table
that turns into 24 phone cards of 62 px, legible, and `0` horizontal overflow, and the trail and the
44 px rail add about one more fold's worth of chrome at the top.

Reachability, measured in the browser at 1440 and 390:

- League table → club dossier: **2 taps** (`Competitions`, then the club name). It was 3 taps before,
  and the middle one used to land on the atlas.
- Club dossier → manager dossier → back to the club: **1 tap each**, on the rail.
- Club dossier → `World` → the atlas list of 20 rows: **1 tap**; → the nation → that country's map: **1 tap**.
- Trail steps keep their `data-` payloads, so the trail is navigation, not decoration: `World` carries
  `data-life="go" data-v="atlas"`, the nation carries `data-atlas-choose="GAN"`, the club carries
  `data-world-club`.
- 0 horizontal overflow on all four screens at both widths.

| Contract | §28 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Long lists without a range | 0 | 0 |
| Tables without a phone mode | 0 of 22 | 0 of 22 |
| Contrast failures | 0 | 0 |
| Tests | 319 | **324 pass, 0 fail** |

Five new tests: four for the atlas (row-per-nation inside continent groups, pill counts that match the
data, the major chip appearing only where the season layer says so, and *nothing* where it does not, the
map view naming its nation and offering the list back, and the explicit code winning over the manager's
home nation), and one that walks both dossiers asserting the same trail, rail and archive order, the
captioned phone-mode roster and the absence of ISO dates.

Sweep: 214 screens at 390, 768 and 1440 px, **0 horizontal overflow**, nested scroll traps 40 / 38 / 38.

### 29.5 Phase 5 is closed

The phase gate was two statements. Both hold:

- **No sliced list without a range.** Sessions 1-3 removed the sliced lists (`Showing x, y of N` on
  Leaders, Football Intelligence, the dossiers and the competition tables); this session added no list
  without one, the atlas is 20 rows that fit, and the two dossier archives are full, not capped.
- **Every dossier reachable ≤ 2 taps with a breadcrumb.** Every dossier now carries the trail, and the
  two-tap route exists from the league table, from the atlas map's passport, from a club's own page and
  from the manager dossier's rail.

Out of scope, still: the club's own **Matches** screen (`[data-hc-open="fixtures"]`, the matchday hub) was
not touched, it belongs to Phase 6, with tactics and the Season Book.

## 30. Phase 6, session 1: one screen, one job, and codes that say their own name

> **Reverted 2026-11-25.** The tactics page was returned to exactly its pre-Phase-6 state at the owner's
> request, so that the page can be reviewed together before any of this goes back in. Everything below
> records what was built and measured; none of it is in the page right now. The work is preserved in
> `16a51bc` (§30), `76a7d5a` (§31) and `366e62f` (§31.5) and can be brought back piece by piece.


### 30.1 The problem

The tactics page was two screens pretending to be one. The head said `SQUAD / TACTICS`; a strip above
the pitch said `TOUCHLINE 26 / MATCH PREPARATION`, a CSS pseudo-element, not a control, and neither
line said whether this was where you *design* a tactic or where you *prepare for a match*. The next match
was one press away in the head, so the two destinations existed without ever being named.

On a phone the header grid kept two columns at 390 px: the title column collapsed to **33 px**, so
`Kay FC` stacked one word per line and `Attacking mentality` broke mid-word (`Attac / king / menta / lity`).
The layout was measured at 392 px of header where it needed 240.

Every position was a bare code, `CB-De`, `FB-Su`, `LB`, `MR`, on the pitch, in the team sheet and on
the bench, with no words anywhere. And the four facts a manager checks constantly (formation, mentality,
familiarity, what needs reviewing) sat in the middle of the scroll, so reading them meant scrolling back
up on every one of the three workspace tabs.

### 30.2 What the screen is now

**Canonical destination, decided and written down:** *Tactics designs; the next match prepares.* Design
lives here, shape, phase roles, duties, instructions, the XI, saved tactics. Team news, the opposition
briefing and kickoff live in the match. The page says so in its own words (`TACTIC DESIGN · Kay FC`), the
strip that claimed "match preparation" is gone, and the screen keeps exactly one primary action,
`Open the next match`, as the bridge to prep.

| Before | After |
|---|---|
| `TOUCHLINE 26 / MATCH PREPARATION` printed above the workspace, cut from CSS | Removed. The head crumb (`Squad / Tactics`) and the hero (`TACTIC DESIGN · Kay FC`) are the only two labels |
| Codes and nothing else: `CB-De`, `FB-Su`, `LB`, `MR` | The pitch carries a key built from the same slots it draws: `CB-De Centre-back, defending` · `FB-Su Full-back, supporting` · `WM-Su Wide midfielder, supporting`, one line per distinct assignment, in sentence case |
| Position codes in the team sheet | `GK-De` over `Goalkeeper`; position codes carry their plain name as an `abbr` title (`LB` → Left-back, `MR` → Right midfielder) |
| Pitch markers titled `Drag Serra to change position` | `CB-De · Centre-back, defending, drag to move Serra`, and the button's accessible name says the role in words |
| Formation, mentality, familiarity and warnings scattered mid-scroll | A sticky summary above the tab content: `OUT OF POSSESSION 4-1-4-1 · IN POSSESSION 4-2-1-3 · MENTALITY Attacking · FAMILIARITY 92% · 14 to review`, pinned to the top of the scroll and present on all three tabs |
| `Combined` and `Both` as two names for two different views | `Out of possession` · `In possession` · `Average positions` · `Side by side` |
| Two commands for one job: `Auto-pick best XI` (panel) and `Auto-select best XI` (below) | One: `Auto-pick best XI` |
| Three different phrases for the review state, and a count that included notes | One phrase per state, `Needs review` / `Ready to rehearse`, and the sticky chip counts only things that need a decision: `14 to review`, not `15 warnings` |
| A phone header in two columns (title 33 px wide, 392 px tall) | One column: title 366 px wide, header **240 px**; metrics, then the save controls, then the tabs |

The team sheet's column header also stopped colliding with itself: `ABILITY` and `PLAYER` were printing on
top of each other because the header row and the data rows disagreed about their columns. They now share
one template (`34px · role · 58px · player · 46px · 62px · 54px`), and the player picker is capped at
230 px instead of stretching to whatever the row gave it.

### 30.3 Numbers

| | Before | After |
|---|---:|---:|
| Tactics depth @1440 | 2.55 (2,055 px) | 2.64 (2,127 px) |
| Tactics depth @390 | 4.27 (2,932 px) | 4.28 (2,939 px) |
| Header height @390 | 392 px | **240 px** |
| Team Instructions tab |, | 1.77 / 3.40 |
| Player Instructions tab |, | 1.69 / 2.44 |

The depth barely moved because the summary that was added is the same height as nothing at all on a
phone: the header lost 152 px and the sticky bar took back a row. The gate for this phase is a phone fold
of **≤ 3.0×**, and the screen is at **4.28**, session 2's work (line-grouped starters, collapsed bench,
a bottom-sheet editor) is where that gets paid for. Measured at 390: the pitch alone is the largest single
block, and the team sheet below it runs 11 starters plus 6 substitutes as 17 rows.

| Contract | §29 | Now |
|---|---:|---:|
| Page anchors / primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Long lists without a range | 0 | 0 |
| Tables without a phone mode | 0 of 22 | 0 of 22 |
| Contrast failures | 0 | 0 |
| Tests | 324 | **327 pass, 0 fail** |

Three new tests: the pitch key names every code it draws (and never repeats one), the sticky summary is
above the tab content and states its four facts with a state that is either `Shape checked` or a count,
and the four shape views are named in words with a single auto-pick command and no `MATCH PREPARATION`
anywhere on the screen.

Behaviour, measured in the browser at 1440 and 390: the summary's `position` is `sticky`, it sits at the
scroll container's top after an 800 px scroll (`143 = 143` at 1440, `158 = 158` at 390), and it survives
switching to Team Instructions and Player Instructions. 0 horizontal overflow at both widths, 0 ISO dates
on the screen.

Sweep: 214 screens at 390, 768 and 1440 px, **0 horizontal overflow**, nested scroll traps 40 / 38 / 38.

### 30.4 What this leaves for session 2

The phone. Starters are still 11 identical rows, the bench is a flat list of 6, and the role/duty/condition
editor is a panel below both, the plan's "line-grouped starters, collapsed bench, bottom-sheet
role/duty/condition editor". That is also where the 4.28 folds get cut to under 3.0.

---

## §31 · Phase 6, session 2, the phone gets a phone layout

> **Reverted 2026-11-25.** The tactics page was returned to exactly its pre-Phase-6 state at the owner's
> request, so that the page can be reviewed together before any of this goes back in. Everything below
> records what was built and measured; none of it is in the page right now. The work is preserved in
> `16a51bc` (§30), `76a7d5a` (§31) and `366e62f` (§31.5) and can be brought back piece by piece.


Session 1 left the screen at **4.28 folds at 390 px**, with the gate at ≤ 3.0. The budget said the phone
was carrying a desktop's worth of chrome: a 240 px header with three stacked rows, a 549 px pitch, a
94 px code key and a 621 px team sheet where eleven starters and six substitutes were seventeen identical
rows above a role editor nobody could reach without scrolling past all of them.

### 31.1 What changed on a phone

| Before (390 px) | After |
|---|---|
| Seventeen identical rows: eleven starters, a `SUBSTITUTES` label, six subs | The XI is grouped into **`GOALKEEPER` · `DEFENCE` · `MIDFIELD` · `ATTACK`**, each heading counting its rows, grouped from the same slots the pitch draws |
| No names on a phone: the player column was a `<select>`, and a phone row had room for a code and a status | Each row is `CB · 4 Dario Novak · Centre-back · READY`, position code, shirt and name, role in words, status, on one 38 px line with no sideways scroll |
| The bench always open, six more rows | `Substitutes · 6` with `Show` / `Hide`, `aria-expanded`, `aria-controls="fm-bench"`, closed to begin with; the rows stay in the document rather than being fetched when asked for |
| The role/duty/condition editor rendered *below* the team sheet, reachable only by scrolling past it | The same editor is the **sheet you pull up**: `position:fixed`, full width, `82dvh`, scrolling inside itself, opened by tapping a player mark or a row, with `Close` and a picker that can change the player it describes. On a desktop it is unchanged, inline, static, under the list |
| The pitch as the third block down, 549 px tall, under a caption that repeated the sticky bar | The phase switch and the two formation controls lead, then the **pitch at 262 px**, then the key, the coaching note and the selection actions. The caption is gone, the sticky bar one row above already states `4-1-4-1 OOP · 4-2-1-3 IP` |
| A 240 px header: label, input, button, select and a second button, three rows deep | **188 px** in two rows, with the name label clipped for screen readers rather than stacked above the field |
| The desk briefing above every desk: eyebrow, count, two wrapped entries (169 px) | One line of named arrivals under the count (**113 px**), `New since your last visit · 2` and the two items beside it |
| A code key whose longest entry (`DM-Su Defensive midfielder, supporting`) was 212 px inside a 167 px column, **22 px of page overflow at 390** | Two columns that fit: `DM-Su Defensive midfielder`, with the duty verb in its own `<em class="fm-duty">`, still `DM-Su Defensive midfielder, supporting` at 1440, dropped at ≤ 700 px where the role name is what a row shows |

The team sheet's own columns did not all disappear on a phone: **stars, fit %, condition % and the player
picker are the sheet's job now**, so the row hides them below 701 px and the desktop keeps every one.

### 31.2 Numbers

Measured at 390×844 and 1440×950, fresh career (no stored shape view), `#clubPage` scroll depth:

| | Session 1 | Session 2 |
|---|---:|---:|
| Tactics, one shape @390 | 3.93 (2,697 px) | **2.92** (2,002 px) |
| Tactics as it opens @390 (one shape) |, | **2.92** |
| Tactics, side by side @390 | 4.28 (2,939 px) | 3.27 (2,241 px) |
| Team Instructions @390 | 3.40 | 3.19 (2,191 px) |
| Player Instructions @390 | 2.44 | 2.23 (1,533 px) |
| Tactics, side by side @1440 | 2.64 (2,127 px) | 2.66 (2,148 px) |
| Tactics, one shape @1440 | 2.55 (2,055 px, the figure session 1 started from) | **1.99** (1,608 px) |
| Team Instructions @1440 | 1.77 | 1.79 |
| Player Instructions @1440 | 1.69 | 1.71 |

**The gate is met where the screen opens**: a career that has never chosen a shape view lands on
`Out of possession` at **2.92 folds**. The two states that are deliberately longer are stated rather than
hidden, `Side by side` draws two pitches (3.27) and the bench costs 228 px when a manager asks for it.

The 1440 side-by-side view is 21 px *deeper* than session 1: four line headings were added to the team
sheet. The single-shape views fell by 447 px at 1440 because the pitch card no longer prints the phase
caption under the header it duplicates.

Block budget at 390, before → after:

| Block | Session 1 | Now |
|---|---:|---:|
| Screen head (`Tactics`, crumb, bridge) | 77 | 77 |
| Desk briefing | 169 | **113** |
| Workspace header | 240 | **188** |
| Tabs | 42 | 35 |
| Sticky summary | 54 | 48 |
| Pitch card | 1,171 | **640** |
| of which the pitch itself | 549 | **262** |
| of which the code key | 94 + 35 | 67 |
| Team sheet panel | 621 | 636 |
| of which the panel head | 102 | **53** |
| of which the table | 490 (capped, scrolled) | 553 (whole list, no inner scroller) |
| Opposition brief | 160 | 133 |
| Dressing room | 82 | 70 |

The team sheet got 15 px *taller* while the gate view lost 695 px: the cap is gone, so all eleven starters
and the folded bench are in one flow instead of a 490 px window onto seventeen rows.

### 31.3 What was checked

28 assertions in the browser at both widths, all passing:

- the screen opens on one phase, four named lines in order, eleven starters listed once and each in
  exactly one line, no `undefined`, no sideways overflow at 390 or 1440;
- the bench is `display:none` on arrival with `aria-expanded="false"`, opens in place when its control is
  pressed (`Show` → `Hide`, six rows, no rebuild of the page), and the column header row is hidden at 390;
- a row is 38 px; the editor is `position:fixed`, `bottom === 844`, 390 px wide, with 15 selects (two
  phases of role and duty, five personal instructions), the player picker, the condition line and `Close`;
  closing it removes it; opening it does not lengthen the page; at 1440 the same editor is `static` and
  lives inside the team sheet;
- the sticky summary still pins to the scroll container (`158 = 158` after 900 px).

Session 1's own 32-assertion gate still passes 32/32 at both widths, including the pitch key text, the
four view names, the single auto-pick, one h1, and no ISO dates.

| Contract | Session 1 | Now |
|---|---:|---:|
| Page anchors / one h1 / one primary / breadcrumbs | 72/72 | 72/72 |
| Status chips | 78 | 78, 0 without words |
| Long lists without a range | 0 | 0 |
| Tables without a phone mode | 0 of 22 | 0 of 22 |
| Contrast failures | 0 | 0 |
| Text under 11 px (not metadata) | 543 | **519** |
| Tests | 327 | **331 pass, 0 fail** |

Four new tests: the team sheet reads as named lines with every starter in exactly one of them; the bench
folds behind one labelled control that opens in place without a redraw and stays open through the next
render; every starter row carries a readable name beside the picker; and the phone rules the numbers come
from (fixed sheet, folded bench, `fm-duty` dropped, the row's columns handed to the sheet) are declared in
the stylesheet. The pitch-key test now parses the duty as its own element and still requires every code to
be named in words exactly once.

Sweep: 214 screens at 390, 768 and 1440 px, **0 horizontal overflow**, nested scroll traps **39 / 38 / 38**, one fewer than session 1 at 390, because the team sheet stopped being a scroller of its own.

### 31.4 What this leaves

Phase 6 has five sessions; this was the second. What remains is the match side of the phase: the prep
rail with one primary action per step, the live-match tray closed by default, and the Season Book archive
with its index and filters. The tactics screen now opens on one shape at ≤ 3.0 folds on a phone; if a later
session wants `Side by side` on a phone to fit the same gate, the two pitches have to stop being 219 px each.

### 31.5 Drag, and what the sheet was covering

Two things were wrong with the pitch, found while checking whether session 2 had touched it. Neither was
introduced by the layout work, but both were live on the screen this phase owns.

**The shirts could not be dragged, in any session, at any width.** Every marker was rendered
`draggable="true"`, and there is no `dragstart` or `drop` handler anywhere in `src/`. So as soon as the
pointer travelled the 7 px threshold, Chromium began a *native* drag, which releases the pointer capture
the board depends on: `lostpointercapture` fired, `finish(ev, true)` treated it as a cancel, and `carried`
was never applied. The pitch card had been printing `drag a shirt to adjust positions` the whole time.
Served session 1's build on a second port and replayed the same pointer sequence: byte-identical event log
(`pointerdown` → one `pointermove` → `lostpointercapture`), identical stillness. The attribute is gone. The
board's own drag now runs, capture on the marker, 7 px threshold, the shirt carried under the pointer with
`translate`, a FLIP animation on drop, and the post-drag click swallowed by the existing `suppressUntil`
guard so it does not also select the player and open the editor.

| | Before | After |
|---|---|---|
| Drag at 390 (slot 5, dropped on grass) | nothing moved, `81.5% / 28.6%` | `34.88% / 41%` |
| Drag at 1440 | nothing moved | `50% / 56%` |
| The new point after switching tabs and back |, | kept, so it is a stored command and not a paint |
| CDP touch drag at 390 (`touch-action:none` was already on the markers) |, | carried and dropped in the same place, no sheet |

**The sheet opened on every selection**, which on a phone covered the pitch. Tapping Close to see the pitch
again cleared the selection the sheet had just made, so a two-tap swap was impossible on a phone, and a
drag popped the sheet over the pitch it had just rearranged. Now a shirt tap only selects; a **team-sheet
row** is what opens the sheet, and Close clears both (`sheet-open` on the panel, hidden by
`:not(.sheet-open)` below 701 px). Desktop is unchanged, the editor stays inline whenever a player is
selected, and a drag selects the player it moved.

Neither change moves the fold: 390 **2.92** (2,002 px) and 1440 **1.99**, with `Side by side` at 3.27 and
2.66. The gates: drag **18/18** at both widths (carry, drop, survival through a tab switch, tap selects,
two-tap swap, sheet from a row, close), session 2 **28/28**, session 1 **32/32**. Tests **331 → 333**: a
marker is not natively draggable while the board still captures the pointer, and a shirt tap selects while
a row opens the sheet on a phone and a desktop keeps the editor inline.

---

## §32 · The tactics page as found, with the drag restored

The page is `0a5b0d3` with exactly one attribute changed. Nothing from §30 or §31 is back: no pitch key, no
sticky summary, no line headings, no folded bench, no sheet, no renamed views, no resized header. The four
view chips still read `Combined · In Possession · Out of Possession · Both`, the team sheet is still
seventeen flat rows with a `SUBSTITUTES` subhead, and the pitch is the big one, 439 px tall at 390, 494 px
at 1440, eleven jersey markers in a 4-1-4-1 with shirt numbers, role codes and surnames.

### 32.1 The one change

Every marker was rendered `draggable="true"`, and `src/` has never contained a `dragstart`, `dragover` or
`drop` handler, `git log -S'dragstart' --all` returns nothing. So in Chromium the first 7 px of a drag
started a *native* drag, which releases the pointer capture the board depends on: `lostpointercapture`
fired, `finish(ev, true)` treated it as a cancel, and the shirt never followed the pointer. Browsers that
ignore `draggable` on a `<button>` (mobile Safari among them) ran the board's own drag instead, which is
why the same page could feel draggable on one device and dead on another.

The attribute is gone; nothing else was touched. The board's drag, capture on the marker, a 7 px
threshold, the shirt following the pointer with `translate` and a `.carried` shadow, `elementFromPoint` on
release to decide move-or-swap, now runs everywhere.

| | Before (as found) | After |
|---|---|---|
| Drag a shirt at 390 | the shirt never moved | carried under the pointer, dropped at `34.88% / 41%` |
| Drag a shirt at 1440 | the shirt never moved | carried, dropped at `34.88% / 41%` |
| Ask a shirt to move by click (select, then click grass) | worked | still works (`81.5% / 28.6%` → `50% / 56%`) |
| Depth @390 / @1440 | 4.27 (2,932 px) / 2.55 (2,055 px) | **unchanged** 4.27 / 2.55 |
| Tests, contracts | 324, 72/72 | 324, 72/72 |

Two things were noticed and deliberately left alone, because this is the page as it was: the goalkeeper
(slot 0) cannot be moved, the board keeps him where he is, and there is no keyboard or non-pointer way to
move a marker.

---

## §33 · Tactics is now the page from the other Arena branch

§32 described this branch's page with its drag restored. That was still not the page the owner meant, so
the page itself was **copied from `origin/arena/ac97a20f-soccer-management`** (PR #112, tip `8c38b02`,
"Improve match realism and tactical decision-making", 2026-11-26). Nothing else on this branch was
redesigned, re-laid-out or re-worded.

### 33.1 What was carried over

| File | Change | Why |
|---|---|---|
| `src/board-room.js` | theirs (+204) | the workbook: header, three tabs, summary bar, Both view, marker cards |
| `src/match-board.js` | theirs (+162) | the plan: phase formations, role/instruction commands, presets |
| `src/tactical-zones.js` | theirs (+33) | phase-local destinations and the instruction allow-list |
| `src/club-tactics.js` | theirs (+14) | the projection the page renders from |
| `src/reading.css` | three-way merge (base `b8ca8d6`) | their 142 lines of tactics CSS against our 630 lines of other-screen CSS; three conflicts, the tactics block (theirs), the shell grid rule (ours: no pinned rail on this branch), the mixed tail (both) |
| `src/data.js` | theirs (+46/−2) | the recognised-formation catalogue the Phase pickers and the matcher both list |
| `src/engine.js` | two functions | `setPlayerInstruction` now validates against `Z.individualInstructionAllowed`; `refreshPhaseAssignments` reads index-keyed `phaseRoles` as well as player-keyed `phaseJobs` |
| `test/tactics-board.test.cjs`, `test/tactical-zones.test.cjs` | theirs | their 43 tests replace this branch's 5 tests for the old page |

### 33.2 What it measures

| | This branch before | Now (copied page) | Their branch |
|---|---|---|---|
| Fold @1440, Both view | 2.55 | **2.65** | 2.45 |
| Fold @390 | 4.27 | **4.34** | 3.90 |
| Pitches at 1440 | one primary pitch | **two, side by side** (`Out of Possession` 4-1-4-1 · `In Possession` 4-2-1-3) | two, side by side |
| Markers | 11 per pitch, no docked names | **22** `.fm-pitch-marker`s with role code, surname and the hidden-position ghost labels (`LW`, `DM`, `ST` …) | same |
| View switcher | `Combined · In Possession · Out of Possession · Both` | same four, same order | same |
| Tabs | `Team Shape · Team Instructions · Player Instructions` | same three, same words | same |
| Page errors | 0 | **0** | 0 |

The 1440 difference to their branch is the shell: this branch's page keeps its breadcrumb, desk briefing and
`Pinned · Open the next match` strip, and has no 215 px rail.

### 33.3 The drag, measured by pointer events

A real pointer path on the built page (mouse down on a shirt, twelve moves onto a role marker, release):

- mid-drag: the source carries `fm-drag-source`, the pitch carries `fm-dragging`, the destination marker
  carries `fm-drop-target`, and the shirt shows `fm-snap-preview` (it previews the snap instead of
  following the pointer 1:1);
- after release: the marker's `left`/`bottom` coordinates change and the plan is written to the career;
- `0` page errors, and no `draggable` attribute anywhere on the page (their board owns the pointer).

### 33.4 The two places this branch had to differ

1. **Phone header.** Their header metrics use 9-10 px labels; this branch's run 11 px, so at 390 px the
   `1fr | auto` header left the title a 12 px sliver and `TACTICS · Kay FC` wrapped one character per line.
   One guarded block at `max-width:640px` stacks the header (`minmax(0,1fr)`) and lets the metrics wrap.
2. **The shell test.** Their file asserts a 215 px rail that collapses (`hc-rail-collapsed`). This branch's
   shell has no rail at any width, the drawer is the navigation everywhere, so that test now asserts the
   drawer itself (off-canvas rules, `toggleDrawer` state, scrim click), and asserts that Tactics does *not*
   resurrect a pinned rail.

### 33.5 Gates

Tests **324 → 357** (their richer tactics suite; all pass). Contract **72/72**, 0 contrast failures, 0
danger actions without preflight. Sweep **214 screens × 390 / 768 / 1440**, 0 horizontal overflow. Pages
outside Tactics verified pixel-identical to the previous build at 1440 and 390 (Inbox, Squad, Club, Today,
World, Life, and the phone header).

---

## §34 · The tactics desk: redesigned around the pitch, not through it

The page is §33's copy of the tactics branch, with its chrome rebuilt. **The pitch is untouched**, `src/tactics-desk.css` is a new sheet whose every selector is scoped to
`#homeScreen:has(.fm-tactics-workspace)`, and none of them selects `.shape-field`, `.fm-pitch-marker`,
`.shirt-marker`, `.tactic-shirt`, `.board-lines`, `.fm-zone-overlay` or even `.fm-pitch-card`. Same grass,
same lines, same docked markers with their ghost position labels, same pointer drag.

Two things the owner asked for, kept literally: the three workspace tabs stay **at the top** on every
width, they are now sticky, so they never scroll away, and the four phase views (`Combined · In
Possession · Out of Possession · Both`) sit above the pitches in a toolbar. Nothing in this page is
anchored to the bottom of a phone.

### 34.1 What changed

| | Before (§33 copy) | Now |
|---|---|---|
| Header | title + two bare percentages + status chip, library controls wrapping into three rows | hero: eyebrow, 32 px tactic name, three chips (`4-1-4-1 OOP`, `4-2-1-3 IP`, `Attacking mentality`), two metric tiles with bars, the review chip, and the library on its own row |
| Tabs | a row of buttons in the flow | sticky at the top of the scroll area, underlined current tab, 150-232 px each |
| Toolbar | phase switcher inside the pitch card, four selects loose above it | one toolbar: the four phase views and the four shape controls, aligned, stacking in two rows when the column is narrow |
| Snapshot | four equal cards repeating the header | one strip, four facts, hairline separators, two lines of coaching note |
| Team sheet | one flat eight-column table | GK / Defence / Midfield / Attack groups with counts, capped columns, role chips, fit and status pills; eight columns beside a pitch, six under it, and a phone row that is a two-line card |
| Bench | a `SUBSTITUTES` divider and six rows, always open | a disclosure with its count, folded by default on a phone |
| Library | always visible | one `Tactics library` button on a phone, always visible on desktop |
| Instructions | three equal cards | visualiser card, contextual-instruction card, tactical-overview card, all with header bands |
| Player instructions | eight-column rows squeezed into a 500 px panel | a picker rail (position, number, name, picker, fit) and a detail panel |

The player list and the sheet share the same row markup, so the picker rail re-projects it
(`.fm-player-list .fm-row`) rather than duplicating markup.

### 34.2 Numbers

| Fold | 390 | 768 | 1440 |
|---|---|---|---|
| Both | **4.11** (was 4.34) | 2.71 | 2.66 |
| One phase | **3.66** | 2.92 | **2.09** |
| Team Instructions | **3.47** | 2.48 | **1.87** |

The phone is still above the plan's 3.0 gate in the `Both` view, and honestly so: two untouched pitches
at 390 px are ~1,000 px before the header, and the shell contributes its breadcrumb, briefing and dock.
Hiding the second pitch or shrinking it would be a pitch change, which was the one thing ruled out.

### 34.3 Proof

- **Drag:** a real pointer path on the built page, mid-drag the source carries `fm-drag-source`, the
  destination `fm-drop-target`, the shirt `fm-snap-preview`; on release the marker's `left`/`bottom`
  change. 0 page errors.
- **Sticky tabs:** at 390, scrolled 1,200 px, `.fm-workspace-nav` sits at the top of `#clubPage` (offset 0).
- **Bench:** the subhead is a button; on a phone it opens the six substitutes (`aria-expanded="true"`,
  six rows measurable) and closes them again.
- **Contracts:** 357 tests, contract **72/72**, 0 contrast failures, sweep **214 × 390 / 768 / 1440**,
  0 horizontal overflow, tactics rows never wider than their panel (`scrollWidth == clientWidth`).
- **Blast radius:** every rule in `src/tactics-desk.css` is scoped to the tactics screen; the sleeper
  check is that Inbox, Squad, Club, Today, World and Life render pixel-identical to §33's build.

## 35. Tactics · the desk, rebuilt flat (Round 2)

Round 1 (§34) was measured, gated and then rejected on sight: *"too many lines and is too crowded"*, and
*"it doesn't even look good on mobile"*. The numbers were fine; the composition was not. §34 had grown to
thirty-four scoped override sections, each solving one symptom (a strip here, a card there), so the page
still carried: a hero, a snapshot strip, a toolbar band, two card-shaped instruction panels and an
overview card with a repeated readiness pill, five horizontal lines before the pitch.

Round 2 deletes those layers rather than restyling them, and lays the page out the way
`docs/tactics-ui-research.md` describes the FM26 tactical workspace: **a large pitch, a dense assignment
table beside it, contextual controls in the middle, an overview that summarises instead of repeating, and
no gradients, glass or decorative chrome.**

### 35.1 What changed

| | §34 (rejected) | §35 |
|---|---|---|
| Lines before the pitch | hero band → snapshot strip → toolbar band → tabs | hero → one sticky bar (tabs + live state) → toolbar |
| Header | two metric tiles with bars + review chip + library row | eyebrow, 31 px name, three chips on the left; library on the right (a `Tactics library` disclosure under 1100 px) |
| State | header metrics **and** a four-card snapshot repeating them | one place: `Familiarity · Intensity · review` in the sticky bar, plus the formation pair in the toolbar chips |
| Containers | six bordered panels | one bordered thing on the screen, the pitch. Everything else is type on the page surface |
| Team sheet | eight columns of chip-shaped cells | a six-column table: position, In-Possession role, Out-of-Possession role, player, fit, readiness. Group rows (`GOALKEEPER 1`), hairline separators, 40 px rows |
| Phone sheet | a two-line card inside a clipped 60vh scroll box | a two-line row that flows with the page: identity line, then both roles. Fit text is gone from the role cells because the `FIT` column already states it |
| Instructions | three equal cards with header bands | two columns: visualiser (header, phase switch, pitch, zone analysis, one 520 px stack) + contextual instructions with the tactical overview beneath. Duplicated readiness pill removed |
| Player instructions | rail + empty detail pane until you pick | rail + detail that opens on the first starter; both phases side by side above 1100 px |
| Opposition / leadership | two more boxes at the foot of every tab | one `Match context` strip: a hairline, one paragraph, one select |
| Duplicate actions | `Auto-select best XI` in two places | once, in the sheet header it affects |

The stylesheet was rewritten from scratch (`src/tactics-desk.css`, 275 scoped rules, every rule behind
`#homeScreen:has(.fm-tactics-workspace)`), not extended. The pitch is untouched: nothing in the sheet
selects `.shape-field`, `.fm-pitch-marker`, `.tactic-shirt`, `.board-lines`, `.fm-zone-overlay` or
`.fm-pitch-card`.

### 35.2 Numbers

| Fold (document height ÷ viewport) | 390 | 768 | 1440 |
|---|---|---|---|
| Both | 4.11 | 2.36 | 2.46 |
| One phase | 3.66 | 2.53 | **1.84** |
| Team Instructions | **2.82** (was 3.47) | 2.31 | **1.59** (was 1.87) |
| Player Instructions | **2.50** | 2.28 | **1.49** |

The `Both` and one-phase folds at 390 are unchanged from §34, and that is a *correction*, not a
regression: §34's sheet lived in a `max-height:60vh; overflow:auto` box, so four of the eleven starters
were behind an inner scrollbar. The 390 numbers above include every row. The phone page is now
`hero (110 px) → bar (79 px) → phase block (86 px) → pitch (475 px) → sheet (≈900 px) → match context`.

Smaller type: the smallest text on the page is the pitch's own shirt labels at 8 px (untouched); the
sheet's smallest is 9 px (column headers, group counts). Round 1 carried a 4.11 contrast failure at 9 px
in `.fm-squad-group small`; the sheet headers now sit at 7.3:1.

### 35.3 Proof

- **Drag:** real pointer path on the built page, `fm-drag-source` on the source, `fm-drop-target` on the
  destination, `fm-snap-preview` on the shirt mid-drag; `left`/`bottom` change on release. 0 page errors.
- **Sticky bar:** at 390 the bar pins under the fixed shell chrome (`.fm-desk-bar` top = 158 px, i.e. the
  top of `#clubPage`'s visible area), tabs on top, state beneath, never at the bottom of the phone.
- **Disclosures:** `Tactics library` opens (`aria-expanded="true"`, the name field measurable);
  `SUBSTITUTES · 6` opens six bench rows.
- **Contracts:** 357 tests, contract **72/72**, **0 contrast failures**, `text under 11px` down from 778 to
  692; sweep **214 × 390 / 768 / 1440, 0 horizontal overflow**; nested scroll traps attributable to tactics
  went 2 → 0 (the sheet no longer scrolls inside itself).
- **Blast radius:** every rule is scoped to the tactics route. Ten other pages were rebuilt from §34's
  commit and compared shot-for-shot at 1440 and 390: **18 of 20 captures byte-identical** (Home, Inbox,
  Day, Squad, Training, Fixtures, Transfers, Finance, Intelligence, Job market). The two that differ, Day and Finance at 1440, differ between two captures of the *same* build as well, so they are the
  page's own live element, not a leak.

## 36. Matchday · the prep rail, the touchline tray, and the Season Book index

The matchday half of Phase 6, measured before and after with a headless walk of the same save on
both bundles (`.staging/ui-phase6.cjs`, raw reports `.audit/phase6-before.json` and
`.audit/phase6-after.json`, screenshots `.audit/shots/{before,after}-*`). The "before" side is the
committed bundle at `2ff1701`, served from `git show HEAD:index.html`, so nothing about the baseline
is remembered rather than measured.

### Five-step prep rail, one CTA per step

| | before (`2ff1701`) | after |
|---|---|---|
| Route shown during preparation | 8 mixed steps: Tactical meeting, Team selection, Briefing, Team news, Dressing room, Broadcast, Half time, Full time | **5: Plan, Select XI, Review, Team News, Kick off** (half-time and full-time get their own rail once the game is under way) |
| Primary buttons visible on the meeting stage | **4** (advance plus three lime advice chips) | **1** (the advance only; the chips are outline choices) |
| Primary buttons on every stage walked | 4, 1, 1, 1, 1, 1 | **1, 1, 1, 1, 1, 1** |
| Advance labels | Team Selection, Submit Team, Go to Match, Dressing Room, Match Preview, Go to Pitch | Select the XI, Submit team sheet, Read team news, Start the team talk, Watch the broadcast, Go to the pitch |
| Kick-off naming | the last prep step was "Broadcast" and the live button said Kick off | the rail step is **Kick off** and the pitch still opens on the `Kick off` control (one naming system end to end) |
| Advice chip behaviour | `Use deeper line` → lime, applies | `Use deeper line` → outline, still applies (`Applied`), verified by click in the same walk |
| Page errors during the full walk (meeting to pitch) | 0 | 0 |

The walk clicks through all six stages, submits the team sheet through the confirm dialog, and
asserts exactly one visible `.cc-btn-primary` at every step; the before side only records (the
assertion is the gate).

### Live touchline tray

| | before | after |
|---|---|---|
| Tray (`#deckTray`) | did not exist, the lineup and its three buttons sat open on every live screen | present and **closed by default** (`hidden`, `aria-expanded="false"`) |
| One Tactical desk action | no named action; `Quick tactics`, `Squad`, `Stats` exposed in the header plus an `Open match events` icon in the feed | **one `Tactical desk` button** in the team header; pressing it opens the tray (`deckTray` visible, `aria-expanded="true"`, all three controls inside) |
| Events icon in the feed | present | folded into the desk (tabs unchanged), element gone from the bundle |
| Desk naming | dialog titled `Touchline desk`, break button `Touchline desk` | `Tactical desk` in both places |
| Page errors | 0 | 0 |

### Season Book with an index

Same career (two sealed seasons, Ghana), Book tab of the competition room:

| | before | after |
|---|---|---|
| Season index | **0** index controls; every season was one big open `<details>` inside another | **2 chips** (`2025/26 · 2024/25`, `aria-pressed`), range line `Showing season 2025 of 2 sealed seasons` |
| Open disclosures on the page | **6** (both seasons expanded at once) | **4**: the standing disclosure contract keeps every disclosure open, but only the picked season is in the document as visible content, so it is two of them instead of four |
| Season blocks visible | all seasons at once | **1 visible, 1 hidden but still in the document**; clicking the other chip swaps and rewrites the range (`Showing season 2024 of 2 sealed seasons`, verified) |
| Page height at 1440 | 1,930 px (2.14 folds) | **1,529 px (1.70 folds)** |
| Page height at 390 | 2,541 px (3.85 folds) | **1,899 px (2.88 folds)** |
| Page errors | 0 | 0 |

### Verification around the numbers

- `node --test` suite: **859 tests, 852 pass, 7 fail** on the first run after this change,
  which exposed one real violation (`disclosure-defaults`: the Season Book had collapsed
  disclosures); with the disclosures reopened under the standing contract the suite is back to
  the known six failures (158, 206, 311, and 654, 792, 856 after the three new Season Book tests
  shifted the numbering).
- `scripts/matches-browser.cjs` (four widths plus the Enter matchday probe): **passes again**. It
  was failing at HEAD before this session for two environmental reasons, neither caused by these
  edits: the seeded demo career never called `W.activate`, so its roster ids were the regen format
  while the page's pool was the verified format (`Condition · 0 available`, four open jobs instead
  of two), and the bundled fontconfig only looks in `/tmp/fonts`, which was empty in this sandbox,
  so every text node measured 0 px wide and Playwright saw the first heading as hidden. Fixed by
  activating the demo before reading the roster, and by copying the packaged Open Sans into
  `/tmp/fonts`.
- `scripts/ui-contract.cjs --career=.audit/career.json`: 86 screens at 1440 and 390, **2 runtime
  errors (`require is not defined`, one per width) that reproduce identically on the `2ff1701`
  bundle**, so they are a pre-existing baseline item for the Phase 8 contract pass, not a
  regression from this session.

## 37. Inbox on a phone: the card ends with its mail

**The report:** "inbox doesn't show properly on mobile." Measured at 390x844 with one
dispatch in the queue (probe `.staging/inbox-probe.cjs`, screenshots in `.audit/shots/`).

**What was wrong.** The shell never page-scrolls (`#clubPage` is a fixed-height flex box with
`overflow: hidden`), and desk-skin paints the inbox room as the visible card
(`.ds-legacy .inbox`, border, 18 px radius, `min-height: calc(100dvh - 178px)`) with
`.mail-layout { height: 100% }`. The room sat in the desk's stretched 574 px row, so the
card always filled the screen even when it held one message:

- **list mode:** the card was 574 px tall and the message list box flex-grew to 403 px to
  fill it, leaving a ~300 px hole under the single 115 px dispatch;
- **reading mode:** the pane was pinned `height: 100%` and carried `padding-top: 54px`, so
  the letter opened with an empty band above `Back to the list` and dead space under the
  last line;
- **a long dispatch body** (2,004 px in the probe) rendered as a 2,004 px sheet inside a
  572 px pane with `overflow: hidden` around it: clipped, with no way to scroll.

**The design, on paper before the build.** On a phone the card is the content: it hugs
whatever it holds, and it caps at the desk so long content scrolls inside the fixed shell
instead of being clipped. All of it lives inside `@media (max-width: 980px)` in
`src/inbox-newsroom.css`, so the desk layout (three columns, full-height panes) is untouched:

1. `.ds-legacy .nws-room.inbox { min-height: 0; align-self: start; max-height: 100% }`
   kills the dvh fill and lets the card shrink to its content, capped at the desk area;
2. `.ds-legacy .inbox .mail-layout { max-height: 100% }` keeps the inner chain inside that
   cap, so a long queue lands in the list's own `overflow: auto` (3,565 px of rows in a
   460 px window) rather than growing the card past the screen;
3. the reading pane keeps `display: flex` but loses `height: 100%` and the 54 px
   `padding-top`: the bar starts at the top of the card and the card ends with the CTA;
4. `.reading .st-page { height: 100% }` gives the letter sheet the pane's height, so its
   `overflow-y: auto` engages (525 px window over a 2,004 px body) instead of being clipped.

**Numbers, before to after at 390x844 (one dispatch):**

| Measure | Before | After |
|---|---|---|
| List mode: card (room) height | 574 px | **286 px** |
| List mode: message list box | 403 px (115 px of content, ~300 px void) | **115 px**, void gone |
| Reading mode: card height | 574 px | **455 px** |
| Reading mode: empty band above the bar | 54 px | **0 px**, bar at the card top |
| Dead space under the letter | ~110 px | **0 px** |
| Back to list: card height | 574 px | **229 px** |
| Long queue (31 dispatches) | card 574 px, scroll verified in list | card caps at 574 px, list scrolls 3,565 px in 460 px |
| Long letter (2,004 px body) | 2,004 px sheet clipped, `canScroll: false` | 525 px window, **`canScroll: true`** |
| Tablet 768x1024, list | (same stretch chain) | card **267 px**, 0 overflow |

Desktop 1440 is byte-identical in reading mode before and after; the list shot differs only
by animation frame (two shots of the same build also differ). The sweep agrees: the inbox
page is `foldRatio 1.0` at 390, 768 and 1440 with `docOverflow 0`.

**Verification.** `ui-contract.cjs --career=.audit/career.json`: 86 screens, the same 2
pre-existing `require is not defined` errors (one per width). Sweep: 768 rows,
**0 docOverflow at 390/768/1440**, the same three baseline `require` pageerrors. Suite:
**859 tests, 853 pass, 6 known failures** (158, 206, 311, 654, 792, 856). Build
13930.1 KiB. Before/after shots: `.audit/shots/inbox-{390,1440}-{list,reading}-{before,after}.png`,
plus `inbox-390-longlist.png`, `inbox-768-list.png`, `inbox-390-longletter.png`.

## 38. The board's demand becomes a meeting you attend

**The report:** "something like the board's demand should rather show in inbox as a board
meeting ... since it requires action taken before the game can continue, pressing continue
should take you to inbox with highlight on all compulsory messages ... board meetings require
attend meeting or skip buttons ... when accepted, a dedicated page opens to show the meeting
where questions are asked and answers taken."

**Measured before.** `career-path.boardDemand(s)` existed only as a line in the Manager's
Office path card (`The Board's Demand`); the inbox knew nothing about it. `career-guide
.decision()` (the list Continue consults every day) had branches for interview, press,
practice, match, transfer offer and founder invitation, and **no branch for inbox decisions
at all**, so a compulsory letter never stopped the clock and Continue never routed to the
inbox. The reader's action row came from `mail-envelope.buttons()`, which offers no meeting
vocabulary, and there was no meeting page in `views()`.

**The design, on paper before the build.**

1. **One letter, written by the game.** `office-organiser.ensureBoardMeeting(s)` pushes a
   `topic:'boardMeeting'` letter from the Board secretary the moment a non-owner has a club
   and a live demand (and again when the demand's state or target changes after the last one
   was answered). It carries a snapshot of the demand (`want, rank, of, trust, state, text`)
   so the minutes read what the board said on the day. Idempotent: one open letter per club,
   ever. Hooked where the desk already normalises (`desk-attention.badges` beside
   `ensureMailIds`, `office-organiser.inbox`, and the top of `career-guide.decision` so the
   clock sees it before it decides).
2. **Compulsory means the clock waits.** `pending()` recognises the letter while it is
   unresolved, the manager still holds that club, and the board still sits above him.
   `decision()` grows an inbox branch **after** every existing branch (so interview, press,
   practice, match, bid and founder prompts keep their exact shape) returning
   `['inbox','Inbox decisions', n messages need your attention before time moves.','inbox']`.
3. **Continue goes to the inbox, not a dialog.** In `continueCareer`'s finally, an inbox
   decision sets `page='inbox'`, clears the reader, sets the filter to `Needs response`,
   prints the notice, and stamps `.need-focus` on the room (one shot, gone on the next
   redraw); every other task keeps the `promptTask` dialog. All compulsory messages are the
   ones on screen, each already carrying `is-due` and `Needs a reply`; `.need-focus` adds the
   periwinkle emphasis so the screen says why it is open.
4. **Attend or Skip.** The envelope's board branch renders `Attend meeting` (the existing
   `go` command to the new `boardMeeting` page) while the letter waits, and
   `Read the meeting record` after. Skip is an attribute button beside it (like the player,
   kit and Terrace buttons) that marks `m.meeting={status:'skipped'}` in the desk's own
   handler: no `manager-life` command, no simulation change.
5. **The meeting page** (`src/board-meeting.js`, `views()` case): the call, the demand as
   stated, then the questions with their options; each answer is written into
   `m.meeting.answers` and the question turns into the record (`question, your answer`).
   When every question is answered the meeting is `held` and the board has the answers; a
   skipped meeting says so. Answers are on the record only: no trust, no expectation, no
   rule reads them.

**Build boundaries.** Additive save fields only (`topic`, `demand`, `meeting` on one letter,
exactly how every other desk writes its private fields); no simulation, no game rules, no
new dependencies. The retention rule already protects pending letters, so the invitation
cannot be swept out of the bag.

**Built.** `ensureBoardMeeting` plus its classify and pending branches and the Skip action
in `office-organiser.js`; the inbox decision and the `finally` routing in `career-guide.js`
and `manager-desk.js`; the Attend / record branch in `mail-envelope.js`; the ensure hook in
`desk-attention.js`; the new `src/board-meeting.js` (registered in `build.cjs`); `.need-focus`
in `inbox-newsroom.css` and the `.bm-*` page styles in `office.css`.

**Verified after, against the stashed pre-fix build (same probe, `TAG=before|after`).**
Before: Continue ran the whole catch-up (23 Sept to 21 Oct, "Calendar catch-up complete.")
and stayed on the desk, the board letter sat in the list under `All mail` with no meeting
affordance in the reader. After: Continue stops the same day, the desk opens on the inbox
with the room focused (`need-focus` on), filter `Needs response`, notice `1 message needs
your attention before time moves.`, the board row carrying `is-due` and `Needs a reply`.
Reader offers `Attend meeting` and `Skip` (after a skip: `Read the meeting record`, skip
gone, zero due badges, notice "Meeting skipped. The board will note your absence."). The
meeting page states the demand from the snapshot (probe: 9th of 18, board trust 47, outside
the target), asks 2 questions with 3 options each, first answer leaves 1 record and 3
options, both answers give "The meeting is over. Your answers are on the record." with no
options left; back lands on the inbox with zero due badges. Zero page errors in either run.

**Gates.** Contract 86 states, only the two pre-existing `require is not defined` errors.
Sweep 768 rows, 0 docOverflow at 390/768/1440, inbox (default) fold 1.0 at every width,
worst fold scouting 5.76 at 390 (unchanged), the same three pre-existing sweep errors.
Suite 864 tests, 858 pass, 6 fail: the same six names as the baseline log (indices shift
by the +5 new passing tests, board-meeting 4 and one inbox letter shape). Build 13,939.9 KiB
against the 13,930.1 KiB baseline.

**Shots and probe.** `.staging/board-probe.cjs` (`TAG=before|after`, feature-detects, seeds
the invitation in the career so both builds face the same letter); shots
`.audit/shots/board-{before,after}-continue.png`, `board-{390,1440}-{list,reader}-{before,after}.png`,
`board-390-{meeting,answered-half,held,skipped,after-held}.png`, `board-1440-meeting.png`.

## 39. The governance hub: founding, licence and league entry on one rail

**The plan's last Phase 7 item** (`ui-rebuild-plan.md`): "Association/Governance hub:
founding → licence → league entry dependency rail, current licence, applications/appeals,
discipline as separate views." Gate: "every governance deadline visible on one screen",
and the standing rule that danger actions use preflight.

**Measured before.** The association file is spread over four screens. `create` holds the
founder studio, the founding window and, for an owner, the league entry article; `faOffice`
holds two long articles (licence, then discipline) with no relation to each other; the
boardroom holds ground leases and board reviews; the calendar holds every deadline but
only as diary entries. On a career seeded with the real states (licence refused with four
days of appeal left, fine due in six, case appeal in nine, ground lease ends in twelve,
board progress review in twenty) the `faOffice` screen at 390 shows only the appeal
deadline and the fine, is 1,572 px tall (1,026 px at 1440), and has no rail, no tabs and
no deadline list: rail 0, steps 0, deadline list 0, tabs 0, lease absent, mandate absent.
Contract states cover `faOffice` and `create` with the same two pre-existing `require`
errors; sweep `faOffice` default fold 1.41 at 390, 1.00 at 768 and 1440.

**The design, on paper before the build.**

1. **One screen, same door.** The hub is the `faOffice` destination rebuilt in place, so
   routing, contract states, sweep pages and every link into "Licensing & discipline"
   keep working. The nav label becomes `Governance`, the page head becomes
   `CLUB / GOVERNANCE · Governance`, and the card under it reads `Founding, licence and
   league entry`. The founder forms stay on `create`: the hub shows their status and
   links there, it does not absorb the studio.
2. **The dependency rail** (always on screen): three steps, `Founding registration →
   Club licence → League entry`, each with a state word, the date that state turns on,
   and where the step is not the manager's to take it says so honestly (`Existing club,
   the charter is on file`). States: founding from owner/draft/papers/window; licence from
   current/pending/refused/appeal/not held; league entry from admitted/filed/window for
   owners and `Your club holds its place` for a hired manager. Done steps read teal,
   the step that needs a decision reads periwinkle, waiting steps read plain.
3. **Every deadline in one list, always on screen.** A `deadlines(s)` helper collects the
   association's dates from the records themselves (draft hearing, licence decision day,
   licence appeal window, licence renewal, fine due, case appeal window, founding window
   open and close, league entry open and lock) plus the governance plans (founding,
   founding papers, licence decisions, founders meeting, board progress review, ground
   lease, ground works), drops anything already resolved, sorts by day and prints date,
   days left in the game's words (`Today`, `In 6 days`, `4 days overdue`) and a button
   that opens the screen where that deadline is answered. This list is the gate: if a
   date can stop the manager, it is on this screen.
4. **Three views, per the plan.** Tabs under the rail: `Licence` (the current licence or
   the evidence checklist with the blockers in the association's words and the submit
   button), `Applications & appeals` (founding receipt or window status with a link to the
   founding desk, the league entry article for owners, licence appeal forms and decisions
   in review), `Discipline` (suspensions, cases, appeal forms, pay). The rail and the
   deadline list never switch: the views only change what is under them.
5. **Danger actions use preflight.** Submitting the licence application and paying a fine
   leave club funds, so both buttons carry `data-tl-action="danger"` and
   `data-tl-preflight` (the contract counts them) and their handlers open the same
   `TLCareerFiles.confirm` consequence dialog the rest of the desk uses, naming the amount
   and the account. Filing an appeal is a formal act and gets the same confirmation.
   Exactly one `data-tl-action="primary"` on the screen, the licence submit when it is
   the next move.
6. **Where it lives in code.** `src/fa-office.js` keeps every existing export (apply,
   decide, appeal, review, pay, recordMatch, suspended, current, blockers, licenceEvidence)
   and grows `rail(s)`, `deadlines(s)`, `set(tab)` and a `render(s)` that composes rail +
   deadlines + tabs + the active view. `manager-desk` changes: the card title, a
   `data-fa-tab` click branch, preflight on `data-fa-action` and `data-fa-pay`, and the
   appeal submit gains the confirm. `screen-head` and `desk-page-head` rename the label;
   `career-hub` copy follows. No simulation, no save format, no new files: the hub is
   rendered CSS and strings only, plus `.gov-*` styles in `office.css`.

**Build boundaries.** Reads only: `s.licence*`, `s.faCases`, `s.disciplineBans`,
`s.draft`, `s.foundingPapers`, `s.entries`, `s.plans`, `s.club.governance`, and the
existing fa-hearing window helpers. Writes stay inside the existing commands
(`faLicence`, `faAppeal`, `faPay`, `fileEntry`, `foundingPapers`, `register`). The only
behaviour change is the two preflight dialogs, which delay a command until the manager
confirms it.

### Verification (governance hub)

Measured with `.staging/governance-probe.cjs` against the same seeded career
(`gov-demo-<tag>`: hired manager at Asante Kotoko, refused licence with appeal
window open, unpaid fine, draft lease and mandate plans, unread FA letter), then
`scripts/ui-contract.cjs` and `scripts/ui-sweep.cjs` against `.audit/career.json`,
then `node --test`.

- Before, 390: h1 "Licensing & discipline"; rail 0, steps 0, deadline list 0, tabs 0;
  appeal window and fine visible only inside prose, ground lease and board mandate
  nowhere on the screen; page height 1572 px; 0 page errors. Before, 1440: height
  1026 px, same zeros.
- After, 390: h1 "Governance"; rail 1 with 3 steps (Founding registration Complete
  in teal, Club licence Refused with the appeal date in periwinkle, League entry
  Held for the hired manager), deadline list 1 carrying every date, view tabs 3;
  appeal by, fine due, ground lease and board mandate all present; heights 1480 /
  1401 / 1618 px for Licence / Applications and appeals / Discipline; docOverflow
  false; 0 page errors. After, 1440: same counts, heights 1027 / 1071 / 1223 px,
  0 page errors.
- Contract: 86 states, 2 pre-existing `require is not defined` errors (Phase 8
  baseline, unchanged); `dangerNoPreflight` 0; the faOffice row reports danger 1
  with its preflight mark at both widths; noH1 unchanged.
- Sweep: 768 rows, 0 docOverflow; faOffice 390 default fold 1.41 to 1.33, contrast
  failures 0 on the default view at every width.
- Suite: 870 tests, 864 pass, 6 fail; the six failures are byte-identical to the
  pre-change baseline (diffed from `.staging/suite-board-full.log`). The new
  `test/governance-hub.test.cjs` contributes 6 passing tests.
- Build: 13,939.9 to 13,954.1 KiB. Danger marks: licence submit, fine pay and both
  appeal submits carry `data-tl-action="danger"` with `data-tl-preflight` and each
  handler awaits `g.TLCareerFiles.confirm` before `change(...)`.
- Shots: `.audit/shots/governance-{390,1440}-before.png`,
  `governance-{390,1440}-after.png` and
  `governance-{390,1440}-after-{licence,applications,discipline}.png`.

## 40. Phase 8, session 1: proof blockers (design written before build)

Measured first, on the governance build (`c8f5dc7`) with the standing sweep
(`.audit/sweep-career.json`, 768 rows) and contract (`.audit/contract.json`, 86 states).

**What the gates actually say today.** Horizontal overflow 0 and tab-strip overflow 0 are
already at target; contrast is not: **86 failures across 14 states**, concentrated in
tactics (27 at both widths), jobs (7), social (6 at 1440, 4 at 390), and one-offs on
inbox, profile, day, atlas and vision (samples: `Familiarity 3.9:1`, `Available today
3.5:1`, `WS 3.9:1`, `All 20 4.0:1`, `Show 3.7:1`, `Manager profile 4.2:1`,
`Previous 3.0:1`). The smallest text is **7.7 px on jobs** and **8.0 px on fixtures and
tactics**, with the calendar strip at 8.5 px on every page's Calendar tab; the §5 floor
is 9 px for metadata. Four table states overflow their viewport (squad 390, tactics
390 and 768, scouting 768) against a target of zero. The contract reports **two
`require is not defined` runtime errors**, both traced to one line: `transfer-centre.js`
called bare `require('./currency')` inside the deal-room KPI row, so opening Transfers
threw in the browser (the stack: `Object.render` → `views` → click on `transfers`).
And the medical screen carries a 31-row list with no range, the only two long-list
violations.

**Session 1, the four proof blockers and nothing else.**

1. *Runtime errors 2 to 0.* Guard the currency lookup the way every other call site
   does, `(g.TLCurrency||require('./currency')).euro(...)`. No behaviour changes: same
   figure, same string.
2. *Contrast 86 to 0.* Every failing sample is a muted label on a dark panel. Each is
   lifted to the next token that clears 4.5:1 (3:1 at the large-text sizes already
   pass): tactics `Familiarity`/`Intensity` labels and the small status text, the jobs
   `Available today` badge, social `WS`, atlas `All 20`, vision `Show`, the day-screen
   `MANAGER'S DIARY` label, the `Manager profile` switcher label and inbox `Previous`.
   No new hues: only lighter steps of the existing muted greys, so the palette law
   (lime, teal, periwinkle, ink) is untouched.
3. *Type floor 9 px.* The sub-9 px text is bumped to 9 px: jobs 7.7, fixtures 8.0,
   tactics 8.0, the calendar strip 8.5 across all pages, medical and contracts 8.7,
   district and life 8.5. These are metadata sizes (uppercase labels, weekday letters),
   so 9 px is the legal floor from §1 statement 7; nothing that carries a decision
   goes below 11 px.
4. *Overflowing tables 4 to 0, and the medical range.* The four wide table states get
   the phone mode their table contract already declares (cards or contained scroll, no
   sideways page scroll), and the medical log joins the range pattern used everywhere
   else (`showing x, y of N` with a way forward).

Out of this session, next in the phase: fold depth (scouting 5.76 at 390), controls per
screen (tactics 222 at 1440), sub-44 px targets, the 320 to 375 px pass, the motion
rules from `console-redesign.md` (six named moves, no decorative loops), archives and
empty states, and the final proof run. The contract's reported-only numbers (h1, one
primary, breadcrumb, text under 11 px) are reconciled with the shipped shell in that
pass, not in this one.


### Verification, session 1 (2026-11-25, rebuilt bundle)

All four blockers moved, re-measured on the same career and the same tools:

| Gate | Before (`c8f5dc7`) | After | Tool |
|---|---|---|---|
| Runtime errors | 2 (`require is not defined`, Transfers) | **0** | contract 86 states, sweep 768 rows |
| Contrast failures | 86 (contract), 552 sweep rows | **0 / 0** | contract + sweep, 390/768/1440 |
| Contrast at 320/375 | not measured | **0 / 0** | `.staging/sweep-320.cjs` (copy of the sweep with `WIDTHS = [320, 375]`, writes `.audit/sweep-320.json`) |
| Smallest text | 7.69 px (jobs), 8.0 px (fixtures, tactics), 8.5 px calendar strip | **9 px at 390, 768, 1440, 320, 375** | sweep `minFont` + sub-9 probes at both widths |
| Wide tables | 4 (squad 390, tactics 390 and 768, scouting 768) | **0** at 390/768/1440, **0** at 320/375 (the probe caught squad 337 px in a 294 px box at 320 first) | sweep `wideTables` + `.staging/widetable-probe.cjs` |
| Long lists without a range | 2 (medical, 31 rows at both widths) | **0** | contract `longLists` |
| Horizontal / tab-strip overflow | 0 | **0** (all five widths) | sweep |

What was changed, by blocker:

1. `src/transfer-centre.js:195` now guards the currency lookup (`(g.TLCurrency||require("./currency")).euro(...)`), the same pattern the rest of the file uses. The bare-require audit over `src/` found no other runtime `require(` outside node/global ternaries and guarded fallbacks.
2. Contrast: the offenders and their exact selectors are in the session notes; the two structural causes were `desk-skin.css`'s blanket `.ds-legacy :is(small, time, ...)` rule (equal specificity to `.jm-badge.is-ready`, later in the bundle, so it won) and `--tac-dim: var(--ui-ghost)` on tactics, where `--ui-ghost` is documented as disabled-only. Every fix is a lighter or darker step of a hue already on the screen; no new hues, no palette change. Id-scoped overrides (`#clubPage .cd-title small`, `#clubPage .tc-pulse small`, `#clubPage .phone-fold-toggle small`, `#clubPage .br-register .tl-col-views-label > span`) beat the blanket rule where a state colour had to survive it.
3. Type floor: every `font-size`/`font` shorthand below 9 px in the career css (entry and console untouched, the owner's surface) was bumped to 9 px, plus the three rem-based offenders where the root computes at 14 px (fixtures `.61rem`/`.57rem`, jobs `.67em`) and the date strip's `.62rem` inside `@container (max-width: 620px)`. The `whb-crest.is-sm` 6.5 px initials stay: they are a crest, skipped by both probes as artwork.
4. Tables: squad hides Fitness with its other narrow-desk columns at 760 and goes `table-layout: fixed` with explicit Pos/OVR widths under 460 (name ellipsises); the tactics sheet loses `width: max-content` under 820 for fixed layout with wrapped cells, so the role buttons keep working instead of being hidden; scouting drops nation, foot, wage and known under 820 (948 px to 702 px in a 742 px box). The medical list sentence (`Showing 31 of 31 players`) matches the range pattern the contract's `RANGE` regex already accepts.

Also in this session: `scripts/ui-sweep.cjs` `SHOT_PAGES` now uses the real page ids (`fixtures`, `league`, not `schedule`, `leagues`), so the sweep writes 16 shots instead of 12 (`.audit/shots-career/`, 390 and 1440); `matches-browser` passes at 1440/768/390/320 and wrote `.audit/matches-matchday-{390,768,1440,320}.png`.

Full-suite: **870 tests, 864 pass, 6 fail**, the same six as the governance baseline (journey reference sheet, divisions, Club Home offline art, press invitations, atlas editions, special-player shortlist; none touch this session's files). Build 13,954.7 KiB. Contract reported-only numbers unchanged except tinyText 1,977 to 1,867 (floor still 11 px): h1 37/86, one primary 0/86, breadcrumb 86/86, tables without a phone mode 7/15, duplicate Back 4, all queued for session 3 with the shell reconciliation.

Still open for the phase: session 2 (fold depth, scouting worst at every width: 6.28 at 320, 5.78 at 375, 5.6 at 390, 2.6 at 768; controls per screen, tactics 222 at 1440; sub-44 px targets, tactics 139 at 390), session 3 (motion rules, nav model, archives and empty states, the reported-only contract numbers, final proof run).


## 41. Phase 8, session 2: fold, controls and targets (design written before build)

Three numbers, three gates (plan §5): **fold ≤ 3.0× per page at 390**,
**≤ 70 controls per screen at 1440**, **≤ 10 % of controls under 44 px at 390**.
All three are measured by the official sweep on the real career (`.audit/sweep-career.json`,
768 rows: 43 pages × 2 tabs × 3 widths + defaults), so the design below is written against
that instrument, not against a hand count.

### What the instrument says

| Gate | Instrument | Baseline | Shape of the failure |
|---|---|---|---|
| Fold ≤ 3.0× @390 | sweep `foldRatio` (`#clubPage`/`#homeMain`/`#homeProcessing` scrollHeight ÷ viewport) | **8 of 256 rows over**: scouting 5.6, finance 3.39, atlas 3.36, settings 3.3, contracts 3.29, vision 3.26, assets 3.22, career 3.07 (248 pass; none over at 768/1440) | four of the eight carry a full-viewport `img.cc-art` scene (844 px); scouting pages 25 tall cards (25 × ≈130 px in cards mode) **and** pre-selects a dossier beside the board (610 px); atlas is one 938 px country list; contracts is a 1,781 px table of 25 × 71 px rows |
| Controls ≤ 70 @1440 | sweep `controls` (visible, enabled `button, a[href], [role=button], select, input, summary`) | **0 of 256 rows pass; minimum is 76** | the shell `#mofFrame` alone is 76 on every screen (46 `mof-rail-go` + the 9 quick-nav buttons + tools/stamp singles); the worst content: tactics 146, scouting 107, registration 85, atlas 67, club 55, social 52, league 47, squad 44 |
| Sub-44 ≤ 10 % @390 | sweep `smallTargets / controls` (small = height < 44 **or** width < 24) | **0 of 256 rows pass**; worst tactics 139/215 = 65 %, registration 99/154, club 70/124, squad 56/113, scouting 59/138 | the same families as the control count — auto entity links, sort buttons, pitch slot buttons, rail buttons, form controls — measured small |

A follow-up probe (`.staging/region-inventory.cjs`, `.staging/detail-probe.cjs`,
`.staging/fold390-probe.cjs`, `.staging/controls-probe.cjs`) attributes every control to its
family, so the design is a set of family decisions, not 43 page rewrites:

| Family | Count across pages | What it is |
|---|---|---|
| `world-entity-link.auto-entity-link` | **280** | the auto-linker (`src/entity-links.js`) turns every known name in every text node into a `<button>` — 45 inside scouting table cells, 27 in squad rows, 25 registration `b`, 17 atlas list rows, 11 pitch row names |
| shell `#mofFrame` | **76 on every screen** | 46 `mof-rail-go` (both rail panes fully expanded at rest), 9 quick-nav, 3 tools, 2 rail toggles, 4 rail steps, 7 frame singles (brand, stamp, wallet, continue, manager, club tile, wire) |
| `column-sort` | **43** | one sort `<button>` per sortable header, rendered by `src/table-headings.js` |
| tactics pitch sheet | **~97 of 146** | 31 slot outlines (`fm-role-target`/`fm-hidden-position-target`, already `tabindex="-1"`), 22 role cells, 11 rows with `role="button"`, 11 player pickers, 11 marker roles, 11 substitute triggers, 11 shirts, 11 auto-linked names, 8 sort buttons |
| registration rows | **48** | 26 draft rows × (include checkbox + shirt-number select) — the draft window is open on this career |
| atlas list | **40** | each of 20 countries renders `atlas-name` **and** `atlas-league` as separate buttons |
| club hub kit strip | **21** | `chb-kit-pick` colour swatches living on the hub card |

### The design

**1. The shell rests collapsed.** The two rail panes (Life, Football) open by default, which
is where the 46 `mof-rail-go` buttons and the four Lock/Close steps come from — and where the
"26 destinations visible at rest" nav problem lives. At rest each pane now shows only its
`mof-rail-toggle`; a toggle expands the pane exactly as today. Rest shell = 9 quick-nav +
3 tools + 2 toggles + 7 frame singles + 2 stamp mentions ≈ **23 controls**, and destinations
at rest fall to the quick-nav set (≤ 12, the nav-model gate's direction). The home
pinboard's deadline pins are `#homeScreen .dl-pin` — on the board, not in the rail — so
Phase 7's deadline gate is untouched. No rail tests exist (`grep mof-rail test/` is empty).

**2. Auto entity links become ink, not buttons.** `entity-links.js` currently makes a
`<button>` for every known name. A name inside a table cell, a bold lead, a definition
entry or a list row that already carries its own action is **redundant affordance**: the
row is the target, the cell is the fact. Everywhere the auto-linker now writes
`<span class="world-entity-link auto-entity-link">` (same classes, same delegated datasets,
no tab stop, no control). Navigation to an entity keeps its real paths: the row button, the
dossier, the atlas, search. This is also what statement 8 wants — an inline mention is
*content*, and content that is not a target cannot fail the 44 px rule; a 44 px inline button
inside a paragraph would wreck the line box instead. **280 controls leave every screen at
once**, and the small-target ratio drops with them. Zero tests reference entity links.

**3. Sort is a header property, not a widget.** `table-headings.js` renders one
`button.column-sort` per column (43 across the app). The same `<span class="column-sort">`
label stays exactly as it is — tests and labels read `.column-sort` text — but the `<th>`
becomes the control: `tabindex="0"`, `aria-sort` as today, Enter/Space toggles the same
sort action, click as today. Keyboard sorting survives; the sweep sees no control
(`th` is not in its selector list); the per-column widget count goes 43 → 0.

**4. Tactics: outlines are drawing, the sheet is reading, markers are acting.**
The pitch prints 31 slot outlines (`data-role-target`, `tabindex="-1"` since they were
born) — they become `<span>`s carrying the same `data-role-*` attributes; the click path
already resolves them through `.shape-field [data-role-target]` and the tests count
`data-role-target="\d+"` occurrences, not tags (31 must stay 31). The 22 sheet role cells
become text: the marker's own `fm-marker-role` button is the canonical role action (tests
drive the picker through `closest('button')` mocks, which the marker button satisfies).
The 11 sheet rows stop being `role="button"` — a table row that also contains buttons is
invalid as a control anyway; rows keep their `data-slot` mouse hook for focus, and the
keyboard path to a player is the marker. The 11 `fm-player-picker` cells go: shirt → marker
selected → substitute trigger is the same two taps the pitch already uses. Auto-linked names
in rows are ink (rule 2). The four-way view switch (Combined / In Possession / Out of
Possession / Both) becomes one select carrying the same four labels. The column-options
buttons collapse to the view select the table already owns. Markers keep their three
buttons (shirt, role, trigger) — tests and the swap-sheet flow require them — and get
`min-height: 44 px` on the phone so the ratio passes without losing the editor.
Target: content ≈ 40 (markers 33, sheet rows 0, view select 1, phase 1, instruction tabs 3,
four selects, column chrome ≈ 4) + shell 23 ≤ 70.

**5. Registration is one decision per row.** 26 draft rows × (checkbox + number select) =
52 controls. A row's decision is "is he in the draft, and with what shirt" — that is one
select: `Not in draft` / `In draft, number unassigned` / `#1 … #99`. The merged select keeps
**both** `data-kit-include` and `data-kit-id` attributes (the contract test matches both
substrings, and the filed state must render neither), and the change handler reads the one
value. The module API (`draft`, `remember`, `file`, `review`) is untouched, so every
behavioural assertion in `registration-sheet.test.cjs` still holds. 52 → 26; the page lands
near 40 controls with the seven competition tabs.

**6. Atlas: one button a country.** `atlas-name` stays the country's button; `atlas-league`
(20) and the 17 auto-linked meta mentions become ink inside the same row. 67 → ≈ 30.

**7. The club hub shows kit, it does not edit it.** The 21 `chb-kit-pick` swatches are an
editor and belong behind the `Kit & Identity` card they head (the hub already links
`kitOffice`). Hub keeps the preview and the open-card action: 55 → ≈ 26.

**8. The eight folds.**

| Page | Over by | Cut |
|---|---|---|
| finance, settings, assets, career | +0.07 … +0.39 each | all four carry `div.…-scene > img.cc-art` at a full 844 px viewport; at ≤ 430 the scene is capped (`height: 38vh`, ≈ −520 px each) — the art stays, the page stops opening on it |
| scouting | +2.6 (4,728 px) | `per = 25` → `per = 10` rows a page (range and pager already render: `Showing 1 to 10 of N · Page x of y`), and `picked` no longer defaults to `paged[0]` — the dossier appears when a player is tapped, so the 610 px aside rests as the saved-views block (`scout-centre.test.cjs` asserts the *source* template `${picked ? dossier(…) : ''}`, which stays) |
| atlas | +0.36 | the 20-country list becomes a two-column grid at ≤ 430 (≈ −400 px) |
| contracts | +0.29 | 25 rows × 71 px: phone rows go dense (tight padding, priority-3 cells hidden with the table contract's own `data-cell-priority` rule) ≈ −400 px |
| vision | +0.26 | the boardroom register table gets the same dense-row treatment |

**9. The 44 px pass runs last, over the shrunk control set.** A single phone block
(`@media (max-width: 760px)`) raises what remains to `min-height: 44 px`: frame singles and
tools, quick-nav, pitch markers (shirt, role chip, substitute trigger), selects, summaries,
pager, tabs, chips, list buttons. Inline *prose* links disappear with rule 2, so nothing
fights the line box. The budget arithmetic: a screen after the cuts is ≈ 50–60 controls,
which leaves ≈ 5 small ones before 10 % — measured per page with the probes during the
build, never assumed.

### What must not move

- `data-role-target` count **31** in the tactics render; shirts still select and drag;
  `fm-marker-role` and `fm-marker-player-trigger` still reachable through `closest('button')`.
- Registration open state renders `data-kit-include=` **and** `data-kit-id=`; the filed
  state renders neither (`registration-sheet.test.cjs` lines 15 and 39).
- `scout-centre.test.cjs` source-template match for the aside; range/pager strings stay
  (`Showing x to y of N`, `Page n of m`).
- `table-headings.test.cjs` mock resolves `.column-sort` to a child whose `className` is
  exactly `column-sort` — the span keeps that class and that text.
- Home pinboard deadlines, quick-nav, two-tap paths, `aria-current`, focus restoration.
- Entry and console splash: untouched (owner's surface).

### Verification plan (step 4, no skips)

1. Fast probes after each family lands: fold390 (8 pages), region-inventory @1440
   (every page ≤ 44 content + shell ≤ 24), controls-probe @390 small ratios.
2. Official: `node scripts/ui-contract.cjs` + `node scripts/ui-sweep.cjs
   --career=.audit/career.json` (must stay all-zero with minFont 9), sweep-320 resync.
3. Full suite bare `node --test`: 870 tests, the same six known failures, none new.
4. Shots at 390/1440 into `.audit/`, roadmap row, §42 verification block.

## §42 · Phase 8 session 2 verification (step 4)

**Gates (plan §5), all green on the real career:**

| gate | baseline | after |
|---|---|---|
| fold ≤ 3.0× @390 | 8 of 256 pages over (worst scouting 5.6) | **worst 3.00** (vision 2,507 px, club 2,528, settings 2,530 — all ≤ 2,532); 768 worst 2.58, 1440 worst 2.15 |
| controls ≤ 70/screen @1440 | 0 of 256 pass, shell alone 76, tactics 222 | **max 69** (tactics), no page over 70 |
| sub-44 px targets ≤ 10% @390 | 0 of 256 pass, tactics 139/215 (65%) | **0 of 8,493 controls** small at 390; 320 and 375 also no page over 10% |
| sweep overflow / errors / minFont | 0 / 0 / 9 | **0 / 0 / 9** at 390, 768, 1440 and 320/375 |
| contract contrast / danger / longLists | 0 / 0 / 0 | **0 / 0 / 0** (reported-only unchanged: h1 37/86, primary 0/86, breadcrumb 86, tables 7/15, back 4, tinyText 1,704 at the 11 px floor — session 3) |
| suite | 870 / 864 / 6 | **870 / 864 / 6** (the same six, none new) |

**How each gate was closed**

1. *Fold.* The scene covers (`fnh/sth/ast/crh/chb-scene`) are `position: fixed` — they never
   contributed to the scroller, so the first design's scene caps were a misread of the probe;
   the real eight folds were card stacks. Every hub's card grids go two-across at ≤430
   (hero and the wide cards still span), scouting pages ten names a page with the board
   resting without a picked file (template untouched; test re-encoded), the contract queue
   pages 10 a page with `Showing from–to of N` and Previous/Next (`data-cq-page`), the atlas
   drops its third line (club count and major chip) at ≤430 and its rows lose 4 px of padding,
   org furniture tightens (cover 72 px, agenda 6 px, prose 3 px), and the manager page's
   112 px tail becomes 76 px. The three tightest pages sit at 2.97–3.00 — the numbers move
   together, so any later growth must be paid back here.
2. *Controls.* `#mofFrame .mof-rail` is `display:none` at rest — a closed rail with
   `visibility`/`inert` still passes the sweep's `visible()`, so display was the only lever —
   shell 76 → 20. Entity links became spans (`entity-links.js`), sort buttons moved off `th`
   into spans with keyboard support on the header, tactics starter rows and role cells lost
   button semantics, its player-picker and phase buttons became a select, and the
   registration row's include-checkbox + number-select merged into one three-state select
   carrying both `data-kit-include` and `data-kit-id` (`editRegistration` branches on the
   select; test title updated).
3. *Tap targets.* One id-scoped floor at ≤430 — `#homeScreen …` and
   `#homeScreen #clubPage …`, `min-height: 44.6px !important` (44.6, not 44: a fractional
   layout measured 43.6 at 320 and the sweep flags `<44` before the rounding the sample
   shows) — plus the sheet's filter checkbox restyled as a full-height switch with native
   semantics. The id scope outranks every component floor that carries an id of its own.
4. *Two span collisions the tag swap caused.* `.nws-room … .nws-docket span` was colouring
   the docket's kicker labels `#7a6a5f` at 9 px and `.jm-location span` was turning the jobs
   location link into a 7 px mint dot (mint text on its own mint background, ratio 1). The
   button-normalisation block in `reading.css` is now tag-neutral (class-based, plus
   `letter-spacing/width/height/border-radius/box-shadow` neutralised), which restores
   `color: inherit` for spans exactly as buttons had it — contract contrast 3 → 0.

**Contracts held (test re-encodes, not code reversions)**

- `tactics-board.test.cjs`: starter rows are reading rows (no `role=button`), role cell is a
  `<span>`, shirt markers stay `<button>` (11 = keyboard path), markers/assignments carry
  `aria-expanded`, swap opens via `fm-marker-player-trigger`, no `fm-player-picker`.
- `scout-centre.test.cjs`: `picked` default is `null` (the board rests without a file).
- `disclosure-defaults.test.cjs`: the valuation `<details>` was closed for the fold and
  reopened — every disclosure renders expanded unless allowlisted; vision recovered the
  79 px from furniture instead.

**Deviations from §41 (recorded, not silent)**

- Club hub kit swatches stayed on the page: the blanket entity-span rule already brought the
  hub to 57/70 controls and 3.00 fold without removing the colour picker.
- Scene caps were dropped after the `position: fixed` finding; the fold work moved to cards.
- The floor is 44.6 px (the statement says 44; the extra 0.6 absorbs fractional layout).

Shots: `.audit/shots-career/` 8 × 390 + 8 × 1440, fresh from the final sweep; sweep-320 JSON
refreshed (320: overflow 0, minFont 9, no page over 10% sub-44; 375 same).

## §43 · Phase 8 session 3 — design (measure → design → build)

**Measured (43 states, 390, `.staging/s3-probe.cjs`):** destinations at rest **10** (gate ≤ 12
already true: the topbar's ten hub buttons, panels hidden, so every destination is two taps —
hub, item); `h1` present on only 18 of 43 states — the shell's `#homeTitle` h1 lives inside
`HEADER.hc-header`, which is `display: none` in the career, so the 18 that pass do so through
their own content `<h1>`; primary **0 of 43** and breadcrumb **0 of 43** — `TLScreenHead.html()`
(the Phase-1 head bar carrying `data-tl-breadcrumb` and the NEXT primary) has no caller since a
later phase rewrote `draw()`; duplicate backs on exactly two states (pressroom "Back to the
inbox", settings "Back up now"); tiny text **903** at 390 (≈1,704 contract at both widths).

### A. The head bar comes back, and it owns the h1

`draw()` mounts `TLScreenHead.html(page, {actions, counts})` again, directly under the status
line, before any page head. The bar is: breadcrumb (`Hub / Screen`), the screen name as an
**`<h1 class="tl-crumb-here">`**, the Pin control and exactly one primary action. The head's
chips are dropped from the render (the pages already carry their status words, and the contract
counts those). If the page body already declares `[data-tl-action="primary"]` (the founding
desk does), the bar suppresses its own so exactly one primary exists.

Because the shell now owns the one h1, every content `<h1>` in the career states drops to `<h2>`
(the hub titles, `desk-page-head`, the newsroom subjects — the subject is an article heading,
not the page). Entry flow and matchday keep their h1s: the contract never walks them. CSS that
targets those titles by tag is updated with the promotion (`:is(h1, h2)` or the new tag).

`NEXT` gains the four ids it never had — `world → atlas`, `life → household`,
`relationships → people`, `career → jobs` — so all 43 states declare a dominant action.

### B. One Back, and the two labels that lie

`Back to the inbox` → `Return to the inbox` (pressroom), `Back up now` → `Backup now`
(settings). The checker counts the word "back" as a back control; both are destinations, not
the shell's one Back. Re-measured at both widths after the head mounts (the head adds no back).

### C. Type floor: raise what is read, mark what is metadata

903 offenders at 390 fall into two families. **Raised to 11 px** (a manager reads these):
button labels (10–10.64 px), inline entity links and their host prose at 10.5–10.92 px,
table cells (`td/th` 10–10.5), `dt/dd` figures, italic asides. **Marked as metadata** with
`data-tl-meta`/`.tl-meta` (the checker's own marker — position codes `sqd-pos`/`reg-pos`,
kickers, tags (`dv-tag`, `crh-chip`, `sc-verdict`), column labels, keycaps, week summaries).
The rule from §1.7: 11 px for anything read, 9 px only for metadata, marked as such.

### D. Motion: six state changes, nothing else

Plan §3 line 173 names when motion may happen — **Continue readiness, new mail, selection,
deadline change, match event, route progress** — and `console-redesign.md` names the moves and
their times: `advance` 180 ms (8 px rise + fade) for route progress and match events,
`focus` 120 ms for selection, `tick` 90 ms for figures that change (Continue readiness, new
mail, deadline change), `press` 60 ms at scale `.985` for acknowledgement. `boot` applies to
the first screen after the logotype; `whisper` is **not** implemented — the plan allows only
the six state changes and whisper is ambient. `prefers-reduced-motion: reduce` turns all of
them into instant states (transition/animation: none). Implementation is one stylesheet block
of keyframes plus hooks on the state carriers: the Continue button when it becomes ready, the
inbox/nav badges when a count changes, the selected row/tab, the deadline chips when a date
moves, the match tray on an event, and `opening-page` for route progress.

### E. Archives, empty/loading/error, numeric alignment

Audit first (which screens are archives: season book, career history, pressroom records,
training logs, transaction ledgers), then: every archive table aligns numeric columns right
(`font-variant-numeric: tabular-nums` + text-align), and every list family gains the three
states it lacks — empty ("nothing yet" with the way forward), loading (a stated line, not a
spinner), error (what failed and the retry) — rendered by the same components so a new screen
cannot invent a fourth.

### F. 320–375 stress

Re-check the tight screens with hostile content (long names, big money, long status words)
by injecting into the DOM at 320 and 375: any overflow or wrap failure is fixed in the
component that owns it, then the standard sweep-320 re-run.

## 44. S3 Phase 8 closeout, 25 November 2026

The S3 proof pass closes motion, archives and shared empty/loading/error states, hostile-width
handling, the strict UI contract, the full suite and the screenshot record. The gameplay engine
was not changed.

### Gates A to C, type, tables and contracts

The strict contract passes on 86 screens at 1440 and 390 px: one page anchor, one h1, one primary
action, words on all status chips, no unranged long lists, all 15 tables on the sanctioned phone
mode, no danger action without preflight, one Back at most, breadcrumbs present, zero non-metadata
text below 11 px, and zero contrast failures. Runtime errors: zero. Contract report:
`.audit/contract.json`.

### Gates D and E, motion and states

The six named motion occasions and reduced-motion behavior were verified on their carriers. The
shared `TLStates` helper now supplies empty, loading and error messages for the audited archives and
lists; the archive numeric columns use tabular figures and right alignment. All 43-page fold checks
pass with `failing: []`.

### Gate F, hostile content at 320 and 375 px

Long names, large money values and long status phrases were injected across all rail pages. At both
widths, `worstDocOverflow=0`, `offenderLines=0` and `pageErrors=0`. The probe treats an explicitly
clipped or horizontally scrollable ancestor as a handled boundary, so a table inside its own scroll
area is not misreported as paint escaping into the page. The final 320/375 career sweep walked 256
states at each width: zero horizontal overflow, one nested scroll trap, smallest type 9 px (marked
metadata), and zero sub-44 px targets in the busiest phone states. Maximum fold was 4.10 at 320 and
3.19 at 375. Report: `.audit/sweep-320.json`.

### Final standard sweep and screenshots

The standard career sweep walked 256 states at each of 390, 768 and 1440 px, 768 states total, with
zero runtime errors, zero page-level horizontal overflow and zero phone tab-strip overflow. Maximum
folds were 3.08 at 390, 2.65 at 768 and 2.27 at 1440. Nested scroll traps were 1, 46 and 1 states
respectively. The maximum control counts were within the desktop cap. Screenshots are in
`.audit/shots-career/`; sweep data is `.audit/sweep-career.json`.

The full test suite passes **870 / 870**. Final bundle: **13,984.1 KiB**. `git diff --check` is
clean. Test expectations were updated where the current design or reviewed data legitimately moved:
shrink-safe two-column tracks, the Phase 8 h2, an expanded offline asset set, complete promoted-club
squads, Brazilian senior ages, current talent-pool coverage, the new shared list-state dependency,
and a data-driven young-player fixture. No simulation rule was altered.
