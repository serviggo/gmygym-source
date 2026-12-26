// Chat with one of your coaches (api/agent/): each keeps its own conversation with you, over one
// shared plan. Photos go along, shrunk first. The
// answer is written on the server; this screen polls while the coach is thinking.
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { t, getLang } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { featureOn } from '../lib/coach-features.js'
import { useUI } from '../store/useUI.js'
import Icon from '../components/Icon.jsx'
import { Button } from '../components/ui.jsx'
import { CoachAvatar } from '../components/CoachPicker.jsx'
import { personaCard, personaIdOf, PERSONA_IDS } from '../lib/coach-personas.js'
import { agentMessages, agentSend, agentImage, attachmentPath } from '../lib/agent-api.js'
import { groupByDay, mergeMessages, shrinkImage, MAX_IMAGES, takeChatDraft } from '../lib/agent-chat.js'
import '../agent.css'
import { profileComplete, aiAllowed } from '../lib/profile-complete.js'
import { syncCoachHealth } from '../lib/health-coach.js'
import { CoachProposal } from './CoachChat.jsx'
import AgentCard from '../components/AgentCard.jsx'
import MessageFile from '../components/MessageFile.jsx'
import { scrollChatToEnd, watchEndPull } from '../lib/message-center.js'
import { CONSENT_VERSION } from '../lib/coach.js'

const FAST_MS = 1200, SLOW_MS = 15000
const said = e => (e && e.status === 402 ? (e.data?.code === 'credits' ? t('You are out of AI credits for now. See Membership in your profile.') : t('The AI coach is part of Pro. See Membership in your profile.')) : (e && e.status && e.message) || t('The server didn’t answer. Try again in a moment.'))

function Photo({ id }) {
  const [src, setSrc] = useState(null)
  useEffect(() => { let gone = false; agentImage(attachmentPath(id)).then(u => { if (!gone) setSrc(u) }).catch(() => {}); return () => { gone = true } }, [id])
  return src ? <img className="ag-img" src={src} alt="" /> : <span className="ag-img ag-img-wait" />
}


// What the coach did to reach an answer: live while it works, folded away under the reply after.
const StepList = ({ steps }) => <ol className="ag-step-list">
  {steps.map((s, i) => <li key={i} className={s.done === false ? 'now' : ''}><span className="ag-step-dot" /><span>{s.say || t('Checking your records')}</span></li>)}
</ol>

