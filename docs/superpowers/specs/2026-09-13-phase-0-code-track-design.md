# Phase 0 — `/code/[track]`: the reading museum

**Date:** 2026-09-13
**Status:** Approved design, ready for an implementation plan
**Parent:** `docs/basic-museum-design.md` (Doc 00, v0.5) §9 Phase 0
**Deliverable:** a publishable static page showing Rosetta A annotated in five dialects, plus the `manifest.json` schema and its validator.

---

## 1. Purpose

Phase 0 exists to test the project's central assumption as cheaply as possible: **that a column of the same program written five ways is actually interesting to look at.** Every later phase is built on that premise and none of them check it. Five annotated listings is a weekend; if the answer is no, that is the least expensive important thing this repo can learn.

It has two secondary purposes, both real:

1. It front-loads the per-dialect research — keywords, error text, prompts, idiom — that every Phase 2+ profile needs anyway.
2. It settles the `manifest.json` schema and the annotation format, which are inherited by ~170 programs across seventeen dialects and are painful to change later.

**The annotations are the deliverable, not the BASIC.** The programs are a vehicle; the descriptive source is the exhibit.

## 2. Scope

### In

- Nuxt 4 + Nuxt UI v4 application scaffold, TypeScript, pnpm, static generation.
- One page: `/code/[track]`, with one track (`number-guess`) populated.
- A one-line root redirect so the deployed URL lands somewhere (§5).
- Rosetta A (Number Guess) in five dialects, each with a full annotation file.
- `manifest.json` schema (JSON Schema 2020-12) and a validator with tests.
- Netlify deploy wired and verified.

### Out

Explicitly not in Phase 0: the landing page, `/[dialect]`, the Terminal component, the interpreter, any `Runtime`, `/compare`, the ROM runtime, graphics of any tier, and Rosetta B. No theming beyond what Nuxt UI gives for free.

### The five dialects

Timeline order, which is also render order:

| Slug | Dialect | Year | Axis (from Doc 00 §2) |
|---|---|---|---|
| `tiny-palo-alto` | Palo Alto Tiny BASIC | 1976 | Minimalism; A–Z only; int16 |
| `commodore-v2` | Commodore BASIC v2 | 1979 | The one everyone remembers |
| `zx81` | Sinclair ZX81 | 1981 | Single-keypress keywords |
| `bbc` | BBC BASIC | 1981 | Structured: `PROC`, `REPEAT/UNTIL` |
| `qbasic` | QBasic | 1991 | No line numbers; `SUB`/`FUNCTION` |

ZX81 rather than Spectrum for the Sinclair slot: Number Guess needs nothing the Spectrum adds, and the ZX81's constraints are more legible in a listing.

## 3. Content layout

Content lives where Doc 00 §3 says it lives. There is one copy of it.

```
public/programs/<dialect>/
  manifest.json
  rosetta-a.bas
  rosetta-a.notes.json
```

**Why `public/` and not a separate `content/` tree.** Phase 1a's runtime fetches programs per-dialect on demand, which is exactly what `public/` is for. A `content/` tree would mean the same listings exist twice by Phase 1a, with nothing keeping them in step. One location, two access patterns (§6).

**Why annotations are a sibling file.** Not in the manifest, because the manifest stays scannable when a dialect lists ten programs rather than one. Not as `REM` lines in the `.bas`, because that would change the program being exhibited, and Doc 00 §5.1 specifies gutter markers.

### `rosetta-a.notes.json`

```jsonc
{
  "program": "rosetta-a.bas",
  "lines": {
    "1": { "basicLine": 10, "class": "shared", "note": "..." },
    "5": { "basicLine": 60, "class": "forced", "note": "No ELSE and no block IF, so every branch is a jump to a line number." }
  }
}
```

**Keys are 1-based source line indices, not BASIC line numbers.** This is not a stylistic choice: QBasic has no line numbers (`lineNumbers: 'none'` in Doc 00 §3.1), so a schema keyed on them breaks on one of Phase 0's own five dialects, and on BASIC09 later. `basicLine` carries the dialect's own numbering for display and is simply absent where the dialect has none.

The example above is abbreviated. **Every source line carries an entry** — that is what the descriptive-source promise means, and §7 rule 4 enforces it.

`class` is one of:

- `shared` — this line is substantially identical in every dialect. It recedes.
- `dialect` — this dialect's own way of saying the same thing. Different spelling, same idea.
- `forced` — written this way *only* because the dialect lacks something. This is where the teaching is.

