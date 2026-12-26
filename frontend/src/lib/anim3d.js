// Exercises played live in 3D (components/Exercise3D.jsx): which ones can be, and where their files are.
//
// An exercise with a movement in the exercise library (~/projects/exercise-library/3d, brought here by its
// tools/merge_to_app.mjs into anim3d-data.js) is drawn by the movement player, a module of its own that is fetched
// only when one is shown. Everything else keeps its still and clip. The files sit with afitapp's other own media
// (exercise-media/own/, or VITE_OWN_BASE): player/<hash>/ (the player and the figure), anim/<id>-<hash>.json, and
// thumb/<key>/<id>-<hash>.webp and .loop.webp, the movement's pictures with no background: a still (lib/exercises.js
// imgSrc) and the rep looping, which the exercise lists play (components/Media.jsx Thumb).
// VITE_ANIM3D=0 turns it off.
//
// Two sets: ANIM3D is every movement the library has (dev.gmygym.com shows them all, to review them in the app),
// ANIM3D_APPROVED the ones a reviewer approved (the live site). The web server says which one a page uses
// (ANIM3D_SET, web/nginx.conf.template writes it onto <html data-anim3d>), so the image dev was tested with is the
// image that goes live. VITE_ANIM3D_SET overrides it for a build; without either, the vite dev server shows all and
// anything else (the phone apps) only the approved ones.
import { MEDIA_ROOT, OWN_ONLY } from './media-url.js'
import { PLAYER, ANIM3D, ANIM3D_APPROVED, NO_THUMB } from './anim3d-data.js'
import { MANNEQUIN } from './mannequin-data.js'

const ENV = import.meta.env || {}
const OWN_BASE = ENV.VITE_OWN_BASE || MEDIA_ROOT + 'own/'
const ON = ENV.VITE_ANIM3D !== '0'

/** 'all' or 'approved': which movements this page plays. */
export function anim3dSet({ env = ENV, doc = typeof document !== 'undefined' ? document : null } = {}) {
  const said = env.VITE_ANIM3D_SET || doc?.documentElement?.dataset?.anim3d
  if (said === 'all' || said === 'approved') return said
  return env.DEV ? 'all' : 'approved'
}
const SET = anim3dSet()
const TABLE = SET === 'all' ? ANIM3D : ANIM3D_APPROVED
// The mannequin (owner, 2026-12-04: a smooth grey body in dark clothing on a round floor in the brand's blue, the
// working muscles in coral, the brand on the equipment, instead of the muscle figure; pictures with no background).
// It is gmygym's figure since the owner's release of 2026-12-04: a build with only its own pictures (OWN_ONLY) plays
// the exercises named in mannequin-data.js ('all') on it and shows its list pictures, on dev, on the live site and in
// the phone apps. It is a player of its own (player/m-<hash>/, ~/projects/exercise3d/tools/mannequin/install_app.mjs)
// with pictures of its own (thumb/m-<look>/, tools/mannequin/thumbs.mjs); the muscle figure's player and pictures
// stay beside it for an unbranded build.
// A phone build made with VITE_MANNEQUIN=bundle (scripts/ios/mac-build-device.sh MANNEQUIN=bundle) carries the player
// inside the app (scripts/catalogue/stage-media.mjs) and keeps the server's older list pictures: a way to look at a
// new version of the figure on a phone before the live server has it.
const BUNDLED = ENV.VITE_MANNEQUIN === 'bundle'
const MANN = BUNDLED ? { ...MANNEQUIN, base: 'exercise-media/own/', pictures: false } : OWN_ONLY ? MANNEQUIN : null
const onMannequin = (m, id) => !!m && (m.ids === 'all' || !!m.ids?.includes?.(id))
/** Does this page draw the mannequin? (index.css takes the white card away from its pictures: :root[data-figure]) */
export const MANNEQUIN_ON = !!MANN
if (MANN && typeof document !== 'undefined') document.documentElement.dataset.figure = 'mannequin'

