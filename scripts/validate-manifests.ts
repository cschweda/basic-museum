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

  // Fresh instance per call: this module-level `ajv` was being reused across
  // repeated validateAll() invocations in the same process (the test suite
  // calls it ten times), and Ajv throws on recompiling a schema whose fixed
  // $id is already registered from a prior call's (structurally identical
  // but distinct) schema object. Scoping the instance to the call avoids
  // the cross-call collision without changing any validation rule.
  const ajv = new Ajv2020({ allErrors: true, strict: false })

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
