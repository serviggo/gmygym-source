// Help and support (lib/support.js, lib/support-api.js; the server is api/support/): the
// questions asked most, searchable, and the way to write to the team when they don't answer it.
// A signed-in person on a server with a database sends a request and follows the conversation
// here; anyone else gets the support email. The team answers in the admin cockpit, and an
// answer arrives as a push notification that opens the request.
//
//   /help              the help centre: search, the questions by topic, contact, my requests
//   /help/new          a new request: what about, subject, message, screenshots, device details
//   /help/ticket/:id   one request: the conversation, write again, mark solved, rate
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom'
import { t, tn, getLang } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { Section, Row, Button, TextField, TextArea, SearchField, Switch } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import CardHead from '../components/CardHead.jsx'
import { fmtAgo } from '../lib/format.js'
import { MOBILE } from '../lib/mobile.js'
import { COMPANY, APP_NAME, supportMail } from '../lib/brand.js'
import { shrinkImage } from '../lib/agent-chat.js'
import { CATEGORIES, categoryLabel, categoryOf, statusLabel, LIMITS, newRequestProblem, systemLine, deviceDetails, FAQ, FAQ_TOPICS, searchFaq } from '../lib/support.js'
import { supportOn, myTickets, myTicket, newTicket, replyTicket, setTicketStatus, rateTicket, supportImage } from '../lib/support-api.js'
import '../support.css'

const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev'
const DRAFT = 'support_draft_v1'
const when = iso => { const d = new Date(iso); return Date.now() - d < 7 * 86400000 ? fmtAgo(d.getTime()) : d.toLocaleDateString(getLang(), { day: 'numeric', month: 'short', year: 'numeric' }) }

function Head({ title, back, sub }) {
  const nav = useNavigate()
  return <div className="hdr">
    <button className="iconbtn" data-back={back} onClick={() => ((window.history.state?.idx || 0) > 0 ? nav(-1) : nav(back, { replace: true }))} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
    <div style={{ flex: 1, marginInlineStart: 12, minWidth: 0 }}><h1 className="sup-h1">{title}</h1>{sub && <div className="sup-hsub">{sub}</div>}</div>
  </div>
}

export function StatusPill({ status, unread }) {
  return <span className={'sup-pill ' + status + (unread ? ' new' : '')}>{unread ? t('New reply') : statusLabel(status)}</span>
}

/** One question, folded until tapped. */
function Faq({ f, open, onToggle }) {
  return <div className={'sup-faq' + (open ? ' open' : '')} id={'faq-' + f.id}>
    <button type="button" className="sup-faq-q" aria-expanded={open} onClick={onToggle}>
      <span>{f.q()}</span><Icon name={open ? 'chevronUp' : 'chevronDown'} />
    </button>
    {open && <p className="sup-faq-a">{f.a()}</p>}
  </div>
}

/** A screenshot of the conversation, fetched with the session. */
function Shot({ id, admin = false }) {
  const [src, setSrc] = useState(null)
  useEffect(() => { let gone = false, url = null; supportImage(id, admin).then(u => { url = u; if (!gone) setSrc(u); else URL.revokeObjectURL(u) }).catch(() => {}); return () => { gone = true; if (url) URL.revokeObjectURL(url) } }, [id, admin])
  return src ? <a className="sup-shot" href={src} target="_blank" rel="noopener"><img src={src} alt={t('Screenshot')} /></a> : <span className="sup-shot wait" />
}

/** Screenshots chosen for a message: thumbnails with a ×, and the button that adds one. */
function ShotPicker({ pics, setPics }) {
  const toast = useUI(s => s.toast)
  const file = useRef(null)
  const add = async e => {
    const files = [...(e.target.files || [])].slice(0, LIMITS.images - pics.length)
    e.target.value = ''
    try { const urls = await Promise.all(files.map(f => shrinkImage(f, 1600, 0.82))); setPics(p => [...p, ...urls].slice(0, LIMITS.images)) } catch { toast(t('That picture could not be read.')) }
  }
  return <div className="sup-pics">
    {pics.map((u, i) => <span key={i} className="sup-pic"><img src={u} alt="" /><button type="button" aria-label={t('Remove')} onClick={() => setPics(p => p.filter((_, j) => j !== i))}><Icon name="xmark" /></button></span>)}
    {pics.length < LIMITS.images && <button type="button" className="sup-addpic" onClick={() => file.current?.click()}><Icon name="camera" /><span>{t('Add a screenshot')}</span></button>}
    <input ref={file} type="file" accept="image/*" multiple hidden onChange={add} />
  </div>
}

