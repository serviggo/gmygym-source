import { useEffect, useRef, useState } from 'react'
import { t, exerciseNameFor } from '../lib/i18n.js'
import Icon from './Icon.jsx'
import { MEDIA_CORS } from '../lib/media-url.js'

// One exercise played live in 3D by the movement player (lib/anim3d.js says which exercises and where the files
// are). The player is a module of its own, imported only when this shows, and the body it draws is downloaded once
// and kept by the browser. Until it is ready, and whenever it cannot run, the exercise's still stands in. Drag turns
// the view; a tap without a drag pauses and plays; "Muscles" switches to the muscle body (fetched the first time) when
// the player has a clothed one (the Z-Anatomy figure of the exercise library is the muscle body, working muscles lit).
const players = new Map()       // module URL -> import promise, shared by every Exercise3D on the page

export default function Exercise3D({ ex, files, body, still, compact, mini, onFail }) {
  const host = useRef(null)
  const player = useRef(null)
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(true)
  const [muscles, setMuscles] = useState(false)
  const down = useRef(null)

  useEffect(() => {
    let alive = true, made = null
    setReady(false)
    if (!players.has(files.module)) players.set(files.module, import(/* @vite-ignore */ files.module).catch(e => { players.delete(files.module); throw e }))
    Promise.all([players.get(files.module), fetch(files.anim).then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))])
      .then(async ([mod, doc]) => {
        if (!alive || !host.current) return
        // no gym around the figure: it stands on a white card, with only a soft shadow under the feet, and the
        // equipment is white and light grey, the look of the original exercise clips (palette 'light', 2026-11-20)
        // the mannequin (lib/anim3d.js) brings its own stage: a round floor in the brand's blue and the dark gym equipment
        const look = files.mannequin ? { view: 'mannequin', stage: 'brand', palette: 'brand' }
          : { view: files.views?.includes('clothed') ? 'clothed' : 'anatomy', stage: 'shadow', palette: 'light' }
        made = await mod.createPlayer(host.current, { assets: files.assets, bin: files.bin, body, ...look })
        if (!alive) { made.dispose(); return }
        player.current = made
        await made.setAnimation(doc)
        if (alive) setReady(true)
      })
      .catch(() => { if (alive) onFail?.() })
    return () => { alive = false; player.current = null; made?.dispose() }
    // a new exercise or a new figure builds a new player; the rest are calls on the one there is
  }, [files.module, files.anim, files.assets, body.sex])  // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = e => { down.current = [e.clientX, e.clientY] }
  const onClick = e => {
    e.stopPropagation()
    const d = down.current
    if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 6) return     // that was a drag turning the view
    const p = player.current; if (!p) return
    if (p.playing) { p.pause(); setPlaying(false) } else { p.play(); setPlaying(true) }
  }
  const toggleMuscles = e => {
    e.stopPropagation()
    const next = !muscles
    setMuscles(next)
    player.current?.setView(next ? 'anatomy' : 'clothed').catch(() => setMuscles(!next))
  }

  return (
    <div className={'ex3d' + (compact ? ' compact' : '') + (mini ? ' mini' : '')} onPointerDown={onPointerDown} onClick={onClick}>
      {!ready && still && <img className="ex3d-still" decoding="async" draggable={false} crossOrigin={MEDIA_CORS} src={still} alt={exerciseNameFor(ex)} />}
      <div ref={host} className="ex3d-view" aria-label={exerciseNameFor(ex)} role="img" />
      {ready && !mini && (
        <>
          {/* a player with a clothed body can switch to the muscles; the muscle figure alone already is them */}
          {files.views?.includes('clothed') && <button className={'ex3d-mode' + (muscles ? ' on' : '')} onClick={toggleMuscles} aria-pressed={muscles}>
            <Icon name="dumbbell" />{t('Muscles')}
          </button>}
          <span className="gifhint"><Icon name={playing ? 'pause' : 'play'} />{playing ? t('tap to pause') : t('tap to play')}</span>
        </>
      )}
    </div>
  )
}
