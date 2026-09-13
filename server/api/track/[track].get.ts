import { loadTrack } from '../../utils/track'

export default defineEventHandler(async (event) => {
  const track = getRouterParam(event, 'track')!
  try {
    return await loadTrack(track)
  } catch {
    throw createError({ statusCode: 404, statusMessage: `Unknown track: ${track}` })
  }
})