**Deliberately not included:** a structured cross-reference map (`{"bbc": "IF..THEN..ELSE"}`). Cross-dialect references go in the note prose. A real reference graph is what `/compare` needs in Phase 8; maintaining one across seventeen dialects now buys Phase 0 nothing.

### `manifest.json`

```jsonc
{
  "dialect": "tiny-palo-alto",
  "name": "Palo Alto Tiny BASIC",
  "year": 1976,
  "complete": false,
  "programs": [
    {
      "file": "rosetta-a.bas",
      "notes": "rosetta-a.notes.json",
      "title": "Number Guess",
      "kind": "rosetta-a",
      "track": "number-guess",
      "parity": "strict",
      "source": "original",
      "verified": "manual",
      "sources": ["Palo Alto Tiny BASIC listing, Dr. Dobb's Journal Vol.1 No.5 (1976)"],
      "note": "One-sentence summary shown above the listing."
    }
  ]
}
```

New fields beyond Doc 00 §5's sketch: `track`, `parity` (§5.3), `verified`, `sources`, and `complete`.

## 4. Provenance

Doc 00 §8 says no quirk ships from folklore. Phase 0 extends the same rule to the listings, because they are the most visible thing on the site and there is no interpreter yet to catch an error.

Every program carries `verified`:

- `manual` — checked against a cited primary source. Requires a non-empty `sources` array.
- `emulator` — confirmed by running it. Not reachable in Phase 0.
- `pending` — neither yet.

The page states each listing's status visibly. Load-bearing syntax gets verified against primary sources during implementation: the ZX81 and BBC manuals, the PATB listing, Commodore and QBasic references. Syntax that carries no teaching may ship `pending` and say so.

**Expected difficulty:** QBasic and Commodore should verify easily. Palo Alto Tiny BASIC's exact `IF`/`THEN` form is the fiddly one and should be assumed to need a real source, not recall.

## 5. The page

Route `/code/[track]`, populated at `/code/number-guess`.

Per dialect panel, in timeline order:

1. **Header** — dialect name, year, machine, and the one-line Axis from §2.
2. **Provenance strip** — the `verified` status, stated plainly.
3. **Listing** — monospace, showing the dialect's own line numbering where it has one and none where it does not (QBasic), with `class` driving visual weight.
4. **Notes** — right-hand gutter on wide screens, inline beneath each line on narrow.

**Notes are never hover-only.** Hover fails on touch and for keyboard, and this is a page whose entire purpose is reading.

**`shared` lines recede by colour and by the marker glyph, not by dropping below 4.5:1.** Doc 00 §7 applies to the first page as much as the seventeenth.

