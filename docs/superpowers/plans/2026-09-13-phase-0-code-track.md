# Phase 0 — `/code/[track]` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a deployed static page showing Rosetta A (Number Guess) annotated in five BASIC dialects, plus the `manifest.json` schema and validator that ~170 later programs will inherit.

**Architecture:** A Nuxt 4 app with static generation. Content lives once in `public/programs/<dialect>/` as `.bas` + `.notes.json` + `manifest.json`. A Nitro server route reads it from disk at build time; `nuxt generate` bakes the response into the prerendered payload so the deployed page performs no runtime fetch. A standalone validator enforces the schema and the annotation-coverage rule in CI.

**Tech Stack:** Nuxt 4 · Nuxt UI v4 (`@nuxt/ui`, Tailwind v4) · TypeScript · pnpm · Vitest · Playwright + axe-core · Netlify

**Spec:** `docs/superpowers/specs/2026-09-13-phase-0-code-track-design.md`

## Global Constraints

Every task's requirements implicitly include this section.

- **Node 22** (`.nvmrc` already pins `22`). Nuxt 4 requires Node 20.19+ or 22.12+.
- **pnpm** is the package manager. Never run `npm install` in this repo.
- **Static generation. The publish directory is `dist` — *not* `.output/public`.** Verified empirically by building both ways. Nitro picks its preset from the environment: a local `pnpm generate` uses `static` and writes `.output/public`, leaving `dist` as a symlink onto it; Netlify CI (`NETLIFY=true`) uses `netlify-static` and writes a real `dist` with no `.output/public` at all. `dist` is therefore the only value that resolves in both, and it is what `netlify.toml` already sets.
- **Content lives exactly once**, in `public/programs/<dialect>/`. Never create a second copy under `content/` or `assets/`.
- **Notes keys are 1-based source line indices, not BASIC line numbers.** QBasic has no line numbers. `basicLine` is `null` where the dialect has none.
- **Every source line of a Rosetta listing carries a note and a class.** This is enforced by the validator; a listing with an unannotated line fails the build.
- **Notes are never hover-only.** They render in a gutter on wide screens and inline on narrow. Hover fails on touch and for keyboard.
- **`shared` lines recede by colour and by the marker glyph, and never by dropping below 4.5:1 contrast.** Doc 00 §7 applies here. Measured in Task 5 and confirmed independently in its review: `font-normal` (400) and `font-medium` (500) render byte-identical in this monospace stack, because Menlo/SF Mono ship no Medium face. Font weight therefore separates only `dialect` from `forced` (which share a colour), and the marker glyph is load-bearing for WCAG 1.4.1 (Use of Colour) on the `shared`/`dialect` boundary — not decoration, and not to be removed as redundant.
- **`class` is one of `shared | dialect | forced`.** No other values.
- **`verified` is one of `manual | emulator | pending`.** `manual` requires a non-empty `sources` array.
- Dialect slugs, fixed: `tiny-palo-alto`, `commodore-v2`, `zx81`, `bbc`, `qbasic`. Render order is that order (timeline order).
- Commit messages must **not** carry any AI co-author or attribution trailer. End with the descriptive content.

---

### Task 1: Nuxt 4 + Nuxt UI scaffold, and the Netlify publish fix

Stands up the app skeleton and corrects `netlify.toml`, which currently names a publish directory Nuxt 4 does not produce.

**Files:**
- Create: `package.json`, `nuxt.config.ts`, `tsconfig.json`, `app/app.vue`, `app/assets/css/main.css`, `app/pages/code/[track].vue`
- Modify: `netlify.toml` (publish directory), `.gitignore` (verify `.output` already ignored — it is)

**Interfaces:**
- Consumes: nothing (first task)
- Produces: a working `pnpm dev` / `pnpm generate`; the route `/code/[track]`; `routeRules` redirect from `/`

- [ ] **Step 1: Initialise the package and install dependencies**

```bash
cd /Volumes/satechi/webdev/basic-museum
pnpm init
pnpm add nuxt vue vue-router
pnpm add @nuxt/ui tailwindcss
pnpm add -D typescript vitest @vitest/coverage-v8 tsx ajv ajv-formats
```

`ajv` is a runtime dependency of the validator script, installed as dev because the validator never ships to the browser.

- [ ] **Step 2: Write `package.json` scripts**

Replace the `scripts` block in `package.json` with:

```json
{
  "scripts": {
    "dev": "nuxt dev",
    "build": "nuxt build",
    "generate": "nuxt generate",
    "preview": "nuxt preview",
    "postinstall": "nuxt prepare",
    "validate": "tsx scripts/validate-manifests.ts",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "packageManager": "pnpm@10.33.4"
}
```

- [ ] **Step 3: Write `nuxt.config.ts`**

```ts
export default defineNuxtConfig({
  compatibilityDate: '2026-09-13',
  devtools: { enabled: true },
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],

  // Static generation with SSR on, so routes prerender and their data is
  // baked into _payload.json. Do not set ssr: false — that would ship an
  // empty shell and lose the content from the HTML.
  ssr: true,

  routeRules: {
    // Phase 0 builds exactly one page. Without this the deployed root 404s.
    // Deleted in the phase that builds the real landing timeline (Doc 00 §6).
    '/': { redirect: '/code/number-guess' }
  },

  nitro: {
    prerender: {
      crawlLinks: false,
      routes: ['/code/number-guess']
    }
  }
})
```

- [ ] **Step 4: Write `app/assets/css/main.css`**

```css
@import "tailwindcss";
@import "@nuxt/ui";
```

- [ ] **Step 5: Write `app/app.vue`**

```vue
<template>
  <UApp>
    <NuxtPage />
  </UApp>
</template>
```

- [ ] **Step 6: Write a placeholder page so the route resolves**

`app/pages/code/[track].vue`:

```vue
<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <main class="p-8">
    <h1 class="text-2xl font-bold">Track: {{ route.params.track }}</h1>
  </main>
</template>
```

- [ ] **Step 7: Verify the dev server renders the route**

Run: `pnpm dev`, then open `http://localhost:3000/code/number-guess`
Expected: the heading reads `Track: number-guess`. Also confirm `http://localhost:3000/` redirects to `/code/number-guess`.
Stop the dev server.

- [ ] **Step 8: Verify the generate output directory in BOTH environments; leave `publish = "dist"` alone**

Nitro picks its preset from the environment, so a local build and a Netlify build do not agree. Check both:

```bash
rm -rf .output dist && pnpm generate
ls -ld dist .output/public        # static preset: .output/public real, dist a symlink to it

rm -rf .output dist && NETLIFY=true pnpm generate
ls -ld dist .output/public        # netlify-static preset: dist real, .output/public absent
cat dist/_redirects               # must contain: /  /code/number-guess  302
```

Expected: `dist` resolves to the built site in both runs; `.output/public` only in the first. `dist/_redirects` carries the root redirect generated from `routeRules`.

**Leave `netlify.toml` exactly as it is.** `publish = "dist"` is already correct, and `NPM_FLAGS = "--version"` stops Netlify running `npm install` over a pnpm project. Replace only the stale comment above `[build]`, which claims the value needs confirming, with a note recording what the two builds above proved.

Neither build emits a root `index.html` — `/` is served by the `_redirects` entry, which exists only under the Netlify preset. That is expected, not a defect.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "Scaffold Nuxt 4 + Nuxt UI app and fix the Netlify publish directory

netlify.toml named dist, which is the Nuxt 2 convention. Nuxt 4 emits
.output/public, and because the value was set explicitly it overrode
Netlify's framework detection -- as committed it would have deployed an
empty directory.

