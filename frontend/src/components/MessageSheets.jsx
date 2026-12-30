// The Message Center's sheets: adding someone by code, a trainer's profile and clients, what a
// trainer may see, and the admin's desk (reports, applications, notices).
import { useEffect, useState } from 'react'
import { t } from '../lib/i18n.js'
import { useUI } from '../store/useUI.js'
import { Button, Section, Row, SelectRow, Switch } from './ui.jsx'
import Icon from './Icon.jsx'
import { confirmSheet } from '../sheets.jsx'
import { getLang } from '../lib/i18n.js'
import { adminGymReports, adminSettleGymReport } from '../lib/gyms-api.js'
import { gymPhotoSrc } from '../lib/gym-photos.js'
import {
  msgInvite, msgPreview, msgRedeem, proGet, proApply, proClients, proClient, proPropose, careAccess, careEnd,
  adminMessages, adminPro, adminReport, adminBroadcast,
} from '../lib/messages-api.js'

export const roleLabel = r => ({ trainer: t('Personal trainer'), dietitian: t('Dietitian'), physio: t('Physiotherapist'), other: t('Coach') }[r] || t('Coach'))
const AREAS = () => [['training', 'dumbbell', t('Training')], ['nutrition', 'bowl', t('Diet plan')], ['weight', 'scale', t('Body weight')], ['health', 'heart', t('Health details')]]
const LEVELS = area => [{ value: 'off', label: t('No access') }, { value: 'read', label: t('Read only') }, ...(area === 'training' || area === 'nutrition' ? [{ value: 'suggest', label: t('Ask me first') }] : [])]
const said = (e, fallback) => (e && e.status && e.message) || fallback || t('The server didn’t answer. Try again in a moment.')
const shareCode = async (code, toast) => {
  try { await navigator.clipboard?.writeText(code); toast(t('Code copied')) } catch { toast(code) }
}

function CodeBox({ code }) {
  const toast = useUI(s => s.toast)
  return <button type="button" className="mc-code" onClick={() => shareCode(code, toast)} aria-label={t('Copy code')}><b>{code}</b><Icon name="share" /></button>
}

function AccessRows({ access, onChange }) {
  return AREAS().map(([k, icon, title]) => <SelectRow key={k} icon={icon} iconTint="var(--acc)" title={title} value={access[k] || 'off'} options={LEVELS(k)} onChange={v => onChange({ ...access, [k]: v })} />)
}

/** Add someone: give them a code, or use theirs. Nobody can be found by searching. */
export function AddSheet({ close, onJoined, isPro }) {
  const toast = useUI(s => s.toast)
  const [mine, setMine] = useState(null)
  const [code, setCode] = useState('')
  const [who, setWho] = useState(null)
  const [access, setAccess] = useState(null)
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const make = async kind => { try { setMine(await msgInvite(kind)) } catch (e) { toast(said(e)) } }
  const check = async () => {
    setBusy(true)
    try { const p = await msgPreview(code); setWho(p); setAccess(p.defaults || null); setAgree(false) } catch (e) { toast(said(e)) }
    setBusy(false)
  }
  const join = async () => {
    setBusy(true)
    try { const r = await msgRedeem(code, access); close(); onJoined?.(r.thread) } catch (e) { toast(said(e)) }
    setBusy(false)
  }
  if (who) return <div>
    <h3>{who.kind === 'care' ? t('Connect with {0}', who.name) : t('Chat with {0}', who.name)}</h3>
    {who.kind === 'care' ? <>
      <p className="small muted">{roleLabel(who.role)}{who.headline ? ' · ' + who.headline : ''}</p>
      {who.credentials && <p className="small">{who.credentials}</p>}
      <div className="mc-warn"><Icon name="shield" /><span>{t('This is a real person, not AI. gmygym reviews trainer profiles but cannot guarantee their qualifications or advice. This is not medical advice.')}</span></div>
      <Section title={t('What {0} may see', who.name)} footer={t('You can change this or end the coaching at any time.')}><AccessRows access={access} onChange={setAccess} /></Section>
      <Row title={t('I agree to share what is selected above with this person')}><Switch checked={agree} onChange={setAgree} aria-label={t('I agree to share what is selected above with this person')} /></Row>
    </> : <p className="small muted">{t('Only share what you are comfortable with. You can block or report anyone from the conversation.')}</p>}
    <div style={{ height: 12 }} />
    <Button variant="primary" disabled={busy || (who.kind === 'care' && !agree)} onClick={join}>{t('Connect')}</Button>
    <div style={{ height: 8 }} />
    <Button variant="ghost" onClick={() => setWho(null)}>{t('Back')}</Button>
  </div>
  return <div>
    <h3>{t('New conversation')}</h3>
    <p className="small muted">{t('People connect with a private code, so nobody can find you by searching.')}</p>
    <Section title={t('I have a code')}>
      <div className="row" style={{ gap: 8, padding: 10 }}>
        <input className="input" value={code} maxLength={12} autoCapitalize="characters" autoCorrect="off" placeholder="ABCD2345" aria-label={t('Code')} onChange={e => setCode(e.target.value.toUpperCase())} />
        <Button size="sm" variant="primary" disabled={busy || code.trim().length < 6} onClick={check}>{t('Continue')}</Button>
      </div>
    </Section>
    <Section title={t('Invite someone')} footer={t('A code works once and for 14 days.')}>
      <Row icon="person" iconTint="var(--blue)" title={t('Invite a person')} accessory="chevron" onClick={() => make('person')} />
      {isPro && <Row icon="clipboard" iconTint="var(--orange)" title={t('Invite a client')} accessory="chevron" onClick={() => make('care')} />}
      {mine && <div style={{ padding: 10 }}><CodeBox code={mine.code} /></div>}
    </Section>
  </div>
}

