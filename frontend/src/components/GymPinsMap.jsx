// Gyms on a map (the shared-gym pages, views/Gyms.jsx): one dot per gym, the map fitted around
// them, a tap on a dot picks the gym. The same OpenStreetMap tiles and the same Leaflet, loaded
// only when a map is shown, as the gym reminder's map (GymMap.jsx). Dots are drawn, not image
// markers: Leaflet's default pin is a picture whose address a bundler has to be taught.
import { useEffect, useRef } from 'react'
import { TILES } from '../lib/gym-places.js'

const still = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } }

/**
 * `pins`: [{ id, lat, lng, name }]. `me`: { lat, lng } of the person looking, drawn as a small
 * ring. `picked`: the id shown as chosen. `onPick(id)`. `locked` makes it a picture: no dragging,
 * no zoom (the page of one gym).
 */
export default function GymPinsMap({ pins, me = null, picked = null, onPick, locked = false, label }) {
  const host = useRef(null)
  const live = useRef(null)
  const cb = useRef(onPick)
  cb.current = onPick
  const key = pins.map(p => p.id + ':' + p.lat + ',' + p.lng).join('|') + '|' + (me ? me.lat + ',' + me.lng : '') + '|' + (picked || '')
  const draw = () => {
    const m = live.current
    if (!m) return
    const { L, map, layer } = m
    layer.clearLayers()
    if (me) L.circleMarker([me.lat, me.lng], { radius: 6, className: 'gym-me', interactive: false }).addTo(layer)
    for (const p of pins) {
      const dot = L.circleMarker([p.lat, p.lng], { radius: p.id === picked ? 11 : 8, className: 'gym-dot' + (p.id === picked ? ' on' : ''), bubblingMouseEvents: false })
      if (p.name) dot.bindTooltip(p.name, { direction: 'top', offset: [0, -8] })
      dot.on('click', () => cb.current?.(p.id))
      dot.addTo(layer)
    }
    const all = [...pins, ...(me ? [me] : [])].map(p => [p.lat, p.lng])
    if (all.length === 1) map.setView(all[0], 15, { animate: false })
    else if (all.length > 1) map.fitBounds(all, { padding: [28, 28], maxZoom: 16, animate: false })
  }
  useEffect(() => {
    let gone = false
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([mod]) => {
      const L = mod.default || mod
      if (gone || !host.current) return
      const map = L.map(host.current, {
        zoomControl: false, attributionControl: true, zoomSnap: 0.5, inertia: !still(),
        dragging: !locked, scrollWheelZoom: false, doubleClickZoom: !locked, touchZoom: !locked, boxZoom: false, keyboard: !locked,
      }).setView([20, 0], 2)
      map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>')
      L.tileLayer(TILES.url, { maxZoom: TILES.maxZoom, attribution: TILES.attribution, className: 'gym-tiles' }).addTo(map)
      live.current = { L, map, layer: L.layerGroup().addTo(map) }
      draw()
      // The page may still be sliding in: measure once it sits, then fit again.
      setTimeout(() => { if (!gone && live.current) { map.invalidateSize({ pan: false }); draw() } }, 350)
    }).catch(() => {})
    return () => { gone = true; live.current?.map.remove(); live.current = null }
  }, [])
  useEffect(draw, [key])
  return <div className="gym-map" ref={host} role="application" aria-label={label} />
}
