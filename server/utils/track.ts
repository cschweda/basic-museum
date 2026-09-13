import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { Dirent } from 'node:fs'
import type { TrackLine, TrackListing, TrackPayload } from '../../shared/types/track'
import { sourceLines, leadingLineNumber } from '../../shared/utils/basic-source'

/** Timeline order. Dialects not listed here are appended by year, then slug. */
const ORDER = ['tiny-palo-alto', 'commodore-v2', 'zx81', 'bbc', 'qbasic']

/**
 * Thrown only when a track genuinely has no listings anywhere under programsDir.
 * Distinct from every other failure (a broken manifest, a missing file) so the
 * API route can map this one case to 404 and let anything else surface as a
 * real error instead of a misleading "Unknown track".
 */
export class TrackNotFoundError extends Error {
  constructor(track: string) {
    super(`no listings found for track "${track}"`)
    this.name = 'TrackNotFoundError'
  }
}

/**
 * Reads and parses one JSON file, naming its path on any failure. Both content
 * files go through this: across seventeen dialects, a build failure's first
 * question is "which one?" and a bare SyntaxError answers neither that nor
 * "which file".
 */
async function readJson(path: string): Promise<any> {
  let raw: string
  try {
    raw = await readFile(path, 'utf8')
  } catch (e) {
    throw new Error(`could not read ${path}: ${(e as Error).message}`)
  }
  try {
    return JSON.parse(raw)
  } catch (e) {
    throw new Error(`${path} is not valid JSON: ${(e as Error).message}`)
  }
}

export async function loadTrack(track: string, programsDir = 'public/programs'): Promise<TrackPayload> {
  const dialects = (await readdir(programsDir, { withFileTypes: true }))
    .filter((d: Dirent) => d.isDirectory())
    .map((d: Dirent) => d.name)

  const listings: TrackListing[] = []

  for (const dialect of dialects) {
    const dir = join(programsDir, dialect)
    const manifestPath = join(dir, 'manifest.json')
    const manifest = await readJson(manifestPath)
    if (!Array.isArray(manifest?.programs)) {
      throw new Error(`${manifestPath}: missing or invalid "programs" array`)
    }

    const program = manifest.programs.find((p: any) => p.track === track)
    if (!program) continue

    const raw = await readFile(join(dir, program.file), 'utf8')
    const notesPath = join(dir, program.notes)
    const notes = await readJson(notesPath)
    const text = sourceLines(raw)

    // entry.class and entry.note stay unguarded on purpose: a source line with
    // no note is a content defect and must fail the build. The wrapper is not a
    // guard — the same throw still happens — it only names the file to open.
    let lines: TrackLine[]
    try {
      lines = text.map((t, i) => {
        const entry = notes.lines[String(i + 1)]
        return {
          index: i + 1,
          basicLine: entry && 'basicLine' in entry ? entry.basicLine : leadingLineNumber(t),
          text: t,
          class: entry.class,
          note: entry.note
        }
      })
    } catch (e) {
      throw new Error(`${notesPath}: ${(e as Error).message}`)
    }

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
    throw new TrackNotFoundError(track)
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
