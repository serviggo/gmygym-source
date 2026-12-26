// What someone likes and wants, in their own words (api/coach/core/life.js). They and their
// coaches both read and edit it; a coach's edit is a card in the chat that can be reverted.
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { t } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { aboutOf, setAbout } from '../../../api/coach/core/life.js'
import { featureOn } from '../lib/coach-features.js'
import Icon from '../components/Icon.jsx'
import { Button, Row, Section, Segmented, TextArea, TextField } from '../components/ui.jsx'
import '../agent.css'

function ListEditor({ field, title, icon, tint, hint, values }) {
  const update = useStore(s => s.update)
  const [draft, setDraft] = useState('')
  const add = () => {
    const v = draft.trim()
    if (!v) return
    update(s => { setAbout(s, field, [...aboutOf(s)[field], v]) })
    setDraft('')
  }
  return <Section title={title}>
    <div className="am-box">
      {values.length > 0 && <div className="am-chips">
        {values.map(v => <span key={v} className="am-chip"><span>{v}</span>
          <button type="button" aria-label={t('Remove {0}', v)} onClick={() => update(s => { setAbout(s, field, aboutOf(s)[field].filter(x => x !== v)) })}><Icon name="xmark" /></button>
        </span>)}
      </div>}
      <form className="am-add" onSubmit={e => { e.preventDefault(); add() }}>
        <span className="lrow-i" style={{ '--tint': tint }} aria-hidden="true"><Icon name={icon} /></span>
        <TextField value={draft} maxLength={80} placeholder={hint} aria-label={title} enterKeyHint="done" onChange={e => setDraft(e.target.value)} />
        <Button size="sm" variant="tinted" type="submit" disabled={!draft.trim()}>{t('Add')}</Button>
      </form>
    </div>
  </Section>
}

export default function AboutMe() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const about = aboutOf(S)
  const [notes, setNotes] = useState(about.notes)
  const lifeOn = useStore(s => featureOn(s, 'life'))
  const surprisesOn = useStore(s => featureOn(s, 'surprises'))
  const lists = [
    ['interests', t('Interests'), 'sparkles', 'var(--purple)', t('Science, travel, cooking')],
    ['hobbies', t('Hobbies'), 'palette', 'var(--pink)', t('Chess, hiking, photography')],
    ['books', t('Books you love'), 'note', 'var(--orange)', t('A book or an author')],
    ['movies', t('Movies you love'), 'play', 'var(--red)', t('A film or a director')],
    ['series', t('Series you love'), 'layout', 'var(--indigo)', t('A series')],
    ['music', t('Music you love'), 'speaker', 'var(--teal)', t('An artist or a genre')],
    ['goals', t('What matters to you'), 'target', 'var(--green)', t('More time outdoors')],
    ['avoid', t('Things to avoid'), 'warning', 'var(--yellow)', t('Horror films, spoilers')],
  ]
  if (!lifeOn) return <Navigate to="/profile" replace />
  return <div className="narrow">
    <div className="chat-hdr">
      <button className="iconbtn" data-back="/profile" onClick={() => nav(-1)} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
      <div className="grow"><h1>{t('About me')}</h1></div>
    </div>
    <p className="am-lead">{t('Tell your coach what you enjoy, so its ideas fit you. You and your coach can both edit this, and you can revert any coach change in the chat.')}</p>
    {surprisesOn && <Section title={t('Surprises from your coach')} footer={t('Now and then, your coach sends one small idea, like a film, a book or a walk. At most one a day, and never required.')}>
      <div className="am-box"><Segmented value={about.surprises} onChange={v => update(s => { setAbout(s, 'surprises', v) })}
        options={[{ value: 'off', label: t('Off') }, { value: 'sometimes', label: t('Sometimes') }, { value: 'often', label: t('Often') }]} /></div>
    </Section>}
    {lists.map(([field, title, icon, tint, hint]) => <ListEditor key={field} field={field} title={title} icon={icon} tint={tint} hint={hint} values={about[field]} />)}
    <Section title={t('Anything else')}>
      <div className="am-box"><TextArea rows={3} maxLength={600} value={notes} aria-label={t('Anything else')} placeholder={t('Your routine, family, what cheers you up')}
        onChange={e => setNotes(e.target.value)} onBlur={() => { if (notes.trim() !== about.notes) update(s => { setAbout(s, 'notes', notes) }) }} /></div>
    </Section>
    <Section><Row icon="calendar" iconTint="var(--indigo)" title={t('Your day')} accessory="chevron" onClick={() => nav('/day')} /></Section>
  </div>
}