Adds a routeRules redirect from / to /code/number-guess so the deployed
root lands somewhere while Phase 0 builds only one page."
```

---

### Task 2: Manifest schema and validator

The durable half of Phase 0. Written before any content exists, so the content is validated as it is authored.

**Files:**
- Create: `schema/manifest.schema.json`, `schema/notes.schema.json`, `scripts/validate-manifests.ts`, `tests/validate-manifests.test.ts`, `tests/fixtures/` (several)
- Modify: none

**Interfaces:**
- Consumes: nothing
- Produces:
  - `export interface ValidationIssue { file: string; message: string }`
  - `export async function validateAll(programsDir: string): Promise<ValidationIssue[]>` — returns an empty array when everything passes
  - `schema/manifest.schema.json`, consumed by Task 3's content and Task 4's loader

- [ ] **Step 1: Write the manifest JSON Schema**

`schema/manifest.schema.json`:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://basic-museum.dev/schema/manifest.schema.json",
  "title": "Dialect program manifest",
  "type": "object",
  "required": ["dialect", "name", "year", "machine", "axis", "complete", "programs"],
  "additionalProperties": false,
  "properties": {
    "dialect": { "type": "string", "pattern": "^[a-z0-9-]+$" },
    "name": { "type": "string", "minLength": 1 },
    "year": { "type": "integer", "minimum": 1964, "maximum": 1999 },
    "machine": { "type": "string", "minLength": 1 },
    "axis": { "type": "string", "minLength": 1 },
    "complete": { "type": "boolean" },
    "programs": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": ["file", "notes", "title", "kind", "track", "source", "verified", "note"],
        "additionalProperties": false,
        "properties": {
          "file": { "type": "string", "pattern": "\\.bas$" },
          "notes": { "type": "string", "pattern": "\\.notes\\.json$" },
          "title": { "type": "string", "minLength": 1 },
          "kind": {
            "type": "string",
            "enum": ["tour", "rosetta-a", "rosetta-b", "bridge", "graphics", "game", "math", "data", "classic"]
          },
          "track": { "type": "string", "pattern": "^[a-z0-9-]+$" },
          "parity": { "type": "string", "enum": ["strict", "annotated"] },
          "parityNote": { "type": "string" },
          "source": { "type": "string", "enum": ["original", "adapted", "manual"] },
          "verified": { "type": "string", "enum": ["manual", "emulator", "pending"] },
          "sources": { "type": "array", "items": { "type": "string", "minLength": 1 } },
          "note": { "type": "string", "minLength": 1 },
          "graphics": { "type": "string", "enum": ["character", "block", "pixel"] },
          "breaksIn": { "type": "string" },
          "worksIn": { "type": "string" }
        }
      }
    }
  }
}
```

- [ ] **Step 2: Write the notes JSON Schema**

`schema/notes.schema.json`:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://basic-museum.dev/schema/notes.schema.json",
  "title": "Per-program line annotations",
  "type": "object",
  "required": ["program", "lines"],
  "additionalProperties": false,
  "properties": {
    "program": { "type": "string", "pattern": "\\.bas$" },
    "lines": {
      "type": "object",
      "minProperties": 1,
      "propertyNames": { "pattern": "^[1-9][0-9]*$" },
      "additionalProperties": {
        "type": "object",
        "required": ["class", "note"],
        "additionalProperties": false,
        "properties": {
          "basicLine": { "type": ["integer", "null"], "minimum": 0 },
          "class": { "type": "string", "enum": ["shared", "dialect", "forced"] },
          "note": { "type": "string", "minLength": 1 }
        }
      }
    }
  }
}
```

- [ ] **Step 3: Write the failing tests**

`tests/validate-manifests.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { validateAll } from '../scripts/validate-manifests'
import { resolve } from 'node:path'

const fixture = (name: string) => resolve(__dirname, 'fixtures', name)

describe('validateAll', () => {
  it('returns no issues for a valid dialect', async () => {
    const issues = await validateAll(fixture('valid'))
    expect(issues).toEqual([])
  })

  it('rejects a listing with an unannotated line', async () => {
    const issues = await validateAll(fixture('missing-note'))
    expect(issues).toHaveLength(1)
    expect(issues[0].message).toMatch(/line 3 has no note/)
  })

  it('rejects a note key past the end of the source', async () => {
    const issues = await validateAll(fixture('bad-line-index'))
    expect(issues).toHaveLength(1)
    expect(issues[0].message).toMatch(/line 99 does not exist/)
  })

  it('rejects verified: manual with no sources', async () => {
    const issues = await validateAll(fixture('manual-no-sources'))
    expect(issues).toHaveLength(1)
    expect(issues[0].message).toMatch(/verified "manual" requires/)
  })

  it('rejects an invalid class value', async () => {
    const issues = await validateAll(fixture('bad-class'))
    expect(issues.length).toBeGreaterThan(0)
    expect(issues[0].message).toMatch(/class/)
  })

  it('rejects a basicLine that disagrees with the source', async () => {
    const issues = await validateAll(fixture('basicline-mismatch'))
    expect(issues).toHaveLength(1)
    expect(issues[0].message).toMatch(/basicLine 99 but the source line begins 10/)
  })

  it('rejects two rosetta-a entries in one dialect', async () => {
    const issues = await validateAll(fixture('duplicate-rosetta'))
    expect(issues).toHaveLength(1)
    expect(issues[0].message).toMatch(/at most one "rosetta-a"/)
  })

  it('rejects a manifest pointing at a file that does not exist', async () => {
    const issues = await validateAll(fixture('missing-file'))
    expect(issues).toHaveLength(1)
    expect(issues[0].message).toMatch(/does not exist/)
  })

  it('ignores the completeness rule while complete is false', async () => {
    // The valid fixture declares only rosetta-a and complete: false.
    const issues = await validateAll(fixture('valid'))
    expect(issues).toEqual([])
  })

  it('enforces the completeness rule once complete is true', async () => {
    const issues = await validateAll(fixture('incomplete-but-claimed'))
    const messages = issues.map(i => i.message).join('\n')
    expect(messages).toMatch(/declares complete: true/)
    expect(messages).toMatch(/rosetta-b/)
    expect(messages).toMatch(/bridge/)
    expect(messages).toMatch(/graphics/)
  })
})
```

- [ ] **Step 4: Build the `valid` fixture**

```bash
mkdir -p tests/fixtures/valid/demo-dialect
```

`tests/fixtures/valid/demo-dialect/rosetta-a.bas` (exactly three lines, no trailing blank):

```basic
10 LET A=1
20 PRINT A
30 END
```

`tests/fixtures/valid/demo-dialect/rosetta-a.notes.json`:

```json
{
  "program": "rosetta-a.bas",
  "lines": {
    "1": { "basicLine": 10, "class": "shared", "note": "Assigns the value." },
    "2": { "basicLine": 20, "class": "shared", "note": "Prints it." },
    "3": { "basicLine": 30, "class": "dialect", "note": "END is required here." }
  }
}
```

`tests/fixtures/valid/demo-dialect/manifest.json`:

```json
{
  "dialect": "demo-dialect",
  "name": "Demo Dialect",
  "year": 1976,
  "machine": "8080",
  "axis": "A fixture, not a dialect.",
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
      "sources": ["A fixture source."],
      "note": "Fixture program."
    }
  ]
}
```

- [ ] **Step 5: Build the seven failing fixtures**

Each is a copy of `valid` with exactly one thing broken. Copy first, then break:

```bash
cd tests/fixtures
for f in missing-note bad-line-index manual-no-sources bad-class basicline-mismatch duplicate-rosetta missing-file incomplete-but-claimed; do
  cp -R valid "$f"
