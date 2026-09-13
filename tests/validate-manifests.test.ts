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
