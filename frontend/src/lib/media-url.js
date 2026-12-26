// Where the exercise media are (the stills, clips, and afitapp's own media under own/).
//
// The website and the Android app carry them beside the app: exercise-media/. The iPhone app does
// not carry them (VITE_MEDIA_URL, package.json build:mobile:gmygym): it reads them from the
// server's /app-media/ios/, which is /exercise-media/ answering the app's origin with CORS
// (web/nginx.conf.template), while Cross-Origin-Resource-Policy keeps other sites from showing
// them. So every <img> and <video> of them asks in CORS mode there (MEDIA_CORS); a fetch() does
// anyway. Without a connection they show only what the WebView has kept in its cache.
import { BRANDED } from './brand.js'

const ENV = (typeof import.meta !== 'undefined' && import.meta.env) || {}

/** The media folder for a build's settings: VITE_MEDIA_URL (with its trailing slash), else beside the app. */
export function mediaRoot(env = ENV) {
  const url = typeof env.VITE_MEDIA_URL === 'string' ? env.VITE_MEDIA_URL.trim() : ''
  if (!url) return 'exercise-media/'
  return url.endsWith('/') ? url : url + '/'
}
/** 'anonymous' when the media come from the server, so an <img> or <video> asks for them with CORS. */
export const mediaCors = (env = ENV) => (mediaRoot(env) === 'exercise-media/' ? undefined : 'anonymous')

export const MEDIA_ROOT = mediaRoot()
export const MEDIA_CORS = mediaCors()

/**
 * Only our own pictures (owner, 2026-12-04: "for visuals use our 3D ones only"): in a branded build (gmygym) every
 * exercise picture comes from the 3D figure (lib/anim3d.js: the live movement, its loop and its still), and the
 * catalogue's original stills and clips, licensed to openGym, are never asked for or shipped. An exercise without a 3D
 * movement shows the neutral tile. An unbranded build (openGym) keeps the originals.
 */
export const OWN_ONLY = BRANDED