done
cd ../..
```

Then apply exactly one break to each:

- `missing-note/demo-dialect/rosetta-a.notes.json` — delete the `"3"` entry.
- `bad-line-index/demo-dialect/rosetta-a.notes.json` — rename key `"3"` to `"99"`.
- `manual-no-sources/demo-dialect/manifest.json` — delete the `"sources"` property.
- `bad-class/demo-dialect/rosetta-a.notes.json` — change `"class": "shared"` on key `"1"` to `"class": "structural"`.
- `basicline-mismatch/demo-dialect/rosetta-a.notes.json` — change key `"1"`'s `basicLine` from `10` to `99`.
- `duplicate-rosetta/demo-dialect/manifest.json` — duplicate the single program object inside `programs` so the array holds two identical `rosetta-a` entries.
- `missing-file/demo-dialect/` — `rm rosetta-a.bas`.
- `incomplete-but-claimed/demo-dialect/manifest.json` — change `"complete": false` to `"complete": true`, leaving the single `rosetta-a` program in place. The dialect now claims to be finished while carrying none of the other required kinds.

- [ ] **Step 6: Run the tests to verify they fail**

Run: `pnpm test`
Expected: FAIL — `Cannot find module '../scripts/validate-manifests'`.

- [ ] **Step 7: Write the validator**

`scripts/validate-manifests.ts`:

```ts
import { readFile, readdir, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import Ajv2020 from 'ajv/dist/2020'

export interface ValidationIssue {
  file: string
  message: string
}

interface NoteEntry {
  basicLine?: number | null
  class: 'shared' | 'dialect' | 'forced'
  note: string
}

const ajv = new Ajv2020({ allErrors: true, strict: false })

async function loadJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, 'utf8'))
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

/** Source lines, with blank lines and trailing whitespace removed from the count. */
function sourceLines(src: string): string[] {
  return src.replace(/\r\n/g, '\n').split('\n').filter(l => l.trim().length > 0)
}

/** Leading BASIC line number, or null when the dialect has none (QBasic). */
function leadingLineNumber(line: string): number | null {
  const m = line.trim().match(/^(\d+)\b/)
  return m ? Number(m[1]) : null
}

export async function validateAll(programsDir: string): Promise<ValidationIssue[]> {
  const issues: ValidationIssue[] = []

  const manifestSchema = await loadJson(resolve('schema/manifest.schema.json'))
  const notesSchema = await loadJson(resolve('schema/notes.schema.json'))
  const validateManifest = ajv.compile(manifestSchema as object)
  const validateNotes = ajv.compile(notesSchema as object)

  const dialects = (await readdir(programsDir, { withFileTypes: true }))
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort()

  for (const dialect of dialects) {
    const dir = join(programsDir, dialect)
    const manifestPath = join(dir, 'manifest.json')

    if (!(await exists(manifestPath))) {
      issues.push({ file: manifestPath, message: 'manifest.json does not exist' })
      continue
    }

    let manifest: any
    try {
      manifest = await loadJson(manifestPath)
    } catch (e) {
      issues.push({ file: manifestPath, message: `is not valid JSON: ${(e as Error).message}` })
      continue
    }

    if (!validateManifest(manifest)) {
      for (const err of validateManifest.errors ?? []) {
        issues.push({ file: manifestPath, message: `${err.instancePath || '/'} ${err.message}` })
      }
      continue
    }

    const rosettaA = manifest.programs.filter((p: any) => p.kind === 'rosetta-a')
    if (rosettaA.length > 1) {
      issues.push({ file: manifestPath, message: 'a dialect may declare at most one "rosetta-a" program' })
    }

    // Doc 00 §5.3's completeness rule. It cannot pass while only Rosetta A
    // exists, so rather than weaken or comment it out, it activates per
    // dialect once the manifest claims to be finished.
    if (manifest.complete === true) {
      const kinds = manifest.programs.map((p: any) => p.kind)
      const exactlyOne = ['rosetta-a', 'rosetta-b', 'bridge']
      for (const kind of exactlyOne) {
        const n = kinds.filter((k: string) => k === kind).length
        if (n !== 1) {
          issues.push({
            file: manifestPath,
            message: `declares complete: true but has ${n} "${kind}" programs (expected exactly 1)`
          })
        }
      }
      if (!kinds.includes('graphics')) {
        issues.push({
          file: manifestPath,
          message: 'declares complete: true but has no "graphics" program (expected at least 1)'
        })
      }
    }

    for (const program of manifest.programs) {
      if (program.verified === 'manual' && !(program.sources?.length > 0)) {
        issues.push({
          file: manifestPath,
          message: `${program.file}: verified "manual" requires a non-empty sources array`
        })
      }

      const basPath = join(dir, program.file)
      const notesPath = join(dir, program.notes)

      if (!(await exists(basPath))) {
        issues.push({ file: manifestPath, message: `${program.file} does not exist` })
        continue
      }
      if (!(await exists(notesPath))) {
        issues.push({ file: manifestPath, message: `${program.notes} does not exist` })
        continue
      }

      const lines = sourceLines(await readFile(basPath, 'utf8'))
      const notes = (await loadJson(notesPath)) as { program: string; lines: Record<string, NoteEntry> }

      if (!validateNotes(notes)) {
        for (const err of validateNotes.errors ?? []) {
          issues.push({ file: notesPath, message: `${err.instancePath || '/'} ${err.message}` })
        }
        continue
      }

      if (notes.program !== program.file) {
        issues.push({ file: notesPath, message: `declares program "${notes.program}" but sits beside "${program.file}"` })
      }

      // Every note key must point at a real source line.
      for (const key of Object.keys(notes.lines)) {
        const idx = Number(key)
        if (idx > lines.length) {
          issues.push({ file: notesPath, message: `line ${idx} does not exist (source has ${lines.length} lines)` })
          continue
        }
        const declared = notes.lines[key].basicLine
        const actual = leadingLineNumber(lines[idx - 1])
        if (declared != null && declared !== actual) {
          issues.push({
            file: notesPath,
            message: `line ${idx} declares basicLine ${declared} but the source line begins ${actual ?? 'no number'}`
          })
        }
      }

      // Rosetta listings must be annotated in full.
      if (program.kind === 'rosetta-a' || program.kind === 'rosetta-b') {
        for (let i = 1; i <= lines.length; i++) {
          if (!notes.lines[String(i)]) {
            issues.push({ file: notesPath, message: `line ${i} has no note (Rosetta listings must be annotated in full)` })
          }
        }
      }
    }
  }

  return issues
}

// CLI entry point
const invokedDirectly = process.argv[1]?.endsWith('validate-manifests.ts')
if (invokedDirectly) {
  const dir = process.argv[2] ?? 'public/programs'
  const issues = await validateAll(dir)
  if (issues.length === 0) {
    console.log(`✓ all manifests valid in ${dir}`)
    process.exit(0)
  }
  for (const issue of issues) console.error(`✗ ${issue.file}: ${issue.message}`)
  console.error(`\n${issues.length} issue(s)`)
  process.exit(1)
}
```

- [ ] **Step 8: Run the tests to verify they pass**

Run: `pnpm test`
Expected: PASS, 10 tests.

If `missing-note` reports more than one issue, check that the `valid` fixture's `.bas` has no trailing blank line — `sourceLines` filters blanks, so a trailing newline is harmless, but a trailing *space-only* line is not.

- [ ] **Step 9: Commit**

```bash
git add schema scripts tests
git commit -m "Add manifest and notes schemas with a validator

Written before any content exists so the five Phase 0 listings are
validated as they are authored rather than after.

