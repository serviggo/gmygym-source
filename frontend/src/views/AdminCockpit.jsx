// The admin cockpit (afitapp): the one screen of the app laid out for a desktop. A sidebar and
// seven sections: an overview (AI cost against income, speed and errors), the accounts (ban, give
// a plan, credits), support requests (AdminCockpitSupport.jsx), every AI request (AdminCockpitAI.jsx), the models each plan uses, what
// each plan allows and costs, and what people think of the exercises (thumbs and comments). English like the rest of the admin area. The server side is
// api/billing/routes.js and api/billing/cockpit.js; the pure helpers are lib/cockpit-api.js.
import { Fragment, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useUI } from '../store/useUI.js'
import Icon from '../components/Icon.jsx'
import { APP_NAME } from '../lib/brand.js'
import { adminBillingOverview, adminBillingUsers, adminBillingUser, adminGrant, adminRevoke, adminCredits, moneyOf, money, chartOf, usdIncome, daysLeft } from '../lib/billing-api.js'
import { aiStats, adminAccounts, adminBan, adminExerciseFeedback, mergeUsers, filterUsers, sortUsers, duration, compact, cost, niceTicks, when, dayOf } from '../lib/cockpit-api.js'
import { Tile, Select } from '../components/CockpitBits.jsx'
import { RequestsSection, ModelsSection, PlansSection } from './AdminCockpitAI.jsx'
import { SupportSection } from './AdminCockpitSupport.jsx'
import '../cockpit.css'

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'chart' },
  { id: 'users', label: 'Users', icon: 'person' },
  { id: 'support', label: 'Support', icon: 'envelope' },
  { id: 'requests', label: 'AI requests', icon: 'chat' },
  { id: 'models', label: 'Models', icon: 'sparkles' },
  { id: 'plans', label: 'Plans and pricing', icon: 'list' },
  { id: 'feedback', label: 'Exercise feedback', icon: 'thumbUp' },
]
const BUCKETS = [['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly']]
const SPAN = { day: 'last 30 days', week: 'last 12 weeks', month: 'last 12 months' }
const DURATIONS = [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['365', '1 year'], ['', 'No end']]

/* ---------------- overview ---------------- */

const tick = (t, bucket) => new Date(t).toLocaleDateString(undefined, bucket === 'month' ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' })

/** Income and AI cost per period on one dollar axis, with a tooltip per period and a table view. */
export function CostIncomeChart({ series, bucket }) {
  const c = chartOf(series)
  const [at, setAt] = useState(null)
  const ticks = niceTicks(c.max)
  const top = ticks[ticks.length - 1]
  const every = Math.max(1, Math.ceil(c.rows.length / 8))
  const h = v => (v > 0 ? Math.max(1.5, (v / top) * 100) : 0) + '%'
  const hot = at != null ? c.rows[at] : null
  const side = at != null && at > c.rows.length / 2 ? { insetInlineEnd: `calc(${(1 - (at + 0.5) / c.rows.length) * 100}% + 14px)` } : { insetInlineStart: `calc(${((at + 0.5) / c.rows.length) * 100}% + 14px)` }
  return <div className="cpt-chart" onPointerLeave={() => setAt(null)}>
    <div className="cpt-plot">
      <div className="cpt-yaxis" aria-hidden="true">{ticks.map(v => <span key={v} style={{ bottom: (v / top) * 100 + '%' }}>{cost(v)}</span>)}</div>
      <div className="cpt-area">
        {ticks.slice(1).map(v => <i key={v} className="cpt-grid" style={{ bottom: (v / top) * 100 + '%' }} />)}
        <div className="cpt-cols" role="list" aria-label="Income and AI cost per period">
          {c.rows.map((r, i) => <button key={r.t} type="button" role="listitem" className="cpt-col" onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)}
            aria-label={`${tick(r.t, bucket)}: income ${cost(r.income)}, AI cost ${cost(r.cost)}, ${r.calls} requests`}>
            <b className="in" style={{ height: h(r.income) }} /><b className="out" style={{ height: h(r.cost) }} />
          </button>)}
        </div>
        {hot && <div className="cpt-tip" style={side}>
          <h4>{tick(hot.t, bucket)}</h4>
          <p className="in"><b>{cost(hot.income)}</b> income</p>
          <p className="out"><b>{cost(hot.cost)}</b> AI cost</p>
          <p><b>{hot.calls.toLocaleString()}</b> requests</p>
        </div>}
      </div>
    </div>
    <div className="cpt-xaxis" aria-hidden="true"><i /><div>{c.rows.map((r, i) => <span key={r.t}>{i % every === 0 ? tick(r.t, bucket) : ''}</span>)}</div></div>
    <div className="cpt-legend"><span>Income (USD)</span><span className="out">AI cost</span>{c.rows.some(r => r.other) ? <em>Income in other currencies is in the totals, not on the bars.</em> : null}</div>
  </div>
}

