import { loadTrack, TrackNotFoundError } from '../../utils/track'

export default defineEventHandler(async (event) => {
  const track = getRouterParam(event, 'track')!
  try {
    return await loadTrack(track)
  } catch (err) {
    if (err instanceof TrackNotFoundError) {
      throw createError({ statusCode: 404, statusMessage: `Unknown track: ${track}` })
    }
    throw createError({ statusCode: 500, statusMessage: err instanceof Error ? err.message : String(err) })
  }
})
