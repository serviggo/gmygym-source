import { useEffect, useRef, useState } from 'react'
import { imgSrc, gifSrc, isVideoSrc, isCustomEx, figureOf } from '../lib/exercises.js'
import { MEDIA_CORS } from '../lib/media-url.js'
import { MOBILE } from '../lib/mobile.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t, exerciseNameFor } from '../lib/i18n.js'
import Icon from './Icon.jsx'
import CustomMedia, { CustomThumb, LinkCard } from './CustomMedia.jsx'
import { youtubeId, youtubeLinks } from '../lib/youtube.js'
import { useAnimSources, useAnimPacks } from './Animations.jsx'
import Exercise3D from './Exercise3D.jsx'
import { anim3dFor, canPlay3dHere, playerBody, thumb3dFor } from '../lib/anim3d.js'
import { OWN_ONLY } from '../lib/media-url.js'

// An exercise's picture, wherever one shows. A custom exercise goes to CustomMedia.jsx — its own
// photo, GIF, video or link, from the local media store — and never through imgSrc/gifSrc, which
// name files of the shipped dataset (a stray img/gif on a custom exercise, written by a fork, is
// ignored). The split is by component, not by branch, so each side keeps its own hooks in order.
export default function Media(p) {
  const size = useStore(s => s.S.gifSize)
  const custom = isCustomEx(p.ex)
  const links = youtubeLinks(p.notes).filter(url => !custom || youtubeId(url) !== youtubeId(p.ex?.url))
  return <>
    {custom ? <CustomMedia {...p} /> : <BuiltinMedia {...p} />}
    {(!p.minimizable || size !== 'off') && links.map(url => <LinkCard key={url} url={url} compact={p.compact} mini={p.minimizable && size === 'mini'} />)}
  </>
}

// Big autoplaying animation; tap toggles to the still frame. `compact` shrinks it (superset cards).
// `minimizable` (workout view) adds a persistent minimize/expand control so the animation stops
// eating the screen; the chosen size is saved to settings and carries across exercises and
// future workouts (issue #12). Settings can also turn workout media off entirely
// (gifSize 'off') — then nothing renders here and the exercise card closes up, exactly like
// an exercise without media. Any other/legacy value behaves as 'full'.
function BuiltinMedia({ ex, id, compact, minimizable }) {
  const [playing, setPlaying] = useState(true)
  // 'gif' → the animation failed, the still is showing; 'all' → the still failed too. Media is
  // fetched from wherever the build points (a mount, a CDN): a dropped connection, an expired
  // session on a gated instance or a CDN hiccup used to leave the browser's broken-image glyph
  // on a white block. Now the still stands in for the animation, a neutral tile stands in for
  // both, and a tap tries again — no text, so nothing new to translate.
  const [failed, setFailed] = useState(null)
  const gifSize = useStore(s => s.S.gifSize)
  const body = useStore(s => figureOf(s.S))
  const update = useStore(s => s.update)
  // In the store apps the animation may come from a downloaded pack at the chosen quality
  // (Settings → Animation quality, components/Animations.jsx): the sources are the best file
  // first and the built-in one last, and one that will not load hands over to the next before the
  // still is shown. 'Still only' asks for no animation at all. Elsewhere: the built-in file.
  const anim = useAnimSources(ex, body)
  const sourcesKey = anim.sources.join('|')
  const [tried, setTried] = useState({ key: sourcesKey, i: 0 })
  const at = tried.key === sourcesKey ? tried.i : 0
  const gif = anim.sources[Math.min(at, Math.max(0, anim.sources.length - 1))] || gifSrc(ex, body)
  // With only our own pictures (media-url.js OWN_ONLY) the catalogue's clip and still do not count: an exercise has
  // a picture when it has a 3D movement, which then plays by itself, and the loop drawn from it stands in where 3D
  // cannot run.
  const hasGif = OWN_ONLY ? false : !!ex.gif
  const stillSrc = (OWN_ONLY || ex.img) ? imgSrc(ex, body) : null
  const clip = hasGif && isVideoSrc(gif) ? gif : null
  const clipSrc = useClipInMemory(clip)
  // The original animation always comes first (the owner's call, 2026-11-20). An exercise with a 3D movement
  // (lib/anim3d.js) gets a 3D button over it: tapped, the movement plays live for the chosen figure until it is
  // tapped again (useUI view3d, for this visit). Not for 'Still only' or a device or a load that cannot do it.
  const files3d = anim3dFor(ex)
  const [no3d, setNo3d] = useState(null)
  const can3d = !!files3d && no3d !== ex.id && !anim.still && canPlay3dHere()
  const asked3d = useUI(s => !!s.view3d?.[ex.id])
  const use3d = can3d && (asked3d || !hasGif)
  const toggle3d = e => { e.stopPropagation(); useUI.getState().set3d(ex.id, !asked3d) }
  const btn3d = can3d && hasGif && !minimizable && <button type="button" className={'btn3d' + (use3d ? ' on' : '')} aria-pressed={use3d}
    aria-label={use3d ? t('Show the original clip') : t('Show the 3D movement')} onClick={toggle3d}><Icon name="figureStrength" />3D</button>
  const mini = minimizable && gifSize === 'mini'
  const toggleSize = e => { e.stopPropagation(); update(s => { s.gifSize = mini ? 'full' : 'mini' }) }
  if (minimizable && gifSize === 'off') return null
  if (use3d) return (
    <div className={'exmedia ex3d-wrap' + (compact ? ' compact' : '') + (mini ? ' mini' : '')} id={id}>
      <Exercise3D key={ex.id} ex={ex} files={files3d} body={playerBody(body)} still={stillSrc} compact={compact} mini={mini} onFail={() => setNo3d(ex.id)} />
      {btn3d}
      {minimizable && (
        <button className="giftoggle" onClick={toggleSize}>
          <Icon name={mini ? 'expand' : 'minimize'} />{mini ? t('Expand') : t('Minimize')}
        </button>
      )}
    </div>
  )
  if (OWN_ONLY ? !gif && !stillSrc : !ex.gif) return null
  const showGif = playing && failed == null && !anim.still && !!gif
  const onError = () => {
    if (showGif && at < anim.sources.length - 1) { setTried({ key: sourcesKey, i: at + 1 }); return }
    setFailed(showGif ? 'gif' : 'all')
  }
  const onTap = () => {
    if (failed) { setFailed(null); setPlaying(true); setTried({ key: sourcesKey, i: 0 }); return }
    if (anim.still) return
    setPlaying(p => !p)
  }
  return (
    <div className={'exmedia' + (compact ? ' compact' : '') + (mini ? ' mini' : '') + (failed === 'all' ? ' broken' : '')} id={id} onClick={onTap}>
      {failed === 'all'
        ? <div className="exmedia-x"><Icon name="dumbbell" /></div>
        : showGif && clip && clipSrc
          // No poster: Android's WebView went back to it at every loop and stalled there (the
          // still above stands in while the clip loads, so nothing is lost without it).
          ? <video ref={autoplayClip} className="catvid" crossOrigin={MEDIA_CORS} src={clipSrc} autoPlay muted loop playsInline disablePictureInPicture
              aria-label={exerciseNameFor(ex)} onError={onError} />
          : showGif && clip
            // the phone app is still reading the clip into memory: the still holds its place
            ? <img decoding="async" draggable={false} crossOrigin={MEDIA_CORS} src={stillSrc} alt={exerciseNameFor(ex)} />
          : <img decoding="async" draggable={false} crossOrigin={MEDIA_CORS} src={showGif ? gif : (stillSrc || gif)} alt={exerciseNameFor(ex)} onError={onError} />}
      {minimizable && (
        <button className="giftoggle" onClick={toggleSize}>
          <Icon name={mini ? 'expand' : 'minimize'} />{mini ? t('Expand') : t('Minimize')}
        </button>
      )}
      {btn3d}
      {!mini && !failed && !anim.still && (
        <span className="gifhint">
          <Icon name={playing ? 'pause' : 'play'} />{playing ? t('tap to pause') : t('tap to play')}
        </span>
      )}
    </div>
  )
}