/** Apply as a trainer or dietitian, and see your clients once approved. */
export function ProSheet({ close, onOpenThread }) {
  const toast = useUI(s => s.toast)
  const openSheet = useUI(s => s.openSheet)
  const [pro, setPro] = useState(undefined)
  const [form, setForm] = useState({ role: 'trainer', headline: '', bio: '', credentials: '' })
  const [clients, setClients] = useState([])
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    proGet().then(r => { setPro(r.pro); if (r.pro) { setForm(r.pro); if (r.pro.status === 'approved') proClients().then(c => setClients(c.clients)).catch(() => {}) } }).catch(() => setPro(null))
  }, [])
  const save = async () => { try { const r = await proApply(form); setPro(r.pro); setEditing(false); toast(t('Sent for review')) } catch (e) { toast(said(e)) } }
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  if (pro === undefined) return <div className="sp-empty">{t('Loading…')}</div>
  if (!pro || editing) return <div>
    <h3>{t('Trainer and dietitian account')}</h3>
    <p className="small muted">{t('Work with your clients here: see the programs they allow, suggest changes, and share documents. We review every profile first.')}</p>
    <Section>
      <SelectRow icon="person" iconTint="var(--acc)" title={t('I am a')} value={form.role} options={['trainer', 'dietitian', 'physio', 'other'].map(value => ({ value, label: roleLabel(value) }))} onChange={v => set('role', v)} />
    </Section>
    <label className="mc-field"><span>{t('Headline')}</span><input className="input" maxLength={80} value={form.headline} onChange={e => set('headline', e.target.value)} placeholder={t('Strength coach, 8 years')} /></label>
    <label className="mc-field"><span>{t('Qualifications')}</span><textarea className="input" maxLength={600} value={form.credentials} onChange={e => set('credentials', e.target.value)} placeholder={t('Certificates, licence numbers, where you studied')} /></label>
    <label className="mc-field"><span>{t('About you')}</span><textarea className="input" maxLength={800} value={form.bio} onChange={e => set('bio', e.target.value)} /></label>
    <Button variant="primary" disabled={!form.headline.trim() || !form.credentials.trim()} onClick={save}>{t('Send for review')}</Button>
  </div>
  return <div>
    <h3>{roleLabel(pro.role)}</h3>
    <p className="small muted">{pro.headline}</p>
    <div className={'mc-status ' + pro.status}>{pro.status === 'approved' ? t('Approved') : pro.status === 'rejected' ? t('Not approved') : t('Waiting for review')}</div>
    {pro.status === 'approved' && <Section title={t('Clients')} footer={clients.length ? null : t('Invite a client with a code from New conversation.')}>
      {clients.map(c => <Row key={c.uid} icon="person" iconTint="var(--orange)" title={c.name} accessory="chevron" onClick={() => { close(); onOpenThread?.(c.thread) }} />)}
    </Section>}
    <Button onClick={() => setEditing(true)}>{t('Edit profile')}</Button>
    <p className="small dim" style={{ marginTop: 10 }}>{t('Changing your profile sends it for review again.')}</p>
  </div>
}