The rule that matters is annotation coverage: every source line of a
Rosetta listing must carry a note, so the descriptive-source promise is a
build failure rather than an aspiration. Seven fixtures exercise the
failure paths -- a missing note, a note key past the end of the source, a
basicLine disagreeing with the source, an invalid class, verified manual
with no sources, a duplicate rosetta-a, and a manifest pointing at a file
that is not there. A validator with only passing tests is decoration."
```

---

### Task 3: The five listings and their annotations

The content. The annotations are the deliverable; the BASIC is the vehicle.

**Files:**
- Create, under `public/programs/<dialect>/` for each of the five slugs: `manifest.json`, `rosetta-a.bas`, `rosetta-a.notes.json`

**Interfaces:**
- Consumes: `schema/manifest.schema.json`, `schema/notes.schema.json`, and `pnpm validate` from Task 2
- Produces: five validated dialect directories under `public/programs/`, consumed by Task 4's loader

**Reference behaviour.** Per Doc 00 §5.3, Rosetta A's target is *injected, not generated* — there is no `RND` in any of these listings, so all five are deterministic and directly comparable. Every listing implements exactly this:

```
GUESS 1 TO 100
? 50
TOO HIGH
? 25
TOO LOW
? 42
CORRECT IN 3 GUESSES
```

Prompt punctuation and capitalisation vary by dialect and that variation is itself annotated.

- [ ] **Step 1: Verify the load-bearing syntax against primary sources**

Before writing anything, confirm these five points. The spec flags Tiny BASIC as the one that must not be written from recall.

1. **Palo Alto Tiny BASIC** — the exact `IF` form. Determine whether `THEN` is required, optional, or absent, and whether the consequent may be a bare line number or must be a full `GOTO`. Also confirm `STOP` exists and whether `PRINT` separates items with `,`.
2. **ZX81** — confirm `LET` is mandatory on every assignment, and that `IF <cond> THEN GOTO <line>` is valid (ZX81 has no `ELSE`).
3. **BBC BASIC** — confirm `REPEAT`/`UNTIL`, the `%` integer suffix, and the `INPUT "prompt", var%` form.
4. **Commodore v2** — confirm `:` as a statement separator after `THEN`, and that `LET` is optional.
5. **QBasic** — confirm `CONST`, `DO ... LOOP UNTIL`, and `SELECT CASE ... CASE IS <`.

Use WebFetch against primary manuals. Record each citation — it goes verbatim into that dialect's `sources` array.

**If a source contradicts the listing below, the source wins.** Correct the listing and its notes, and say so in the commit message. Anything you could not confirm ships as `"verified": "pending"` with no `sources`, and the page will say so.

- [ ] **Step 2: Write Palo Alto Tiny BASIC**

`public/programs/tiny-palo-alto/rosetta-a.bas`:

```basic
10 LET A=42
20 LET C=0
30 PRINT "GUESS 1 TO 100"
40 INPUT G
50 LET C=C+1
60 IF G<A THEN GOTO 100
70 IF G>A THEN GOTO 120
80 PRINT "CORRECT IN ",C
90 STOP
100 PRINT "TOO LOW"
110 GOTO 40
120 PRINT "TOO HIGH"
130 GOTO 40
```

`public/programs/tiny-palo-alto/rosetta-a.notes.json`:

```json
{
  "program": "rosetta-a.bas",
  "lines": {
    "1":  { "basicLine": 10,  "class": "forced",  "note": "LET is mandatory — Tiny has no bare assignment. The target is set here rather than drawn with RND, so every dialect's transcript matches." },
    "2":  { "basicLine": 20,  "class": "shared",  "note": "The guess counter. Tiny has 26 variables, A to Z, and no more." },
    "3":  { "basicLine": 30,  "class": "shared",  "note": "A string literal in PRINT is fine; a string *variable* is not. Tiny has no strings." },
    "4":  { "basicLine": 40,  "class": "forced",  "note": "INPUT takes no prompt string here, so the prompt had to be printed on its own line above." },
    "5":  { "basicLine": 50,  "class": "shared",  "note": "int16 arithmetic. Past 32767 this would wrap silently rather than error." },
    "6":  { "basicLine": 60,  "class": "forced",  "note": "No ELSE and no block IF, so each comparison is its own line and each branch is a jump. BBC writes this whole shape as one REPEAT loop." },
    "7":  { "basicLine": 70,  "class": "forced",  "note": "The second half of a two-way test that later dialects express once." },
    "8":  { "basicLine": 80,  "class": "dialect", "note": "PRINT separates items with a comma, which also sets the print zone." },
    "9":  { "basicLine": 90,  "class": "forced",  "note": "Execution has to be stopped explicitly, or it would fall through into the TOO LOW handler below." },
    "10": { "basicLine": 100, "class": "forced",  "note": "The branch targets live after the end of the program because there is nowhere else to put them." },
    "11": { "basicLine": 110, "class": "forced",  "note": "GOTO closes the loop by hand. Tiny has no FOR, no WHILE, and no REPEAT." },
    "12": { "basicLine": 120, "class": "forced",  "note": "The mirror of line 100." },
    "13": { "basicLine": 130, "class": "forced",  "note": "Four jumps in this listing do the work one UNTIL does in BBC BASIC." }
  }
}
```

`public/programs/tiny-palo-alto/manifest.json`:

```json
{
  "dialect": "tiny-palo-alto",
  "name": "Palo Alto Tiny BASIC",
  "year": 1976,
  "machine": "Intel 8080",
  "axis": "Minimalism; 26 variables; int16 that wraps rather than errors.",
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
      "verified": "pending",
      "note": "Control flow built entirely from GOTO, because there is nothing else."
    }
  ]
}
```

Set `"verified": "manual"` and add `sources` if Step 1 confirmed the syntax.

- [ ] **Step 3: Write Commodore BASIC v2**

`public/programs/commodore-v2/rosetta-a.bas`:

```basic
10 A = 42
20 C = 0
30 PRINT "GUESS 1 TO 100"
40 INPUT G
50 C = C + 1
60 IF G < A THEN PRINT "TOO LOW": GOTO 40
70 IF G > A THEN PRINT "TOO HIGH": GOTO 40
80 PRINT "CORRECT IN"; C; "GUESSES"
90 END
```

`public/programs/commodore-v2/rosetta-a.notes.json`:

```json
{
  "program": "rosetta-a.bas",
  "lines": {
    "1": { "basicLine": 10, "class": "dialect", "note": "LET is optional here and almost nobody typed it. Tiny and Sinclair both require it." },
    "2": { "basicLine": 20, "class": "shared",  "note": "Variables are float40 by default — this integer is stored as a five-byte float." },
    "3": { "basicLine": 30, "class": "shared",  "note": "Same prompt, same reason: INPUT's own prompt is limited." },
    "4": { "basicLine": 40, "class": "shared",  "note": "INPUT prints its own '?' before reading, which is where the ? in the transcript comes from." },
    "5": { "basicLine": 50, "class": "shared",  "note": "Float arithmetic on a value that is conceptually an integer — the numeric model differs from Tiny even though the line looks identical." },
    "6": { "basicLine": 60, "class": "dialect", "note": "The colon is a statement separator, so a whole branch fits on one line. Tiny has no colon and needs four lines for this." },
    "7": { "basicLine": 70, "class": "dialect", "note": "Still no ELSE — two separate IFs — but each one now carries its own consequence." },
    "8": { "basicLine": 80, "class": "dialect", "note": "Semicolons join items without zone padding; Tiny's comma would have spaced them out." },
    "9": { "basicLine": 90, "class": "shared",  "note": "END rather than STOP. STOP exists too, and prints BREAK IN 90." }
  }
}
```

`public/programs/commodore-v2/manifest.json`:

```json
{
  "dialect": "commodore-v2",
  "name": "Commodore BASIC v2",
  "year": 1979,
  "machine": "MOS 6502",
  "axis": "The one everyone remembers; Microsoft float40 under a friendly surface.",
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
      "verified": "pending",
      "note": "The colon separator collapses Tiny's four branch lines into two."
    }
  ]
}
```

- [ ] **Step 4: Write Sinclair ZX81**

`public/programs/zx81/rosetta-a.bas`:

```basic
10 LET A=42
20 LET C=0
30 PRINT "GUESS 1 TO 100"
40 INPUT G
50 LET C=C+1
60 IF G<A THEN GOTO 100
70 IF G>A THEN GOTO 120
80 PRINT "CORRECT IN ";C;" GUESSES"
90 STOP
100 PRINT "TOO LOW"
110 GOTO 40
120 PRINT "TOO HIGH"
130 GOTO 40
```

`public/programs/zx81/rosetta-a.notes.json`:

```json
{
  "program": "rosetta-a.bas",
  "lines": {
    "1":  { "basicLine": 10,  "class": "forced",  "note": "LET is mandatory. More to the point, you did not type L-E-T: in K mode the single key L emitted the whole keyword." },
    "2":  { "basicLine": 20,  "class": "shared",  "note": "Typed as one keystroke for LET, then the rest character by character as the cursor drops to L mode." },
    "3":  { "basicLine": 30,  "class": "shared",  "note": "The P key emitted PRINT. Because keywords arrive whole, a misspelled keyword is not something you can type." },
    "4":  { "basicLine": 40,  "class": "shared",  "note": "INPUT on the ZX81 takes over the bottom of the screen rather than printing a ? inline." },
    "5":  { "basicLine": 50,  "class": "shared",  "note": "Floating point, on a machine with 1K of RAM in its base configuration." },
    "6":  { "basicLine": 60,  "class": "forced",  "note": "THEN must be followed by a statement, so THEN GOTO is two keywords and two keystrokes. There is no ELSE." },
    "7":  { "basicLine": 70,  "class": "forced",  "note": "Same shape as Tiny's line 70 for the same reason, five years later." },
    "8":  { "basicLine": 80,  "class": "dialect", "note": "Semicolon joins without padding, as on the Commodore." },
    "9":  { "basicLine": 90,  "class": "forced",  "note": "Without STOP, execution falls into the TOO LOW handler." },
    "10": { "basicLine": 100, "class": "forced",  "note": "Branch targets after the end of the program, exactly as in Tiny BASIC." },
    "11": { "basicLine": 110, "class": "forced",  "note": "Still GOTO. The ZX81 has FOR/NEXT but no loop construct that fits this shape." },
    "12": { "basicLine": 120, "class": "forced",  "note": "The mirror of line 100." },
    "13": { "basicLine": 130, "class": "forced",  "note": "Structurally this listing is Tiny BASIC's. What changed is how you typed it, not what you typed." }
  }
}
```

`public/programs/zx81/manifest.json`:

```json
{
  "dialect": "zx81",
  "name": "Sinclair ZX81",
  "year": 1981,
  "machine": "Zilog Z80",
  "axis": "Single-keypress keywords; a syntax error you cannot type.",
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
      "verified": "pending",
      "note": "Nearly identical to Tiny BASIC on the page, and nothing like it to type."
    }
  ]
}
```

- [ ] **Step 5: Write BBC BASIC**

`public/programs/bbc/rosetta-a.bas`:

```basic
10 target% = 42
20 count% = 0
30 REPEAT
40   INPUT "Guess 1 to 100 ", guess%
50   count% = count% + 1
60   IF guess% < target% THEN PRINT "Too low"
70   IF guess% > target% THEN PRINT "Too high"
80 UNTIL guess% = target%
90 PRINT "Correct in "; count%; " guesses"
```

`public/programs/bbc/rosetta-a.notes.json`:

```json
{
  "program": "rosetta-a.bas",
  "lines": {
    "1": { "basicLine": 10, "class": "dialect", "note": "Variable names can be words, and the % suffix declares a 32-bit integer rather than a float. Tiny had A; this has target%." },
    "2": { "basicLine": 20, "class": "dialect", "note": "Integer arithmetic by declaration, not by accident of the numeric model." },
    "3": { "basicLine": 30, "class": "dialect", "note": "REPEAT opens a real loop. This single keyword is what Tiny spent four GOTOs on." },
    "4": { "basicLine": 40, "class": "dialect", "note": "INPUT carries its own prompt string, so no separate PRINT line is needed above." },
    "5": { "basicLine": 50, "class": "shared",  "note": "The counter, unchanged in fifteen years." },
    "6": { "basicLine": 60, "class": "dialect", "note": "Indented inside the loop body. The IF has no branch target because there is nowhere to jump to." },
    "7": { "basicLine": 70, "class": "dialect", "note": "Still two IFs — BBC BASIC has ELSE, but two independent tests read better than a nested one." },
    "8": { "basicLine": 80, "class": "dialect", "note": "UNTIL states the exit condition where the reader can see it. In Tiny the exit condition was implicit in which line a jump landed on." },
    "9": { "basicLine": 90, "class": "shared",  "note": "The program ends by running out of lines; no STOP is needed, because nothing follows to fall into." }
  }
}
```

`public/programs/bbc/manifest.json`:

```json
{
  "dialect": "bbc",
  "name": "BBC BASIC",
  "year": 1981,
  "machine": "MOS 6502",
  "axis": "Structured: named procedures, REPEAT/UNTIL, declared integers.",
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
      "verified": "pending",
      "note": "The first listing where the loop is a loop rather than a pattern of jumps."
    }
  ]
}
```

- [ ] **Step 6: Write QBasic**

`public/programs/qbasic/rosetta-a.bas`:

```basic
CONST TARGET = 42
DIM guess AS INTEGER
DIM count AS INTEGER
count = 0
DO
    INPUT "Guess 1 to 100: ", guess
    count = count + 1
    SELECT CASE guess
        CASE IS < TARGET
            PRINT "Too low"
        CASE IS > TARGET
            PRINT "Too high"
    END SELECT
