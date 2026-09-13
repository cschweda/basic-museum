import { describe, it, expect } from 'vitest'
import { loadTrack, TrackNotFoundError } from '../server/utils/track'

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

  it('keeps an explicit null basicLine even when the source line begins with a digit', async () => {
    const payload = await loadTrack('number-guess', 'tests/fixtures/explicit-null-basicline')
    expect(payload.listings[0].lines[0].basicLine).toBeNull()
  })

  it('throws a TrackNotFoundError for an unknown track', async () => {
    const rejection = loadTrack('no-such-track', 'public/programs')
    await expect(rejection).rejects.toThrow(/no listings/)
    await expect(rejection).rejects.toBeInstanceOf(TrackNotFoundError)
  })

  it('surfaces a malformed manifest as something other than not-found', async () => {
    const rejection = loadTrack('number-guess', 'tests/fixtures/malformed-manifest')
    await expect(rejection).rejects.not.toBeInstanceOf(TrackNotFoundError)
    await expect(rejection).rejects.toThrow(/broken/)
  })

  it('names the notes file when it is not valid JSON', async () => {
    const rejection = loadTrack('number-guess', 'tests/fixtures/malformed-notes')
    await expect(rejection).rejects.not.toBeInstanceOf(TrackNotFoundError)
    await expect(rejection).rejects.toThrow(/rosetta-a\.notes\.json is not valid JSON/)
    await expect(rejection).rejects.toThrow(/malformed-notes[/\\]demo-dialect/)
  })

  it('names the notes file when a source line has no entry in it', async () => {
    // The unguarded entry.class read is deliberate — a missing note is a
    // content defect, not something to default away — but the failure has to
    // say which of seventeen dialects' files to open.
    const rejection = loadTrack('number-guess', 'tests/fixtures/missing-note')
    await expect(rejection).rejects.not.toBeInstanceOf(TrackNotFoundError)
    await expect(rejection).rejects.toThrow(/missing-note[/\\]demo-dialect[/\\]rosetta-a\.notes\.json/)
  })
})
