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

/** Reads and parses one dialect's manifest.json, naming itself on any failure. */
async function readManifest(dir: string): Promise<any> {
  const manifestPath = join(dir, 'manifest.json')

  let raw: string
  try {
    raw = await readFile(manifestPath, 'utf8')
  } catch (e) {
    throw new Error(`could not read ${manifestPath}: ${(e as Error).message}`)
  }

  let manifest: any
  try {
    manifest = JSON.parse(raw)
  } catch (e) {
    throw new Error(`${manifestPath} is not valid JSON: ${(e as Error).message}`)
  }

  if (!Array.isArray(manifest?.programs)) {
    throw new Error(`${manifestPath}: missing or invalid "programs" array`)
  }

  return manifest
}

export async function loadTrack(track: string, programsDir = 'public/programs'): Promise<TrackPayload> {
  const dialects = (await readdir(programsDir, { withFileTypes: true }))
    .filter((d: Dirent) => d.isDirectory())
    .map((d: Dirent) => d.name)

  const listings: TrackListing[] = []

  for (const dialect of dialects) {
    const dir = join(programsDir, dialect)
    const manifest = await readManifest(dir)
    const program = manifest.programs.find((p: any) => p.track === track)
    if (!program) continue

    const raw = await readFile(join(dir, program.file), 'utf8')
    const notes = JSON.parse(await readFile(join(dir, program.notes), 'utf8'))
    const text = sourceLines(raw)

    const lines: TrackLine[] = text.map((t, i) => {
      const entry = notes.lines[String(i + 1)]
      return {
        index: i + 1,
        basicLine: entry && 'basicLine' in entry ? entry.basicLine : leadingLineNumber(t),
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