LOOP UNTIL guess = TARGET
PRINT "Correct in"; count; "guesses"
```

`public/programs/qbasic/rosetta-a.notes.json`:

```json
{
  "program": "rosetta-a.bas",
  "lines": {
    "1":  { "basicLine": null, "class": "dialect", "note": "No line numbers at all. QBasic allows them as optional labels, and essentially nobody used them." },
    "2":  { "basicLine": null, "class": "dialect", "note": "CONST names the target. Every earlier dialect stored it in a variable that nothing stopped you reassigning." },
    "3":  { "basicLine": null, "class": "dialect", "note": "Types are declared rather than encoded in a suffix. BBC said count%; this says AS INTEGER." },
    "4":  { "basicLine": null, "class": "shared",  "note": "The counter, still." },
    "5":  { "basicLine": null, "class": "dialect", "note": "DO opens the loop and LOOP UNTIL closes it, so the body is bracketed on both sides." },
    "6":  { "basicLine": null, "class": "shared",  "note": "INPUT with a prompt, as on the BBC." },
    "7":  { "basicLine": null, "class": "shared",  "note": "Unchanged since 1976." },
    "8":  { "basicLine": null, "class": "dialect", "note": "SELECT CASE replaces the pair of IFs with one statement that says 'these are the cases'." },
    "9":  { "basicLine": null, "class": "dialect", "note": "CASE IS < compares against the selector without naming it again." },
    "10": { "basicLine": null, "class": "shared",  "note": "The message, unchanged." },
    "11": { "basicLine": null, "class": "dialect", "note": "The second case. Tiny needed a jump, a label, a print and a jump back to say this." },
    "12": { "basicLine": null, "class": "shared",  "note": "The message, unchanged." },
    "13": { "basicLine": null, "class": "dialect", "note": "END SELECT closes the block. Blocks that close are the whole difference between this listing and the 1976 one." },
    "14": { "basicLine": null, "class": "dialect", "note": "The exit condition, stated once, at the bottom." },
    "15": { "basicLine": null, "class": "shared",  "note": "Fifteen years and the last line is the same sentence." }
  }
}
```

`public/programs/qbasic/manifest.json`:

```json
{
  "dialect": "qbasic",
  "name": "QBasic",
  "year": 1991,
  "machine": "Intel x86",
  "axis": "No line numbers; blocks that open and close; declared types.",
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
      "verified": "pending",
      "note": "The end of the line-numbered era, running the same program as 1976."
    }
  ]
}
```

- [ ] **Step 7: Validate the content**

Run: `pnpm validate`
Expected: `✓ all manifests valid in public/programs`

If a note count disagrees with the source, the validator names the exact line. Fix the notes, not the validator.

- [ ] **Step 8: Commit**

```bash
git add public/programs
git commit -m "Add Rosetta A in five dialects with full line annotations

