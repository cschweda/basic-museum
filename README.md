# BASIC Museum

A hands-on, browser-based teaching and study tool for early BASIC dialects. Pick a
flavour, read an annotated listing, run it on a faithful reimplementation — or flip a
switch and run the same listing on the real ROM.

**Status: Phase 0 shipped.** `/code/number-guess` renders Number Guess in five
annotated BASIC dialects as a static page — no runtime, no interpreter, just source
and citations. The production build is verified locally; the Netlify connection is
the user's to wire, so the deployed URL is still pending. Full design in
[`docs/basic-museum-design.md`](docs/basic-museum-design.md) (Doc 00, v0.5); what
Phase 0 established and left open is recorded in
[`docs/phase-0-findings.md`](docs/phase-0-findings.md).

## The idea

Existing emulators recreate whole machines — ROMs, video chips, tape loading — and treat
the language as incidental. This project puts the language first.

The code is the exhibit. The primary thing a visitor looks at is a program listing,
readable in full, with the dialect's differences visible in the source. A **museum
engine** reimplements each dialect as a few hundred lines of declarative profile on one
shared interpreter, so seventeen dialects fit on a single static site and every listing
can be annotated and diffed. Where a ROM is legally distributable, an **Authentic ROM**
runtime runs the identical listing on an emulated CPU as ground truth.

The thing that exists nowhere else is `/code/[track]`: one program — Number Guess, say —
written seventeen ways, from Dartmouth in 1968 to QBasic in 1991, annotated line by line.
Every difference in those listings is pure dialect.

## The collection

Seventeen dialects, ordered roughly by implementation difficulty:

Dartmouth (4th ed.) · Palo Alto Tiny BASIC · Apple Integer BASIC · TRS-80 Level I ·
Microsoft Altair 4K · Commodore BASIC v2 · Applesoft · Atari BASIC · Sinclair ZX81 /
Spectrum · BBC BASIC · Locomotive BASIC · MINOL · NIBL · Sharp PC-1211 · BASIC09 ·
GW-BASIC · QBasic

Full table with year, CPU, numeric model, ROM availability and what each one teaches:
[design doc section 2](docs/basic-museum-design.md).

## Stack

Nuxt 4 · Nuxt UI v4 · TypeScript · pnpm · static generation → Netlify.
Entirely client-side at runtime. No backend, no database.

Tested with Vitest (unit), Playwright + axe-core (end-to-end and accessibility), and
`vue-tsc` (typecheck) — all real dependencies as of Phase 0, wired into CI
(`.github/workflows/ci.yml`), not aspirations.

Node 22 (see `.nvmrc`). Nuxt 4 requires Node 20.19+ or 22.12+.

## Phases

| Phase | What it is | Status |
|---|---|---|
| **0** | `/code/number-guess`: Rosetta A annotated in five dialects. Static. No runtime at all. | **Shipped.** Netlify deploy pending. |
| **0.5** | Per-dialect history panels — genesis, dates, lineage, further reading — for the same five dialects, BYTE-feature length. | Planned |
| **1a** | `Runtime` contract, museum engine, entry-mode layer, Tiny BASIC, Terminal, CI. | Planned |
| **1b** | The ROM runtime: 8080 core, serial console, build-time assembler, Tiny BASIC ROM. | Planned |
| 2–8 | Profiles, entry modes, graphics tiers, more ROMs, `/compare`, polish. | Planned |

Phase 0 existed to test the project's central assumption cheaply: that a column of
the same program in five dialects is actually interesting to look at. That question
— and a second one it raised, about what the listings alone leave out — is recorded
in [`docs/phase-0-findings.md`](docs/phase-0-findings.md), open rather than answered
here.

## On ROMs

No ROM image is bundled unless its distribution is clearly permitted, and every image
ships with its permission quoted verbatim in `LICENSES.md` alongside it. Where a machine's
ROM cannot be distributed, the Authentic ROM toggle is disabled with a stated reason
rather than quietly hidden. Where a ROM is an *ancestor* of the shipped interpreter rather
than the interpreter itself — Microsoft's MIT-licensed 6502 BASIC standing near, but not
equal to, Commodore v2 — the toggle says so. Honesty over marketing; see design doc
section 3.7.

`.gitignore` refuses ROM images by default so one cannot be committed by accident.

## Licence

Code — the interpreter, dialect profiles, CPU cores, build tooling and site — is
[MIT](LICENSE).

The museum's own content — the sample programs, gutter annotations and cheat sheets — is
CC BY 4.0, so it can be lifted into someone's teaching material without asking. That is
most of the point of writing it.

Bundled ROM images are governed solely by design doc section 3.7 and are neither covered
by nor relicensed under either of the above.
