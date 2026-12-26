// Three sections of the admin cockpit (AdminCockpit.jsx): every AI request with its prompt and
// answer, the models the OpenAI key offers and which plan uses which, and what each plan allows
// and costs. The server side is api/billing/cockpit.js.
import { FEATURES, planFeatures } from '../../../api/coach/core/features.js'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useUI } from '../store/useUI.js'
import { Switch } from '../components/ui.jsx'
import { Tile, Select } from '../components/CockpitBits.jsx'
import { money } from '../lib/billing-api.js'
import {
  aiRequests, aiRequest, aiModels, aiModelTest, aiSaveSettings, adminPlans, adminSavePlan, adminSavePrice, adminSaveCosts, adminAccounts,
  duration, compact, cost, when, dayOf, promptParts, pickable, isSnapshot, toMinor, fromMinor, planPrices,
} from '../lib/cockpit-api.js'

const RANGES = [['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['', 'All time']]
const KIND_TEXT = {
  chat: 'Chat message', chat_photo: 'Chat message with a photo', ask: 'Question to the Coach', adapt: 'Change to a workout in progress',
  debrief: 'Workout debrief', review: 'Plan review', plan: 'Training plan', diet: 'Week of meals',
}
const said = e => e?.message || 'That did not work.'

/* ---------------- AI requests ---------------- */

function RequestDrawer({ id, onClose }) {
  const [r, setR] = useState(null)
  useEffect(() => { setR(null); aiRequest(id).then(setR).catch(() => setR({ lost: true })) }, [id])
  const parts = r && !r.lost ? promptParts(r.prompt) : []
  return <>
    <div className="cpt-shade" onClick={onClose} />
    <aside className="cpt-drawer" role="dialog" aria-label="AI request">
      <div className="cpt-drawer-h">
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2>{r && !r.lost ? <>{r.kind} {r.ok ? <span className="cpt-pill ok">Worked</span> : <span className="cpt-pill bad">Failed</span>}</> : 'AI request'}</h2>
          <p>{r && !r.lost ? `${r.name || r.uid || 'no account'} · ${when(r.at)} · request ${r.id}` : ' '}</p>
        </div>
        <button type="button" className="cpt-btn" onClick={onClose}>Close</button>
      </div>
      <div className="cpt-drawer-b">
        {!r ? <div className="cpt-empty">Loading…</div> : r.lost ? <div className="cpt-empty">Could not load this request.</div> : <>
          <div className="cpt-sec"><div className="cpt-kv">
            <div><span>Model</span><b className="cpt-mono">{r.model}</b></div>
            <div><span>Took</span><b>{duration(r.ms)}</b></div>
            <div><span>Cost</span><b>{cost(r.usd)}</b></div>
            <div><span>Tokens in</span><b>{r.tokens.in.toLocaleString()}{r.tokens.cached ? ` (${r.tokens.cached.toLocaleString()} cached)` : ''}</b></div>
            <div><span>Tokens out</span><b>{r.tokens.out.toLocaleString()}</b></div>
            <div><span>Came through</span><b>{r.channel || '–'}</b></div>
          </div></div>
          {r.error && <div className="cpt-sec"><h3>Error</h3><div className="cpt-msg"><pre className="mono">{r.error}</pre></div></div>}
          <div className="cpt-sec"><h3>Prompt</h3>
            {parts.length ? parts.map((p, i) => <div key={i} className={'cpt-msg ' + p.role}>
              <h4>{p.role}</h4>
              {p.role === 'system' || p.role === 'tool' || p.text.length > 1500
                ? <details open={parts.length === 1}><summary>{p.text.length.toLocaleString()} characters</summary><pre className={p.role === 'tool' ? 'mono' : ''}>{p.text}</pre></details>
                : p.text ? <pre>{p.text}</pre> : null}
              {p.tools.map((t, k) => <pre key={k} className="mono">→ {t}</pre>)}
            </div>) : <p className="cpt-note">Not kept: recording was off, or it was cleared after its keep time.</p>}
          </div>
          <div className="cpt-sec"><h3>Answer</h3>
            {r.response ? <div className="cpt-msg assistant"><pre>{r.response}</pre></div> : <p className="cpt-note">{r.ok ? 'Not kept, or the call returns no text (an embedding).' : 'None: the request failed.'}</p>}
          </div>
        </>}
      </div>
    </aside>
  </>
}

export function RequestsSection() {
  const [params] = useSearchParams()
  const [f, setF] = useState({ uid: params.get('uid') || '', kind: '', model: '', ok: '', q: '', range: params.get('uid') ? '' : '7' })
  const [draft, setDraft] = useState('')
  const [data, setData] = useState(null)
  const [rows, setRows] = useState([])
  const [users, setUsers] = useState([])
  const [open, setOpen] = useState(null)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const query = before => ({ uid: f.uid, kind: f.kind, model: f.model, ok: f.ok, q: f.q, from: f.range ? new Date(Date.now() - Number(f.range) * 86400000).toISOString() : '', before, limit: 50 })
  useEffect(() => { adminAccounts().then(r => setUsers(r.users.map(u => [u.id, u.name || u.id]).sort((a, b) => a[1].localeCompare(b[1])))).catch(() => {}) }, [])
  useEffect(() => {
    let live = true
    setBusy(true)
    aiRequests(query('')).then(d => { if (live) { setData(d); setRows(d.rows); setError(false) } }).catch(() => live && setError(true)).finally(() => live && setBusy(false))
    return () => { live = false }
  }, [f])
  const more = () => { setBusy(true); aiRequests(query(data.next)).then(d => { setData(x => ({ ...x, next: d.next })); setRows(r => [...r, ...d.rows]) }).catch(() => {}).finally(() => setBusy(false)) }
  const set = patch => setF(x => ({ ...x, ...patch }))
  const t = data?.totals
  return <>
    <div className="cpt-head">
      <div><h1>AI requests</h1><p>Every call to a language model: who asked, what kind, which model, how long it took and what it cost. Click a row for the prompt and the answer. Opening one is written to the audit log.</p></div>
    </div>
    <div className="cpt-card"><div className="cpt-form">
      <label className="cpt-field"><span>When</span><Select label="When" value={f.range} onChange={v => set({ range: v })} options={RANGES} /></label>
      <label className="cpt-field"><span>Account</span><Select label="Account" value={f.uid} onChange={v => set({ uid: v })} options={[['', 'Everyone'], ...users]} /></label>
      <label className="cpt-field"><span>Type</span><Select label="Type" value={f.kind} onChange={v => set({ kind: v })} options={[['', 'Every type'], ...(data?.kinds || []).map(k => [k, k])]} /></label>
      <label className="cpt-field"><span>Model</span><Select label="Model" value={f.model} onChange={v => set({ model: v })} options={[['', 'Every model'], ...(data?.models || []).map(m => [m, m])]} /></label>
      <label className="cpt-field"><span>Result</span><Select label="Result" value={f.ok} onChange={v => set({ ok: v })} options={[['', 'Any'], ['1', 'Worked'], ['0', 'Failed']]} /></label>
      <form className="cpt-form" onSubmit={e => { e.preventDefault(); set({ q: draft.trim() }) }}>
        <label className="cpt-field"><span>Words in the prompt or the answer</span><input className="cpt-inp wide" type="search" value={draft} placeholder="Press Enter to search" aria-label="Search prompts and answers" onChange={e => { setDraft(e.target.value); if (!e.target.value && f.q) set({ q: '' }) }} /></label>
      </form>
    </div></div>
    {t && <div className="cpt-tiles">
      <Tile label="Requests" value={t.requests.toLocaleString()} sub="in this selection" />
      <Tile label="Cost" value={cost(t.usd)} sub={t.requests ? cost(t.usd / t.requests) + ' per request' : ''} />
      <Tile label="Average time" value={duration(t.avgMs)} />
      <Tile label="Failed" value={t.failed.toLocaleString()} sub={t.requests ? ((t.failed / t.requests) * 100).toFixed(1) + '%' : ''} />
      <Tile label="Tokens in / out" value={compact(t.tokensIn) + ' / ' + compact(t.tokensOut)} />
    </div>}
    <div className="cpt-card">
      {error ? <div className="cpt-empty">Could not load the requests.</div> : !data ? <div className="cpt-empty">Loading…</div> : <div className="cpt-scroll"><table className="cpt-table">
        <thead><tr><th>When</th><th>Account</th><th>Type</th><th>Model</th><th>Through</th><th className="n">Took</th><th className="n">Tokens in / out</th><th className="n">Cost</th><th>Result</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id} className={'tap' + (open === r.id ? ' on' : '')} tabIndex={0} onClick={() => setOpen(r.id)} onKeyDown={e => { if (e.key === 'Enter') setOpen(r.id) }}>
          <td>{when(r.at)}</td><td>{r.name || <span className="cpt-dim">{r.uid || '–'}</span>}</td><td className="cpt-mono">{r.kind}</td><td className="cpt-mono">{r.model}</td><td>{r.channel || '–'}</td>
          <td className="n">{duration(r.ms)}</td><td className="n">{compact(r.tokens.in)} / {compact(r.tokens.out)}</td>
          <td className="n">{r.priced ? cost(r.usd) : <span className="cpt-pill warn" title="This model has no price yet: set one under Models">no price</span>}</td>
          <td>{r.ok ? <span className="cpt-pill ok">Worked</span> : <span className="cpt-pill bad" title={r.error || ''}>Failed</span>}</td>
        </tr>)}</tbody>
      </table>{!rows.length && <div className="cpt-empty">No request matches.</div>}</div>}
      {data?.next && <p style={{ textAlign: 'center', margin: '14px 0 0' }}><button type="button" className="cpt-btn" disabled={busy} onClick={more}>Show older requests</button></p>}
    </div>
    {open && <RequestDrawer id={open} onClose={() => setOpen(null)} />}
  </>
}