function StatTable({ title, rows, first }) {
  const top = Math.max(0.000001, ...rows.map(r => r.usd))
  return <div className="cpt-card">
    <h2>{title}<small>last 30 days</small></h2>
    {rows.length ? <div className="cpt-scroll"><table className="cpt-table">
      <thead><tr><th>{first}</th><th className="n">Requests</th><th className="n">Cost</th><th className="n">Per request</th><th className="n">Average</th><th className="n">Slowest 5%</th><th className="n">Failed</th><th className="n">Tokens in / out</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.key}>
        <td className="cpt-mono">{r.key}<span className="cpt-share"><b style={{ width: Math.round((r.usd / top) * 100) + '%' }} /></span></td>
        <td className="n">{r.requests.toLocaleString()}</td><td className="n">{cost(r.usd)}</td><td className="n">{cost(r.usd / Math.max(1, r.requests))}</td>
        <td className="n">{duration(r.avgMs)}</td><td className="n">{duration(r.p95Ms)}</td>
        <td className="n">{r.failed ? <span className="cpt-pill bad">{r.failed}</span> : '0'}</td><td className="n">{compact(r.tokensIn)} / {compact(r.tokensOut)}</td>
      </tr>)}</tbody>
    </table></div> : <div className="cpt-empty">No AI requests yet.</div>}
  </div>
}