/** A client's own page for one trainer: what they may see, and ending it. */
export function CareSheet({ thread, close, onChanged }) {
  const toast = useUI(s => s.toast)
  const [access, setAccess] = useState(thread.care.access)
  const save = async next => {
    const was = access
    setAccess(next)
    try { await careAccess(thread.care.pro, next); onChanged?.() } catch (e) { setAccess(was); toast(said(e)) }
  }
  const end = () => confirmSheet({
    title: t('End coaching with {0}?', thread.name), message: t('They immediately lose access to your data. Your messages stay here.'),
    confirmText: t('End coaching'), danger: true,
    onConfirm: async () => { try { await careEnd(thread.care.pro); close(); onChanged?.() } catch (e) { toast(said(e)) } },
  })
  return <div>
    <h3>{t('What {0} may see', thread.name)}</h3>
    <Section footer={t('You can change this or end the coaching at any time.')}><AccessRows access={access} onChange={save} /></Section>
    <Button variant="danger" onClick={end}>{t('End coaching')}</Button>
  </div>
}

const SLOTS = () => ({ breakfast: t('Breakfast'), snack1: t('Snack'), lunch: t('Lunch'), snack2: t('Snack'), dinner: t('Dinner') })
const weekdayName = d => new Date(Date.UTC(2024, 0, d)).toLocaleDateString(getLang(), { weekday: 'long', timeZone: 'UTC' })