/* ---------------- models ---------------- */

const ModelInput = ({ value, onChange, placeholder, label }) => <input className="cpt-inp mono wide" list="cpt-models" value={value} placeholder={placeholder} aria-label={label} spellCheck={false} onChange={e => onChange(e.target.value.trim())} />
const ModelList = ({ models }) => <datalist id="cpt-models">{pickable(models).map(m => <option key={m.id} value={m.id} />)}</datalist>

export function ModelsSection() {
  const toast = useUI(s => s.toast)
  const [m, setM] = useState(null)
  const [plans, setPlans] = useState(null)
  const [error, setError] = useState(false)
  const [pick, setPick] = useState({})        // plan id → { chat, coach }
  const [prices, setPrices] = useState({})    // model → ['in', 'cached', 'out'] as typed
  const [tests, setTests] = useState({})      // model → 'busy' | { ok, ms, error }
  const [log, setLog] = useState(null)
  const [find, setFind] = useState('')
  const [chatOnly, setChatOnly] = useState(true)
  const [snaps, setSnaps] = useState(false)
  const load = refresh => aiModels(refresh).then(d => {
    setM(d); setLog(d.log)
    setPrices(Object.fromEntries(d.models.filter(x => x.own && x.price).map(x => [x.id, x.price.map(String)])))
  }).catch(() => setError(true))
  const loadPlans = () => adminPlans().then(d => { setPlans(d); setPick(Object.fromEntries(d.plans.map(p => [p.id, { chat: p.rights?.models?.chat || '', coach: p.rights?.models?.coach || '' }]))) }).catch(() => setError(true))
  useEffect(() => { load(false); loadPlans() }, [])
  const shown = useMemo(() => (m?.models || []).filter(x => (!chatOnly || x.chat) && (snaps || !isSnapshot(x.id)) && (!find || x.id.includes(find.trim().toLowerCase()))), [m, chatOnly, snaps, find])
  if (error) return <div className="cpt-card">Could not load the models. This needs billing (the database) and an OpenAI key.</div>
  if (!m || !plans) return <div className="cpt-empty">Loading…</div>
  const usedBy = id => plans.plans.filter(p => p.rights?.models?.chat === id || p.rights?.models?.coach === id).map(p => p.name)
  const savePlan = async p => {
    try { await adminSavePlan({ id: p.id, rights: { models: pick[p.id] } }); toast('Models saved for ' + p.name + '.'); loadPlans() } catch (e) { toast(said(e)) }
  }
  const test = async id => {
    setTests(t => ({ ...t, [id]: 'busy' }))
    try { const r = await aiModelTest(id); setTests(t => ({ ...t, [id]: r })) } catch (e) { setTests(t => ({ ...t, [id]: { ok: false, error: said(e) } })) }
  }
  const savePrices = async () => {
    const table = {}
    for (const [id, row] of Object.entries(prices)) {
      if (row.every(v => v === '' || v == null)) continue
      const n = row.map(v => Number(String(v).replace(',', '.')))
      if (n.some(v => !Number.isFinite(v) || v < 0)) return toast('The prices of ' + id + ' need three numbers.')
      table[id] = n
    }
    try { await aiSaveSettings({ prices: table }); toast('Prices saved.'); load(false) } catch (e) { toast(said(e)) }
  }
  const setPrice = (id, i, v) => setPrices(p => { const row = [...(p[id] || ['', '', ''])]; row[i] = v.replace(/[^0-9.,]/g, ''); return { ...p, [id]: row } })
  const openai = m.defaults.provider === 'openai'
  return <>
    <div className="cpt-head">
      <div><h1>Models</h1><p>Which language model each plan uses, every model your OpenAI key offers, and the price each is costed at.</p></div>
      <div className="cpt-tools"><button type="button" className="cpt-btn" onClick={() => load(true)}>Ask OpenAI again</button></div>
    </div>
    <ModelList models={m.models} />

    <div className="cpt-card">
      <h2>Model per plan<small>empty = the server's own: chat {m.defaults.chat}, Coach {m.defaults.coach || 'none'}</small></h2>
      <div className="cpt-scroll"><table className="cpt-table">
        <thead><tr><th>Plan</th><th className="n">Accounts</th><th>Coach chat</th><th>Plans, weeks of meals, reviews</th><th /></tr></thead>
        <tbody>{plans.plans.map(p => <tr key={p.id}>
          <td><b>{p.name}</b><span className="sub">{p.rights?.ai ? 'AI on' : 'AI off for this plan'}</span></td>
          <td className="n">{p.accounts}</td>
          <td><ModelInput label={'Chat model for ' + p.name} value={pick[p.id]?.chat || ''} placeholder={m.defaults.chat} onChange={v => setPick(x => ({ ...x, [p.id]: { ...x[p.id], chat: v } }))} /></td>
          <td><ModelInput label={'Coach model for ' + p.name} value={pick[p.id]?.coach || ''} placeholder={m.defaults.coach || 'server default'} onChange={v => setPick(x => ({ ...x, [p.id]: { ...x[p.id], coach: v } }))} /></td>
          <td><button type="button" className="cpt-btn pri xs" onClick={() => savePlan(p)}>Save</button></td>
        </tr>)}</tbody>
      </table></div>
      <p className="cpt-note">Type or pick a model name. Try a new model with Test below before you give it to a plan: some models do not answer the way the coach calls them.{openai ? '' : ' The Coach is not on OpenAI on this server, so the second column is not used.'}</p>
    </div>

    <div className="cpt-card">
      <h2>What your OpenAI key offers<small>{m.error ? 'OpenAI did not answer: ' + m.error : 'read ' + when(m.checkedAt) + ' · ' + m.models.length + ' models'}</small></h2>
      <div className="cpt-form" style={{ marginBottom: 12 }}>
        <input className="cpt-inp wide" type="search" placeholder="Find a model" aria-label="Find a model" value={find} onChange={e => setFind(e.target.value)} />
        <label className="cpt-check"><input type="checkbox" checked={chatOnly} onChange={e => setChatOnly(e.target.checked)} />Only models that answer a chat</label>
        <label className="cpt-check"><input type="checkbox" checked={snaps} onChange={e => setSnaps(e.target.checked)} />Show dated versions</label>
        <button type="button" className="cpt-btn pri" style={{ marginInlineStart: 'auto' }} onClick={savePrices}>Save prices</button>
      </div>
      <div className="cpt-scroll"><table className="cpt-table">
        <thead><tr><th>Model</th><th>Released</th><th className="n">Input</th><th className="n">Cached input</th><th className="n">Output</th><th>Used by</th><th>Try it</th></tr></thead>
        <tbody>{shown.map(x => {
          const row = prices[x.id] || ['', '', ''], t = tests[x.id], est = x.price && !x.own ? x.price : null
          return <tr key={x.id}>
            <td className="cpt-mono">{x.id}{!x.chat ? <span className="sub">not a chat model</span> : !x.price && !row.some(Boolean) ? <span className="sub">no price: its cost counts as $0</span> : est && !x.exact ? <span className="sub">costed like its family until you set a price</span> : null}</td>
            <td>{x.created ? dayOf(x.created) : '–'}</td>
            {[0, 1, 2].map(i => <td key={i} className="n"><input className="cpt-inp num sm" inputMode="decimal" value={row[i] ?? ''} placeholder={est ? String(est[i]) : '–'} aria-label={['Input', 'Cached input', 'Output'][i] + ' price of ' + x.id} onChange={e => setPrice(x.id, i, e.target.value)} /></td>)}
            <td>{usedBy(x.id).join(', ') || (x.id === m.defaults.chat || x.id === m.defaults.coach ? <span className="cpt-dim">server default</span> : '')}</td>
            <td className="wrap">{x.chat ? t === 'busy' ? <span className="cpt-dim">Asking…</span> : t ? (t.ok ? <span className="cpt-pill ok">Answers, {duration(t.ms)}</span> : <span className="cpt-pill bad" title={t.error}>Does not work</span>) : <button type="button" className="cpt-btn xs" onClick={() => test(x.id)}>Test</button> : null}
              {t && t !== 'busy' && !t.ok ? <span className="sub" style={{ maxWidth: 320, whiteSpace: 'normal' }}>{t.error}</span> : null}</td>
          </tr>
        })}</tbody>
      </table>{!shown.length && <div className="cpt-empty">No model matches.</div>}</div>
      <p className="cpt-note">Prices are US dollars per million tokens, as on your OpenAI invoice. They are only used to work out the cost shown in this cockpit; OpenAI bills you what it bills. A test sends one short question and costs a fraction of a cent.</p>
    </div>

    {log && <div className="cpt-card">
      <h2>Request log</h2>
      <div className="cpt-rows">
        <div className="cpt-row"><span><b>Keep prompts and answers</b><small>What people ask their coach and what it answers, health details included. Off: only type, model, time, tokens and cost are kept.</small></span>
          <span className="cpt-right"><Switch checked={log.bodies !== false} onChange={v => setLog(l => ({ ...l, bodies: v }))} aria-label="Keep prompts and answers" /></span></div>
        <div className="cpt-row"><span><b>Clear them after</b><small>The cost line stays for the reports; the words are removed.</small></span>
          <span className="cpt-right"><input className="cpt-inp num sm" inputMode="numeric" value={log.days} aria-label="Days to keep prompts" onChange={e => setLog(l => ({ ...l, days: e.target.value.replace(/[^0-9]/g, '') }))} /> days</span></div>
      </div>
      <p style={{ margin: '12px 0 0' }}><button type="button" className="cpt-btn pri" onClick={async () => { try { await aiSaveSettings({ log: { bodies: log.bodies !== false, days: Number(log.days) || 90 } }); toast('Saved.') } catch (e) { toast(said(e)) } }}>Save</button></p>
    </div>}
  </>
}