function Overview() {
  const [bucket, setBucket] = useState('day')
  const [view, setView] = useState('chart')
  const [over, setOver] = useState(null)
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(false)
  useEffect(() => { adminBillingOverview(bucket).then(setOver).catch(() => setError(true)) }, [bucket])
  useEffect(() => { aiStats(30).then(setStats).catch(() => {}) }, [])
  if (error) return <div className="cpt-card">Could not load the numbers. Billing needs the database (DATABASE_URL).</div>
  if (!over) return <div className="cpt-empty">Loading…</div>
  const tot = over.totals, income = usdIncome(tot.income), margin = income - tot.costUsd
  const all = stats ? stats.byKind.reduce((a, k) => ({ n: a.n + k.requests, ms: a.ms + k.avgMs * k.requests, failed: a.failed + k.failed }), { n: 0, ms: 0, failed: 0 }) : null
  const subs = over.accounts.subscriptions
  const rows = chartOf(over.series).rows
  return <>
    <div className="cpt-head">
      <div><h1>Overview</h1><p>What the AI costs against what comes in, and how it is doing.</p></div>
      <div className="cpt-tools">
        <Select label="Period" value={bucket} onChange={setBucket} options={BUCKETS} />
        <Select label="View" value={view} onChange={setView} options={[['chart', 'Chart'], ['table', 'Table']]} />
      </div>
    </div>
    <div className="cpt-tiles">
      <Tile label="Income" value={moneyOf(tot.income) || '$0'} sub={SPAN[bucket]} />
      <Tile label="AI cost" value={cost(tot.costUsd)} sub={SPAN[bucket]} />
      <Tile label="Margin (USD)" value={cost(margin)} dir={margin < 0 ? 'down' : margin > 0 ? 'up' : ''} sub={income > 0 ? Math.round((margin / income) * 100) + '% of income' : margin < 0 ? 'no USD income yet' : 'nothing yet'} />
      <Tile label="AI requests" value={tot.calls.toLocaleString()} sub={tot.credits.toLocaleString() + ' credits spent'} />
      <Tile label="Average answer time" value={all && all.n ? duration(all.ms / all.n) : '–'} sub="last 30 days" />
      <Tile label="Failed requests" value={all ? all.failed.toLocaleString() : '–'} sub={all && all.n ? ((all.failed / all.n) * 100).toFixed(1) + '% of ' + all.n.toLocaleString() : 'last 30 days'} />
      <Tile label="Accounts" value={over.accounts.all} sub={over.accounts.withAi + ' with AI'} />
      <Tile label="Subscriptions" value={subs.filter(s => ['active', 'trialing', 'past_due'].includes(s.status)).reduce((a, s) => a + s.n, 0)} sub={subs.map(s => s.n + ' ' + s.status).join(', ') || 'none yet'} />
    </div>
    <div className="cpt-card">
      <h2>Income against AI cost<small>{SPAN[bucket]}</small></h2>
      {view === 'chart' ? <CostIncomeChart series={over.series} bucket={bucket} /> : <div className="cpt-scroll"><table className="cpt-table">
        <thead><tr><th>Period</th><th className="n">Income (USD)</th><th className="n">AI cost</th><th className="n">Margin</th><th className="n">Requests</th></tr></thead>
        <tbody>{rows.slice().reverse().map(r => <tr key={r.t}><td>{tick(r.t, bucket)}</td><td className="n">{cost(r.income)}</td><td className="n">{cost(r.cost)}</td><td className="n">{cost(r.income - r.cost)}</td><td className="n">{r.calls.toLocaleString()}</td></tr>)}</tbody>
      </table></div>}
    </div>
    {stats && <>
      <StatTable title="By type of request" first="Type" rows={stats.byKind} />
      <StatTable title="By model" first="Model" rows={stats.byModel} />
    </>}
  </>
}

/* ---------------- users ---------------- */

const COLS = [
  ['name', 'Account'], ['plan', 'Plan'], ['status', 'Status', true], ['credits', 'Credits', false, true], ['cost30', 'AI cost, 30 d', false, true], ['costTotal', 'AI cost, all', false, true],
  ['paid', 'Paid', false, true], ['calls', 'AI requests', false, true], ['lastAi', 'Last AI use'], ['workouts', 'Workouts', false, true], ['lastSync', 'Last sync'], ['created', 'Joined'],
]

