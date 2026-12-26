// The admin's billing panel (afitapp): what the AI cost against what came in, by day, week or
// month; every account with its plan, credits, AI cost and payments; and one account in detail,
// where a plan is given or taken back and credits are added. English like the rest of the admin
// dashboard. api/billing/routes.js serves it; docs/dev/BILLING.md has the model.
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUI } from '../store/useUI.js'
import { Segmented, Button, SearchField, MenuButton, NumberField } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import { adminBillingOverview, adminBillingUsers, adminBillingUser, adminGrant, adminRevoke, adminCredits, moneyOf, money, usd, chartOf, usdIncome, daysLeft } from '../lib/billing-api.js'
import '../billing.css'

const BUCKETS = [{ value: 'day', label: 'Daily' }, { value: 'week', label: 'Weekly' }, { value: 'month', label: 'Monthly' }]
const DURATIONS = [{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }, { value: '365', label: '1 year' }, { value: '', label: 'No end' }]
const SORTS = [{ value: 'cost', label: 'AI cost, 30 days' }, { value: 'paid', label: 'Paid' }, { value: 'recent', label: 'Last AI use' }, { value: 'name', label: 'Name' }]
const day = d => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const tick = (t, bucket) => new Date(t).toLocaleDateString(undefined, bucket === 'month' ? { month: 'short' } : { day: 'numeric', month: 'short' })
const sumPaid = by => Object.values(by || {}).reduce((a, b) => a + b, 0)

function Tile({ label, value, sub, tone }) {
  return <div className={'bill-tile' + (tone ? ' ' + tone : '')}><span>{label}</span><b>{value}</b>{sub ? <i>{sub}</i> : null}</div>
}

/** Cost and income side by side for each step of the series. */
function CostChart({ series, bucket }) {
  const c = chartOf(series)
  const H = 120
  const every = Math.ceil(c.rows.length / 6)
  return <div className="bill-chart" role="img" aria-label="AI cost against income">
    <div className="bill-bars" style={{ height: H }}>
      {c.rows.map(r => <div key={r.t} className="bill-col" title={`${tick(r.t, bucket)}: cost ${usd(r.cost)}, income ${usd(r.income)}, ${r.calls} calls`}>
        <b className="in" style={{ height: Math.round((r.income / c.max) * H) }} />
        <b className="out" style={{ height: Math.max(r.cost ? 2 : 0, Math.round((r.cost / c.max) * H)) }} />
      </div>)}
    </div>
    <div className="bill-ticks">{c.rows.map((r, i) => <span key={r.t}>{i % every === 0 ? tick(r.t, bucket) : ''}</span>)}</div>
    <div className="bill-legend"><span className="in">Income (USD)</span><span className="out">AI cost</span>{c.rows.some(r => r.other) ? <em>Income in other currencies is in the totals, not on the bars.</em> : null}</div>
  </div>
}