/* ---------------- plans and pricing ---------------- */

function PlanCard({ plan, prices, stripe, defaults, onSaved }) {
  const toast = useUI(s => s.toast)
  const r = plan.rights || {}
  const had = planPrices(prices, plan.id)
  const [d, setD] = useState({
    name: plan.name, active: plan.active, ai: !!r.ai, channels: !!r.channels,
    gyms: r.gyms == null ? '' : String(r.gyms), credits: r.credits == null ? '' : String(r.credits), meter: r.credits !== null,
    chat: r.models?.chat || '', coach: r.models?.coach || '',
    month: fromMinor(had.month?.amount), year: fromMinor(had.year?.amount), currency: (had.month || had.year)?.currency || 'USD', trial: String((had.month || had.year)?.trialDays ?? 7),
  })
  const set = patch => setD(x => ({ ...x, ...patch }))
  const save = async () => {
    try {
      await adminSavePlan({ id: plan.id, name: d.name, active: d.active, rights: { ai: d.ai, channels: d.channels, gyms: d.gyms === '' ? null : Number(d.gyms), credits: d.meter ? Number(d.credits) || 0 : null, models: { chat: d.chat, coach: d.coach } } })
      toast(d.name + ' saved.'); onSaved()
    } catch (e) { toast(said(e)) }
  }
  const savePrices = async () => {
    try {
      let n = 0
      for (const [every, text] of [['month', d.month], ['year', d.year]]) {
        const amount = toMinor(text)
        if (amount == null) continue
        await adminSavePrice({ id: plan.id + '-' + every, plan: plan.id, amount, currency: d.currency, interval: every, trialDays: Number(d.trial) || 0 })
        n++
      }
      toast(n ? 'Prices saved. New sign-ups pay them; people already subscribed keep theirs.' : 'Type an amount first.'); if (n) onSaved()
    } catch (e) { toast(said(e)) }
  }
  const digits = v => v.replace(/[^0-9]/g, '')
  return <div className={'cpt-plan' + (d.active ? '' : ' off')}>
    <div className="cpt-plan-h">
      <input className="cpt-inp" value={d.name} aria-label="Plan name" maxLength={60} onChange={e => set({ name: e.target.value })} />
      <span className="cpt-pill">{plan.accounts} {plan.accounts === 1 ? 'account' : 'accounts'}</span>
    </div>
    <div className="cpt-rows">
      <div className="cpt-row"><span><b>AI coach, dietitian and plans</b><small>Off: no AI at all for this plan.</small></span><span className="cpt-right"><Switch checked={d.ai} onChange={v => set({ ai: v })} aria-label="AI" /></span></div>
      <div className="cpt-row"><span><b>AI credits a month</b><small>Each AI action takes some (below). No limit: nothing is counted.</small></span>
        <span className="cpt-right"><label className="cpt-check"><input type="checkbox" checked={!d.meter} onChange={e => set({ meter: !e.target.checked })} />No limit</label>
          <input className="cpt-inp num sm" inputMode="numeric" disabled={!d.meter} value={d.meter ? d.credits : ''} aria-label="Credits a month" onChange={e => set({ credits: digits(e.target.value) })} /></span></div>
      <div className="cpt-row"><span><b>Own gyms it can share</b><small>Empty: no limit.</small></span><span className="cpt-right"><input className="cpt-inp num sm" inputMode="numeric" value={d.gyms} placeholder="∞" aria-label="Own gyms" onChange={e => set({ gyms: digits(e.target.value) })} /></span></div>
      <div className="cpt-row"><span><b>Chat model</b></span><span className="cpt-right"><ModelInput label="Chat model" value={d.chat} placeholder={defaults.chat} onChange={v => set({ chat: v })} /></span></div>
      <div className="cpt-row"><span><b>Coach model</b><small>Plans, weeks of meals, reviews.</small></span><span className="cpt-right"><ModelInput label="Coach model" value={d.coach} placeholder={defaults.coach || 'server default'} onChange={v => set({ coach: v })} /></span></div>
      {plan.id !== 'free' && <div className="cpt-row"><span><b>On sale</b><small>Off: hidden from the membership page. People on it keep it.</small></span><span className="cpt-right"><Switch checked={d.active} onChange={v => set({ active: v })} aria-label="On sale" /></span></div>}
    </div>
    <div><button type="button" className="cpt-btn pri" onClick={save}>Save what {d.name || 'this plan'} allows</button></div>
    {plan.id !== 'free' && <div>
      <div className="cpt-form">
        <label className="cpt-field"><span>A month</span><input className="cpt-inp num" inputMode="decimal" value={d.month} placeholder="not sold" aria-label="Price a month" onChange={e => set({ month: e.target.value })} /></label>
        <label className="cpt-field"><span>A year</span><input className="cpt-inp num" inputMode="decimal" value={d.year} placeholder="not sold" aria-label="Price a year" onChange={e => set({ year: e.target.value })} /></label>
        <label className="cpt-field"><span>Currency</span><input className="cpt-inp sm" value={d.currency} maxLength={3} aria-label="Currency" onChange={e => set({ currency: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') })} /></label>
        <label className="cpt-field"><span>Free trial, days</span><input className="cpt-inp num sm" inputMode="numeric" value={d.trial} aria-label="Trial days" onChange={e => set({ trial: digits(e.target.value) })} /></label>
        <button type="button" className="cpt-btn" disabled={!stripe} onClick={savePrices}>Save prices</button>
      </div>
      <p className="cpt-note">{stripe ? 'Saved to Stripe. A new amount applies to new sign-ups; people already subscribed keep the price they signed up at.' : 'Payments are not set up on this server (no Stripe key), so prices cannot be saved here.'}</p>
    </div>}
  </div>
}

const FEATURE_NAMES = {
  chat: ['Coach chat', 'The AI conversation. The features marked "chat" need it.'], photos: ['Photos in chat', 'Meals, labels, form checks. Needs chat.'],
  food_log: ['Food logging by coach', 'Needs chat.'], reminders: ['Coach reminders', 'Needs chat.'], training_plans: ['AI training plans', 'Plans, reviews, debriefs, in-workout changes.'],
  meal_plans: ['AI meal plans', 'Weekly menus and diet edits.'], gym_scan: ['Gym photo scan', 'Reads equipment from photos.'], apple_health: ['Apple Health insights', 'Needs chat.'],
  documents: ['PDF documents', 'Needs chat.'], life: ['Life coaching', 'About me and calendar for the coach. Needs chat.'], web_search: ['Web recommendations', 'Live web searches. Needs chat.'],
  surprises: ['Coach surprises', 'Unprompted ideas, paid by you, not by their credits. Needs chat.'], menu_picks: ['Restaurant menu picks', 'Reads a menu from its QR link, a photo or a PDF. Costs menu credits.'], calendar: ['Day calendar', 'No AI.'], sleep: ['Sleep reminders', 'No AI.'],
}

/** Which plan has which coach feature: one row per feature, one column per plan. Admins always have all. */
function FeatureMatrix({ plans, onSaved }) {
  const toast = useUI(s => s.toast)
  const start = () => Object.fromEntries(plans.map(p => [p.id, planFeatures(p.id, p.rights)]))
  const [m, setM] = useState(start)
  useEffect(() => { setM(start()) }, [plans])
  const dirty = plans.filter(p => FEATURES.some(f => m[p.id]?.[f.id] !== planFeatures(p.id, p.rights)[f.id]))
  const save = async () => {
    try {
      for (const p of dirty) await adminSavePlan({ id: p.id, rights: { features: m[p.id] } })
      toast('Saved. It applies to everyone on these plans at once.'); onSaved()
    } catch (e) { toast(said(e)) }
  }
  return <div className="cpt-card">
    <h2>Coach features by plan<small>admins always have everything</small></h2>
    <div className="cpt-scroll"><table className="cpt-table">
      <thead><tr><th>Feature</th>{plans.map(p => <th key={p.id} style={{ textAlign: 'center' }}>{p.name}</th>)}</tr></thead>
      <tbody>{FEATURES.map(f => <tr key={f.id}>
        <td><b>{FEATURE_NAMES[f.id][0]}</b><br /><small className="cpt-mono">{FEATURE_NAMES[f.id][1]}</small></td>
        {plans.map(p => { const noAi = f.ai && !p.rights?.ai, noParent = f.needs && !m[p.id]?.[f.needs]; return <td key={p.id} style={{ textAlign: 'center' }}>
          <input type="checkbox" checked={!noAi && !!m[p.id]?.[f.id]} disabled={noAi} title={noAi ? 'This plan has no AI' : noParent ? 'Off while the chat is off' : undefined}
            aria-label={FEATURE_NAMES[f.id][0] + ' on ' + p.name} onChange={e => setM(x => ({ ...x, [p.id]: { ...x[p.id], [f.id]: e.target.checked } }))} />
        </td> })}
      </tr>)}</tbody>
    </table></div>
    <p style={{ margin: '12px 0 0' }}><button type="button" className="cpt-btn pri" disabled={!dirty.length} onClick={save}>{dirty.length ? 'Save ' + dirty.map(p => p.name).join(', ') : 'No changes'}</button></p>
    <p className="cpt-note">People can turn off what their plan includes, in AI Settings. They can never turn on what it does not.</p>
  </div>
}

export function PlansSection() {
  const toast = useUI(s => s.toast)
  const [d, setD] = useState(null)
  const [models, setModels] = useState([])
  const [error, setError] = useState(false)
  const [costs, setCosts] = useState({})
  const [fresh, setFresh] = useState({ id: '', name: '' })
  const [pack, setPack] = useState({ credits: '', amount: '', currency: 'USD' })
  const load = () => adminPlans().then(x => { setD(x); setCosts(Object.fromEntries(Object.entries(x.costs).map(([k, v]) => [k, String(v)]))) }).catch(() => setError(true))
  useEffect(() => { load(); aiModels(false).then(m => setModels(m.models)).catch(() => {}) }, [])
  if (error) return <div className="cpt-card">Could not load the plans. Billing needs the database (DATABASE_URL).</div>
  if (!d) return <div className="cpt-empty">Loading…</div>
  const packs = d.prices.filter(p => !p.plan && p.credits > 0)
  const addPlan = async () => {
    const id = fresh.id.trim().toLowerCase()
    if (!id || !fresh.name.trim()) return toast('A new plan needs a short id and a name.')
    try { await adminSavePlan({ id, name: fresh.name.trim(), rank: 10, rights: { ai: true, gyms: null, channels: true, credits: 600 } }); setFresh({ id: '', name: '' }); toast('Plan made.'); load() } catch (e) { toast(said(e)) }
  }
  const savePack = async (credits, text, currency, active = true) => {
    const amount = toMinor(text), n = Math.round(Number(credits))
    if (!(n > 0) || amount == null) return toast('A pack needs a number of credits and a price.')
    try { await adminSavePrice({ id: 'pack-' + n, amount, currency, credits: n, active }); toast('Pack saved.'); setPack({ credits: '', amount: '', currency }); load() } catch (e) { toast(said(e)) }
  }
  const kinds = [...new Set([...Object.keys(KIND_TEXT), ...Object.keys(costs)])]
  return <>
    <div className="cpt-head">
      <div><h1>Plans and pricing</h1><p>A plan is a group of accounts with the same rights. Set what each one allows, which models it uses and what it sells for.</p></div>
    </div>
    <ModelList models={models} />
    <div className="cpt-plans">{d.plans.map(p => <PlanCard key={p.id} plan={p} prices={d.prices} stripe={d.stripe} defaults={d.defaults} onSaved={load} />)}</div>
    <FeatureMatrix plans={d.plans} onSaved={load} />

    <div className="cpt-two">
      <div className="cpt-card">
        <h2>Credits per AI action</h2>
        <div className="cpt-rows">{kinds.map(k => <div key={k} className="cpt-row">
          <span><b>{KIND_TEXT[k] || k}</b><small className="cpt-mono">{k}</small></span>
          <span className="cpt-right"><input className="cpt-inp num sm" inputMode="numeric" value={costs[k] ?? ''} aria-label={'Credits for ' + (KIND_TEXT[k] || k)} onChange={e => setCosts(c => ({ ...c, [k]: e.target.value.replace(/[^0-9]/g, '') }))} /></span>
        </div>)}</div>
        <p style={{ margin: '12px 0 0' }}><button type="button" className="cpt-btn pri" onClick={async () => { try { await adminSaveCosts(Object.fromEntries(Object.entries(costs).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)]))); toast('Credit costs saved.'); load() } catch (e) { toast(said(e)) } }}>Save</button></p>
      </div>
      <div>
        <div className="cpt-card">
          <h2>Credit packs<small>bought once, valid a year</small></h2>
          {packs.length ? packs.map(p => <div key={p.id} className={'cpt-line' + (p.active ? '' : ' off')}>
            <span><b>{p.credits.toLocaleString()} credits</b> for {money(p.amount, p.currency)}{p.active ? '' : ' · not on sale'}</span>
            <button type="button" className="cpt-btn xs" disabled={!d.stripe} onClick={() => savePack(p.credits, fromMinor(p.amount), p.currency, !p.active)}>{p.active ? 'Take off sale' : 'Put on sale'}</button>
          </div>) : <p className="cpt-note">No pack yet.</p>}
          <div className="cpt-form" style={{ marginTop: 12 }}>
            <label className="cpt-field"><span>Credits</span><input className="cpt-inp num sm" inputMode="numeric" value={pack.credits} aria-label="Pack credits" onChange={e => setPack(p => ({ ...p, credits: e.target.value.replace(/[^0-9]/g, '') }))} /></label>
            <label className="cpt-field"><span>Price</span><input className="cpt-inp num" inputMode="decimal" value={pack.amount} aria-label="Pack price" onChange={e => setPack(p => ({ ...p, amount: e.target.value }))} /></label>
            <label className="cpt-field"><span>Currency</span><input className="cpt-inp sm" value={pack.currency} maxLength={3} aria-label="Pack currency" onChange={e => setPack(p => ({ ...p, currency: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') }))} /></label>
            <button type="button" className="cpt-btn" disabled={!d.stripe} onClick={() => savePack(pack.credits, pack.amount, pack.currency)}>Add or change a pack</button>
          </div>
          {!d.stripe && <p className="cpt-note">Payments are not set up on this server, so packs cannot be sold.</p>}
        </div>
        <div className="cpt-card">
          <h2>New plan</h2>
          <div className="cpt-form">
            <label className="cpt-field"><span>Id (short, no spaces)</span><input className="cpt-inp mono" value={fresh.id} placeholder="plus" maxLength={32} aria-label="New plan id" onChange={e => setFresh(f => ({ ...f, id: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') }))} /></label>
            <label className="cpt-field"><span>Name</span><input className="cpt-inp" value={fresh.name} placeholder="Plus" maxLength={60} aria-label="New plan name" onChange={e => setFresh(f => ({ ...f, name: e.target.value }))} /></label>
            <button type="button" className="cpt-btn pri" onClick={addPlan}>Make the plan</button>
          </div>
          <p className="cpt-note">It starts with AI on and 600 credits a month. Change that on its card, give it a price, or give it to people by hand under Users.</p>
        </div>
      </div>
    </div>
  </>
}