function UserDrawer({ user, plans, onClose, onChanged }) {
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const [d, setD] = useState(null)
  const [plan, setPlan] = useState('pro')
  const [days, setDays] = useState('30')
  const [credits, setCredits] = useState('100')
  const [sure, setSure] = useState(false)
  const load = () => adminBillingUser(user.id).then(setD).catch(() => setD({ error: true }))
  useEffect(() => { setD(null); setSure(false); load() }, [user.id])
  const act = async (fn, done) => { try { await fn(); toast(done); await load(); onChanged() } catch (e) { toast(e?.message || 'That did not work.') } }
  const n = Math.round(Number(credits)) || 0
  const top = d?.days ? Math.max(0.0001, ...d.days.map(x => x.usd)) : 1
  return <>
    <div className="cpt-shade" onClick={onClose} />
    <aside className="cpt-drawer" role="dialog" aria-label={'Account ' + (user.name || user.id)}>
      <div className="cpt-drawer-h">
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2>{user.name || '(no name)'} {user.banned ? <span className="cpt-pill bad">Banned</span> : null} {user.admin ? <span className="cpt-pill">{user.owner ? 'Owner' : 'Admin'}</span> : null}</h2>
          <p>{user.email || 'no e-mail'} · {user.id}</p>
        </div>
        <button type="button" className="cpt-btn" onClick={onClose} aria-label="Close">Close</button>
      </div>
      <div className="cpt-drawer-b">
        <div className="cpt-sec"><div className="cpt-kv">
          <div><span>Plan</span><b>{user.planName}{user.until ? ' until ' + dayOf(user.until) : user.ai ? ', no end' : ''}</b></div>
          <div><span>Credits left</span><b>{user.credits == null ? 'No limit' : user.credits.toLocaleString()}</b></div>
          <div><span>AI cost, 30 days</span><b>{cost(user.cost30)}</b></div>
          <div><span>Paid</span><b>{moneyOf(user.paid) || 'Nothing'}</b></div>
          <div><span>Joined</span><b>{dayOf(user.created)}</b></div>
          <div><span>Workouts logged</span><b>{user.workouts}</b></div>
        </div></div>

        <div className="cpt-sec"><h3>Give a plan for free</h3>
          <div className="cpt-form">
            <label className="cpt-field"><span>Plan</span><Select label="Plan to give" value={plan} onChange={setPlan} options={plans.filter(p => p.id !== 'free').map(p => [p.id, p.name])} /></label>
            <label className="cpt-field"><span>For</span><Select label="For how long" value={days} onChange={setDays} options={DURATIONS} /></label>
            <button type="button" className="cpt-btn pri" onClick={() => act(() => adminGrant(user.id, plan, days ? Number(days) : null, 'by admin'), 'Plan given.')}>Give plan</button>
          </div>
        </div>
        <div className="cpt-sec"><h3>Credits</h3>
          <div className="cpt-form">
            <label className="cpt-field"><span>How many</span><input className="cpt-inp num" inputMode="numeric" value={credits} aria-label="Credits" onChange={e => setCredits(e.target.value.replace(/[^0-9]/g, ''))} /></label>
            <button type="button" className="cpt-btn" disabled={!n} onClick={() => act(() => adminCredits(user.id, n, 'by admin'), n + ' credits added.')}>Add</button>
            <button type="button" className="cpt-btn" disabled={!n} onClick={() => act(() => adminCredits(user.id, -n, 'by admin'), n + ' credits removed.')}>Remove</button>
          </div>
          <p className="cpt-note">Added credits last a year. A plan without a credit limit ignores them.</p>
        </div>
        <div className="cpt-sec"><h3>Access</h3>
          {user.admin ? <p className="cpt-note">An admin cannot be banned. Take the admin role away first, on the Admin page.</p> : user.banned
            ? <div className="cpt-form"><button type="button" className="cpt-btn pri" onClick={() => act(() => adminBan(user.id, false), 'Account unbanned.')}>Unban this account</button><span className="cpt-note">Banned: cannot sign in or sync, and gets no reminders.</span></div>
            : <div className="cpt-form">
              <button type="button" className="cpt-btn danger" onClick={() => (sure ? act(() => adminBan(user.id, true), 'Account banned.') : setSure(true))}>{sure ? 'Yes, ban this account' : 'Ban this account'}</button>
              {sure && <button type="button" className="cpt-btn" onClick={() => setSure(false)}>Cancel</button>}
              <span className="cpt-note">Locks the account out everywhere. Its data stays, and you can unban it later.</span>
            </div>}
        </div>

        {!d ? <div className="cpt-empty">Loading…</div> : d.error ? <div className="cpt-empty">Could not load the plan details.</div> : <>
          <div className="cpt-sec"><h3>Plans given and bought</h3>
            {d.grants.length ? d.grants.map(g => {
              const over = g.revoked || (g.until && Date.parse(g.until) < Date.now())
              return <div key={g.id} className={'cpt-line' + (over ? ' off' : '')}>
                <span><b>{g.plan}</b> · {g.source}{g.note ? ' · ' + g.note : ''}<br /><span className="cpt-dim">{dayOf(g.from)} to {g.revoked ? 'taken back ' + dayOf(g.revoked) : g.until ? dayOf(g.until) : 'no end'}</span></span>
                {!over && g.source !== 'subscription' && <button type="button" className="cpt-btn xs" onClick={() => act(() => adminRevoke({ id: g.id, uid: user.id }), 'Taken back.')}>Take back</button>}
              </div>
            }) : <p className="cpt-note">None: this account is on the free plan.</p>}
          </div>
          <div className="cpt-sec"><h3>AI use</h3>
            {d.days.length ? <div className="cpt-mini" role="img" aria-label="AI cost per day, last 30 days">{d.days.map(x => <b key={x.t} title={`${dayOf(x.t)}: ${cost(x.usd)}, ${x.calls} requests`} style={{ height: Math.max(2, Math.round((x.usd / top) * 44)) }} />)}</div> : null}
            {d.kinds.length ? <table className="cpt-table"><thead><tr><th>Type</th><th>Model</th><th className="n">Requests</th><th className="n">Tokens in / out</th><th className="n">Cost</th></tr></thead>
              <tbody>{d.kinds.map(k => <tr key={k.kind + k.model}><td className="cpt-mono">{k.kind}</td><td className="cpt-mono">{k.model}</td><td className="n">{k.calls}</td><td className="n">{compact(k.tokensIn)} / {compact(k.tokensOut)}</td><td className="n">{cost(k.usd)}</td></tr>)}</tbody></table>
              : <p className="cpt-note">No AI use yet.</p>}
            {d.kinds.length > 0 && <p style={{ marginTop: 10 }}><button type="button" className="cpt-btn xs" onClick={() => nav('/admin/cockpit?tab=requests&uid=' + encodeURIComponent(user.id))}>See every request of this account</button></p>}
          </div>
          {d.ledger.length > 0 && <div className="cpt-sec"><h3>Credits, latest first</h3>
            <table className="cpt-table"><tbody>{d.ledger.slice(0, 20).map((l, i) => <tr key={i}><td>{dayOf(l.at)}</td><td>{l.reason}{l.kind ? ' · ' + l.kind : ''}</td><td className="n">{l.delta > 0 ? '+' : ''}{l.delta}</td><td className="cpt-dim">{l.delta > 0 && l.expires ? 'until ' + dayOf(l.expires) : ''}</td></tr>)}</tbody></table>
          </div>}
          {d.invoices.length > 0 && <div className="cpt-sec"><h3>Payments</h3>
            <table className="cpt-table"><tbody>{d.invoices.map((i, k) => <tr key={k}><td>{dayOf(i.at)}</td><td>{i.status}</td><td className="n">{money(i.amount, i.currency)}</td><td>{i.url ? <a href={i.url} target="_blank" rel="noopener noreferrer">receipt</a> : ''}</td></tr>)}</tbody></table>
          </div>}
        </>}
      </div>
    </aside>
  </>
}

