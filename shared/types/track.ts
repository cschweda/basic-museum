export type LineClass = 'shared' | 'dialect' | 'forced'
export type VerifiedStatus = 'manual' | 'emulator' | 'pending'

export interface TrackLine {
  /** 1-based position among the source's non-blank lines (blank lines are stripped before indexing). */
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
