// The Message Center: one place for your AI coach, the real people you train with and notices
// from gmygym. A collapsed pane on the left keeps them one tap away and opens to show names. AI
// and real people are always marked apart.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { t } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import Icon from '../components/Icon.jsx'
import BrandMark from '../components/BrandMark.jsx'
import { CoachAvatar } from '../components/CoachPicker.jsx'
import { AddSheet, AdminSheet, ProSheet, roleLabel } from '../components/MessageSheets.jsx'
import { personaCard, personaIdOf, PERSONA_IDS } from '../lib/coach-personas.js'
import { agentOn } from '../lib/agent-api.js'
import { msgThreads, proGet } from '../lib/messages-api.js'
import { fitToVisibleScreen, readLastChat, recentChatPath, rememberChat } from '../lib/message-center.js'
import { aiAllowed } from '../lib/profile-complete.js'
import { CONSENT_VERSION } from '../lib/coach.js'
import AgentChat from './AgentChat.jsx'
import MessageThread from './MessageThread.jsx'
import '../coach.css'
import '../agent.css'
import '../messages.css'
import { useDuo } from '../lib/duo.js'

const initial = n => String(n || '?').trim().charAt(0).toUpperCase()

function Item({ on, avatar, name, sub, badge, unread, onClick }) {
  return <button type="button" className={'mc-item' + (on ? ' on' : '')} onClick={onClick} aria-label={unread ? `${name}, ${unread}` : name} aria-current={on ? 'page' : undefined}>
    <span className="mc-item-av">{avatar}{unread > 0 && <i className="mc-dot">{unread > 9 ? '9+' : unread}</i>}</span>
    <span className="mc-item-m"><b>{name}{badge}</b>{sub && <small>{sub}</small>}</span>
  </button>
}