/* ============================== the help centre ============================== */

export function HelpPage() {
  const nav = useNavigate()
  const loc = useLocation()
  const [params] = useSearchParams()
  const user = useStore(s => s.user)
  const config = useStore(s => s.config)
  const on = supportOn({ user, config })
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(() => params.get('faq') || null)
  const [tickets, setTickets] = useState(null)
  useEffect(() => { if (on) myTickets().then(r => setTickets(r.tickets || [])).catch(() => setTickets([])) }, [on])
  // From a question on Home: open on it.
  useEffect(() => { if (params.get('faq')) setTimeout(() => document.getElementById('faq-' + params.get('faq'))?.scrollIntoView({ block: 'center' }), 50) }, [])
  const found = useMemo(() => searchFaq(q), [q])
  const toggle = id => setOpen(o => (o === id ? null : id))
  const from = loc.state?.from || ''
  const write = () => nav('/help/new', { state: { from } })

  return <div className="narrow sup">
    <Head title={t('Help and support')} back="/home" />
    <div className="card sup-hero">
      <h2>{t('How can we help?')}</h2>
      <SearchField value={q} onChange={e => setQ(e.target.value)} onClear={() => setQ('')} placeholder={t('Search the questions')} aria-label={t('Search the questions')} />
    </div>

    {q.trim() ? <Section title={tn('{0} answer', '{0} answers', found.length)} footer={found.length ? null : t('Nothing found. Write to us and we’ll help you directly.')}>
      {found.map(f => <Faq key={f.id} f={f} open={open === f.id} onToggle={() => toggle(f.id)} />)}
    </Section> : FAQ_TOPICS.map(topic => <Section key={topic.id} title={topic.title()} className="sup-topic">
      {FAQ.filter(f => f.topic === topic.id).map(f => <Faq key={f.id} f={f} open={open === f.id} onToggle={() => toggle(f.id)} />)}
    </Section>)}

    <Section title={t('Still need help?')} footer={on ? t('We read every message and answer here. You get a notification when we reply.') : null}>
      {on ? <Row icon="pencil" iconTint="var(--acc)" title={t('Contact us')} subtitle={t('Report a problem, ask a question or share an idea')} accessory="chevron" onClick={write} />
        : COMPANY && <Row icon="envelope" iconTint="var(--blue)" title={t('Email us')} subtitle={COMPANY.email} accessory="chevron"
          onClick={() => { window.location.href = supportMail(APP_NAME + ' v' + VERSION) }} />}
      {!on && !user && <Row icon="person" iconTint="var(--teal)" title={t('Sign in to send a request and follow our answer in the app.')} />}
    </Section>

    {on && tickets && tickets.length > 0 && <Section title={t('My requests')}>
      {tickets.map(tk => <button key={tk.id} type="button" className={'lrow tap sup-trow' + (tk.unread ? ' unread' : '')} onClick={() => nav('/help/ticket/' + tk.id)}>
        <span className="lrow-i" style={{ '--tint': categoryOf(tk.category).tint }}><Icon name={categoryOf(tk.category).icon} /></span>
        <span className="lrow-m">
          <span className="lrow-t">{tk.subject}</span>
          <span className="lrow-s">{tk.ref} · {when(tk.updated)}</span>
        </span>
        <StatusPill status={tk.status} unread={tk.unread} />
        <Icon name="chevronRight" className="lrow-c" />
      </button>)}
    </Section>}
    {on && COMPANY && <p className="sect-f sup-mail">{t('You can also email us at {0}.', COMPANY.email)}</p>}
  </div>
}

/* ============================== a new request ============================== */

const PROMPTS = {
  problem: () => t('What did you do, what happened, and what did you expect to happen?'),
  question: () => t('What would you like to know?'),
  idea: () => t('What would you like the app to do, and what would it help you with?'),
  feedback: () => t('Tell us what you like and what could be better.'),
  billing: () => t('Tell us what happened with your plan or payment. Please don’t send card numbers.'),
  account: () => t('Tell us what you need with your account.'),
}