function UserDetail({ uid, plans, onChanged }) {
  const toast = useUI(s => s.toast)
  const [d, setD] = useState(null)
  const [plan, setPlan] = useState('pro')
  const [days, setDays] = useState('30')
  const [credits, setCredits] = useState(100)
  const load = () => adminBillingUser(uid).then(setD).catch(() => toast('Could not load this account.'))
  useEffect(() => { setD(null); load() }, [uid])
  const act = async (fn, done) => { try { await fn(); toast(done); await load(); onChanged() } catch (e) { toast(e?.message || 'That did not work.') } }
  if (!d) return <div className="bill-detail dim">Loading…</div>
  const top = Math.max(0.0001, ...d.days.map(x => x.usd))
  return <div className="bill-detail">
    <div className="bill-acts">
      <div className="bill-act">
        <span className="lbl2">Give a plan</span>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <MenuButton title="Plan" value={plan} options={plans.filter(p => p.id !== 'free').map(p => ({ value: p.id, label: p.name }))} onChange={setPlan} />
          <MenuButton title="For" value={days} options={DURATIONS} onChange={setDays} />
          <Button size="sm" variant="primary" onClick={() => act(() => adminGrant(uid, plan, days ? Number(days) : null, 'by admin'), 'Plan given.')}>Give</Button>
        </div>
      </div>
      <div className="bill-act">
        <span className="lbl2">Credits</span>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <NumberField className="input bill-n" decimal={false} value={credits} aria-label="Credits" onChange={v => setCredits(Number(v) || 0)} />
          <Button size="sm" onClick={() => credits > 0 && act(() => adminCredits(uid, credits, 'by admin'), credits + ' credits added.')}>Add</Button>
          <Button size="sm" onClick={() => credits > 0 && act(() => adminCredits(uid, -credits, 'by admin'), credits + ' credits removed.')}>Remove</Button>
        </div>
      </div>
    </div>

    <div className="lbl2">Plans given and bought</div>
    {d.grants.length ? d.grants.map(g => <div key={g.id} className={'bill-line' + (g.revoked || (g.until && Date.parse(g.until) < Date.now()) ? ' off' : '')}>
      <span><b>{g.plan}</b> · {g.source}{g.note ? ' · ' + g.note : ''}</span>
      <span>{day(g.from)} → {g.revoked ? 'taken back ' + day(g.revoked) : g.until ? day(g.until) : 'no end'}</span>
      {!g.revoked && g.source !== 'subscription' && (!g.until || Date.parse(g.until) > Date.now()) && <Button size="sm" onClick={() => act(() => adminRevoke({ id: g.id, uid }), 'Taken back.')}>Take back</Button>}
    </div>) : <div className="dim small">None: this account is on the free plan.</div>}

    <div className="lbl2">AI cost, last 30 days</div>
    {d.days.length ? <div className="bill-mini">{d.days.map(x => <b key={x.t} title={`${day(x.t)}: ${usd(x.usd)}, ${x.calls} calls`} style={{ height: Math.max(2, Math.round((x.usd / top) * 44)) }} />)}</div> : <div className="dim small">No AI use yet.</div>}
    {d.kinds.length > 0 && <table className="bill-table"><thead><tr><th>What</th><th>Model</th><th>Calls</th><th>Tokens in / out</th><th>Cost</th></tr></thead>
      <tbody>{d.kinds.map(k => <tr key={k.kind + k.model}><td>{k.kind}</td><td>{k.model}</td><td>{k.calls}</td><td>{k.tokensIn.toLocaleString()} / {k.tokensOut.toLocaleString()}</td><td>{usd(k.usd)}</td></tr>)}</tbody></table>}

    {d.ledger.length > 0 && <><div className="lbl2">Credits, latest first</div>
      <table className="bill-table"><tbody>{d.ledger.slice(0, 15).map((l, i) => <tr key={i}><td>{day(l.at)}</td><td>{l.reason}{l.kind ? ' · ' + l.kind : ''}</td><td className={l.delta < 0 ? 'neg' : 'pos'}>{l.delta > 0 ? '+' : ''}{l.delta}</td><td>{l.delta > 0 && l.expires ? 'until ' + day(l.expires) : ''}</td></tr>)}</tbody></table></>}

    {d.invoices.length > 0 && <><div className="lbl2">Payments</div>
      <table className="bill-table"><tbody>{d.invoices.map((i, k) => <tr key={k}><td>{day(i.at)}</td><td>{i.status}</td><td>{money(i.amount, i.currency)}</td><td>{i.url ? <a href={i.url} target="_blank" rel="noopener noreferrer">receipt</a> : ''}</td></tr>)}</tbody></table></>}
  </div>
}

