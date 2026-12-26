// One coach action on a plan, inside the chat: what it would change, then Accept and Reject, or
// Revert once it is in (api/agent/cards.js). A whole plan or week goes in here on the device, by
// the same code as the Coach's own cards.
import { useState } from 'react'
import { t, getLang } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { cardDecide } from '../lib/agent-api.js'
import { applyCreatedPlan } from '../lib/coach.js'
import { personaCard, isCoachId } from '../lib/coach-personas.js'
import { fmtDate } from '../lib/format.js'
import Icon from './Icon.jsx'

const STATUS = {
  pending: () => t('Waiting for your answer'), accepted: () => t('Accepted'),
  rejected: () => t('Rejected'), reverted: () => t('Reverted'), replaced: () => t('Replaced'),
}

// What a change did, in the person's language (api/agent/diet-ops.js): facts, worded here.
const SLOT = () => ({ breakfast: t('Breakfast'), lunch: t('Lunch'), dinner: t('Dinner'), snack1: t('Snack'), snack2: t('Snack'), snack3: t('Snack before bed') })
const weekday = d => new Date(Date.UTC(2024, 0, Number(d))).toLocaleDateString(getLang(), { weekday: 'long', timeZone: 'UTC' })
const PREF = () => ({ likes: t('Foods you like'), dislikes: t('Foods you don’t like'), exerciseLikes: t('Exercises you like'), exerciseDislikes: t('Exercises you don’t like'), diet: t('Diet'), budget: t('Budget'), mealsPerDay: t('Meals a day'), cookMin: t('Cooking time') })
const litres = ml => (ml == null ? t('Automatic') : (ml / 1000).toLocaleString(getLang(), { maximumFractionDigits: 2 }) + ' L')
const ABOUT = () => ({ interests: t('Interests'), hobbies: t('Hobbies'), books: t('Books you love'), movies: t('Movies you love'), series: t('Series you love'), music: t('Music you love'), goals: t('What matters to you'), avoid: t('Things to avoid') })
export function detailText(x) {
  if (typeof x === 'string') return x
  if (x.t === 'meal') return `${weekday(x.day)}, ${SLOT()[x.slot] || x.slot}: ${x.from ? x.from + (x.to ? ' → ' : ' ✕') : '+ '}${x.to || ''}`
  if (x.t === 'log') {
    const where = `${weekday(((new Date(x.date + 'T12:00:00Z').getUTCDay() + 6) % 7) + 1)}, ${SLOT()[x.slot] || x.slot}`
    const ate = (x.items || []).map(i => `${i.name} (${i.kcal} kcal)`).join(', ')
    if (x.action === 'ate_planned') return `${where}: ${t('Eaten')}${x.from ? ' · ' + x.from : ''}`
    if (x.action === 'skipped') return `${where}: ${t('Skipped')}${x.from ? ' · ' + x.from : ''}`
    return `${where}: ${x.from ? x.from + ' → ' : ''}${ate}`
  }
  if (x.t === 'servings') return `${weekday(x.day)}, ${x.name}: ${x.from} → ${x.to}`
  if (x.t === 'recipe') return `${x.name}: ${x.kcal} kcal, ${t('Protein')} ${x.protein} g`
  if (x.t === 'water') return `${t('Water target')}: ${litres(x.from)} → ${litres(x.to)}`
  if (x.t === 'allergy+') return `${t('Allergies and intolerances')}: + ${x.name}`
  if (x.t === 'allergy-') return `${t('Allergies and intolerances')}: ✕ ${x.name}`
  if (x.t === 'about+') return `${ABOUT()[x.field] || x.field}: + ${x.value}`
  if (x.t === 'about-') return `${ABOUT()[x.field] || x.field}: ✕ ${x.value}`
  if (x.t === 'notes') return t('About me') + ': ' + t('Anything else')
  if (x.t === 'item+' || x.t === 'item~') return `${x.t === 'item+' ? '+ ' : ''}${x.title} · ${fmtDate(x.date)}${x.at ? ' ' + x.at : ''}`
  if (x.t === 'item-') return `✕ ${x.title} · ${fmtDate(x.date)}`
  if (x.t === 'pref') return `${PREF()[x.key] || x.key}: ${x.value || '-'}`
  return ''
}

export default function AgentCard({ card, onChanged, readOnly = false }) {
  const toast = useUI(s => s.toast)
  const [busy, setBusy] = useState(false)
  const [pick, setPick] = useState(0)
  const options = card.options || []
  const shown = options[Math.min(pick, Math.max(0, options.length - 1))]
  const who = isCoachId(card.coach) ? personaCard(card.coach).name : card.coachName || t('Your edit')
  const act = async decision => {
    setBusy(true)
    try {
      const r = await cardDecide(card.id, decision, pick)
      if (r.apply) {
        const st = useStore.getState()
        st.update(s => {
          if (r.apply.kind === 'diet') {
            const n = s.nutrition || {}
            s.nutrition = { ...n, prevPlan: n.plan || null, plan: { ...r.apply.diet, id: r.apply.id, at: Date.now() } }
          } else applyCreatedPlan(s, r.apply, { schedule: true })
        })
        await st.pushState?.()
      } else await useStore.getState().pullState?.()
      if (r.partly) toast(t('Part of it had changed since, so only the rest was reverted.'))
      await onChanged?.()
    } catch (e) { toast(e?.message || t('Could not save. Check your connection and try again.')) }
    setBusy(false)
  }
  return <div className={'ag-card ' + card.status}>
    <div className="ag-card-h">
      <Icon name={card.area === 'nutrition' ? 'bowl' : 'dumbbell'} />
      <b>{card.area === 'nutrition' ? t('Diet plan') : t('Training')} · {who}</b>
      <span className="ag-card-st">{card.kind === 'day-log' && card.status === 'accepted' ? t('Recorded') : (STATUS[card.status] || (() => card.status))()}</span>
    </div>
    {(shown?.name || card.summary) && <div className="ag-card-sum">{shown?.name ? <b>{shown.name}. </b> : null}{shown?.summary || card.summary}</div>}
    {options.length > 1 && card.status === 'pending' && <div className="chips-row">
      {options.map((o, i) => <button key={i} type="button" className={'chip nocap' + (i === pick ? ' on' : '')} onClick={() => setPick(i)}>{o.name || i + 1}</button>)}
    </div>}
    {[...(card.details || []), ...(shown?.lines || [])].length > 0 && <ul className="ag-card-list">
      {[...(card.details || []), ...(shown?.lines || [])].map((x, i) => <li key={i}>{detailText(x)}</li>)}
    </ul>}
    {!readOnly && card.status === 'pending' && <div className="ag-card-btns">
      <button type="button" className="chip nocap on" disabled={busy} onClick={() => act('accept')}>{t('Accept')}</button>
      <button type="button" className="chip nocap" disabled={busy} onClick={() => act('reject')}>{t('Reject')}</button>
    </div>}
    {!readOnly && card.status === 'accepted' && <div className="ag-card-btns">
      <button type="button" className="chip nocap" disabled={busy} onClick={() => act('revert')}><Icon name="undo" /> {t('Revert')}</button>
    </div>}
  </div>
}