/** A dietitian on a client's menu: replace a meal, set the water target, record likes and allergies. */
function DietEditor({ c, thread, close, onSent, onBack }) {
  const toast = useUI(s => s.toast)
  const can = c.access.nutrition === 'suggest'
  const [day, setDay] = useState(1)
  const [meal, setMeal] = useState(null)
  const [dish, setDish] = useState({ name: '', kcal: '', protein: '', carbs: '', fat: '', items: '' })
  const [everyDay, setEveryDay] = useState(false)
  const [water, setWater] = useState(c.water?.mode === 'manual' ? String(c.water.ml / 1000) : '')
  const [likes, setLikes] = useState(c.prefs?.likes || '')
  const [dislikes, setDislikes] = useState(c.prefs?.dislikes || '')
  const [allergy, setAllergy] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const diet = c.diet
  const recipeOf = id => diet?.recipes?.find(r => r.id === id)
  const send = async changes => {
    setBusy(true)
    try { await proPropose(thread.care.client, note.trim() || t('Menu update'), changes, 'nutrition'); close(); onSent?.() } catch (e) { toast(said(e)) }
    setBusy(false)
  }
  if (meal) return <div>
    <h3>{weekdayName(day)} · {SLOTS()[meal.slot] || meal.slot}</h3>
    <p className="small muted">{recipeOf(meal.recipe)?.name}</p>
    <label className="mc-field"><span>{t('New dish')}</span><input className="input" maxLength={80} value={dish.name} onChange={e => setDish(x => ({ ...x, name: e.target.value }))} /></label>
    <div className="mc-nums mc-nums-4">{[['kcal', 'kcal'], ['protein', t('Protein')], ['carbs', t('Carbs')], ['fat', t('Fat')]].map(([k, l]) => <label key={k} className="mc-field"><span>{l}</span><input className="input" inputMode="numeric" value={dish[k]} onChange={e => setDish(x => ({ ...x, [k]: e.target.value.replace(/\D/g, '') }))} /></label>)}</div>
    <label className="mc-field"><span>{t('Ingredients')}</span><textarea className="input" maxLength={500} value={dish.items} placeholder={t('One per line or separated by commas')} onChange={e => setDish(x => ({ ...x, items: e.target.value }))} /></label>
    <Row title={t('Every day of the week')}><Switch checked={everyDay} onChange={setEveryDay} aria-label={t('Every day of the week')} /></Row>
    <label className="mc-field"><span>{t('Why')}</span><input className="input" maxLength={200} value={note} onChange={e => setNote(e.target.value)} /></label>
    <Button variant="primary" disabled={busy || !dish.name.trim() || !dish.kcal || !dish.items.trim()} onClick={() => send([{ op: 'swap_meal', slot: meal.slot, ...(everyDay ? { days: diet.days.filter(d => d.meals.some(m => m.slot === meal.slot)).map(d => d.day) } : { day }),
      newRecipe: { name: dish.name, kcal: Number(dish.kcal), protein: Number(dish.protein) || 0, carbs: Number(dish.carbs) || 0, fat: Number(dish.fat) || 0, ingredients: dish.items.split(/[\n,]+/).map(x => x.trim()).filter(Boolean).map(item => ({ item, qty: '' })) } }])}>{t('Suggest this change')}</Button>
    <div style={{ height: 8 }} />
    <Button variant="ghost" onClick={() => setMeal(null)}>{t('Back')}</Button>
  </div>
  const today = diet?.days?.find(d => d.day === day)
  const prefChanges = () => {
    const out = []
    const ml = water.trim() ? Math.round(parseFloat(water.replace(',', '.')) * 1000) : null
    if (water.trim() && ml !== c.water?.ml) out.push({ op: 'set_water', ml })
    const p = {}
    if (likes !== (c.prefs?.likes || '')) p.likes = likes
    if (dislikes !== (c.prefs?.dislikes || '')) p.dislikes = dislikes
    if (allergy.trim()) p.addAllergies = allergy.split(',').map(x => x.trim()).filter(Boolean)
    if (Object.keys(p).length) out.push({ op: 'set_preferences', ...p })
    return out
  }
  return <div>
    <h3>{t('Menu of {0}', c.name)}</h3>
    {!can && <p className="small muted">{t('This client lets you see their diet but not change it.')}</p>}
    {diet ? <>
      <div className="chips-row mc-days">{diet.days.map(d => <button key={d.day} type="button" className={'chip nocap' + (d.day === day ? ' on' : '')} onClick={() => setDay(d.day)}>{weekdayName(d.day).slice(0, 3)}</button>)}</div>
      <Section title={today ? `${weekdayName(day)} · ${today.kcal} kcal` : ''}>
        {(today?.meals || []).map(m => { const r = recipeOf(m.recipe); return <Row key={m.slot} title={r?.name || m.recipe} subtitle={`${SLOTS()[m.slot] || m.slot} · ${Math.round((r?.kcal || 0) * m.servings)} kcal`} accessory={can ? 'chevron' : 'none'}
          onClick={can ? () => { setMeal(m); setDish({ name: '', kcal: '', protein: '', carbs: '', fat: '', items: '' }); setEveryDay(false); setNote('') } : undefined} /> })}
      </Section>
    </> : <p className="small muted">{t('This client has no week of meals yet.')}</p>}
    {c.prefs?.allergies?.length > 0 && <div className="mc-warn"><Icon name="warning" /><span><b>{t('Allergies and intolerances')}:</b> {c.prefs.allergies.join(', ')}</span></div>}
    {can && <>
      <label className="mc-field"><span>{t('Water target')} (L)</span><input className="input" inputMode="decimal" value={water} placeholder={t('Automatic')} onChange={e => setWater(e.target.value.replace(/[^0-9.,]/g, ''))} /></label>
      <label className="mc-field"><span>{t('Foods you like')}</span><input className="input" maxLength={200} value={likes} onChange={e => setLikes(e.target.value)} /></label>
      <label className="mc-field"><span>{t('Foods you don’t like')}</span><input className="input" maxLength={200} value={dislikes} onChange={e => setDislikes(e.target.value)} /></label>
      <label className="mc-field"><span>{t('Add an allergy')}</span><input className="input" maxLength={80} value={allergy} onChange={e => setAllergy(e.target.value)} /></label>
      <Button variant="primary" disabled={busy || !prefChanges().length} onClick={() => send(prefChanges())}>{t('Suggest this change')}</Button>
      <div style={{ height: 8 }} />
    </>}
    <Button variant="ghost" onClick={onBack}>{t('Back')}</Button>
  </div>
}

