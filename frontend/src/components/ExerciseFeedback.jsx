import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { feedbackOf, withThumb, withFeedback, COMMENT_MAX } from '../lib/exercise-feedback.js'
import { anim3dFor, canPlay3dHere } from '../lib/anim3d.js'
import { Button } from './ui.jsx'
import Icon from './Icon.jsx'

const ui = () => useUI.getState()

// Under the exercise's picture on the detail sheet: a thumbs up or down and, for an exercise drawn in
// 3D, a switch between the 3D movement and the original clip (lib/exercise-feedback.js). A thumb opens
// a comment box right away, one tap to skip, so most ratings come with a word on what looked right or
// wrong: that is what the animations are improved from. A thumbs down while the 3D movement shows
// also switches to the original clip.
export default function ExerciseFeedback({ ex }) {
  const entry = useStore(s => s.S.exFeedback?.[ex.id])
  const f = feedbackOf({ exFeedback: { [ex.id]: entry } }, ex.id)
  const update = useStore(s => s.update)
  const has3d = !!anim3dFor(ex) && canPlay3dHere() && !!ex.gif
  // the rating is about what is on screen: the 3D movement while someone has 3D on (components/Media.jsx)
  const on3d = useUI(s => has3d && !!s.view3d?.[ex.id])
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(f?.c || '')
  if (ex.custom || ex.missing) return null
  const thumb = v => {
    const taking = f?.v === v
    update(s => { s.exFeedback = withThumb(s, ex.id, v, { on3d }) })
    if (taking) { setOpen(false); return }
    setText(f?.c || '')
    setOpen(true)
    if (v === -1 && on3d) { useUI.getState().set3d(ex.id, false); ui().toast(t('Thanks. Showing the original clip instead.')) }
  }
  const send = () => {
    update(s => { s.exFeedback = withFeedback(s, ex.id, { c: text.trim() }) })
    setOpen(false)
    ui().toast(t('Thanks for your feedback.'))
  }
  return <div className="exfb">
    <div className="exfb-row">
      <span className="small dim exfb-q">{t('Rate this exercise')}</span>
      <button type="button" className={'iconbtn exfb-t' + (f?.v === 1 ? ' on up' : '')} aria-pressed={f?.v === 1}
        aria-label={t('Thumbs up')} onClick={() => thumb(1)}><Icon name="thumbUp" /></button>
      <button type="button" className={'iconbtn exfb-t' + (f?.v === -1 ? ' on down' : '')} aria-pressed={f?.v === -1}
        aria-label={t('Thumbs down')} onClick={() => thumb(-1)}><Icon name="thumbDown" /></button>
    </div>
    {open && f?.v ? <div className="exfb-edit">
      <textarea className="input" rows={3} maxLength={COMMENT_MAX} value={text} autoFocus aria-label={t('Your comment')}
        placeholder={f.v === 1 ? t('What do you like about it? (optional)') : t('What looks wrong or does not work? (optional)')}
        onChange={e => setText(e.target.value)} />
      <div className="row" style={{ gap: 8, marginTop: 6 }}>
        <Button size="sm" variant="primary" onClick={send} disabled={!text.trim()}>{t('Send')}</Button>
        <Button size="sm" variant="plain" onClick={() => setOpen(false)}>{t('Skip')}</Button>
      </div>
    </div> : f?.c ? <button type="button" className="small exfb-said" aria-label={t('Your comment')}
      onClick={() => { setText(f.c); setOpen(true) }}>{f.c}</button> : null}
  </div>
}