/* ---------------- exercise feedback ---------------- */

// Everyone's thumbs and comments, per exercise, the most disliked animations first
// (api/exercise-feedback.js). "Down on 3D" counts thumbs down given while the 3D movement showed,
// and "Clip instead" the people who switched it back to the original clip: the movement probably
// looks wrong, and the comments say how.
function FeedbackSection() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  useEffect(() => { adminExerciseFeedback().then(setData).catch(() => setError(true)) }, [])
  if (error) return <div className="cpt-card">Could not load the feedback.</div>
  const want = q.trim().toLowerCase()
  const rows = (data?.exercises || []).filter(r => !want || r.name.toLowerCase().includes(want) || r.id === want)
  return <>
    <div className="cpt-head">
      <div><h1>Exercise feedback</h1><p>Thumbs up and down and comments people left on exercises, the most disliked animations first. Click a row for its comments; "3D" marks a rating given on the 3D movement.</p></div>
      <div className="cpt-tools"><input className="cpt-inp wide" type="search" placeholder="Search exercise name or id" aria-label="Search exercises" value={q} onChange={e => setQ(e.target.value)} /></div>
    </div>
    <div className="cpt-card">
      {!data ? <div className="cpt-empty">Loading…</div> : !rows.length ? <div className="cpt-empty">No feedback yet.</div> : <div className="cpt-scroll"><table className="cpt-table">
        <thead><tr><th>Exercise</th><th className="n">Thumbs up</th><th className="n">Thumbs down</th><th className="n">Down on 3D</th><th className="n">Clip instead</th><th className="n">Comments</th></tr></thead>
        <tbody>{rows.map(r => <Fragment key={r.id}>
          <tr className={'tap' + (open === r.id ? ' on' : '')} tabIndex={0} onClick={() => setOpen(o => (o === r.id ? null : r.id))} onKeyDown={e => { if (e.key === 'Enter') setOpen(o => (o === r.id ? null : r.id)) }}>
            <td><b>{r.name}</b><span className="sub">{r.id}</span></td>
            <td className="n">{r.up || ''}</td><td className="n">{r.down || ''}</td>
            <td className="n">{r.down3d ? <span className="cpt-pill bad">{r.down3d}</span> : ''}</td>
            <td className="n">{r.original || ''}</td><td className="n">{r.comments.length || ''}</td>
          </tr>
          {open === r.id && r.comments.length > 0 && <tr><td colSpan={6}>{r.comments.map((c, i) => <p key={i} style={{ margin: '4px 0' }}>
            <span className={'cpt-pill ' + (c.v === 1 ? 'ok' : c.v === -1 ? 'bad' : 'free')}>{c.v === 1 ? 'Up' : c.v === -1 ? 'Down' : 'Note'}</span>{c.on === '3d' ? <span className="cpt-pill plan">3D</span> : null} {c.c} <span className="cpt-dim">· {c.who}{c.at ? ' · ' + when(c.at) : ''}</span>
          </p>)}</td></tr>}
        </Fragment>)}</tbody>
      </table></div>}
    </div>
  </>
}

