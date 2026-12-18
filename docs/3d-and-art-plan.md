# 3D, faces and crests: an honest assessment

The question was whether Blender, Mixamo (you wrote "maximo") and three.js can give Touchline 26
realistic character faces, proper club crests and the open-world part. Short answer: **yes for
crests and the open world, no for realistic faces — and the crests do not need 3D at all.**
This note is the reasoning, the numbers, and a staged plan that does not put the working game at
risk.

## What the game is, technically

- One `index.html`, one bundled script (~9.4 MB), no runtime dependencies, an offline worker, and
  `localStorage` saves with an optional Supabase locker. Everything must work on a phone, offline,
  from a static file.
- 526 tests drive the real engine headlessly. The match engine is a locked 2D simulation and the
  calendar, finances, recruitment and board are modelled as data + rules.
- Art today is procedural SVG (crests, flags, portraits) plus CSS scenes with embedded imagery.
  It is already sharp at every size and costs nothing in bytes.

That combination sets the real constraint: **anything 3D is a second renderer bolted onto a DOM
game**, and it has to justify its bytes, its boot cost and its test cost.

## 1. Realistic faces — not feasible, and not necessary

A career holds 2,880 world players, 19 clubs per division, dozens of nations. Realistic faces mean
either scans or sculpted heads, either way 1–3 MB of geometry and textures per head:

| Approach | Per head | For the world | Verdict |
|---|---|---|---|
| Photoreal scan / sculpt + Mixamo rig | 5–40 MB | 15–115 GB | impossible offline, impossible on a phone |
| Realistic sculpt, shared 4K atlas | 1–3 MB | 3–8 GB | still impossible |
| Stylised low-poly head, 8 bases, morph targets | 150–400 KB glTF | 0.4–1.1 GB if every player had one | only viable for a handful of *hero* characters |
| Parameterised SVG portrait (what the game does) | ~2 KB | ~6 MB for everyone | works, offline, instant, already consistent |

A management game is read at a distance: a face the size of a thumbnail. The realism a player
actually notices comes from **lighting, materials and animation on a few hero assets**, not from
per-player geometry. So the honest recommendation:

- keep portraits procedural, and spend the effort on making the generator better (jaw, brow, hair,
  age, expression, club-coloured collar) — days of work, kilobytes, and it scales to 2,880 players;
- spend 3D on **one** scene at a time: a manager bust on the career screen, a tunnel walk before a
  big match. One 60–120k-triangle character with 12 blendshapes and Mixamo's idle/talk animations
  is a weekend in Blender and roughly 400 KB in glTF — worth it for a hero moment, not for a squad list.

Mixamo is the right call for animation: free with an Adobe account, its clips can ship inside a
game, and retargeting to a Blender skeleton is routine. Check its current terms when you go to
production; bake everything to glTF so the game never depends on the service at runtime.

## 2. Club crests — 3D is the wrong tool; heraldry is the right one

A crest is a small piece of graphic design: a shield shape, a division (pale, fess, bend, chevron,
quarterly), tinctures, and one or two charges (star, ball, lion, tower, crossed hammers, initials).
That system generates thousands of distinct, *consistent* crests procedurally:

- 6 shapes × 8 divisions × 12 charges × a club's two tinctures = far more identity than 19 clubs
  need, and every club in every nation stays readable at 20 px in a league table;
- all SVG, ~1 KB each, crisp at any size, recolourable for kits, programme covers and a 3D badge;
- it plugs straight into what exists: `src/tokens.css` already has the palette and the shell has
  `.guide-crest` / `.guide-flag` shapes with `--h` and `--angle` custom properties.

three.js only earns a place here for a **single extruded badge** (an SVG path in three.js, one
`ExtrudeGeometry`, one material) on a title or contract screen. That is a few hundred lines, not an
art pipeline.

If you want *illustrated* crests instead of heraldic ones, Blender is the wrong stage too — it is an
illustration job (a designer, or generated images), not 3D.

## 3. The open world — this is where three.js genuinely pays

The game already has the systems: a district the manager lives in (`district()`, `District.act`),
a house, a club estate, shops, people, appointments. What it does not have is a *place*. A walkable
district is exactly the kind of thing three.js is good at:

- Blender block-out: 40–80 buildings as low-poly boxes with 4–6 shared facade materials, a road
  grid, street furniture; exported as one glTF with instancing. 2–5 MB.
- Mixamo for the manager: idle, walk, jog, phone call. One rig, four clips, ~200 KB.
- three.js (MIT, ~600 KB min, or a slim custom build) lazy-loaded only when the player chooses
  "walk the district"; the 2D district desk stays as the fallback and as the fast path.
- Every interaction in the 3D scene calls the *existing* commands (`districtMeet`, `districtJob`,
  `districtRest`), so the world state never forks into two truths.

Risks to respect: the offline bundle grows, the first WebGL frame costs ~1 s on a mid phone, and
a 3D mode is hard to test headlessly. Mitigations: dynamic `import()` so the chunk is not in the
boot path, a hard budget (≤ 8 MB for the whole 3D chunk), a `webgl` feature check with a graceful
fallback, and keeping all authoritative state in the existing model so tests keep covering it.

## 4. Licensing, briefly

| Tool | Cost | What it means for shipping |
|---|---|---|
| Blender | free, GPL | a tool, not an asset licence — your exports are yours |
| Mixamo | free, Adobe account | clips may be used in a project; bake to glTF, credit, check terms at production |
| three.js | MIT | no problem; the only cost is bytes |
| glTF 2.0 + Draco/meshopt | open | compress; a 5 MB scene should arrive as 1.5 MB |

## 5. Staged plan, with gates

Nothing below touches the match engine, the tests or the save format. Each stage is worth shipping
on its own, and each has a gate that decides whether the next one happens.

**Stage 0 — crests and portraits, no 3D (days, ~20 KB).**
Procedural heraldic crests for every club in every nation, colour-locked to the club palette, plus a
richer portrait generator. Gate: every club readable at 20 px in a league table; bundle adds < 50 KB.

**Stage 1 — one hero 3D moment (1–2 weeks, ≤ 1.5 MB).**
A lazy-loaded scene on the career screen: the club's extruded crest and the manager's stylised bust,
Mixamo idle. Gate: boots in < 1 s on a mid phone, still loads with WebGL disabled, 60 fps.

**Stage 2 — matchday atmosphere (2 weeks, 1–2 MB).**
A Blender stadium shell and dugout camera for the pre-match sequence, rendered as a still-frame 3D
backdrop; the match itself stays the 2D engine. Gate: no frame cost during the match, no change to
match results.

**Stage 3 — the open world (3–5 weeks, ≤ 8 MB, lazy).**
Walkable district, entering the club office, the house and the shops; every door calls an existing
command. Gate: a full play session in 3D produces the same state as the same session in 2D.

**Stage 4 — only if 1–3 land:** stylised 3D squads on squad screens. Never photoreal faces,
never per-player head assets.

## 6. What I would not do

- Photoreal faces for a 2,880-player world: impossible offline, and it would look uncanny at
  thumbnail size.
- A 3D match engine: the 2D engine is the tested core of the game; rebuilding it in three.js is a
  different project.
- Per-player glTF heads: it turns a 9 MB game into a multi-gigabyte download and kills the
  offline-first promise.
- 3D crests as the primary asset: heraldry in SVG is sharper, smaller and more consistent.
