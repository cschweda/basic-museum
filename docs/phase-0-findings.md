# Phase 0 findings

**Date:** 2026-09-13
**Deployed:** Pending — see below.

Phase 0 built `/code/number-guess`: Number Guess, the same program, written and
annotated line by line in five BASIC dialects spanning 1976–1991. It was scoped as a
weekend precisely so its central assumption could be tested cheaply before any
interpreter, runtime, or ROM work was committed to. This document is that test's
record: what was verified, what the resulting page actually shows, and what it
leaves for you to decide.

## Deployed

Not yet, on purpose. Wiring the Netlify connection itself was kept out of this task —
you asked to connect your own account, so no Netlify site was created and no deploy
was triggered. There is no URL yet.

What this task did instead was verify, twice, from a clean build, that the thing
Netlify would deploy actually contains the museum's content rather than an empty
shell.

Netlify's build settings, already committed in `netlify.toml` and requiring no
changes when you connect the repo:

- **Build command:** `pnpm generate`
- **Publish directory:** `dist`

Two clean builds, today:

1. **`rm -rf .output dist && pnpm generate`** — the plain local build. Nitro picks
   its `static` preset: `.output/public` is written as a real directory, and `dist`
   comes out as a symlink onto it. `grep -c "TOO LOW" .output/public/code/number-guess/index.html`
   returned **1** — the guessing-loop text is present in the prerendered HTML
   itself, not injected client-side after hydration.
2. **`rm -rf .output dist && NETLIFY=true pnpm generate`** — the build Netlify's own
   CI actually runs. Nitro switches to its `netlify-static` preset, and this time
   `dist` is written as a real directory (there is no `.output/public` at all under
   this preset — expected; the phase's SDD ledger records an earlier round that
   nearly pinned the wrong directory for exactly this reason, before `netlify.toml`
   settled on `publish = "dist"` for both cases). `dist/_redirects` reads:

   ```
   /      /code/number-guess      302
   /* /404.html 404
   ```

   which is what makes `/` resolve on Netlify — a platform-native redirect file,
   not a client-side route that depends on JavaScript loading first.
   `grep -c "TOO LOW" dist/code/number-guess/index.html` again returned **1**.

Both builds were deleted afterward (`rm -rf .output dist`); nothing from either is
committed. When you do connect the repo, build 2 above is what Netlify will
reproduce — same command, same preset, same output.

## The thesis question

Phase 0 exists to answer one question cheaply:

> Is a column of the same program written five ways actually interesting to look at?

That is not a call this document makes for you. The five listings are built and
locally verified — Palo Alto Tiny BASIC (1976), Commodore BASIC v2 (1979), Sinclair
ZX81 BASIC (1981), BBC BASIC (1981), and QBasic (1991), fifty-nine annotated source
lines in total — and once you have a deployed URL, or `pnpm generate && pnpm preview`
locally in the meantime, the honest way to answer it is to read the page the way a
visitor would and decide for yourself. What follows is evidence to read it against,
not a substitute for reading it.

## What the filter revealed

The page's one interactive device is a checkbox that filters the listings down to
lines classed `forced` — lines where the annotation claims the dialect had no other
way to write that statement. The counts, independently recomputed here from the
shipped `rosetta-a.notes.json` files rather than taken on faith:

| Dialect | Year | Lines | Forced |
|---|---|---|---|
| Palo Alto Tiny BASIC | 1976 | 13 | 5 |
| Commodore BASIC v2 | 1979 | 9 | 0 |
| Sinclair ZX81 BASIC | 1981 | 13 | 9 |
| BBC BASIC | 1981 | 9 | 0 |
| QBasic | 1991 | 15 | 0 |
| **Total** | | **59** | **14** |

Two things about that table are worth sitting with.

**Three of the five dialects have zero forced lines.** Filtering to "forced" is the
majority case producing an empty panel, not an edge case producing a thin one — the
class-legend and filter have to handle three genuine empty states next to two
non-empty ones every time the filter is switched on.

**The ZX81, not Tiny BASIC, carries the most forced lines — nine against Tiny's
five.** That gap traces back to Phase 0's own source verification, but not in the
sweeping way it might first suggest. The design doc's original description of Palo
Alto Tiny BASIC turned out to be wrong in several places once checked against
Li-Chen Wang's own Version 3 documentation: PATB *does* have `FOR`/`NEXT`, and it
*does* allow multiple statements on one line separated by `;`. Neither correction
touches most of what makes this listing's jumps forced. `FOR`/`NEXT` existing
changes nothing here — a loop that repeats until the player guesses correctly is
not a counted loop, so `FOR` was never on the table regardless of whether the
language has it, and the listing's own note on basicLine 110 says as much. The
lines that actually carry the jumps — basicLine 60 (`IF` with no `THEN`), 70 (its
mirror, standing in for the `ELSE` the language doesn't have), 110 and 130 (`GOTO`
closing the loop by hand) — are still classed `forced`, correction or no
correction, because what makes them forced was never in question.