function Users() {
  const [accounts, setAccounts] = useState(null)
  const [bill, setBill] = useState(null)
  const [error, setError] = useState(false)
  const [q, setQ] = useState('')
  const [plan, setPlan] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState(['cost30', -1])
  const [open, setOpen] = useState(null)
  const load = () => {
    adminAccounts().then(r => setAccounts(r.users)).catch(() => setError(true))
    adminBillingUsers().then(setBill).catch(() => setBill({ users: [], plans: [], costs: {} }))
  }
  useEffect(load, [])
  const rows = useMemo(() => mergeUsers(accounts, bill?.users), [accounts, bill])
  const shown = useMemo(() => sortUsers(filterUsers(rows, { q, plan, status }), sort[0], sort[1]), [rows, q, plan, status, sort])
  const current = open ? rows.find(u => u.id === open) : null
  if (error) return <div className="cpt-card">Could not load the accounts.</div>
  const head = ([key, label, plain, numeric]) => <th key={key} className={(numeric ? 'n ' : '') + (sort[0] === key ? 'sorted' : '')} aria-sort={sort[0] === key ? (sort[1] > 0 ? 'ascending' : 'descending') : undefined}>
    {plain ? label : <button type="button" onClick={() => setSort(s => [key, s[0] === key ? -s[1] : key === 'name' || key === 'plan' ? 1 : -1])}>{label}{sort[0] === key ? (sort[1] > 0 ? ' ↑' : ' ↓') : ''}</button>}
  </th>
  return <>
    <div className="cpt-head">
      <div><h1>Users</h1><p>Every account with its plan, credits, what its AI costs and what it paid. Click a row to ban it, give it a plan for free or change its credits.</p></div>
      <div className="cpt-tools">
        <input className="cpt-inp wide" type="search" placeholder="Search name, e-mail or id" aria-label="Search accounts" value={q} onChange={e => setQ(e.target.value)} />
        <Select label="Plan" value={plan} onChange={setPlan} options={[['', 'Every plan'], ...(bill?.plans || []).map(p => [p.id, p.name])]} />
        <Select label="Status" value={status} onChange={setStatus} options={[['', 'Everyone'], ['active', 'Active'], ['banned', 'Banned'], ['paying', 'Subscribers'], ['admin', 'Admins']]} />
      </div>
    </div>
    <div className="cpt-card">
      {!accounts ? <div className="cpt-empty">Loading…</div> : <div className="cpt-scroll"><table className="cpt-table">
        <thead><tr>{COLS.map(head)}</tr></thead>
        <tbody>{shown.map(u => {
          const left = daysLeft(u.until)
          return <tr key={u.id} className={'tap' + (open === u.id ? ' on' : '')} tabIndex={0} onClick={() => setOpen(u.id)} onKeyDown={e => { if (e.key === 'Enter') setOpen(u.id) }}>
            <td><b>{u.name || '(no name)'}</b>{u.admin ? <span className="cpt-dim"> · {u.owner ? 'owner' : 'admin'}</span> : null}<span className="sub">{u.email || u.id}</span></td>
            <td><span className={'cpt-pill ' + (u.ai ? 'plan' : 'free')}>{u.planName}</span>{u.until ? <span className="sub">{left === 0 ? 'ends today' : left + ' days left'}</span> : u.ai ? <span className="sub">no end</span> : null}</td>
            <td>{u.banned ? <span className="cpt-pill bad">Banned</span> : <span className="cpt-pill ok">Active</span>}</td>
            <td className="n">{u.credits == null ? 'No limit' : u.credits.toLocaleString()}</td>
            <td className="n">{cost(u.cost30)}</td><td className="n">{cost(u.costTotal)}</td>
            <td className="n">{moneyOf(u.paid) || '–'}</td><td className="n">{u.calls.toLocaleString()}</td>
            <td>{u.lastAi ? when(u.lastAi) : '–'}</td><td className="n">{u.workouts}</td><td>{u.lastSync ? when(u.lastSync) : '–'}</td><td>{dayOf(u.created)}</td>
          </tr>
        })}</tbody>
      </table>{!shown.length && <div className="cpt-empty">No account matches.</div>}</div>}
      {accounts && <p className="cpt-note">{shown.length} of {rows.length} accounts · {rows.filter(u => u.banned).length} banned · {rows.filter(u => u.ai).length} with AI</p>}
    </div>
    {current && <UserDrawer user={current} plans={bill?.plans || []} onClose={() => setOpen(null)} onChanged={load} />}
  </>
}