export default function MessageCenter() {
  const { kind, id } = useParams()
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const user = useStore(s => s.user)
  const config = useStore(s => s.config)
  const openSheet = useUI(s => s.openSheet)
  const [threads, setThreads] = useState([])
  const [isPro, setIsPro] = useState(false)
  // The list stays folded to avatars until it is asked for.
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const ai = agentOn({ user, config, S })
  const c = personaCard(personaIdOf(S))
  const load = useCallback(() => msgThreads().then(r => setThreads(r.threads || [])).catch(() => {}).finally(() => setLoaded(true)), [])
  useEffect(() => {
    document.body.classList.add('in-mc')
    const stop = fitToVisibleScreen()
    return () => { stop(); document.body.classList.remove('in-mc') }
  }, [])
  useEffect(() => {
    load()
    proGet().then(r => setIsPro(r.pro?.status === 'approved')).catch(() => {})
    const iv = setInterval(() => { if (document.visibilityState === 'visible') load() }, 15000)
    return () => clearInterval(iv)
  }, [load])
  // The button opens the most recent chat, not an empty page.
  useEffect(() => {
    if (kind || !loaded) return
    // Before AI is allowed a coach's chat only leads to AI Settings: this page opens on people, notices or itself.
    const to = recentChatPath({ threads, last: readLastChat(user?.id), coaches: ai && aiAllowed(S, CONSENT_VERSION) ? PERSONA_IDS : [], persona: personaIdOf(S) })
    if (to) nav(to, { replace: true })
  }, [kind, loaded])
  useEffect(() => { if (kind && id) rememberChat(user?.id, kind, id) }, [kind, id, user?.id])
  // On the folded iPhone Duo the list stands in the side strip on the right (duo.css) and opens to the left: a list
  // icon, not an arrow, so it is not taken for Back above it.
  const duoRight = useDuo().pose === 'closed'
  const go = path => { nav(path, { replace: !!kind }); setOpen(false) }
  const openThread = tid => { load(); go('/messages/t/' + tid) }
  const care = threads.filter(x => x.kind === 'care'), people = threads.filter(x => x.kind === 'direct'), notice = threads.find(x => x.kind === 'notice')
  const add = () => openSheet(close => <AddSheet close={close} isPro={isPro} onJoined={openThread} />)
  const pro = () => openSheet(close => <ProSheet close={close} onOpenThread={openThread} />)
  const admin = () => openSheet(() => <AdminSheet />)
  const person = (x, cls = '') => <Item key={x.id} on={kind === 't' && Number(id) === x.id} unread={x.unread} name={x.name} onClick={() => go('/messages/t/' + x.id)}
    avatar={<span className={'mc-av ' + cls}>{initial(x.name)}</span>} sub={x.last?.text || (x.care ? roleLabel(x.care.role) : '')}
    badge={x.care ? <span className="mc-badge pro">{x.care.iAm === 'pro' ? t('Client') : roleLabel(x.care.role)}</span> : null} />
  return <div className="mc">
    {open && <button type="button" className="mc-scrim" aria-label={t('Close')} onClick={() => setOpen(false)} />}
    <aside className={'mc-pane' + (open ? ' open' : '')} aria-label={t('Message Center')}>
      <div className="mc-pane-top">
        <button type="button" className="mc-tool" data-back="/home" onClick={() => nav('/home')} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
        <b className="mc-pane-title">{t('Message Center')}</b>
        <button type="button" className="mc-tool mc-toggle" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-label={open ? t('Collapse') : t('Expand')}><Icon name={open ? 'xmark' : duoRight ? 'list' : 'chevronRight'} /></button>
      </div>
      <div className="mc-scroll">
        {ai && <><div className="mc-sec">{t('Your coach')}</div>
          <Item on={kind === 'ai'} name={c.name} sub={t('Training')} avatar={<CoachAvatar id={c.id} size={40} />} badge={<span className="mc-badge ai">AI</span>} onClick={() => go('/messages/ai/' + c.id)} /></>}
        {care.length > 0 && <><div className="mc-sec">{t('Trainers and clients')}</div>{care.map(x => person(x, 'pro'))}</>}
        {people.length > 0 && <><div className="mc-sec">{t('People')}</div>{people.map(x => person(x))}</>}
        {notice && <><div className="mc-sec">gmygym</div>
          <Item on={kind === 't' && Number(id) === notice.id} name={t('Notices')} unread={notice.unread} sub={notice.last?.text} avatar={<BrandMark size={40} />} onClick={() => go('/messages/t/' + notice.id)} /></>}
      </div>
      <div className="mc-pane-end">
        <Item name={t('New conversation')} avatar={<span className="mc-av add"><Icon name="plus" /></span>} onClick={add} />
        <Item name={t('Trainer account')} avatar={<span className="mc-av tool"><Icon name="clipboard" /></span>} onClick={pro} />
        {user?.admin && <Item name={t('Admin')} avatar={<span className="mc-av tool"><Icon name="shield" /></span>} onClick={admin} />}
      </div>
    </aside>
    <main className="mc-main">
      {kind === 'ai' && ai ? <AgentChat key={id} embedded coach={id} />
        : kind === 't' ? <MessageThread id={Number(id)} onChanged={load} />
          : !loaded ? <div className="sp-empty">{t('Loading…')}</div> : <div className="mc-empty">
            <BrandMark size={64} />
            <h2>{t('Message Center')}</h2>
            <p className="muted">{t('Your AI coach, the real people you train with, and notices from gmygym.')}</p>
            <div className="mc-legend"><span><i className="mc-badge ai">AI</i> {t('An AI coach. It can be wrong and is not medical advice.')}</span><span><i className="mc-badge pro">{t('Coach')}</i> {t('A real trainer or dietitian.')}</span></div>
            {ai && <button type="button" className="btn primary" onClick={() => go('/messages/ai/' + personaIdOf(S))}>{t('Open my coach')}</button>}
          </div>}
    </main>
  </div>
}