// In the phone app the clips come out of the app package through Capacitor's local server, which
// answers every seek with a fresh, slow read: each loop jumped back to 0 and sat there for one to
// five seconds, and users saw "slow and buggy" animations (the web, with its HTTP cache, never
// did). So the app reads a clip into memory once (20-40 KB) and plays it from there; the last few
// stay, so reopening an exercise is instant. The web keeps its URL and the browser's cache.
const MEMORY_CLIPS = 30
const clipCache = new Map()          // src -> object URL, oldest first
const clipLoads = new Map()          // src -> pending promise
function loadClip(src) {
  if (clipCache.has(src)) {
    const url = clipCache.get(src)
    clipCache.delete(src); clipCache.set(src, url)   // most recently used last
    return Promise.resolve(url)
  }
  if (!clipLoads.has(src)) {
    clipLoads.set(src, fetch(src)
      .then(r => (r.ok ? r.blob() : Promise.reject(new Error('HTTP ' + r.status))))
      .then(blob => {
        const url = URL.createObjectURL(blob)
        clipCache.set(src, url)
        while (clipCache.size > MEMORY_CLIPS) {
          const [old, oldUrl] = clipCache.entries().next().value
          clipCache.delete(old); URL.revokeObjectURL(oldUrl)
        }
        return url
      })
      .finally(() => clipLoads.delete(src)))
  }
  return clipLoads.get(src)
}

export function useClipInMemory(src, inApp = MOBILE) {
  const [url, setUrl] = useState(() => (src && inApp ? clipCache.get(src) || null : src))
  useEffect(() => {
    if (!src || !inApp) { setUrl(src); return }
    let alive = true
    setUrl(clipCache.get(src) || null)
    // A read that fails falls back to the URL itself: playing slowly beats not playing.
    loadClip(src).then(u => { if (alive) setUrl(u) }, () => { if (alive) setUrl(src) })
    return () => { alive = false }
  }, [src, inApp])
  return url
}