What the `;` correction *does* explain is narrower and more concrete: why the two
`PRINT` lines that report the guess, at basicLine 100 and 120, are correctly
classed `dialect` rather than `forced`. Each could have been folded onto its `IF`
line with a semicolon; the listing puts them past the end of the program instead
because that's where listings of the period put them, not because Tiny BASIC
leaves nowhere else. The ZX81 has no such option at its equivalent lines — one
statement per program line really is the rule there, and its own notes call the
identical placement "genuinely forced rather than conventional." That contrast, on
exactly two lines out of fifty-nine, is the real convention-versus-constraint
finding this phase produced.

What that means for the page: it no longer argues "early languages couldn't do
this," but it also doesn't argue the opposite — that Tiny BASIC's constraints
turned out not to matter once checked. Being wrong about a language's capabilities
in five ways changed the *explanation* for nearly everything in this listing — why
there's no `THEN`, why the jumps happen, why the branch targets sit where they do
— while changing what the listing is actually forced to look like in exactly two
places. That's worth recording on its own terms: correcting a design doc's factual
errors about a dialect does not automatically make the resulting program less
constrained. Whether that narrower, more qualified claim reads as more interesting
than the sweeping one it replaces, or as a messier result the filter now has to
carry, is part of the thesis question above.

## A second question, for you

Over the course of this phase you raised a further question that the listings alone
don't answer: **what is missing from it?**

You already named a candidate: per-dialect history — genesis, who wrote each dialect
and for what machine and under what constraint; dates, first release through
obsolescence; what made each one useful, not just what it looked like; and lineage,
what it descends from and what descended from it — written in the register of a
long-form BYTE feature rather than an encyclopedia stub. That's no longer just a
note: it's specified in design doc §6 (the "Dialect history panel" section) and
slotted into the phase plan as **Phase 0.5** in §9, scoped to the same five dialects
Phase 0 already covers, so any history panel attaches to a listing that already
exists rather than to nothing.

It's recorded here, open, rather than folded into the thesis question above, because
it isn't the same question. The thesis question asks whether the code-only page is
worth looking at as built. This one asks whether code-only was ever the right scope
for what the museum is trying to do — whether a visitor who reads five annotated
listings and nothing else comes away with the whole thing, or only the part that's
easiest to check by machine. Phase 0 was deliberately kept to the cheaper,
mechanically-checkable half: a note is either aligned to its source line and cited
or it isn't, and a schema can enforce that. Dialect history is qualitatively
different work — narrative and comparative, and, as this same phase's own Palo Alto
Tiny BASIC corrections showed, exactly the kind of research claim that can survive
an earlier review and still turn out to be wrong. That's why it was scoped out to
its own phase rather than bolted on, and why the answer belongs to you rather than
to this document: whether the code-only page already answers "where did all this
come from," or whether it only ever answered "what did the code look like."

## What this changes about the plan

Doc 00 was corrected in several places during Phase 0, all recorded in
`CHANGELOG.md` under `[0.1.0] — Phase 0` → Fixed:

- **Palo Alto Tiny BASIC's description was wrong in the design doc itself**, not
  just in a first draft of the listing. Checked against Li-Chen Wang's own Version
  Three documentation: PATB *does* have `FOR`/`NEXT`, integer overflow raises a
  `HOW?` error rather than wrapping silently, there's no `THEN` after `IF`, `LET` is
  optional rather than mandatory, `INPUT` does accept a prompt string, and
  statements may share a line separated by `;`. All five of those were exactly
  backwards from what the design doc's collection table (§2), numeric-model table
  (§3.3), and Tiny BASIC entry (§4) had claimed. Corrected in all three places, plus
  §5.1's worked annotation examples and two of §5.2's catalogue demos — including a
  Dartmouth/Tiny bridge demo whose entire premise was "Tiny BASIC has no `FOR`,"
  which no longer held and was replaced outright with a numeric-model bridge
  instead.
- **Commodore BASIC v2 was dated 1977–82** in §2's collection table; 1977 is BASIC
  1.0, and v2 didn't ship until the PET's 1979 upgrade ROMs. Corrected to 1979–82,
  and in the shipped manifest's `year` field.
- **The dialect history panel moved from one under-specified clause into a full
  section** (§6), with its own phase (0.5, §9) — covered above, under "A second
  question."

The throughline across all of these: Phase 0's actual value turned out to include
catching factual claims in the design document itself, not just producing a page.
Every one of the Tiny BASIC corrections had been sitting in Doc 00 since at least
v0.4 and had survived at least one design review before this phase's source
verification caught it. That's worth carrying forward as an argument for keeping
primary-source verification in the critical path of later phases — especially Phase
0.5's history panels, which are researched prose rather than syntax and have no
schema to catch a wrong claim the way `pnpm validate` catches a misaligned note.