Number Guess in Palo Alto Tiny BASIC, Commodore v2, ZX81, BBC BASIC and
QBasic. The target is injected rather than drawn with RND, per section 5.3
of the master design, so all five produce an identical transcript and every
difference in the listings is pure dialect.

Every source line carries a note and a class. The classes are what make the
column readable: shared lines recede, forced lines are where a dialect had
no choice. Tiny BASIC spends four jumps on a loop that BBC BASIC states in
one UNTIL, and the ZX81 listing is structurally Tiny's while being nothing
like it to type.

Listings that could not be confirmed against a primary source ship as
verified: pending and say so on the page."
```

---

### Task 4: Build-time track loading

Reads content from disk and assembles a track payload. `nuxt generate` bakes the response into the prerendered page, so the deployed site performs no runtime fetch.

**Files:**
- Create: `shared/types/track.ts`, `server/utils/track.ts`, `server/api/track/[track].get.ts`, `tests/track-loader.test.ts`
- Modify: none

**Interfaces:**
- Consumes: `public/programs/<dialect>/` content from Task 3
- Produces:
  - `shared/types/track.ts` exporting `TrackLine`, `TrackListing`, `TrackPayload`
  - `server/utils/track.ts` exporting `export async function loadTrack(track: string, programsDir?: string): Promise<TrackPayload>`
  - `GET /api/track/:track` returning `TrackPayload`, consumed by Task 5's page

- [ ] **Step 1: Write the shared types**

`shared/types/track.ts`:

```ts
export type LineClass = 'shared' | 'dialect' | 'forced'
export type VerifiedStatus = 'manual' | 'emulator' | 'pending'

export interface TrackLine {
  /** 1-based index into the source file. */
  index: number
  /** The dialect's own line number, or null where it has none (QBasic). */
  basicLine: number | null
  text: string
  class: LineClass
  note: string
}

export interface TrackListing {
  dialect: string
  name: string
  year: number
  machine: string
  axis: string
  title: string
  note: string
  verified: VerifiedStatus
  sources: string[]
  lines: TrackLine[]
}

export interface TrackPayload {
  track: string
  listings: TrackListing[]
}
```

- [ ] **Step 2: Write the failing test**

`tests/track-loader.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { loadTrack } from '../server/utils/track'

describe('loadTrack', () => {
  it('returns the five dialects in timeline order', async () => {
    const payload = await loadTrack('number-guess', 'public/programs')
    expect(payload.listings.map(l => l.dialect)).toEqual([
      'tiny-palo-alto', 'commodore-v2', 'zx81', 'bbc', 'qbasic'
    ])
  })

  it('pairs every source line with its note and class', async () => {
    const payload = await loadTrack('number-guess', 'public/programs')
    for (const listing of payload.listings) {
      expect(listing.lines.length).toBeGreaterThan(0)
      for (const line of listing.lines) {
        expect(line.note.length).toBeGreaterThan(0)
        expect(['shared', 'dialect', 'forced']).toContain(line.class)
      }
    }
  })

  it('reports null basicLine for QBasic and a number for Tiny BASIC', async () => {
    const payload = await loadTrack('number-guess', 'public/programs')
    const qbasic = payload.listings.find(l => l.dialect === 'qbasic')!
    const tiny = payload.listings.find(l => l.dialect === 'tiny-palo-alto')!
    expect(qbasic.lines[0].basicLine).toBeNull()
    expect(tiny.lines[0].basicLine).toBe(10)
  })

  it('throws for an unknown track', async () => {
    await expect(loadTrack('no-such-track', 'public/programs')).rejects.toThrow(/no listings/)
  })
})
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm test tests/track-loader.test.ts`
Expected: FAIL — `Cannot find module '../server/utils/track'`.

- [ ] **Step 4: Write the loader**

`server/utils/track.ts`:

```ts
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { TrackLine, TrackListing, TrackPayload } from '../../shared/types/track'

/** Timeline order. Dialects not listed here are appended by year, then slug. */
const ORDER = ['tiny-palo-alto', 'commodore-v2', 'zx81', 'bbc', 'qbasic']

function sourceLines(src: string): string[] {
  return src.replace(/\r\n/g, '\n').split('\n').filter(l => l.trim().length > 0)
}

function leadingLineNumber(line: string): number | null {
  const m = line.trim().match(/^(\d+)\b/)
  return m ? Number(m[1]) : null
}

export async function loadTrack(track: string, programsDir = 'public/programs'): Promise<TrackPayload> {
  const dialects = (await readdir(programsDir, { withFileTypes: true }))
    .filter(d => d.isDirectory())
    .map(d => d.name)

  const listings: TrackListing[] = []

  for (const dialect of dialects) {
    const dir = join(programsDir, dialect)
    const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'))
    const program = manifest.programs.find((p: any) => p.track === track)
    if (!program) continue

    const raw = await readFile(join(dir, program.file), 'utf8')
    const notes = JSON.parse(await readFile(join(dir, program.notes), 'utf8'))
    const text = sourceLines(raw)

    const lines: TrackLine[] = text.map((t, i) => {
      const entry = notes.lines[String(i + 1)]
      return {
        index: i + 1,
        basicLine: entry?.basicLine ?? leadingLineNumber(t),
        text: t,
        class: entry.class,
        note: entry.note
      }
    })

    listings.push({
      dialect: manifest.dialect,
      name: manifest.name,
      year: manifest.year,
      machine: manifest.machine,
      axis: manifest.axis,
      title: program.title,
      note: program.note,
      verified: program.verified,
      sources: program.sources ?? [],
      lines
    })
  }

  if (listings.length === 0) {
    throw new Error(`no listings found for track "${track}"`)
  }

  listings.sort((a, b) => {
    const ai = ORDER.indexOf(a.dialect)
    const bi = ORDER.indexOf(b.dialect)
    if (ai !== -1 && bi !== -1) return ai - bi
    if (ai !== -1) return -1
    if (bi !== -1) return 1
    return a.year - b.year || a.dialect.localeCompare(b.dialect)
  })

  return { track, listings }
}
```

Note the `basicLine` fallback: a notes entry may omit `basicLine`, in which case the loader derives it from the source. QBasic's entries state `null` explicitly, and `?? leadingLineNumber(t)` would override a literal `null` — so QBasic's notes **must** carry `"basicLine": null` and the source must have no leading digits, which it does not. The Task 4 test asserts exactly this.

- [ ] **Step 5: Write the API route**

`server/api/track/[track].get.ts`:

```ts
import { loadTrack } from '../../utils/track'

export default defineEventHandler(async (event) => {
  const track = getRouterParam(event, 'track')!
  try {
    return await loadTrack(track)
  } catch {
    throw createError({ statusCode: 404, statusMessage: `Unknown track: ${track}` })
  }
})
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `pnpm test`
Expected: PASS, all tests across both files.

- [ ] **Step 7: Commit**

```bash
git add shared server tests
git commit -m "Load track content from disk at build time

A Nitro route reads public/programs from disk and pairs every source line
with its note and class. nuxt generate bakes the response into the
prerendered payload, so the deployed page performs no runtime fetch while
the same .bas files stay directly fetchable for the Phase 1a runtime.

Listings are returned in timeline order. basicLine is null for QBasic,
which has no line numbers, and derived from the source elsewhere."
```

---