/* ---------------- the frame ---------------- */

export default function AdminCockpit() {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(t => t.id === params.get('tab')) ? params.get('tab') : 'overview'
  // The app is a 560 px column with a tab bar; this page takes the whole window (cockpit.css).
  useEffect(() => { document.body.classList.add('cockpit'); return () => document.body.classList.remove('cockpit') }, [])
  return <div className="cpt">
    <nav className="cpt-side" aria-label="Cockpit sections">
      <div className="cpt-brand">{APP_NAME}<i>cockpit</i></div>
      {TABS.map(t => <button key={t.id} type="button" className={'cpt-nav' + (tab === t.id ? ' on' : '')} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setParams({ tab: t.id })}><Icon name={t.icon} />{t.label}</button>)}
      <div className="cpt-side-end">
        <button type="button" className="cpt-nav" onClick={() => nav('/admin')}><Icon name="gear" />Server settings</button>
        <button type="button" className="cpt-nav" data-back="/home" onClick={() => nav('/home')}><Icon name="chevronLeft" />Back to the app</button>
      </div>
    </nav>
    <main className="cpt-main"><div className="cpt-wrap">
      {tab === 'overview' && <Overview />}
      {tab === 'users' && <Users />}
      {tab === 'support' && <SupportSection />}
      {tab === 'requests' && <RequestsSection />}
      {tab === 'models' && <ModelsSection />}
      {tab === 'plans' && <PlansSection />}
      {tab === 'feedback' && <FeedbackSection />}
    </div></main>
  </div>
}