## Don't break this

One result from this phase is load-bearing for the page's accessibility and is
unusually easy to undo by accident, because undoing it looks like a simplification.
It is stated here, in the document a later phase actually reads, rather than left in
the SDD ledger where it was found.

**The class marker glyph — `·` for `shared`, `▪` for `dialect`, `█` for `forced` — is
not decoration, and must not be removed as redundant.**

Task 5 measured ink coverage at the page's real computed fonts rather than eyeballing
a screenshot, and the task's review reproduced the result independently (`fc-scan` on
`Menlo.ttc` lists a Regular face and a Bold face and nothing between; a from-scratch
canvas rasterisation gave byte-identical output at weights 400 and 500, and +34.5% ink
at 600). `font-normal` and `font-medium` therefore render **identically** in this
monospace stack. The consequence:

- **`shared` vs `dialect`** is carried by colour and by the marker glyph. Not by
  weight — there is no weight difference to carry it. Delete the marker and this
  boundary rests on colour alone for sighted users, which is a WCAG 1.4.1 (Use of
  Colour) failure, not merely a contrast question.
- **`dialect` vs `forced`** is where font weight does real work, and the only place:
  those two share a text colour, and 500 → 600 is a genuine jump.

The spec and the plan both originally stated the mechanism as "`shared` recedes by
weight"; so did the comment in `app/components/ListingLine.vue`, which is the line a
Phase 2 maintainer would read before concluding the marker was safe to drop. All three
have been corrected to say what actually carries each boundary.

## Verification debt

None of the five listings shipped `verified: "pending"` — all five manifests carry
`"verified": "manual"`, confirmed directly against `public/programs/*/manifest.json`.
That was the concern this section originally existed to check, and it didn't
materialize. What follows instead is everything flagged along the way as deferred,
minor, or accepted-but-incomplete, collected from the phase's SDD ledger
(`.superpowers/sdd/2026-09-13-phase-0-code-track/progress.md`) so a later phase
inherits the list rather than rediscovering it. One item logged in that ledger
with the same "minor (deferred)" tag is deliberately left out below: a note that
the `.gitignore` line ignoring `.superpowers/` was the controller's own setup edit
swept in by a broad `git add`, not scope creep by an implementer. It's a closed
question of attribution, not an open one of behavior — there's nothing in it for a
later phase to act on, unlike everything that follows.

**Content schema and validator**
- *Closed in final review.* `basicLine` was optional in the notes schema, and an
  *omitted* `basicLine` behaved identically to an explicit `null` — so a dialect
  could have skipped the note-to-source-line cross-check by leaving the field out
  rather than declaring it `null` on purpose. It is now `required`. All five shipped
  files already passed (QBasic declares `null` throughout, which is the honest way to
  say "this dialect has no line numbers").
- *Closed in final review.* Nothing enforced the `parity` field that Doc 00 §5.3
  requires on every Rosetta listing; all five declared it by hand. The manifest schema
  now requires it conditionally, on `kind: "rosetta-a"` and `kind: "rosetta-b"` only,
  so Phase 1a inherits the contract across seventeen manifests instead of backfilling
  it. Other kinds are unaffected. (What `parity: "strict"` *means* is a separate and
  still-open question — see "Parity", below.)
- The validator doesn't de-duplicate a manifest's `programs[]` array — two entries
  naming the same `.bas` file would simply have their checks run twice. Harmless
  today, since every shipped manifest has exactly one program entry.

**Parity — an inherited decision for Phase 1a, not a bug in Phase 0**
- All five manifests declare `parity: "strict"`. Doc 00 §5.3 defines `strict` as: the
  transcript, run in its own dialect against the same scripted input, must match the
  reference *exactly*, "normalised only for the dialect's prompt string and `PRINT`
  number spacing (both dialect facts)". The five listings as shipped do not meet that
  as written. Three of them print `TOO LOW` and `CORRECT IN 3 GUESSES`; BBC BASIC and
  QBasic print `Too low` and `Correct in 3 guesses`. Letter case is neither a prompt
  string nor numeric spacing, so Phase 1a's cross-dialect parity matrix will fail on
  all five the first time it runs.