### Task 5: The page

Renders the five listings with classification-driven weight and gutter notes.

**Files:**
- Create: `app/components/ListingPanel.vue`, `app/components/ListingLine.vue`
- Modify: `app/pages/code/[track].vue` (replace the Task 1 placeholder)

**Interfaces:**
- Consumes: `GET /api/track/:track` and the types from Task 4
- Produces: `ListingPanel` (props: `listing: TrackListing`, `forcedOnly: boolean`) and `ListingLine` (props: `line: TrackLine`), consumed by Task 6

**Import paths.** Nuxt 4 treats `shared/` as a first-class directory. `~~/shared/types/track` resolves from the project root in app code; server code uses a relative path as written in Task 4. If the alias fails to resolve, substitute a relative path rather than moving the file — the location is fixed by Task 4's interface.

- [ ] **Step 1: Write `ListingLine.vue`**

```vue
<script setup lang="ts">
import type { TrackLine } from '~~/shared/types/track'

const props = defineProps<{ line: TrackLine }>()

// Measured, not assumed: font-normal (400) and font-medium (500) render
// byte-identical in this mono stack (no Medium face in Menlo/SF Mono), so
// shared recedes from dialect by colour and by the marker glyph, not by
// weight -- which makes the marker load-bearing for WCAG 1.4.1, not
// decorative. Weight carries only dialect vs forced. All three stay
// above 4.5:1 in both themes.
const weight = computed(() => ({
  shared: 'font-normal text-neutral-600 dark:text-neutral-400',
  dialect: 'font-medium text-neutral-900 dark:text-neutral-100',
  forced: 'font-semibold text-neutral-900 dark:text-neutral-100'
}[props.line.class]))

const marker = computed(() => ({ shared: '·', dialect: '▪', forced: '█' }[props.line.class]))
</script>

<template>
  <div class="grid gap-x-6 border-t border-neutral-200 py-1.5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] dark:border-neutral-800">
    <div class="flex gap-3 font-mono text-sm">
      <span
        class="select-none text-neutral-400 dark:text-neutral-500"
        :title="`${line.class} line`"
      >{{ marker }}</span>
      <code :class="weight" class="whitespace-pre">{{ line.text }}</code>
    </div>
    <p class="mt-1 text-sm text-neutral-700 md:mt-0 dark:text-neutral-300">
      <span class="sr-only">{{ line.class }} line. </span>{{ line.note }}
    </p>
  </div>
</template>
```

The note is a sibling element, always in the DOM and always visible. Never put it behind `:hover` or a `<details>`.

- [ ] **Step 2: Write `ListingPanel.vue`**

```vue
<script setup lang="ts">
import type { TrackListing } from '~~/shared/types/track'

const props = defineProps<{ listing: TrackListing; forcedOnly: boolean }>()

const visible = computed(() =>
  props.forcedOnly ? props.listing.lines.filter(l => l.class === 'forced') : props.listing.lines
)

const verifiedLabel = computed(() => ({
  manual: 'Verified against a primary source',
  emulator: 'Verified by running it',
  pending: 'Unverified — no interpreter yet to confirm it'
}[props.listing.verified]))
</script>

<template>
  <section class="mb-16" :aria-labelledby="`dialect-${listing.dialect}`">
    <header class="mb-4">
      <h2 :id="`dialect-${listing.dialect}`" class="text-xl font-bold">
        {{ listing.name }}
        <span class="font-normal text-neutral-600 dark:text-neutral-400">
          · {{ listing.year }} · {{ listing.machine }}
        </span>
      </h2>
      <p class="mt-1 text-neutral-700 dark:text-neutral-300">{{ listing.axis }}</p>
      <p class="mt-1 text-sm italic text-neutral-600 dark:text-neutral-400">{{ listing.note }}</p>
      <p class="mt-2 text-sm" :class="listing.verified === 'pending' ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'">
        {{ verifiedLabel }}<template v-if="listing.sources.length">: {{ listing.sources.join('; ') }}</template>
      </p>
    </header>

    <div class="rounded-lg border border-neutral-200 px-4 py-2 dark:border-neutral-800">
      <ListingLine v-for="line in visible" :key="line.index" :line="line" />
      <p v-if="forcedOnly && visible.length === 0" class="py-3 text-sm text-neutral-600 dark:text-neutral-400">
        No forced lines — this dialect expressed every step on its own terms.
      </p>
    </div>
  </section>
</template>
```

- [ ] **Step 3: Replace the page**

`app/pages/code/[track].vue`:

```vue
<script setup lang="ts">
import type { TrackPayload } from '~~/shared/types/track'

const route = useRoute()
const track = route.params.track as string

const { data } = await useAsyncData<TrackPayload>(
  `track-${track}`,
  () => $fetch(`/api/track/${track}`)
)

const forcedOnly = ref(false)

useHead({ title: 'Number Guess — one program, five dialects' })
</script>

<template>
  <main class="mx-auto max-w-5xl px-4 py-10">
    <h1 class="text-3xl font-bold">Number Guess</h1>
    <p class="mt-2 text-lg text-neutral-700 dark:text-neutral-300">
      One program, five dialects, fifteen years. The target is set rather than drawn at random,
      so every listing produces the same transcript and every difference below is pure dialect.
    </p>

    <ListingPanel
      v-for="listing in data?.listings"
      :key="listing.dialect"
      :listing="listing"
      :forced-only="forcedOnly"
    />
  </main>
</template>
```

- [ ] **Step 4: Verify it renders**

Run: `pnpm dev`, open `http://localhost:3000/code/number-guess`
Expected: five panels in the order Tiny · Commodore · ZX81 · BBC · QBasic, each with a header, a verification line, and every source line paired with its note. Narrow the window below 768px and confirm notes move beneath each line rather than disappearing.

- [ ] **Step 5: Commit**

```bash
git add app
git commit -m "Render the annotated listings

Each source line sits beside its note, with the line's class driving font
weight: shared lines recede, forced lines carry the teaching. Notes are
siblings in the DOM, always present and never behind hover -- hover fails
on touch and for keyboard, and this is a page whose entire purpose is
reading.

shared lines recede by weight rather than by dropping contrast, so every
line stays above 4.5:1."
```

---

### Task 6: Legend and the forced-only filter

The one interactive element. It is what converts five listings into the differences between five listings.

**Files:**
- Create: `app/components/ClassLegend.vue`
- Modify: `app/pages/code/[track].vue`

**Interfaces:**
- Consumes: `forcedOnly` ref from Task 5's page
- Produces: nothing consumed downstream

- [ ] **Step 1: Write `ClassLegend.vue`**

```vue
<script setup lang="ts">
const forcedOnly = defineModel<boolean>({ required: true })

defineProps<{ forcedCount: number; totalCount: number }>()
</script>

<template>
  <div class="my-6 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
    <h2 class="text-sm font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-400">
      How to read this
    </h2>
    <dl class="mt-2 space-y-1 text-sm">
      <div class="flex gap-2">
        <dt class="w-20 font-mono">· shared</dt>
        <dd class="text-neutral-700 dark:text-neutral-300">Substantially the same in every dialect.</dd>
      </div>
      <div class="flex gap-2">
        <dt class="w-20 font-mono">▪ dialect</dt>
        <dd class="text-neutral-700 dark:text-neutral-300">This dialect's own way of saying the same thing.</dd>
      </div>
      <div class="flex gap-2">
        <dt class="w-20 font-mono">█ forced</dt>
        <dd class="text-neutral-700 dark:text-neutral-300">Written this way only because the dialect lacked something. This is where the teaching is.</dd>
      </div>
    </dl>

    <label class="mt-4 flex items-center gap-2 text-sm">
      <input
        v-model="forcedOnly"
        type="checkbox"
        class="size-4 rounded border-neutral-400"
      >
      <span>Show only forced lines ({{ forcedCount }} of {{ totalCount }})</span>
    </label>
    <p aria-live="polite" class="sr-only">
      {{ forcedOnly ? `Showing ${forcedCount} forced lines only.` : `Showing all ${totalCount} lines.` }}
    </p>
  </div>
</template>
```

