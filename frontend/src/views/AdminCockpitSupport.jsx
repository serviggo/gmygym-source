// The cockpit's Support tab (views/AdminCockpit.jsx): every request people sent from Help and
// support (views/Support.jsx), filtered and searched, and one at a time in a drawer: the
// conversation, who sent it and from what device, an answer (which reaches them as a push
// notification) or an internal note, and its state and priority. English like the rest of the
// admin area. The server side is api/support/routes.js; opening a request is audited.
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useUI } from '../store/useUI.js'
import { when } from '../lib/cockpit-api.js'
import { adminTickets, adminTicket, adminReply, adminUpdate, supportImage } from '../lib/support-api.js'
import { shrinkImage } from '../lib/agent-chat.js'
import { Tile, Select } from '../components/CockpitBits.jsx'
import '../support.css'

const CATEGORY = { problem: 'Problem', question: 'Question', idea: 'Idea', feedback: 'Feedback', billing: 'Payment', account: 'Account' }
const STATUS = { open: 'Open', pending: 'Waiting on user', resolved: 'Solved' }
const PRIORITY = { low: 'Low', normal: 'Normal', high: 'High', urgent: 'Urgent' }
const pairs = o => Object.entries(o)
const DEVICE = { version: 'App version', platform: 'Platform', os: 'System', browser: 'Browser', screen: 'Screen', lang: 'Language', unit: 'Unit', page: 'Came from', tz: 'Time zone', online: 'Online' }

const StatusPill = ({ s }) => <span className={'cpt-pill cpt-sup-' + s}>{STATUS[s] || s}</span>
const PriorityPill = ({ p }) => (p === 'normal' ? <span className="cpt-dim">Normal</span> : <span className={'cpt-pill cpt-sup-p-' + p}>{PRIORITY[p] || p}</span>)

function Shot({ id }) {
  const [src, setSrc] = useState(null)
  useEffect(() => { let url = null, gone = false; supportImage(id, true).then(u => { url = u; if (!gone) setSrc(u); else URL.revokeObjectURL(u) }).catch(() => {}); return () => { gone = true; if (url) URL.revokeObjectURL(url) } }, [id])
  return src ? <a className="sup-shot" href={src} target="_blank" rel="noopener"><img src={src} alt="Screenshot" /></a> : <span className="sup-shot wait" />
}

