import { useRef, useState } from 'react'
import { t } from '../lib/i18n.js'
import { useUI } from '../store/useUI.js'
import { MAX_SCAN, scanImage, scanGym } from '../lib/gym-photos.js'
import { MAX_COUNT } from '../lib/gym-design.js'
import { Button } from './ui.jsx'
import Icon from './Icon.jsx'

// A gym's equipment from photos (paid). Nothing is added until a person has looked: what the AI is
// sure of starts ticked, what it is not sure of is shown but left for them to tick.
export default function GymScan({ close, Pic, onApply }) {
  const toast = useUI(s => s.toast)
  const file = useRef(null)
  const [images, setImages] = useState([])
  const [busy, setBusy] = useState(false)
  const [found, setFound] = useState(null)
  const pick = async e => {
    const files = [...(e.target.files || [])].slice(0, MAX_SCAN - images.length)
    e.target.value = ''
    if (!files.length) return
    try { const next = await Promise.all(files.map(scanImage)); setImages(v => [...v, ...next].slice(0, MAX_SCAN)) }
    catch { toast(t('The photos could not be read. Try again.')) }
  }
  const run = async () => {
    setBusy(true)
    try { setFound((await scanGym(images)).map(r => ({ ...r, on: r.sure }))) }
    catch (e) { toast(e?.status === 402 ? t('You are out of AI credits for now.') : t('The photos could not be read. Try again.')) }
    setBusy(false)
  }
  const set = (id, patch) => setFound(l => l.map(r => (r.id === id ? { ...r, ...patch } : r)))
  const kept = (found || []).filter(r => r.on)

  if (found) return <div className="gs">
    <h3>{t('What we found')}</h3>
    {found.length ? <>
      <div className="muted small gs-lead">{t('Check the list. Nothing is added until you confirm.')}</div>
      <div className="gs-list">
        {found.map(r => <div key={r.id} className={'gs-row' + (r.on ? ' on' : '')}>
          <button type="button" className="gs-tick" role="checkbox" aria-checked={r.on} aria-label={t(r.id)} onClick={() => set(r.id, { on: !r.on })}>
            <span className="gs-box">{r.on && <Icon name="check" />}</span>
            <span className="gs-pic"><Pic id={r.id} /></span>
            <span className="gs-n"><span>{t(r.id)}</span>{!r.sure && <em>{t('Not sure, check it')}</em>}</span>
          </button>
          <span className="gd-step gs-step">
            <button type="button" aria-label={t('Decrease')} disabled={r.count <= 1} onClick={() => set(r.id, { count: r.count - 1 })}><Icon name="minus" /></button>
            <b aria-live="polite">{r.count}</b>
            <button type="button" aria-label={t('Increase')} disabled={r.count >= MAX_COUNT} onClick={() => set(r.id, { count: r.count + 1 })}><Icon name="plus" /></button>
          </span>
        </div>)}
      </div>
      <Button variant="primary" icon="check" disabled={!kept.length} onClick={() => { onApply(kept); close() }}>{t('Add to my gym')}</Button>
    </> : <div className="empty">{t('Nothing recognised. Try closer, brighter photos.')}</div>}
    <div style={{ height: 6 }} />
    <Button variant="ghost" onClick={() => setFound(null)}>{t('Back')}</Button>
  </div>

  return <div className="gs">
    <h3>{t('Build from photos')}</h3>
    <div className="muted small gs-lead">{t('Take or choose photos of your gym and AI lists its equipment. You check the list before anything is saved.')}</div>
    <div className="gs-shots">
      {images.map((src, i) => <span key={i} className="gs-shot"><img src={src} alt="" />
        <button type="button" aria-label={t('Remove')} disabled={busy} onClick={() => setImages(v => v.filter((_, k) => k !== i))}><Icon name="xmark" /></button>
      </span>)}
      {images.length < MAX_SCAN && <button type="button" className="gs-add" disabled={busy} onClick={() => file.current?.click()}>
        <Icon name="plus" /><span>{t('Add photos')}</span>
      </button>}
    </div>
    <input ref={file} type="file" accept="image/*" multiple hidden onChange={pick} />
    <div className="dim small gs-note">{t('Up to {0} photos. They go to our AI to read the equipment and are not kept.', MAX_SCAN)}</div>
    <Button variant="primary" disabled={!images.length || busy} onClick={run}>{busy ? t('Reading your photos…') : t('Find equipment')}</Button>
    <div style={{ height: 6 }} />
    <Button variant="ghost" disabled={busy} onClick={close}>{t('Cancel')}</Button>
  </div>
}