/** A URL the browser can import or fetch from wherever the page is (a relative base resolves against the page). */
const absolute = (rel, page) => new URL(rel, page || (typeof document !== 'undefined' ? document.baseURI : 'http://localhost/')).href

/** Does exercise `ex` have a 3D movement this page plays? (never a person's own exercise) */
export const has3d = (ex, { table = TABLE, on = ON } = {}) => !!(on && ex && !ex.custom && table?.[ex.id])
/**
 * A build with only its own pictures (gmygym) offers only the exercises it can show: the ones with a 3D movement
 * (owner, 2026-12-04: "only the ones with 3D models", for the lists and for the coach). lib/exercises.js `offered`
 * applies it; the server has the same rule for the coach (api/coach/core/library.js, ANIM3D_SET).
 */
export const ONLY_3D = OWN_ONLY && ON

/**
 * Where exercise `ex`'s movement and the player are, or null when it has none (or 3D is off).
 * → { module: URL of the player module, assets: URL of its folder, anim: URL of the movement, bin, views }
 * (and mannequin: true when it plays on the mannequin: its own player, views ['mannequin'])
 */
export function anim3dFor(ex, { table = TABLE, player = PLAYER, on = ON, base = OWN_BASE, page, mannequin = MANN } = {}) {
  if (!on || !ex || ex.custom || !player) return null
  const file = table?.[ex.id]
  if (!file) return null
  if (onMannequin(mannequin, ex.id)) {
    const assets = absolute((mannequin.base ?? base) + mannequin.dir, page)
    return { module: assets + mannequin.module, assets, anim: absolute(`${base}anim/${file}.json`, page), bin: mannequin.bin, views: ['mannequin'], mannequin: true }
  }
  const assets = absolute(base + player.dir, page)
  return { module: assets + player.module, assets, anim: absolute(`${base}anim/${file}.json`, page), bin: player.bin, views: player.views || ['clothed', 'anatomy'] }
}

/**
 * A picture of exercise `ex`'s movement, drawn by the exercise library on the same figure with no background: the
 * still (thumb/<key>/<movement>.webp), or with `loop` the whole rep as a looping animated WebP (.loop.webp). Null when
 * it has no movement or no picture. Relative to the page, like the other exercise pictures (lib/exercises.js imgSrc).
 */
// In a build with only its own pictures (media-url.js OWN_ONLY, gmygym since 2026-12-04) these are the pictures of
// every list and screen. Elsewhere off unless asked for (on: true): the original animation shows, and the 3D figure
// plays only when someone taps 3D on an exercise (components/Media.jsx).
export function thumb3dFor(ex, { loop = false, table = TABLE, player = PLAYER, on = OWN_ONLY, base = OWN_BASE, missing = NO_THUMB, mannequin = MANN } = {}) {
  if (!on || !ex || ex.custom || !player?.thumbs) return null
  const file = table?.[ex.id]
  if (file && onMannequin(mannequin, ex.id) && mannequin.pictures !== false && !mannequin.noThumb?.includes(file)) return base + mannequin.thumbs + file + (loop ? '.loop.webp' : '.webp')
  if (!file || missing?.includes(file)) return null
  return base + player.thumbs + file + (loop ? '.loop.webp' : '.webp')
}

/** The body the player draws: the figure chosen for exercise pictures (lib/exercises.js figureOf). */
export const playerBody = figure => ({ sex: figure === 'female' ? 'female' : 'male' })

/** Can this device play them? WebGL 2 for the body and a gzip reader for its files. Asked once per page. */
let canCached = null
export const canPlay3dHere = () => (canCached ??= canPlay3d())
export function canPlay3d(win = typeof window !== 'undefined' ? window : null) {
  if (!win || typeof win.DecompressionStream !== 'function') return false
  try { return !!win.document.createElement('canvas').getContext('webgl2') } catch { return false }
}