function TicketDrawer({ id, onClose, onChanged }) {
  const toast = useUI(s => s.toast)
  const [d, setD] = useState(null)
  const [text, setText] = useState('')
  const [internal, setInternal] = useState(false)
  const [pics, setPics] = useState([])
  const [busy, setBusy] = useState(false)
  const load = () => adminTicket(id).then(setD).catch(() => setD({ lost: true }))
  useEffect(() => { setD(null); setText(''); setInternal(false); setPics([]); load() }, [id])
  const change = async patch => {
    setBusy(true)
    try { await adminUpdate({ id, ...patch }); await load(); onChanged() } catch { toast('Could not save the change.') }
    setBusy(false)
  }
  const send = async status => {
    if (!text.trim() && !pics.length) return
    setBusy(true)
    try {
      const r = await adminReply({ id, body: text, internal, images: pics, ...(status ? { status } : {}) })
      setD(x => ({ ...x, messages: r.messages })); setText(''); setPics([])
      await load(); onChanged()
      toast(internal ? 'Note saved' : 'Reply sent')
    } catch { toast('Could not send.') }
    setBusy(false)
  }
  const addPics = async e => {
    const files = [...(e.target.files || [])].slice(0, 3 - pics.length); e.target.value = ''
    try { const urls = await Promise.all(files.map(f => shrinkImage(f, 1600, 0.82))); setPics(p => [...p, ...urls].slice(0, 3)) } catch { toast('That picture could not be read.') }
  }
  const t = d && !d.lost ? d.ticket : null
  return <>
    <div className="cpt-shade" onClick={onClose} />
    <aside className="cpt-drawer cpt-sup-drawer" role="dialog" aria-label="Support request">
      <div className="cpt-drawer-h">
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2>{t ? t.subject : 'Support request'}</h2>
          <p>{t ? `${t.ref} · ${CATEGORY[t.category] || t.category} · opened ${when(t.created)}` : ' '}</p>
        </div>
        <button type="button" className="cpt-btn" onClick={onClose}>Close</button>
      </div>
      <div className="cpt-drawer-b">
        {!d ? <div className="cpt-empty">Loading…</div> : d.lost ? <div className="cpt-empty">Could not load this request.</div> : <>
          <div className="cpt-sec cpt-form">
            <label className="cpt-field"><span>Status</span><Select label="Status" value={t.status} onChange={v => change({ status: v })} options={pairs(STATUS)} /></label>
            <label className="cpt-field"><span>Priority</span><Select label="Priority" value={t.priority} onChange={v => change({ priority: v })} options={pairs(PRIORITY)} /></label>
            <label className="cpt-field"><span>Type</span><Select label="Type" value={t.category} onChange={v => change({ category: v })} options={pairs(CATEGORY)} /></label>
          </div>
          <div className="cpt-sec"><h3>From</h3><div className="cpt-kv">
            <div><span>Name</span><b>{t.name || '–'}</b></div>
            <div><span>Email</span><b>{t.email ? <a href={'mailto:' + t.email + '?subject=' + encodeURIComponent('Re: ' + t.subject + ' (' + t.ref + ')')}>{t.email}</a> : '–'}</b></div>
            <div><span>Account</span><b className="cpt-mono">{t.uid}</b></div>
            {t.rating && <div><span>Rating</span><b>{'★'.repeat(t.rating)}{'☆'.repeat(5 - t.rating)}{t.ratingNote ? ' · ' + t.ratingNote : ''}</b></div>}
          </div></div>
          <div className="cpt-sec"><h3>Conversation</h3>
            {d.messages.map(m => m.author === 'system'
              ? <p key={m.id} className="cpt-note">{m.body === 'resolved-by-user' ? 'They marked it solved' : m.body === 'reopened-by-user' ? 'They opened it again' : m.body} · {when(m.at)}</p>
              : <div key={m.id} className={'cpt-msg ' + (m.author === 'user' ? 'user' : m.internal ? 'cpt-sup-note' : 'assistant')}>
                <h4>{m.author === 'user' ? (t.name || 'User') : m.internal ? 'Internal note' + (m.name ? ' · ' + m.name : '') : 'Team' + (m.name ? ' · ' + m.name : '')} · {when(m.at)}</h4>
                {m.body && <pre>{m.body}</pre>}
                {m.images.length > 0 && <div className="sup-shots">{m.images.map(i => <Shot key={i} id={i} />)}</div>}
              </div>)}
          </div>
          <div className="cpt-sec cpt-sup-compose">
            <h3>{internal ? 'Internal note (only the team sees it)' : 'Reply (they get a notification)'}</h3>
            <textarea className="cpt-inp wide" rows={6} value={text} onChange={e => setText(e.target.value)} placeholder={internal ? 'What the team should know' : 'Write to ' + (t.name || 'them') + ' in their language'} aria-label="Reply" />
            {pics.length > 0 && <div className="sup-pics">{pics.map((u, i) => <span key={i} className="sup-pic"><img src={u} alt="" /><button type="button" aria-label="Remove" onClick={() => setPics(p => p.filter((_, j) => j !== i))}>×</button></span>)}</div>}
            <div className="cpt-form" style={{ marginTop: 8 }}>
              <label className="cpt-check"><input type="checkbox" checked={internal} onChange={e => setInternal(e.target.checked)} />Internal note</label>
              <label className="cpt-btn" style={{ display: 'inline-flex', alignItems: 'center' }}>Add picture<input type="file" accept="image/*" multiple hidden onChange={addPics} /></label>
              <span style={{ flex: 1 }} />
              {!internal && <button type="button" className="cpt-btn" disabled={busy || (!text.trim() && !pics.length)} onClick={() => send('resolved')}>Send and mark solved</button>}
              <button type="button" className="cpt-btn pri" disabled={busy || (!text.trim() && !pics.length)} onClick={() => send()}>{internal ? 'Save note' : 'Send reply'}</button>
            </div>
          </div>
          {Object.keys(t.context || {}).length > 0 && <div className="cpt-sec"><h3>Device</h3><div className="cpt-kv">
            {Object.entries(t.context).map(([k, v]) => <div key={k}><span>{DEVICE[k] || k}</span><b className={k === 'browser' ? 'cpt-mono' : ''}>{v}</b></div>)}
          </div></div>}
          {d.others.length > 0 && <div className="cpt-sec"><h3>Their other requests</h3>
            {d.others.map(o => <div key={o.id} className="cpt-line"><span>{o.ref} · {o.subject}</span><span><StatusPill s={o.status} /> <span className="cpt-dim">{when(o.created)}</span></span></div>)}
          </div>}
        </>}
      </div>
    </aside>
  </>
}

