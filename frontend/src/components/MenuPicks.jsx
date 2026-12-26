// Eating out: a restaurant's menu from its QR code, a photo or a PDF, read by the coach and picked
// from for the meal closest to now, which they can change (api/agent/routes.js POST /api/agent/menu, core menu-pick.js). Choosing a
// dish records it as that meal, so the rest of the day replans around it (core day-menu.js).
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { MOBILE } from '../lib/mobile.js'
import { readMenu } from '../lib/agent-api.js'
import { shrinkImage } from '../lib/agent-chat.js'
import { todayISO, fmtNum } from '../lib/format.js'
import { withFood, withSkip } from '../lib/nutrition.js'
import Icon from './Icon.jsx'
import CameraScan from './CameraScan.jsx'
import { firstLink, initMenuLinks, useMenuLink } from '../lib/menu-link.js'
import { featureOn } from '../lib/coach-features.js'
import { aiAllowed } from '../lib/profile-complete.js'
import { CONSENT_VERSION } from '../lib/coach.js'
import { Button, MenuButton, TextField } from './ui.jsx'
import { mealChoices, mealFor, pickDishes } from '../../../api/coach/core/menu-pick.js'

const SLOT = () => ({ breakfast: t('Breakfast'), snack1: t('Snack'), lunch: t('Lunch'), snack2: t('Snack'), dinner: t('Dinner'), snack3: t('Snack before bed') })
const WHY = () => ({ plan: t('Close to your plan'), fits: t('Fits this meal'), protein: t('High in protein'), light: t('On the light side'), grilled: t('Grilled or baked'), veg: t('Comes with vegetables') })
const ASK = () => ({ grilled: t('Ask for it grilled, not fried'), 'salad-not-fries': t('Ask for salad instead of fries'), 'sauce-aside': t('Ask for the sauce on the side'), half: t('Have half, or share it'), 'no-bread': t('Skip the bread') })
const LEFT_OUT = () => ({ allergy: t('Allergy'), dislike: t('You don’t like it'), diet: t('Not in your diet') })
const ERRORS = () => ({ 'no-dishes': t('No dishes were found. Try a clearer photo of the menu.'), 'bad-link': t('That is not a web link.'), 'too-large': t('That menu is too large to read.'),
  blocked: t('That link cannot be opened.'), feature: t('This is turned off, or not in your plan.'), credits: t('You are out of AI credits for now.') })
const clock = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }
const PDF_MAX = 3.4 * 1024 * 1024
const asDataUrl = file => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file) })

function Pick({ p, onChoose, budget }) {
  const d = p.dish
  return <div className="mp-pick">
    <div className="mp-pick-h"><b>{d.name}</b>{d.price && <span className="mp-price">{d.price}</span>}</div>
    {d.description && <div className="mp-desc">{d.description}</div>}
    <div className="mp-nums">{t('about {0} kcal', fmtNum(d.kcal))}{d.protein != null ? ' · ' + t('protein {0} g', d.protein) : ''}{budget ? <i> / {fmtNum(budget.kcal)}</i> : null}</div>
    {p.why.length > 0 && <ul className="mp-why">{p.why.map(w => <li key={w}><Icon name="check" />{WHY()[w]}</li>)}</ul>}
    {p.ask.length > 0 && <ul className="mp-ask">{p.ask.map(a => <li key={a}><Icon name="chat" />{ASK()[a]}</li>)}</ul>}
    <Button variant="primary" size="sm" onClick={() => onChoose(d)}>{t('I’ll have this')}</Button>
  </div>
}