/** A trainer's view of one client, only what that client allowed, and suggesting a change. */
export function ClientSheet({ thread, close, onSent }) {
  const toast = useUI(s => s.toast)
  const [c, setC] = useState(null)
  const [pick, setPick] = useState(null)
  const [vals, setVals] = useState({ sets: '', reps: '', weight: '' })
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [menu, setMenu] = useState(false)
  useEffect(() => { proClient(thread.care.client).then(r => setC(r.client)).catch(e => { toast(said(e)); close() }) }, [])
  if (!c) return <div className="sp-empty">{t('Loading…')}</div>
  if (menu) return <DietEditor c={c} thread={thread} close={close} onSent={onSent} onBack={() => setMenu(false)} />
  const can = c.access.training === 'suggest'
  const send = async () => {
    const n = v => (v === '' ? undefined : Number(v))
    const change = { op: 'set', routine: pick.r.id, exercise: pick.e.id, sets: n(vals.sets), reps: n(vals.reps), weight: n(vals.weight) }
    setBusy(true)
    try { await proPropose(thread.care.client, note.trim() || `${pick.e.name}`, [change]); close(); onSent?.() } catch (e) { toast(said(e)) }
    setBusy(false)
  }
  if (pick) return <div>
    <h3>{pick.e.name}</h3>
    <p className="small muted">{pick.r.name}</p>
    <div className="mc-nums">
      {['sets', 'reps', 'weight'].map(k => <label key={k} className="mc-field"><span>{{ sets: t('Sets'), reps: t('Reps'), weight: t('Weight') }[k]}</span>
        <input className="input" inputMode="decimal" value={vals[k]} placeholder={String(pick.e[k] ?? '')} onChange={e => setVals(x => ({ ...x, [k]: e.target.value.replace(/[^0-9.]/g, '') }))} /></label>)}
    </div>
    <label className="mc-field"><span>{t('Why')}</span><input className="input" maxLength={200} value={note} onChange={e => setNote(e.target.value)} /></label>
    <p className="small dim">{t('{0} gets this as a card and decides whether to accept it.', c.name)}</p>
    <Button variant="primary" disabled={busy || (vals.sets === '' && vals.reps === '' && vals.weight === '')} onClick={send}>{t('Suggest this change')}</Button>
    <div style={{ height: 8 }} />
    <Button variant="ghost" onClick={() => setPick(null)}>{t('Back')}</Button>
  </div>
  return <div>
    <h3>{t('Program of {0}', c.name)}</h3>
    {c.access.training === 'off' && <p className="small muted">{t('This client has not shared their training with you.')}</p>}
    {(c.routines || []).map(r => <Section key={r.id} title={r.name}>
      {r.exercises.map(e => <Row key={e.id} title={e.name} subtitle={`${e.sets || '-'} × ${e.sec ? e.sec + ' s' : e.reps || '-'}${e.weight ? ' · ' + e.weight + ' ' + c.unit : ''}`} accessory={can ? 'chevron' : 'none'} onClick={can ? () => { setPick({ r, e }); setVals({ sets: '', reps: '', weight: '' }) } : undefined} />)}
    </Section>)}
    {c.weights?.length > 0 && <Section title={t('Body weight')}><Row title={c.weights.at(-1).date} value={`${c.weights.at(-1).weight} ${c.unit}`} /></Section>}
    {c.health && <Section title={t('Health details')}><Row title={t('Height')} value={c.health.heightCm ? c.health.heightCm + ' cm' : '-'} /><Row title={t('Born')} value={c.health.birthYear || '-'} />{c.health.limitations && <Row title={String(c.health.limitations).slice(0, 200)} />}</Section>}
    {c.access.nutrition !== 'off' && <Section title={t('Diet plan')}><Row icon="bowl" iconTint="var(--orange)" title={c.diet?.name || t('Week of meals')} subtitle={t('Menu, water, likes and allergies')} accessory="chevron" onClick={() => setMenu(true)} /></Section>}
  </div>
}

