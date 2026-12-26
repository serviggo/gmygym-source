// A gym's cover photo and, on a paid plan, reading its equipment from photos (api/gym-photos.js).
// Every picture is redrawn here first (shrinkImage), which also drops its metadata, GPS included.
import { api, appBase, remoteAuth } from './api.js'
import { shrinkImage } from './agent-chat.js'
import { GEAR } from './gear.js'
import { withCount } from './gym-design.js'

export const MAX_SCAN = 6
const COVER_PX = 1600, SCAN_PX = 1280

const post = (path, body, opts) => api(path, { method: 'POST', body: JSON.stringify(body), ...opts })

/** Where an <img> finds a cover: the paired server in the phone app, this site on the web. */
export const gymPhotoSrc = id => (id ? (remoteAuth()?.base || appBase().replace(/\/$/, '')) + '/api/gyms/photo?id=' + encodeURIComponent(id) : null)
export const coverImage = file => shrinkImage(file, COVER_PX, 0.84)
export const scanImage = file => shrinkImage(file, SCAN_PX, 0.8)
export const uploadCover = async image => (await post('/api/gyms/photo', { image })).photo
export const deleteCover = id => post('/api/gyms/photo/delete', { photo: id }).catch(() => {})

/** What is in the photos: [{ id, count, sure }], pieces of the app's own checklist only. */
export const scanGym = async images => ((await post('/api/gyms/scan', { images, allowed: GEAR }, { timeout: 150000 })).found || [])
  .filter(r => GEAR.includes(r.id))

/** The draft with the pieces a person kept: a count never goes down because a photo showed fewer. */
export const withScan = (draft, picks) => picks.reduce((d, { id, count }) => withCount(d, id, Math.max(d.counts[id] || 0, count)), draft)