function MenuSheet({ close, start = null }) {
  const toast = useUI(s => s.toast)
  const update = useStore(s => s.update)
  const S = useStore(s => s.S)
  // The meal it is for: the main one closest to now, which they can change before or after reading.
  const [slot, setSlot] = useState(() => mealFor(S, todayISO(), clock()))
  const choices = useMemo(() => mealChoices(S, todayISO(), clock()), [S])
  const [link, setLink] = useState(start || '')
  const [linkOpen, setLinkOpen] = useState(!!start)
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState(null)
  const [all, setAll] = useState(false)
  const photo = useRef(null), pdf = useRef(null)
  const go = async body => {
    setBusy(true); setRes(null)
    const date = todayISO(), now = clock()
    try { setRes({ ...(await readMenu({ ...body, slot, date, now })), date, now }) }
    catch (e) { toast(ERRORS()[e?.data?.code] || t('This menu could not be read. Try a photo of it instead.')) }
    setBusy(false)
  }
  // A link handed over from the share sheet is read at once.
  useEffect(() => { if (start) go({ url: start }) }, [])
  const useCode = raw => {
    const v = firstLink(raw) || String(raw || '').trim()
    if (!/^https?:\/\//i.test(v)) { toast(t('That is not a web link.')); return }
    setLink(v); go({ url: v })
  }
  const scan = async () => {
    try {
      const { scanCode, webScanner } = await import('../lib/scan.js')
      // The phone apps scan with the system's camera view; a browser with its own (CameraScan).
      if (await webScanner()) {
        useUI.getState().openSheet(done => <CameraScan onFound={code => { done(); useCode(code?.value) }} onCancel={done} />)
        return
      }
      const code = await scanCode()
      if (code?.value) useCode(code.value)
    } catch { toast(t('The camera could not scan. Paste the link instead.')) }
  }
  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      const v = firstLink(text)
      if (!v) { toast(t('There is no link to paste. Copy the menu link first.')); return }
      setLink(v); go({ url: v })
    } catch { toast(t('There is no link to paste. Copy the menu link first.')) }
  }
  const photos = async e => {
    const files = [...(e.target.files || [])].slice(0, 4); e.target.value = ''
    if (!files.length) return
    try { go({ images: await Promise.all(files.map(f => shrinkImage(f, 2048, 0.8))) }) } catch { toast(t('That photo could not be read. Try another one.')) }
  }
  const pdfFile = async e => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    if (f.size > PDF_MAX) { toast(t('That menu is too large to read.')); return }
    go({ pdf: await asDataUrl(f) })
  }
  // Picked here from the dishes read, so another meal needs no second reading.
  const view = useMemo(() => res ? pickDishes(S, res.dishes, { date: res.date, now: res.now, slot }) : null, [res, S, slot])
  const planned = view ? view.planned?.name : choices.find(c => c.slot === slot)?.recipe?.name
  const options = choices.map(c => ({ value: c.slot, label: (SLOT()[c.slot] || c.slot) + (c.at ? ' · ' + c.at : ''), subtitle: c.recipe?.name || undefined }))
  const choose = d => {
    const date = todayISO()
    update(s => {
      // A planned meal is replaced by what was ordered; without one, it is simply logged as that meal.
      const planned = (s.nutrition?.plan?.days || []).some(x => (x.meals || []).some(m => m.slot === slot))
      if (planned) s.habitLog = withSkip(s, date, slot, true)
      s.foodLog = withFood(s, { d: date, slot, name: d.name, kcal: d.kcal || 0, protein: d.protein || 0, carbs: d.carbs || 0, fat: d.fat || 0, src: 'me' }).foodLog
    })
    toast(t('Recorded as your {0}', SLOT()[slot] || slot))
    close()
  }
  return <div className="mp">
    <h3>{t('Pick from a restaurant menu')}</h3>
    {options.length > 0 && <div className="mp-for">
      <MenuButton title={t('Which meal is this for?')} value={slot} options={options} onChange={setSlot} />
      {planned && <small>{t('Your plan: {0}', planned)}</small>}
    </div>}
    {!res && !busy && <>
      <div className="mp-ways">
        <button type="button" onClick={scan}><Icon name="qr" /><span>{t('Scan the QR code')}</span></button>
        <button type="button" onClick={() => photo.current?.click()}><Icon name="camera" /><span>{t('Photos of the menu')}</span></button>
        <button type="button" className={linkOpen ? 'on' : ''} onClick={() => setLinkOpen(v => !v)}><Icon name="link" /><span>{t('Menu link')}</span></button>
        <button type="button" onClick={() => pdf.current?.click()}><Icon name="file" /><span>{t('PDF menu')}</span></button>
      </div>
      <p className="mp-tip">{t('Tip: in Safari or a chat, tap Share and choose gmygym to send a menu link here.')}</p>
      <input ref={photo} type="file" accept="image/*" multiple hidden onChange={photos} />
      <input ref={pdf} type="file" accept="application/pdf" hidden onChange={pdfFile} />
      {linkOpen && <form className="mp-link" onSubmit={e => { e.preventDefault(); if (link.trim()) useCode(link) }}>
        <TextField value={link} inputMode="url" placeholder={t('Or paste the menu link')} aria-label={t('Or paste the menu link')} onChange={e => setLink(e.target.value)} />
        {link.trim() ? <Button variant="primary" size="sm" type="submit">{t('Read')}</Button>
          : <Button variant="tinted" size="sm" type="button" icon="copy" onClick={paste}>{t('Paste')}</Button>}
      </form>}
    </>}
    {busy && <div className="mp-busy"><span className="spin" aria-hidden="true" /><b>{t('Reading the menu…')}</b><small>{t('This can take up to a minute.')}</small></div>}
    {res && view && <>
      <div className="mp-head">
        {res.restaurant && <b>{res.restaurant}</b>}
        <span>{t('For your {0}: about {1} kcal and {2} g protein', SLOT()[view.slot] || view.slot, fmtNum(view.budget.kcal), fmtNum(view.budget.protein))}</span>
        <small>{t('{0} dishes read', res.dishes.length)}</small>
      </div>
      {view.picks.length ? view.picks.map(p => <Pick key={p.dish.name} p={p} budget={view.budget} onChoose={choose} />) : <div className="sp-empty">{t('Nothing on this menu fits you well. Ask the staff for a grilled main with salad.')}</div>}
      {view.others.length > 0 && <button type="button" className="mp-more" onClick={() => setAll(v => !v)}>{all ? t('Hide the other dishes') : t('All dishes')}</button>}
      {all && <div className="mp-all">{view.others.map(d => <button type="button" key={d.name} className="mp-row" onClick={() => choose(d)}>
        <span>{d.name}</span><i>{t('about {0} kcal', fmtNum(d.kcal))}</i></button>)}</div>}
      {view.excluded.length > 0 && <details className="mp-out"><summary>{t('Left out for you ({0})', view.excluded.length)}</summary>
        {view.excluded.map(x => <div key={x.name}><span>{x.name}</span><i>{LEFT_OUT()[x.why]}</i></div>)}</details>}
      <p className="mp-note">{t('Calories are estimates from the menu. Always check allergens with the staff.')}</p>
      <Button variant="ghost" size="sm" onClick={() => setRes(null)}>{t('Another menu')}</Button>
    </>}
  </div>
}

export const menuSheet = (start = null) => useUI.getState().openSheet(close => <MenuSheet close={close} start={typeof start === 'string' ? start : null} />)

/** Mounted once in the app shell: a menu link shared into the app opens "Eating out?" with it. */
export function MenuLinkOpener() {
  const nav = useNavigate()
  const url = useMenuLink(s => s.url)
  const ready = useStore(s => s.ready)
  const can = useStore(s => !!s.user && !!s.config?.agent && featureOn(s, 'menu_picks') && aiAllowed(s.S, CONSENT_VERSION))
  const toast = useUI(s => s.toast)
  useEffect(() => { initMenuLinks() }, [])
  useEffect(() => {
    if (!url || !ready) return
    useMenuLink.getState().clear()
    if (!can) { toast(t('Restaurant menu picks are not in your plan, or AI is off.')); return }
    nav('/nutrition')
    setTimeout(() => menuSheet(url), 300)
  }, [url, ready])
  return null
}