export default function AdminBilling() {
  const nav = useNavigate()
  const [bucket, setBucket] = useState('day')
  const [over, setOver] = useState(null)
  const [list, setList] = useState(null)
  const [error, setError] = useState(null)
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('cost')
  const [open, setOpen] = useState(null)

  const loadUsers = () => adminBillingUsers().then(setList).catch(e => setError(e?.status === 404 ? 'off' : 'error'))
  useEffect(() => { loadUsers() }, [])
  useEffect(() => { adminBillingOverview(bucket).then(setOver).catch(e => setError(e?.status === 404 ? 'off' : 'error')) }, [bucket])

  const users = useMemo(() => {
    const f = q.trim().toLowerCase()
    const rows = (list?.users || []).filter(u => !f || u.name.toLowerCase().includes(f) || (u.email || '').toLowerCase().includes(f))
    const by = { cost: (a, b) => b.cost.d30 - a.cost.d30, paid: (a, b) => sumPaid(b.paid) - sumPaid(a.paid), recent: (a, b) => String(b.lastAi || '').localeCompare(String(a.lastAi || '')), name: (a, b) => a.name.localeCompare(b.name) }
    return rows.slice().sort(by[sort])
  }, [list, q, sort])

  const head = <div className="hdr">
    <button className="iconbtn" data-back="/admin" onClick={() => nav('/admin')} aria-label="Back"><Icon name="chevronLeft" /></button>
    <div style={{ flex: 1, marginInlineStart: 12, minWidth: 0 }}><h1>Billing</h1><div className="sub">Plans, credits, AI cost and income</div></div>
  </div>
  if (error === 'off') return <div className="wide bill">{head}<div className="card">Billing needs the database (DATABASE_URL). It is off on this server.</div></div>

  const tot = over?.totals
  const income = tot ? usdIncome(tot.income) : 0
  const margin = tot ? income - tot.costUsd : 0
  const span = bucket === 'day' ? 'last 30 days' : bucket === 'week' ? 'last 12 weeks' : 'last 12 months'
  return <div className="wide bill">
    {head}
    <div className="card">
      <div className="row between" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <b>AI cost against income</b>
        <Segmented value={bucket} onChange={setBucket} options={BUCKETS} />
      </div>
      {over ? <>
        <div className="bill-tiles">
          <Tile label="AI cost" value={usd(tot.costUsd)} sub={span} tone="out" />
          <Tile label="Income" value={moneyOf(tot.income) || '$0'} sub={span} tone="in" />
          <Tile label="Margin (USD)" value={(margin < 0 ? '-' : '') + usd(Math.abs(margin))} sub={income > 0 ? Math.round((margin / income) * 100) + '% of income' : 'no USD income yet'} tone={margin < 0 ? 'out' : 'in'} />
          <Tile label="AI calls" value={tot.calls.toLocaleString()} sub={tot.credits + ' credits spent'} />
          <Tile label="Accounts" value={over.accounts.all} sub={over.accounts.withAi + ' with AI'} />
          <Tile label="Subscriptions" value={over.accounts.subscriptions.filter(s => ['active', 'trialing', 'past_due'].includes(s.status)).reduce((a, s) => a + s.n, 0)} sub={over.accounts.subscriptions.map(s => s.n + ' ' + s.status).join(', ') || 'none yet'} />
        </div>
        <CostChart series={over.series} bucket={bucket} />
        {over.byKind.length > 0 && <table className="bill-table"><thead><tr><th>What the AI did</th><th>Model</th><th>Calls</th><th>Cost</th><th>Per call</th></tr></thead>
          <tbody>{over.byKind.map(k => <tr key={k.kind + k.model}><td>{k.kind}</td><td>{k.model}</td><td>{k.calls}</td><td>{usd(k.usd)}</td><td>{usd(k.usd / Math.max(1, k.calls))}</td></tr>)}</tbody></table>}
      </> : <div className="dim">{error ? 'Could not load the numbers.' : 'Loading…'}</div>}
    </div>

    <div className="card">
      <div className="row between" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <b>Accounts{list ? ' (' + list.users.length + ')' : ''}</b>
        <MenuButton title="Sort by" value={sort} options={SORTS} onChange={setSort} />
      </div>
      <SearchField value={q} onChange={e => setQ(e.target.value)} onClear={() => setQ('')} placeholder="Search by name or e-mail" aria-label="Search accounts" />
      {list ? users.map(u => {
        const left = daysLeft(u.until)
        return <div key={u.id} className={'bill-user' + (open === u.id ? ' open' : '')}>
          <button type="button" className="bill-user-h" onClick={() => setOpen(o => (o === u.id ? null : u.id))} aria-expanded={open === u.id}>
            <span className="bill-who"><b>{u.name || '(no name)'}</b>{u.admin ? <em>admin</em> : null}<i>{u.email || u.id}</i></span>
            <span className={'adm-pill' + (u.ai ? ' acc' : '')}>{u.planName}{u.until ? ' · ' + (left === 0 ? 'ends today' : left + ' d') : u.ai ? ' · no end' : ''}</span>
            <span className="bill-nums">
              <span><i>Credits</i>{u.credits == null ? '∞' : u.credits}</span>
              <span><i>Cost 30 d</i>{usd(u.cost.d30)}</span>
              <span><i>Cost total</i>{usd(u.cost.total)}</span>
              <span><i>Paid</i>{moneyOf(u.paid) || '–'}</span>
            </span>
          </button>
          {open === u.id && <>
            <div className="bill-sub dim">Today {usd(u.cost.today)} · 7 days {usd(u.cost.d7)} · {u.calls} AI calls{u.lastAi ? ' · last ' + day(u.lastAi) : ''}{u.subscription ? ' · subscription ' + u.subscription.status + (u.subscription.cancels ? ', ends ' : ', renews ') + day(u.subscription.renews) : ''}{u.source ? ' · plan from: ' + u.source : ''}</div>
            <UserDetail uid={u.id} plans={list.plans} onChanged={() => { loadUsers(); adminBillingOverview(bucket).then(setOver).catch(() => {}) }} />
          </>}
        </div>
      }) : <div className="dim">{error ? 'Could not load the accounts.' : 'Loading…'}</div>}
      {list && <div className="dim small" style={{ marginTop: 10 }}>Credits per AI action: {Object.entries(list.costs).map(([k, v]) => k + ' ' + v).join(', ')}.</div>}
    </div>
  </div>
}