export default function AgentChat({ embedded = false, coach: chosen = null }) {
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const S = useStore(s => s.S)
  const photosOn = useStore(s => featureOn(s, 'photos'))
  const { coach: fromPath } = useParams()
  const wanted = chosen || fromPath
  const coachId = PERSONA_IDS.includes(wanted) ? wanted : personaIdOf(S)
  const coach = personaCard(coachId)
  const here = useRef(coachId)
  here.current = coachId
  const [msgs, setMsgs] = useState(null)
  const [thinking, setThinking] = useState(false)
  const [steps, setSteps] = useState([])
  // The suggested questions: out of the way until one more scroll at the end of the chat.
  const [ideasOpen, setIdeasOpen] = useState(false)
  const list = useRef(null)
  const [text, setText] = useState(() => takeChatDraft())
  const [pics, setPics] = useState([])
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)
  const end = useRef(null)
  const file = useRef(null)
  const timer = useRef(null)
  const seenChange = useRef(null)
  const allowed = aiAllowed(S, CONSENT_VERSION)

  const pull = async () => {
    try {
      const asked = coachId
      const r = await agentMessages(asked)
      if (here.current !== asked) return r       // moved to another coach's chat meanwhile
      setMsgs(m => mergeMessages(m, r.messages))
      setThinking(!!r.thinking)
      setSteps(r.thinking ? r.steps || [] : [])
      setError(null)
      return r
    } catch (e) { setError(said(e)); return null }
  }
  useEffect(() => {
    if (!allowed) return
    setMsgs(null); setSteps([]); setThinking(false); setIdeasOpen(false); seenChange.current = null
    syncCoachHealth().catch(() => {})
    let stop = false
    const loop = async () => { const r = await pull(); if (stop) return; timer.current = setTimeout(loop, r?.thinking ? FAST_MS : SLOW_MS) }
    loop()
    return () => { stop = true; clearTimeout(timer.current) }
  }, [allowed, coachId])
  useEffect(() => { scrollChatToEnd(end.current) }, [msgs?.length, thinking, steps.length])

  const addPics = async e => {
    const files = [...(e.target.files || [])].slice(0, MAX_IMAGES - pics.length)
    e.target.value = ''
    try { const urls = await Promise.all(files.map(f => shrinkImage(f))); setPics(p => [...p, ...urls].slice(0, MAX_IMAGES)) } catch { toast(t('That photo could not be read.')) }
  }
  const send = async preset => {
    const body = (typeof preset === 'string' ? preset : text).trim()
    if ((!body && !pics.length) || sending) return
    setSending(true)
    try {
      await agentSend(body, pics, coachId)
      setText(''); setPics([]); setThinking(true); setIdeasOpen(false)
      clearTimeout(timer.current)
      const again = async () => { const r = await pull(); timer.current = setTimeout(again, r?.thinking ? FAST_MS : SLOW_MS) }
      timer.current = setTimeout(again, 600)
    } catch (e) { toast(said(e)) }
    setSending(false)
  }

  // A coach applied a change itself: this device reads the plan now rather than at the next sync.
  const applied = (msgs || []).flatMap(m => m.cards || []).filter(c => c.status === 'accepted').map(c => c.id).join()
  useEffect(() => {
    if (seenChange.current != null && seenChange.current !== applied) useStore.getState().pullState?.()
    if (msgs) seenChange.current = applied
  }, [applied])
  // A decided card comes back with its new status, on every message in view.
  const reload = async () => { const r = await agentMessages(coachId); if (here.current === coachId) setMsgs(r.messages) }

  const hasList = !!msgs
  useEffect(() => {
    if (!embedded || !hasList || !list.current) return
    return watchEndPull(list.current, { onPull: () => { setIdeasOpen(true); pull() }, onAway: () => setIdeasOpen(false) })
  }, [embedded, hasList, coachId])
  useEffect(() => { if (ideasOpen && list.current) list.current.scrollTop = list.current.scrollHeight }, [ideasOpen])

  const days = groupByDay(msgs || [])
  // AI is the person's to switch on: without their go-ahead there is no chat, only the place to give it.
  if (!allowed) return <Navigate to="/settings/ai" replace />
  // Nothing to talk about until the coach knows who it is talking to (lib/profile-complete.js).
  if (!profileComplete(S, CONSENT_VERSION)) return <div className="narrow chat ag">
    <div className="chat-hdr">
      <button className="iconbtn" data-back="/home" onClick={() => nav(-1)} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
      <CoachAvatar id={coach.id} size={40} />
      <div className="grow"><h1>{coach.name} <span className="chat-kind">{coach.kind}</span></h1></div>
    </div>
    <div className="card prof-todo"><b>{t('Finish your profile first, then {0} can coach you here.', coach.name)}</b>
      <div style={{ marginTop: 10 }}><Button variant="primary" icon="person" onClick={() => nav('/profile?then=chat')}>{t('Open my profile')}</Button></div></div>
  </div>
  const chips = !thinking && !sending && !text && !pics.length
  const aiIdeas = (msgs || []).at(-1)?.role === 'assistant' ? (msgs || []).at(-1).suggestions : null
  const ideas = aiIdeas?.length ? aiIdeas : [t('Review my training'), t('Build my plan')]
  // A chat with nothing in it yet has nothing to scroll: there they simply show.
  const ideasShown = !embedded || ideasOpen || (!!msgs && !msgs.length)
  return <div className={'narrow chat ag' + (pics.length ? ' with-pics' : '') + (chips ? ' with-chips' : '')}>
    <div className="chat-hdr">
      {!embedded && <button className="iconbtn" data-back="/home" onClick={() => nav(-1)} aria-label={t('Back')}><Icon name="chevronLeft" /></button>}
      <CoachAvatar id={coach.id} size={40} />
      <div className="grow">
        <h1>{coach.name} <span className="mc-badge ai">AI</span> <span className="chat-kind">{coach.kind}</span></h1>
        <div className={'chat-st' + (thinking ? ' live' : '')}>{thinking ? t('typing…') : t('here for you')}</div>
      </div>
      <button className="iconbtn" onClick={() => nav('/coach/plan-history')} aria-label={t('Plan history')}><Icon name="history" /></button>
      <button className="iconbtn" onClick={() => nav('/coach/activity')} aria-label={t('Agent activity')}><Icon name="clipboard" /></button>
    </div>
    <div className="ag-note"><Icon name="warning" /> {t('AI can be wrong and is not medical advice. If you feel unwell, stop and get help.')}</div>
    <div className="msgs" ref={list}>
      {error && <div className="msg coach"><div className="bub">{error}</div></div>}
      {msgs && !msgs.length && !error && <div className="msg coach"><div className="bub">{t('Hi, I’m {0}. Ask me anything about your training, food, water or sleep, send me a photo of your meal or your form, or ask me to remind you of something.', coach.name)}</div></div>}
      {days.map(d => <div key={d.day} className="ag-day">
        <div className="ag-day-h">{new Date(d.day + 'T12:00:00').toLocaleDateString(getLang(), { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        {d.messages.map(m => <div key={m.id} className={'msg ' + (m.role === 'user' ? 'user' : 'coach')}>
          <div className="bub">
            {(m.images || []).length > 0 && <div className="ag-imgs">{m.images.map(id => <Photo key={id} id={id} />)}</div>}
            {m.steps?.length > 0 && <details className="ag-steps"><summary>{t('How I worked this out ({0})', m.steps.length)}</summary><StepList steps={m.steps} /></details>}
            {m.text && <div className="ag-text">{m.text}</div>}
            {m.files?.length > 0 && <div className="mc-files">{m.files.map(f => <MessageFile key={f.id} file={f} />)}</div>}
          </div>
          {(m.cards || []).map(c => <AgentCard key={c.id + c.status} card={c} onChanged={reload} />)}
          <span className="ag-time">{new Date(m.at).toLocaleTimeString(getLang(), { hour: '2-digit', minute: '2-digit' })}</span>
        </div>)}
      </div>)}
      <CoachProposal />
      {thinking && <div className="msg coach">
        {steps.length > 0 && <div className="bub ag-steps live"><StepList steps={steps} /></div>}
        <div className="bub ag-typing"><span /><span /><span /></div>
      </div>}
      <div ref={end} />
    </div>
    <div className="ag-compose">
      {chips && embedded && !ideasShown && <button type="button" className="ag-ideas-grab" onClick={() => { setIdeasOpen(true); pull() }} aria-label={t('Suggested questions')}><i /></button>}
      {chips && ideasShown && <div className="chips-row ag-ideas">
        {ideas.map((q, i) => <button key={q} type="button" className="qchip" onClick={() => send(q)}><Icon name={i === 1 && !aiIdeas ? 'wrench' : 'sparkles'} />{q}</button>)}
      </div>}
      {pics.length > 0 && <div className="ag-pics">{pics.map((u, i) => <span key={i} className="ag-pic"><img src={u} alt="" /><button type="button" aria-label={t('Remove')} onClick={() => setPics(p => p.filter((_, k) => k !== i))}><Icon name="xmark" /></button></span>)}</div>}
      <div className="ag-row">
{photosOn && <button type="button" className="iconbtn" onClick={() => file.current?.click()} disabled={pics.length >= MAX_IMAGES} aria-label={t('Add a photo')}><Icon name="camera" /></button>}
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={addPics} />
        <textarea className="ag-in" rows={1} value={text} maxLength={4000} placeholder={t('Message {0}…', coach.name)} aria-label={t('Message {0}…', coach.name)}
          onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
        <button type="button" className="ag-send" onClick={send} disabled={sending || (!text.trim() && !pics.length)} aria-label={t('Send')}><Icon name="arrowUp" /></button>
      </div>
    </div>
  </div>
}
