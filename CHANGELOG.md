# Changelog

All notable changes to this project are recorded here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
this project uses [Semantic Versioning](https://semver.org/).

Project releases are dated entries below. Revisions of the master design document,
`docs/basic-museum-design.md`, are tracked separately under
[Design document](#design-document), keyed to that document's own version number —
it moves ahead of, and independently from, numbered releases.

## [Unreleased]

## [0.1.0] — Phase 0 — 2026-09-13

**Deployed:** pending. Netlify connection is the user's to wire against their own
account (build command `pnpm generate`, publish directory `dist`); see
`docs/phase-0-findings.md` for the local build verification this release shipped
with instead.

### Added
- **`/code/number-guess`** — Number Guess (Rosetta A) rendered as five complete,
  line-by-line annotated listings spanning the collection's range: Palo Alto Tiny
  BASIC (1976), Commodore BASIC v2 (1979), Sinclair ZX81 BASIC (1981), BBC BASIC
  (1981) and QBasic (1991). 59 source lines in total; every line carries a note
  classed `shared`, `dialect` or `forced` and backed by citations into primary
  manuals. No runtime, no interpreter — the page is static and needs neither
  (design doc §6, §9).
- **Forced-lines filter and class legend** (`app/components/ClassLegend.vue`,
  `app/components/ListingPanel.vue`) — a checkbox that isolates the 14 lines classed
  `forced` across all five listings together, with an accessible live-region counter
  and full keyboard support.
- **Content pipeline**: a `manifest.json` / `*.notes.json` schema (`schema/`)
  validated by Ajv (`pnpm validate`), which cross-checks every note against its
  source line and enforces full annotation coverage; a build-time track loader
  (`GET /api/track/[track]`) that reads `public/programs/` and feeds the prerendered
  page.
- **Test suites**: Vitest unit tests for the validator and loader
  (`tests/validate-manifests.test.ts`, `tests/track-loader.test.ts`), a Playwright
  end-to-end + axe accessibility smoke test (`tests/e2e/a11y.spec.ts`), a `vue-tsc`
  typecheck gate (`pnpm typecheck`), and CI (`.github/workflows/ci.yml`) running all
  of the above plus `pnpm generate` on every push and pull request.
- **Root redirect**: `/` → `/code/number-guess` via a Nuxt route rule, realised on
  Netlify as a `_redirects` entry (`netlify.toml`).
- **Dialect history panel** specified in §6 — genesis, dates, description, lineage and
  further reading per dialect, behind a slide-out, with the same citation discipline
  the programs carry. Requested on the grounds that the museum should answer "where
  did all this come from?" and not only "what did the code look like?". Scoped to its
  own phase (0.5) rather than bolted onto Phase 0.
- Repository scaffolding: `README.md`, `LICENSE` (MIT), `CHANGELOG.md`, `.nvmrc`
  (Node 22), `.gitignore`, `netlify.toml`.
- `.gitignore` refuses `rom-runtime/roms/*` by default, so a ROM image cannot be
  committed before its licence is verified and recorded (design doc §3.7).

### Fixed
- **Palo Alto Tiny BASIC was described wrongly in five places in the design doc.**
  Verified against Li-Chen Wang's own Version 3 documentation while authoring the
  Phase 0 listings: PATB *does* have `FOR`/`NEXT` (one of Wang's most notable
  additions), integer overflow raises `HOW?` rather than wrapping silently, there is
  no `THEN` after `IF`, `LET` is optional rather than mandatory, `INPUT` does take a
  prompt string, and several statements may share a line separated by `;`. Corrected
  §2's collection table, §3.3's numeric-model table, §4's dialect entry, §5.1's
  annotation examples, and two §5.2 catalogue demos — including a Dartmouth bridge
  whose entire premise was that Tiny BASIC lacked `FOR`. Consequently the page's own
  forced-lines filter argues something subtler than "early languages couldn't do
  this": see `docs/phase-0-findings.md`, "What the filter revealed".
- **Commodore BASIC v2 was dated 1977–82 in the design doc's collection table.** 1977
  is BASIC 1.0; v2 shipped on the PET's 1979 upgrade ROMs. Corrected to 1979–82 (§2)
  and in the shipped manifest's `year` field.

## Design document

### [0.5] — 2026-09-13

Design review applied. Seventeen dialects (was sixteen).

#### Fixed
- **Altair 4K** no longer lists `DEF FN` or `ON…GOTO`; both were 8K features. The two
  catalogue demos built on them were replaced, one with the optional-`SIN` sign-on, which
  is the better exhibit anyway (§4, §5.2).
- **The Rosetta rule contradicted itself** — §5.3 promised identical transcripts as a CI
  test and simultaneously allowed Rosetta B to differ. Replaced with an explicit
  `parity: 'strict' | 'annotated'` manifest field. Rosetta A now takes its target from
  scripted input rather than `RND`, because no seeding scheme makes a museum PRNG agree
  with a ROM's own algorithm.
- **The Pittman licensing fallback was not drop-in.** Pittman's Tiny BASIC is 6800, not
  8080, so falling back to it means a different CPU core, not a different ROM image. There
  is no clean 8080 alternative; recorded as open decision #8 (§3.7, §10.2).
- **`?SYNTAX  ERROR`'s double space** demoted to `source: 'pending'`. It appeared twice as
  a locked example test on the strength of folklore.
- **`MachineEvent` was undefined** despite being the return type of two `Runtime` methods.
- **"All colour themes meet 4.5:1" was false** for the Commodore and Spectrum palettes
  (~2.5:1 and worse).
- **GW-BASIC cannot stand in for QBasic** — no `SUB`/`FUNCTION`, no `SELECT CASE`, no
  `DO…LOOP`, line numbers mandatory. Promoted to dialect #15 in its own right with a
  genuine ROM oracle; QBasic is #16 with its toggle disabled and a stated reason.

#### Added
- **§3.1a, "Where the profile system stops."** Dialects 0–8 are fully described by
  `DialectProfile`; 9–16 are profile + extension module. Said plainly so Phase 5 does not
  feel like the architecture failed when it in fact succeeded at its actual scope.
- `Runtime.sendKey` as the primitive input path, with `typeLine` as sugar over it. The two
  showpiece entry modes (Sinclair keyword, Atari reject-on-entry) are defined by what
  happens between keystrokes and are not expressible at line granularity.
- `Runtime.reset()`; `RuntimeOptions` moved from §3.8 into the §3.0 contract.
- `DialectProfile` gains `callModel`, `ifForm`, `statementSeparator`, `lineNumbers`,
  `maxLineLength`, `logicalOps`, `relationalTrue` and `editing`.
- **Quirk provenance.** Every `QuirkFlags` entry carries `source: 'rom' | 'manual' |
  'pending'`; a `pending` quirk may not have a passing assertion. For a museum, being
  right is the product.
- **Authentic / Accessible palette split**, with CI running axe against Accessible and an
  audited allowlist for Authentic.
- **Block-tier font dependency** (§3.6). TRS-80 and BBC Mode 7 need U+1FB00 sextants,
  which are absent from default fonts on macOS, iOS and Windows.
- **On-screen keyboards** (§6) as an exhibit rather than a mobile fallback — on Sinclair
  the historical artifact and the touch input solution are the same object.
- Audience (§1) and this project's own licensing (§12).

#### Changed
- **Phasing.** Phase 0 (five annotated listings, no runtime) and a Phase 1a/1b split that
  moves the 8080 core, assembler and PATB bring-up off the critical path. §9 records the
  rejected runtime-first alternative and notes that reversing it requires editing §1 to
  match — the two sections rise and fall together.
- Catalogue contract cut from ten programs per dialect to five required, ten aspirational.
  Seventeen × ten is ~170 debugged period-accurate listings and no phase budgeted for them.
- Dual-runtime comparison synchronises on transcript events, not in real time. The two
  runtimes cannot stay in lockstep and should not try.
- Closed open decisions #2 (approximate Apple hi-res artifacting) and #4 (write our own
  CPU cores); added #7 (font licensing) and #8 (the 8080 fallback).

### [0.4]

Resolved internal contradictions (graphics scope, `/compare` phase, GW-BASIC), added
determinism (§3.8), entry-mode/ROM interaction and BREAK delivery (§3.0), moved Dartmouth
to the 4th edition, corrected licensing notes, added build tooling and e2e/a11y testing.