// React sets `muted` as a property only, never as the attribute, and Android's WebView (the phone
// app) allows autoplay only for a video that carries the attribute: the loop sat on its first frame
// there while every desktop browser played it. Set it before the first frame and start playback
// ourselves; a refusal leaves the still showing, which a tap can still start.
export function autoplayMuted(el) {
  if (!el) return
  el.muted = true
  el.defaultMuted = true
  el.setAttribute('muted', '')
  const p = el.play?.()
  if (p && typeof p.catch === 'function') p.catch(() => {})
}

// An exercise's clip plays while it is on screen. Each one used to loop for as long as it was
// mounted: in the List layout every exercise of the workout has one, and five clips nobody could
// see decoded ~28 frames a second each (headless Chrome, synthetic clips). One observer for all of
// them pauses a clip that scrolls out of view and starts it again just before it comes back.
// Without IntersectionObserver (old browsers, tests) the clips simply loop as before.
let clipObserver = null
const clipsInView = () => clipObserver || (clipObserver = new IntersectionObserver(entries => {
  for (const e of entries) {
    const v = e.target
    if (e.isIntersecting) { const p = v.play?.(); if (p && typeof p.catch === 'function') p.catch(() => {}) }
    else v.pause?.()
  }
}, { rootMargin: '100px 0px' }))
export function autoplayClip(el) {
  autoplayMuted(el)
  if (!el || typeof IntersectionObserver === 'undefined') return
  const io = clipsInView()
  io.observe(el)
  return () => io.unobserve(el)
}

// A still that will not load (offline and never cached, a lapsed session on a gated instance, a
// CDN hiccup) gets the same neutral tile as an exercise without media, instead of the browser's
// broken-image glyph in a list of them (#281). The failure is remembered per image, so a list
// that re-renders does not ask again; a new exercise in the same slot tries its own.
export function Thumb(p) {
  return isCustomEx(p.ex) ? <CustomThumb {...p} /> : <BuiltinThumb {...p} />
}
// An exercise with a 3D movement plays its rep in the list, a small loop with no background drawn from the movement
// (lib/anim3d.js thumb3dFor), unless the phone asks for less motion or the store app is set to 'Still only'; then it
// shows the still of the same figure. A loop that will not load hands over to the still before the neutral tile.
// The still comes first and the loop takes its place once the row has stayed on screen a moment (owner, 2026-12-05:
// search "goes so slow" on the iPhone Duo): typing a search swaps the rows at every letter, and each new row used to
// fetch and decode its looping picture at once, some forty of them a keystroke. A still is a few kilobytes.
const lessMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const LOOP_AFTER = 600
let loopObserver = null
const loopWaiters = new Map()
function whenSettledInView(el, go) {
  if (typeof IntersectionObserver === 'undefined') { go(); return () => {} }
  loopObserver ??= new IntersectionObserver(entries => {
    for (const e of entries) {
      const w = loopWaiters.get(e.target); if (!w) continue
      clearTimeout(w.timer)
      if (e.isIntersecting) w.timer = setTimeout(() => { loopObserver.unobserve(e.target); loopWaiters.delete(e.target); w.go() }, LOOP_AFTER)
    }
  })
  loopWaiters.set(el, { go, timer: 0 }); loopObserver.observe(el)
  return () => { const w = loopWaiters.get(el); if (w) clearTimeout(w.timer); loopWaiters.delete(el); loopObserver.unobserve(el) }
}
function BuiltinThumb({ ex }) {
  const body = useStore(s => figureOf(s.S))
  const packs = useAnimPacks()
  const stillOnly = (MOBILE && packs.prefs?.choice === 'still') || lessMotion()
  const loop = stillOnly ? null : thumb3dFor(ex, { loop: true })
  const still = (OWN_ONLY || ex.img) ? imgSrc(ex, body) : null
  const [broken, setBroken] = useState([])
  const [moving, setMoving] = useState(false)
  const ref = useRef(null)
  // the loop is fetched beside the still and shown once it has arrived, so the picture never goes blank
  useEffect(() => {
    setMoving(false)
    if (!loop || !ref.current) return
    let alive = true
    const stop = whenSettledInView(ref.current, () => {
      const img = new Image(); if (MEDIA_CORS) img.crossOrigin = MEDIA_CORS
      img.onload = () => { if (alive) setMoving(true) }
      img.onerror = () => { if (alive) setBroken(b => [...b, loop]) }
      img.src = loop
    })
    return () => { alive = false; stop() }
  }, [loop])
  const first = [still, loop].find(s => s && !broken.includes(s))
  const src = moving && !broken.includes(loop) ? loop : first
  if (!src) return <div className="thumb thumb-x"><Icon name="dumbbell" /></div>
  return <img ref={ref} className={'thumb' + (thumb3dFor(ex) ? ' t3d' : '')} loading="lazy" decoding="async" draggable={false} crossOrigin={MEDIA_CORS} src={src} alt="" onError={() => setBroken(b => [...b, src])} />
}