- [ ] **Step 2: Wire it into the page**

In `app/pages/code/[track].vue`, add the counts and place the legend between the intro paragraph and the panels:

```ts
const totalCount = computed(() =>
  data.value?.listings.reduce((n, l) => n + l.lines.length, 0) ?? 0
)
const forcedCount = computed(() =>
  data.value?.listings.reduce((n, l) => n + l.lines.filter(x => x.class === 'forced').length, 0) ?? 0
)
```

```vue
<ClassLegend v-model="forcedOnly" :forced-count="forcedCount" :total-count="totalCount" />
```

- [ ] **Step 3: Verify the filter**

Run: `pnpm dev`, open the page.
Expected: the checkbox is reachable by Tab and togglable with Space. Ticking it collapses all five listings to their forced lines; Tiny BASIC and the ZX81 keep most of theirs, BBC BASIC and QBasic keep few or none, and QBasic shows the "No forced lines" message. That contrast is the thesis of the page.

- [ ] **Step 4: Commit**

```bash
git add app
git commit -m "Add the class legend and the forced-lines filter

Ticking the filter collapses five listings to just the places the dialects
genuinely diverge -- Tiny BASIC and the ZX81 keep most of their lines, BBC
BASIC and QBasic keep almost none. That contrast is the argument the page
exists to make, in one interaction.

The legend is always visible rather than behind a disclosure, and the
filter state is announced to assistive technology."
```

---

### Task 7: Accessibility smoke test and CI

**Files:**
- Create: `playwright.config.ts`, `tests/e2e/a11y.spec.ts`, `.github/workflows/ci.yml`
- Modify: `package.json` (scripts)

**Interfaces:**
- Consumes: the built site from Tasks 1–6
- Produces: `pnpm test:e2e`; a CI workflow gating `validate`, `test`, `test:e2e`

- [ ] **Step 1: Install Playwright and axe**

```bash
pnpm add -D @playwright/test @axe-core/playwright
pnpm exec playwright install --with-deps chromium
```

- [ ] **Step 2: Write `playwright.config.ts`**

```ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:3000' },
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000/code/number-guess',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
  }
})
```

- [ ] **Step 3: Write the failing-or-passing a11y test**

`tests/e2e/a11y.spec.ts`:

```ts
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('the track page has no serious or critical accessibility violations', async ({ page }) => {
  await page.goto('/code/number-guess')
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()

  const serious = results.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([])
})

test('the filter is keyboard operable and notes are never hidden', async ({ page }) => {
  await page.goto('/code/number-guess')

  const checkbox = page.getByRole('checkbox', { name: /show only forced lines/i })
  await checkbox.focus()
  await page.keyboard.press('Space')
  await expect(checkbox).toBeChecked()

  // Notes must be in the DOM and visible without hovering.
  const firstNote = page.locator('section').first().locator('p').filter({ hasText: /./ }).last()
  await expect(firstNote).toBeVisible()
})

test('the root redirects to the track', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/code\/number-guess$/)
})
```

- [ ] **Step 4: Run it**

Run: `pnpm exec playwright test`
Expected: 3 passed. If axe reports a contrast violation, fix the palette in the components — **do not** relax the axe tags. Doc 00 §7 is a commitment.

- [ ] **Step 5: Add the script and the CI workflow**

Add to `package.json` scripts: `"test:e2e": "playwright test"`.

`.github/workflows/ci.yml`:

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 10 }
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm validate
      - run: pnpm test
      - run: pnpm exec playwright install --with-deps chromium
      - run: pnpm test:e2e
      - run: pnpm generate
```

- [ ] **Step 6: Commit**

```bash
git add playwright.config.ts tests/e2e .github package.json
git commit -m "Add the accessibility smoke test and CI

One axe pass over the only page, plus checks that the filter is keyboard
operable, that notes are visible without hovering, and that the root
redirects. Phase 1a needs this harness regardless, and it stops the first
public page shipping inaccessible.

CI gates the manifest validator, the unit tests, the end-to-end tests and a
real generate, so a broken build cannot reach Netlify."
```

---

### Task 8: Deploy and answer the thesis question

**Files:**
- Modify: `CHANGELOG.md`
- Create: `docs/phase-0-findings.md`

**Interfaces:**
- Consumes: everything above
- Produces: a deployed URL and a recorded answer

- [ ] **Step 1: Verify the production build locally**

```bash
pnpm generate
pnpm preview
```

Open `http://localhost:3000/code/number-guess`. Confirm the content is present in the served HTML — view source and search for `TOO LOW`. If it is absent, SSR is off or the prerender did not run, and Netlify would ship an empty shell.

```bash
grep -c "TOO LOW" .output/public/code/number-guess/index.html
```

Expected: at least 1.

- [ ] **Step 2: Connect the repo to Netlify and deploy**

In the Netlify UI, add a new site from the `cschweda/basic-museum` GitHub repo. `netlify.toml` supplies the build command and publish directory, so accept the detected settings and confirm they read `pnpm generate` and `dist`.

**Not `.output/public`.** Nitro switches presets under `NETLIFY=true`: the local build you just ran used the `static` preset and wrote `.output/public` with `dist` as a symlink onto it, while Netlify's own build uses `netlify-static` and writes a real `dist` with no `.output/public` at all. `dist` is the only value correct in both, which is why `netlify.toml` sets it. Setting `.output/public` here deploys an empty site.

Trigger a deploy and wait for it to finish.

- [ ] **Step 3: Verify the deployed site**

Open the Netlify URL. Confirm:
- the root redirects to `/code/number-guess`
- all five listings render with their notes
- the forced-only filter works
- it is legible on a phone

- [ ] **Step 4: Record the answer**

Create `docs/phase-0-findings.md` with the following headings and fill each one honestly:

```markdown
# Phase 0 findings

**Deployed:** <URL>
**Date:** <date>

## The thesis question

Is a column of the same program written five ways actually interesting to look at?

**Answer:** <yes / no / qualified>

<Two or three paragraphs. What worked, what did not, what surprised you.>

## What the filter revealed

<Which dialects kept their forced lines and which did not, and whether that contrast reads.>

## What this changes about the plan

<Anything in Doc 00 sections 5, 6 or 9 that should now be revised. If the answer above was no, what replaces the current approach.>

## Verification debt

<Which listings shipped as `pending` and what would settle them.>
```

- [ ] **Step 5: Update the changelog**

Move the Phase 0 items in `CHANGELOG.md` from `[Unreleased]` into a dated `[0.1.0] — Phase 0` section, and note the deployed URL.

- [ ] **Step 6: Commit and push**

```bash
git add -A
git commit -m "Phase 0 complete: deployed, with findings recorded

Records the answer to the question Phase 0 was built to ask cheaply --
whether a column of the same program in five dialects is worth looking at
-- along with what the forced-lines filter revealed and which listings
still carry verification debt."
git push origin main
```

---

## Notes for the executor

**If the thesis answer is no.** That is a successful Phase 0, not a failed one. Do not patch the page to make it more interesting. Record the finding, stop, and raise it — Doc 00 §9 has an "Alternative phasing" note that becomes relevant, and the right next move is a conversation, not more code.

**If a primary source contradicts a listing in Task 3.** The source wins. Correct the listing and the notes, set `verified` to `manual`, add the citation, and say so in the commit. This is the one place where being slower is the point.

**Do not add features.** No landing page, no second track, no syntax highlighting, no dark-mode toggle, no `/compare`. Every one of those is a later phase, and Phase 0's value comes from being answerable in a weekend.