export function NewRequestPage() {
  const nav = useNavigate()
  const loc = useLocation()
  const toast = useUI(s => s.toast)
  const S = useStore(s => s.S)
  const user = useStore(s => s.user)
  const config = useStore(s => s.config)
  const saved = useMemo(() => { try { return JSON.parse(localStorage.getItem(DRAFT) || 'null') || {} } catch { return {} } }, [])
  const [category, setCategory] = useState(saved.category || loc.state?.category || '')
  const [subject, setSubject] = useState(saved.subject || '')
  const [body, setBody] = useState(saved.body || '')
  const [pics, setPics] = useState([])
  const [device, setDevice] = useState(true)
  const [showDevice, setShowDevice] = useState(false)
  const [busy, setBusy] = useState(false)
  // A half-written request survives leaving the page (not its screenshots: too big to keep).
  useEffect(() => { try { localStorage.setItem(DRAFT, JSON.stringify({ category, subject, body })) } catch {} }, [category, subject, body])
  const details = useMemo(() => deviceDetails({ version: VERSION, mobile: MOBILE, lang: getLang(), unit: S.unit, page: loc.state?.from || '' }), [])
  if (!supportOn({ user, config })) return <div className="narrow sup"><Head title={t('Contact us')} back="/help" /><Section><Row title={t('Sign in to send a request and follow our answer in the app.')} /></Section></div>

  const send = async () => {
    const problem = newRequestProblem({ category, subject, body })
    if (problem) { toast(problem); return }
    setBusy(true)
    try {
      const r = await newTicket({ category, subject, body, images: pics, context: device ? details : {} })
      try { localStorage.removeItem(DRAFT) } catch {}
      toast(t('Thank you. We got your message.'))
      nav('/help/ticket/' + r.ticket.id, { replace: true })
    } catch (e) {
      toast(e?.status === 429 ? t('You’ve sent a lot of requests today. Please add to one that is open.') : e?.status === 413 ? t('The screenshots are too large. Try fewer.') : t('Your message could not be sent. Check your connection and try again.'))
    }
    setBusy(false)
  }

  return <div className="narrow sup">
    <Head title={t('Contact us')} back="/help" />
    <Section title={t('What is it about?')}>
      <div className="sup-cats" role="radiogroup" aria-label={t('What is it about?')}>
        {CATEGORIES.map(c => <button key={c.id} type="button" role="radio" aria-checked={category === c.id} className={'sup-cat' + (category === c.id ? ' on' : '')} onClick={() => setCategory(c.id)}>
          <span className="lrow-i" style={{ '--tint': c.tint }}><Icon name={c.icon} /></span><span>{categoryLabel(c.id)}</span>
        </button>)}
      </div>
    </Section>
    <Section title={t('Subject')}>
      <div className="sup-field"><TextField value={subject} maxLength={LIMITS.subject} onChange={e => setSubject(e.target.value)} placeholder={t('In a few words')} aria-label={t('Subject')} enterKeyHint="next" /></div>
    </Section>
    <Section title={t('Message')} footer={body.length > LIMITS.body * 0.8 ? t('{0} characters left', LIMITS.body - body.length) : null}>
      <div className="sup-field"><TextArea rows={7} value={body} maxLength={LIMITS.body} onChange={e => setBody(e.target.value)} placeholder={(PROMPTS[category] || PROMPTS.question)()} aria-label={t('Message')} /></div>
      <div className="sup-field"><ShotPicker pics={pics} setPics={setPics} /></div>
    </Section>
    <Section footer={t('It helps us find a problem faster. Nothing else about you or your data is sent.')}>
      <Row icon="phoneScreen" iconTint="var(--grey)" title={t('Include device details')}>
        <Switch checked={device} onChange={setDevice} aria-label={t('Include device details')} />
      </Row>
      {device && <Row icon="info" iconTint="var(--grey)" title={showDevice ? t('Hide what is sent') : t('See what is sent')} accessory="chevron" onClick={() => setShowDevice(v => !v)} />}
      {device && showDevice && <dl className="sup-dev">{Object.entries(details).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
    </Section>
    <div className="sup-send">
      <Button variant="primary" icon="envelope" disabled={busy} onClick={send}>{busy ? t('Sending…') : t('Send')}</Button>
    </div>
  </div>
}

/* ============================== one request ============================== */

export function TicketPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const user = useStore(s => s.user)
  const config = useStore(s => s.config)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [text, setText] = useState('')
  const [pics, setPics] = useState([])
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  const on = supportOn({ user, config })
  const load = () => myTicket(id).then(r => { setData(r); setError(null) }).catch(e => setError(e?.status === 404 ? 'gone' : 'error'))
  useEffect(() => {
    if (!on) return
    load()
    // An answer can come while the page is open: look again now and then while it is on screen.
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load() }, 45000)
    return () => clearInterval(timer)
  }, [id, on])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [data?.messages?.length])

  if (!on) return <div className="narrow sup"><Head title={t('My requests')} back="/help" /><Section><Row title={t('Sign in to send a request and follow our answer in the app.')} /></Section></div>
  if (!data) return <div className="narrow sup"><Head title={t('My requests')} back="/help" />
    {error && <Section><Row title={error === 'gone' ? t('This request doesn’t exist.') : t('The server didn’t answer. Try again in a moment.')} /></Section>}</div>

  const tk = data.ticket, solved = tk.status === 'resolved'
  const act = async fn => { setBusy(true); try { const r = await fn(); if (r?.messages) setData(r); else if (r?.ticket) setData(d => ({ ...d, ticket: r.ticket })) } catch { toast(t('That didn’t work. Check your connection and try again.')) } setBusy(false) }
  const send = () => {
    if (!text.trim() && !pics.length) return
    act(async () => { const r = await replyTicket(tk.id, text, pics); setText(''); setPics([]); return r })
  }

  return <div className="narrow sup">
    <Head title={tk.subject} back="/help" sub={<>{tk.ref} · {categoryLabel(tk.category)} · <StatusPill status={tk.status} /></>} />
    <div className="sup-thread" aria-live="polite">
      {data.messages.map(m => m.author === 'system'
        ? <div key={m.id} className="sup-sys">{systemLine(m.body)} · {when(m.at)}</div>
        : <div key={m.id} className={'sup-msg ' + (m.author === 'user' ? 'me' : 'team')}>
          <div className="sup-who">{m.author === 'user' ? t('You') : t('{0} team', APP_NAME)}{m.author !== 'user' && m.name ? ' · ' + m.name : ''} · {when(m.at)}</div>
          {m.body && <div className="sup-bub">{m.body}</div>}
          {m.images.length > 0 && <div className="sup-shots">{m.images.map(i => <Shot key={i} id={i} />)}</div>}
        </div>)}
      {tk.status === 'open' && <div className="sup-sys">{t('We’ve got it and will answer here.')}</div>}
      <div ref={end} />
    </div>

    {solved && <div className="card sup-done">
      <CardHead icon="checkCircle" tint="var(--green)" title={t('Solved')} sub={tk.rating ? t('Thanks for your rating.') : t('How did we do?')} />
      {!tk.rating && <div className="sup-stars" role="radiogroup" aria-label={t('How did we do?')}>
        {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" role="radio" aria-checked={false} aria-label={tn('{0} star', '{0} stars', n)} disabled={busy} onClick={() => act(() => rateTicket(tk.id, n))}><Icon name="star" /></button>)}
      </div>}
      {tk.rating > 0 && <div className="sup-stars rated" aria-label={tn('{0} star', '{0} stars', tk.rating)}>{[1, 2, 3, 4, 5].map(n => <Icon key={n} name={n <= tk.rating ? 'starFill' : 'star'} />)}</div>}
    </div>}

    <div className="card sup-compose">
      <TextArea rows={3} value={text} maxLength={LIMITS.body} onChange={e => setText(e.target.value)} placeholder={solved ? t('Write again to open it') : t('Write a reply')} aria-label={t('Write a reply')} />
      <ShotPicker pics={pics} setPics={setPics} />
      <div className="sup-compose-a">
        {!solved && <Button variant="tinted" size="sm" icon="checkCircle" disabled={busy} onClick={() => act(() => setTicketStatus(tk.id, 'resolved'))}>{t('Mark as solved')}</Button>}
        <Button variant="primary" size="sm" icon="envelope" className="sup-sendbtn" disabled={busy || (!text.trim() && !pics.length)} onClick={send}>{t('Send')}</Button>
      </div>
    </div>
  </div>
}