An earlier draft of this line said `shared` recedes *by weight*. Phase 0 measured it and it does not: `font-normal` (400) and `font-medium` (500) render byte-identical in this monospace stack, because Menlo/SF Mono ship no Medium face (confirmed twice — ink-coverage rasterisation at the page's real computed fonts, and `fc-scan` on `Menlo.ttc`, which lists Regular and Bold and nothing between). Font weight therefore separates only `dialect` from `forced`, which share a colour; the `shared`/`dialect` boundary rests on colour and on the marker glyph alone. **That makes the marker load-bearing for WCAG 1.4.1 (Use of Colour), not decoration — it must not be removed as redundant.**

**One interactive element: a "forced lines only" filter.** This is what converts five listings into *the differences between five listings*, which is the thing Phase 0 exists to test. It is a plain toggle, operable by keyboard, with the filtered state announced. Everything else on the page is static.

A legend explains the three classes and is visible without interaction.

### The root route

Phase 0 builds exactly one page, so the deployed root would 404 — a poor thing to hand a reviewer. `nuxt.config.ts` carries `routeRules: { '/': { redirect: '/code/number-guess' } }`.

This is a redirect and **not** a placeholder landing page: Doc 00 §6 specifies `/` as the timeline strip, which is out of scope here, and a stub would be scope creep that someone later has to recognise as a stub and delete. One line, deleted in the phase that builds the real landing page.

The layout is expected to change once it renders — this section specifies behaviour and constraints, not final visual design.

## 6. Build and data flow

Content is read **at build time**, not fetched by the browser.

- A Nitro server route reads `public/programs/<dialect>/` from disk and assembles a track: the manifests, the `.bas` sources, and the notes.
- The page consumes it via `useAsyncData`.
- `nuxt generate` runs with `ssr: true` (the default), prerenders the route, and bakes the response into a `_payload.json`. The deployed page therefore ships with its content inlined and performs no runtime fetch.
- Phase 1a's runtime can still fetch a raw `.bas` from `/programs/...` directly. Same files, different access path.

### Netlify

**`netlify.toml`'s `publish = "dist"` is correct. Do not change it to `.output/public`.** Verified empirically on 2026-09-13 by building both ways. Nitro selects its preset from the environment: locally it uses `static` and writes `.output/public`, leaving `dist` as a symlink to it; on Netlify CI (`NETLIFY=true`) it uses `netlify-static` and writes a real `dist/`, leaving `.output/public` empty. `dist` therefore resolves in both environments and `.output/public` in neither.

The Netlify preset is also what emits `_redirects`, which is where the `/` → `/code/number-guess` route rule actually lands — neither build produces a root `index.html`, so that file is what serves `/`. Pinning `nitro.preset: 'static'` would make the output deterministic at the cost of discarding `_redirects` and `_headers`, breaking the redirect on the deployed site. An earlier draft of this spec asserted the opposite; it was wrong.

`NPM_FLAGS = "--version"` stays — it stops Netlify running `npm install` over a pnpm project.

## 7. Validator

`schema/manifest.schema.json` plus `scripts/validate-manifests.ts`, exposed as `pnpm validate` and run in CI.

Rules enforced in Phase 0:

1. Every `manifest.json` parses and matches the schema.
2. Every referenced `file` and `notes` path exists on disk.
3. Every key in a notes file is a valid 1-based source line index within its `.bas`, and where `basicLine` is present it matches the number actually on that line.
4. **Every line in a Rosetta listing has a note.** This mechanically enforces the descriptive-source promise; a listing with an unannotated line fails the build.
5. `kind: "rosetta-a"` appears at most once per dialect.
6. `verified: "manual"` requires a non-empty `sources` array.
7. Every `class` is one of `shared | dialect | forced`.

`parity` is recorded on each Rosetta entry but **not enforced in Phase 0** — there is no runtime to produce a transcript. It is written now so Phase 1a inherits the contract rather than backfilling it across seventeen manifests.

### The completeness rule

Doc 00 §5.3 requires each dialect to carry exactly one `rosetta-a`, one `rosetta-b`, one `bridge` and at least one `graphics`. That cannot pass in Phase 0, when only Rosetta A exists.

Rather than weaken the rule, it activates per-dialect behind `"complete": true` in the manifest. No dialect sets it in Phase 0. This keeps the rule intact and honest instead of commenting it out and forgetting it.

## 8. Testing

- **Vitest on the validator**, including fixtures that must *fail*: a missing note, a line number absent from the source, `verified: "manual"` with no sources, an invalid `class`. A validator with only passing tests is decoration.
- **One Playwright + axe smoke test** on the rendered page. Phase 1a needs that harness regardless, and it stops the first public page shipping inaccessible.
- CI runs `pnpm validate`, Vitest, and the smoke test.

## 9. Success criteria

Phase 0 is done when:

1. `/code/number-guess` renders five annotated listings and deploys to Netlify from a real build, and the deployed root redirects to it rather than 404ing.
2. `pnpm validate` passes, and demonstrably fails on each of the four broken fixtures.
3. Every line of every Rosetta listing carries a note and a class.
4. Each listing states its `verified` status on the page.
5. The axe smoke test passes.
6. **The thesis question has an answer** — looking at the built page, is the comparison interesting? Recorded in the phase doc either way, because a no is the useful outcome Phase 0 was built to produce cheaply.

## 10. Risks

| Risk | Mitigation |
|---|---|
| Writing subtly wrong BASIC with no interpreter to catch it | Per-listing `verified` provenance; verify load-bearing syntax against primary sources; ship the rest `pending` and say so |
| Nuxt UI v4 setup costs more than expected | It is the only framework dependency; if it fights, Phase 0 can ship on plain CSS and adopt it in 1a without touching content or schema |
| The schema turns out wrong once Rosetta B and Bridge exist | Phase 0 deliberately sets only fields it can justify now; `complete` gates the rule that cannot yet apply |
| The answer to the thesis question is no | That is a successful Phase 0, not a failed one. It is why this phase costs a weekend and not a quarter. |