- Nothing is actually broken today: there is no reference transcript in the repo and
  no runtime to produce one, so `parity: "strict"` is a promise made ahead of the
  machinery that would check it. Phase 1a has to settle it one of two ways, and both
  are Doc 00 changes rather than content changes, which is why Phase 0 does not pick.
  Either (a) widen §5.3's normalisation to cover letter case — defensible, because the
  case difference *is* a dialect fact of exactly the kind the existing two carve-outs
  admit: the 1976 teletype prints the 64-character ASCII subset, the ZX81's character
  set is 64 glyphs with no lower case in it, and the Commodore's lower case lives in a
  second character set you have to switch to; or (b) re-declare the affected listings
  `annotated`, with that one sentence as the stated reason, and let CI assert that
  difference and no other. Whichever is chosen applies to seventeen dialects, not five.
- The page itself no longer claims otherwise. An earlier lede said "every listing
  produces the same transcript", and Tiny BASIC's first note said the injected target
  "is what makes all five transcripts identical". Both were false against the repo's
  own listings and were corrected in final review; the case difference is now
  annotated where it occurs, in all four dialects it touches.

**Loader and API route**
- *Closed in final review.* Loader errors named the dialect and file only when
  `manifest.json` itself failed to parse; a syntactically broken `notes.json` threw a
  bare `SyntaxError` naming neither, and so did the missing-entry `TypeError`. Both
  files now go through one `readJson()` helper, and the note-to-line mapping is
  wrapped so its throw carries the notes path. Two tests cover it. This mattered more
  than its size suggests: authoring across seventeen dialects, a build failure's first
  question is always "which one?", and it could not answer.
- `entry.class` and `entry.note` are still read unguarded in the loader. Deliberate,
  not an oversight — a guard would silently paper over a genuinely missing note
  instead of surfacing it as the content defect it is. The fix above did not add one:
  the same `TypeError` is still thrown, it just says which file to open now.
- No automated test exercises the live `GET /api/track/[track]` route handler
  directly. Nitro's `defineEventHandler` / `getRouterParam` / `createError`
  auto-imports aren't available outside a built Nuxt server context, and the repo
  has no Nitro test harness. Coverage instead comes indirectly, at the
  `loadTrack()` level, via `instanceof TrackNotFoundError`. The live route itself
  was exercised once, by hand, while it was being built — not since, and not by CI.

**Rendering**
- One verification report claimed a grep for the literal string `"null"` on the
  rendered page came back with zero matches, checking that no unset `basicLine`
  value was leaking through. It actually has one match: QBasic's own citation prose
  quotes a primary source using the word "null" ("sets string variables to null"),
  which is correct and benign. The underlying check holds — confirmed independently
  — but the report describing it overstated its own result, worth knowing if anyone
  re-runs that check expecting exactly zero.
- Two fixtures on disk assert nothing. `tests/fixtures/malformed-manifest/tiny-like/`
  and `tests/fixtures/malformed-manifest/unrelated/` are never reached:
  `tests/track-loader.test.ts:43` passes only the parent directory, `loadTrack`
  iterates `readdir` output unsorted, and `broken/` throws before either sibling is
  visited (`readdir` returns `broken`, `tiny-like`, `unrelated` in that order here).
  `unrelated/` also names an `other.bas` that does not exist on disk, which
  `pnpm validate` reports if you point it at that directory. Recorded, not fixed —
  the test they sit under already asserts the one thing it exists to assert, and
  writing new tests for two fixtures is not what a later phase needs from this list.
  (An earlier draft of this item said `tests/fixtures/manual-no-sources/` was
  referenced nowhere. That was wrong: it is a *validator* fixture, used at
  `tests/validate-manifests.test.ts:26`, which is the right file for it.)
- The per-dialect sources list, inside the collapsed citation disclosure, keys its
  `<li>` elements on array index. Harmless while the list is static; would need a
  real key if it ever became reorderable.

**End-to-end and CI**
- The accessibility e2e spec waits on Playwright's `networkidle`, which Playwright's
  own guidance cautions against for pages holding a persistent connection — the dev
  server's HMR websocket, in this case. It works empirically; the spec's real
  correctness guarantee comes from its aria-live polling assertion, not from the
  wait condition, so this is latent fragility rather than a live bug.
- CI does not cache Playwright's browser binaries between runs, so every run
  reinstalls Chromium from scratch. Matches the setup this phase started from;
  nobody has revisited it since.
- `pnpm approve-builds` (for `esbuild` and `vue-demi`'s install scripts) has never
  been run. Verified harmless for every command this phase actually uses —
  `vitest`, `nuxt dev`, `nuxt generate` — but unverified for anything else that
  might eventually depend on those packages' build steps.

None of this blocked Phase 0's own verification gates — `pnpm test`, `pnpm
validate`, `pnpm typecheck`, and `pnpm test:e2e` all pass with this list
outstanding. It's recorded because a later phase — especially one adding a sixth
dialect, or building the Phase 0.5 history panels — is exactly where several of
these (the schema gaps, the unguarded loader fields, the untested route handler)
would stop being theoretical.

---

That's the full record. The two questions above — is it interesting, and what's
missing — are yours.