/** The admin's desk: reports, trainer applications, notices to everyone. */
export function AdminSheet() {
  const toast = useUI(s => s.toast)
  const [d, setD] = useState(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [audience, setAudience] = useState('all')
  const [gymReports, setGymReports] = useState([])
  // A server without shared gyms has no such list.
  const load = () => { adminGymReports().then(setGymReports).catch(() => {}); return adminMessages().then(setD).catch(e => toast(said(e))) }
  useEffect(() => { load() }, [])
  const review = async (uid, status) => { try { await adminPro(uid, status); load() } catch (e) { toast(said(e)) } }
  const resolve = async (id, action) => { try { await adminReport(id, action); load() } catch (e) { toast(said(e)) } }
  const settle = async (id, action) => { try { await adminSettleGymReport(id, action); load() } catch (e) { toast(said(e)) } }
  const send = () => confirmSheet({
    title: t('Send this notice?'), message: audience === 'pros' ? t('It goes to every approved trainer and dietitian.') : t('It goes to every account.'), confirmText: t('Send'),
    onConfirm: async () => { try { const r = await adminBroadcast(title, body, audience); setTitle(''); setBody(''); toast(t('Sent to {0}', r.sent)) } catch (e) { toast(said(e)) } },
  })
  if (!d) return <div className="sp-empty">{t('Loading…')}</div>
  return <div>
    <h3>{t('Message Center admin')}</h3>
    <Section title={t('Send a notice')}>
      <div style={{ padding: 10, display: 'grid', gap: 8 }}>
        <input className="input" maxLength={120} placeholder={t('Title')} value={title} onChange={e => setTitle(e.target.value)} />
        <textarea className="input" maxLength={2000} placeholder={t('Message')} value={body} onChange={e => setBody(e.target.value)} />
      </div>
      <SelectRow icon="bell" iconTint="var(--orange)" title={t('Send to')} value={audience} options={[{ value: 'all', label: t('Everyone') }, { value: 'pros', label: t('Trainers and dietitians') }]} onChange={setAudience} />
      <div style={{ padding: 10 }}><Button variant="primary" disabled={!title.trim() || !body.trim()} onClick={send}>{t('Send')}</Button></div>
    </Section>
    <Section title={t('Trainer applications')} footer={d.pros.length ? null : t('None waiting.')}>
      {d.pros.map(p => <div key={p.uid} className="mc-admin"><b>{p.name}</b> · {roleLabel(p.role)}<div className="small">{p.headline}</div><div className="small muted">{p.credentials}</div>
        <div className="ag-card-btns"><button type="button" className="chip nocap on" onClick={() => review(p.uid, 'approved')}>{t('Approve')}</button><button type="button" className="chip nocap" onClick={() => review(p.uid, 'rejected')}>{t('Reject')}</button></div></div>)}
    </Section>
    <Section title={t('Reports')} footer={d.reports.length ? null : t('None waiting.')}>
      {d.reports.map(r => <div key={r.id} className="mc-admin"><b>{r.reported}</b><div className="small">{r.excerpt}</div><div className="small muted">{r.reason}</div>
        <div className="ag-card-btns"><button type="button" className="chip nocap on" onClick={() => resolve(r.id, 'remove')}>{t('Remove message')}</button><button type="button" className="chip nocap" onClick={() => resolve(r.id, 'dismiss')}>{t('Dismiss')}</button></div></div>)}
    </Section>
    <Section title={t('Gym reports')} footer={gymReports.length ? null : t('None waiting.')}>
      {gymReports.map(r => <div key={r.id} className="mc-admin"><b>{r.gym}</b><div className="small">{r.text}</div><div className="small muted">{r.reason}</div>
        {r.cover && <img className="gym-cover" src={gymPhotoSrc(r.cover)} alt="" />}
        <div className="ag-card-btns"><button type="button" className="chip nocap on" onClick={() => settle(r.id, 'remove')}>{t('Remove')}</button><button type="button" className="chip nocap" onClick={() => settle(r.id, 'dismiss')}>{t('Dismiss')}</button></div></div>)}
    </Section>
  </div>
}
