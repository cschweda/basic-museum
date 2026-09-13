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
