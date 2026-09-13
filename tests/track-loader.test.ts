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