export function SupportSection() {
  const [params, setParams] = useSearchParams()
  const [f, setF] = useState({ status: '', category: '', priority: '', q: '' })
  const [draft, setDraft] = useState('')
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  const open = params.get('ticket')
  const setOpen = id => setParams(p => { const n = new URLSearchParams(p); if (id) n.set('ticket', id); else n.delete('ticket'); return n }, { replace: true })
  useEffect(() => {
    let live = true
    adminTickets(f).then(d => { if (live) { setData(d); setError(false) } }).catch(() => live && setError(true))
    return () => { live = false }
  }, [f, tick])
  // New requests come in while the tab is open: look again every minute.
  useEffect(() => { const id = setInterval(() => setTick(x => x + 1), 60000); return () => clearInterval(id) }, [])
  const set = patch => setF(x => ({ ...x, ...patch }))
  const more = () => adminTickets({ ...f, before: data.tickets.at(-1).updated }).then(d => setData(x => ({ ...d, tickets: [...x.tickets, ...d.tickets] }))).catch(() => {})
  const c = data?.counts
  return <>
    <div className="cpt-head">
      <div><h1>Support</h1><p>Requests people sent from Help and support in the app. A reply reaches them as a notification and waits in the app under My requests; an internal note only the team sees. Opening a request is written to the audit log.</p></div>
    </div>
    {c && <div className="cpt-tiles">
      <Tile label="Open" value={c.open} sub="waiting for the team" />
      <Tile label="Waiting on user" value={c.pending} />
      <Tile label="Solved" value={c.resolved} />
      <Tile label="New activity" value={data.unread} sub="not opened yet" />
      <Tile label="Satisfaction" value={data.satisfaction ? data.satisfaction.avg.toFixed(1) + ' / 5' : '–'} sub={data.satisfaction ? data.satisfaction.n + ' ratings, 90 days' : 'no ratings yet'} />
    </div>}
    <div className="cpt-card"><div className="cpt-form">
      <label className="cpt-field"><span>Status</span><Select label="Status" value={f.status} onChange={v => set({ status: v })} options={[['', 'Not solved'], ...pairs(STATUS), ['all', 'Everything']]} /></label>
      <label className="cpt-field"><span>Type</span><Select label="Type" value={f.category} onChange={v => set({ category: v })} options={[['', 'Every type'], ...pairs(CATEGORY)]} /></label>
      <label className="cpt-field"><span>Priority</span><Select label="Priority" value={f.priority} onChange={v => set({ priority: v })} options={[['', 'Any'], ...pairs(PRIORITY)]} /></label>
      <form className="cpt-form" onSubmit={e => { e.preventDefault(); set({ q: draft.trim() }) }}>
        <label className="cpt-field"><span>Search: #number, name, email or words</span><input className="cpt-inp wide" type="search" value={draft} placeholder="Press Enter to search" aria-label="Search requests" onChange={e => { setDraft(e.target.value); if (!e.target.value && f.q) set({ q: '' }) }} /></label>
      </form>
    </div></div>
    <div className="cpt-card">
      {error ? <div className="cpt-empty">Could not load the requests.</div> : !data ? <div className="cpt-empty">Loading…</div> : <div className="cpt-scroll"><table className="cpt-table">
        <thead><tr><th></th><th>Request</th><th>From</th><th>Type</th><th>Priority</th><th>Status</th><th className="n">Messages</th><th>Last activity</th></tr></thead>
        <tbody>{data.tickets.map(r => <tr key={r.id} className={'tap' + (String(r.id) === open ? ' on' : '') + (r.unread ? ' cpt-sup-unread' : '')} tabIndex={0} onClick={() => setOpen(String(r.id))} onKeyDown={e => { if (e.key === 'Enter') setOpen(String(r.id)) }}>
          <td>{r.unread ? <span className="cpt-sup-dot" title="New activity" /> : null}</td>
          <td><b>{r.subject}</b><div className="cpt-dim">{r.ref}</div></td>
          <td>{r.name || <span className="cpt-dim">{r.uid}</span>}{r.email && <div className="cpt-dim">{r.email}</div>}</td>
          <td>{CATEGORY[r.category] || r.category}</td>
          <td><PriorityPill p={r.priority} /></td>
          <td><StatusPill s={r.status} /></td>
          <td className="n">{r.messages}</td>
          <td>{when(r.updated)}</td>
        </tr>)}</tbody>
      </table>{!data.tickets.length && <div className="cpt-empty">{f.status || f.category || f.priority || f.q ? 'No request matches.' : 'Nothing waiting. Every request is answered.'}</div>}</div>}
      {data?.more && <p style={{ textAlign: 'center', margin: '14px 0 0' }}><button type="button" className="cpt-btn" onClick={more}>Show older requests</button></p>}
    </div>
    {open && <TicketDrawer id={open} onClose={() => setOpen(null)} onChanged={() => setTick(x => x + 1)} />}
  </>
}
