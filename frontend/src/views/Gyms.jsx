// Gyms (lib/shared-gyms.js, api/gyms.js): three pages under Settings → Equipment, the first
// also one tap from Home.
//
//   Choose your gym       your own gyms, nearest first, a tap to train there, and the way to set
//                         up a new one; then, on a server with a gym list, the gyms people made
//                         public, by name and by distance, on a map when they are pinned, and
//                         the field for a code;
//   one gym               what it has, group by group, Join / Use / Leave, and what the people
//                         in it think of it: stars and comments (one rating a person);
//   Location and sharing  for a gym of your own: what kind of place it is, its pin on the map,
//                         and who may see it (nobody, people with the code, everyone here).
//
// A gym stays an equipment profile throughout: joining one makes a profile from it, sharing one
// sends a profile out. The pin is the profile's own and is kept whether or not the gym is shared.
// Searches for a place go where the gym reminder's go (lib/gym-places.js); the maps are
// OpenStreetMap through Leaflet, loaded when a map is first shown.
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation, useSearchParams, Navigate } from 'react-router-dom'
import { t } from '../lib/i18n.js'
import { useUI } from '../store/useUI.js'
import { useStore } from '../store/useStore.js'
import { Section, Row, SearchField, Button, SelectRow, Switch, TextArea } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import GymMap from '../components/GymMap.jsx'
import GymPinsMap from '../components/GymPinsMap.jsx'
import { confirmSheet, equipmentProfileSheet, menuSheet } from '../sheets.jsx'
import { reportReasons } from '../lib/report-reasons.js'
import { MOBILE } from '../lib/mobile.js'
import { remoteAuth } from '../lib/api.js'
import { appBase } from '../lib/app-base.js'
import { copyText } from '../lib/clipboard.js'
import { fmtPlate, fmtAgo } from '../lib/format.js'
import { dateLocale } from '../lib/i18n-core.js'
import { platformNow } from '../lib/platform-now.js'
import { findPlaces, placeOfPick, addressAt, fmtDistance, googleMapsUrl, appleMapsUrl } from '../lib/gym-places.js'
import { whereNow } from '../lib/where.js'
import { gymPhotoSrc } from '../lib/gym-photos.js'
import { gearByGroup } from '../lib/gear.js'
import { applyAutoGym } from '../lib/gym-auto.js'
import { GYM_KINDS, kindOf, placeOf, sharedOf, isOwner, fmtCode, gymLink, gymsByDistance } from '../lib/shared-gyms.js'
import { gymLabel } from '../lib/gym-inventory.js'
import { GearShelf } from './GymDesign.jsx'
import { canAddGym, gymLimit } from '../lib/plan.js'
import { gymsOn, findGyms, getGym, joinGym, leaveGym, shareGym, unshareGym, syncSharedGyms, rateGym, unrateGym, reportGym, blockGymPerson, unblockGymPeople } from '../lib/gyms-api.js'

// How long the search waits after the last key before it asks.
export const TYPE_PAUSE_MS = 350
// The circle the pin editor draws around the pin: about a building.
const PIN_RADIUS = 60

const ios = () => platformNow() === 'ios'
export const kindLabel = k => k === 'club' ? t('Gym or fitness club') : k === 'site' ? t('Gym where I live or work')
  : k === 'home' ? t('My own room') : t('Somewhere else')
const kindIcon = k => (k === 'home' ? 'house' : k === 'club' ? 'dumbbell' : 'mapPin')
const pinOf = g => (Number.isFinite(g?.lat) && Number.isFinite(g?.lng) ? { lat: g.lat, lng: g.lng } : null)
// What the server refused, in its own words; a failure without any, in ours.
const said = e => (e && e.status && e.message) || t('The server didn’t answer. Try again in a moment.')
// Where this app is served from, for a link somebody else opens: the paired server on a phone.
const serverBase = () => remoteAuth()?.base || (typeof location !== 'undefined' ? location.origin + appBase() : '')

/* ---------------- finding one ---------------- */

/** `find` and `where` are for tests. */
export function GymsFindPage({ find = findGyms, where = whereNow }) {
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const on = useStore(s => gymsOn(s))
  const [q, setQ] = useState('')
  const [near, setNear] = useState(null)
  const [rows, setRows] = useState(null)
  const [failed, setFailed] = useState(false)
  const [locating, setLocating] = useState(false)
  const [code, setCode] = useState('')
  const asked = useRef(0)
  const profiles = useStore(s => s.S.equipProfiles) || []
  const activeId = useStore(s => s.S.activeEquipId)
  const update = useStore(s => s.update)
  useEffect(() => {
    let gone = false
    where({ ask: false }).then(p => { if (!gone && p) setNear(p) })
    // The profiles of the gyms this account is in, brought up to date while the list loads.
    syncSharedGyms()
    return () => { gone = true }
  }, [])
  const query = q.trim()
  const [again, setAgain] = useState(0)
  useEffect(() => {
    if (!on) return
    const n = ++asked.current
    const timer = setTimeout(async () => {
      try {
        const r = await find({ q: query, near })
        if (n === asked.current) { setRows(r); setFailed(false) }
      } catch { if (n === asked.current) setFailed(true) }
    }, query ? TYPE_PAUSE_MS : 0)
    return () => clearTimeout(timer)
  }, [on, query, near?.lat, near?.lng, again])
  const unblock = async () => { try { await unblockGymPeople(); setAgain(n => n + 1) } catch (e) { toast(said(e)) } }

  const open = g => nav('/settings/gym-view', { state: { id: g.id } })
  const here = async () => {
    if (locating) return
    setLocating(true)
    const p = await where({ ask: true })
    setLocating(false)
    if (p) setNear(p)
    else toast(t('Couldn’t find where you are. Try the search instead.'))
  }
  const typed = code.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const openCode = () => {
    if (typed.length !== 8) { toast(t('A gym code has eight letters and digits.')); return }
    nav('/settings/gym-view?code=' + typed)
  }

  // Your own gyms: a tap trains there, and the library follows what it has (as joining does).
  const yours = gymsByDistance(profiles, near)
  const trainAt = p => {
    if (p.id === activeId) return
    update(s => { s.equipFilterOn = true })
    if (!applyAutoGym(p.id) && useStore.getState().S.activeEquipId !== p.id) toast(t('Finish the workout you’re in, then switch gyms in Settings.'))
  }
  // Who sees a gym of yours: everyone here, people with its code, or nobody but you. Said on its
  // row, and changed on its Location and sharing page (the button beside it).
  const seenBy = p => { const l = sharedOf(p); return l?.role === 'member' ? t('Joined') : l?.visibility === 'public' ? t('Public') : l ? t('Shared by code') : on ? t('Only you') : null }
  const seenIcon = p => { const l = sharedOf(p); return l?.role === 'owner' ? (l.visibility === 'public' ? 'globe' : 'key') : 'mapPin' }
  const about = ({ profile: p, km }) => [p.id === activeId ? t('Active gym') : null, km != null ? fmtDistance(km * 1000) : null, seenBy(p), kindLabel(kindOf(p)), t('{0} equipment types', (p.equipment || []).length)].filter(Boolean).join(' · ')
  // One more gym of your own, if the plan has room for it (lib/plan.js).
  const newGym = () => { const st = useStore.getState(); if (canAddGym(st.S, st.config)) nav('/settings/gym-design'); else toast(t('The free plan has room for {0} gyms of your own. Gyms you join don’t count.', gymLimit(useStore.getState().config))) }
  // The designer for a gym of your own; a joined gym's list is its owner's, shown as it is.
  const design = p => (sharedOf(p)?.role === 'member' ? equipmentProfileSheet(p) : nav('/settings/gym-design', { state: { id: p.id } }))
  // Where a gym's pin button goes: somebody else's gym to its own page, yours to its place and sharing.
  const placeOn = p => (sharedOf(p)?.role === 'member' ? nav('/settings/gym-view', { state: { id: sharedOf(p).id } }) : nav('/settings/gym-share', { state: { id: p.id } }))

  const pins = (rows || []).map(g => ({ ...pinOf(g), id: g.id, name: g.name })).filter(p => p.lat != null)
  const line = g => [g.rating?.count ? '★ ' + fmtPlate(g.rating.avg) : null, g.km != null ? fmtDistance(g.km * 1000) : null, kindLabel(g.kind), g.address].filter(Boolean).join(' · ')
  const results = failed && !rows ? <Row className="gym-hit-none" title={t('The server didn’t answer. Try again in a moment.')} />
    : rows === null ? <Row className="gym-hit-none" title={t('Searching…')} />
      : !rows.length ? <Row className="gym-hit-none" title={query ? t('No public gym here has that name.') : t('Nobody has made a gym public here yet.')} />
        : rows.map(g => <Row key={g.id} className="gym-hit" thumb={gymPhotoSrc(g.cover)} icon={kindIcon(g.kind)} iconTint={g.mine || g.joined ? 'var(--acc)' : 'var(--grey)'}
          title={g.name} subtitle={line(g)} value={g.mine ? t('Yours') : g.joined ? t('Joined') : null} accessory="chevron" onClick={() => open(g)} />)

  return <>
    <Section title={t('Your gyms')} footer={yours.length ? t('Tap a gym to train there. Its pin puts it on the map, so the nearest comes first.') : t('Train at home, at a gym near you, or set up your own.')}>
      {yours.map(row => { const p = row.profile; return <Row key={p.id} className="gym-own" thumb={gymPhotoSrc(p.cover)} icon={kindIcon(kindOf(p))} iconTint={p.id === activeId ? 'var(--acc)' : 'var(--grey)'}
        title={gymLabel(p)} subtitle={about(row)} accessory={p.id === activeId ? 'check' : 'none'} onClick={() => trainAt(p)}>
        <button className={'iconbtn' + (placeOf(p) || sharedOf(p) ? ' on-ss' : '')} aria-label={t('Location and sharing')} onClick={ev => { ev.stopPropagation(); placeOn(p) }}><Icon name={seenIcon(p)} /></button>
        <button className="iconbtn" aria-label={t('Edit')} onClick={ev => { ev.stopPropagation(); design(p) }}><Icon name="pencil" /></button>
      </Row> })}
      <Row icon="plus" iconTint="var(--acc)" className="gym-new" title={t('Set up a new gym')} subtitle={t('Name it and tick the equipment it has.')} accessory="chevron" onClick={newGym} />
      <Row icon="location" iconTint="var(--blue)" className="gym-here" title={near ? t('Nearest first') : t('Current location')}
        subtitle={locating ? t('Finding you…') : near ? null : t('Sorts the gyms by distance.')} onClick={here} />
    </Section>
    {!on && <p className="sect-f">{t('Sign in to a server to see the gyms other people shared near you.')}</p>}
    {on && <>
      <h2 className="sect-t gym-near-h">{t('Gyms near you')}</h2>
      <div className="gym-find-bar" role="search">
        <SearchField value={q} onChange={e => setQ(e.target.value)} onClear={() => setQ('')}
          placeholder={t('Find your gym…')} aria-label={t('Find your gym…')} inputMode="search" enterKeyHint="search"
          autoComplete="off" autoCorrect="off" spellCheck={false} />
      </div>
      <p className="gym-find-note">{t('Gyms that people on this server made public. Join one and your exercises and plans follow what it has.')}</p>
      {pins.length > 0 && <div className="gmap gyms-map">
        <GymPinsMap pins={pins} me={near} onPick={id => nav('/settings/gym-view', { state: { id } })} label={t('Gyms on the map')} />
      </div>}
      <Section className="gym-hits" footer={pins.length ? '© OpenStreetMap' : null}>
        <div aria-live="polite">{results}</div>
      </Section>
      <Section title={t('Have a code?')} footer={t('A gym shared by code is not on the list. Its owner gives you the code or a link.')}>
        <label className="lrow gym-in-row">
          <span className="lrow-i" style={{ '--tint': 'var(--orange)' }}><Icon name="key" /></span>
          <span className="lrow-m"><span className="lrow-t">{t('Gym code')}</span></span>
          <input className="lrow-in gym-code-in" value={code} maxLength={12} placeholder="ABCD-2345" aria-label={t('Gym code')}
            enterKeyHint="go" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
            onChange={e => setCode(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') openCode() }} />
        </label>
        {typed.length > 0 && <Row icon="chevronRight" iconTint="var(--acc)" className="gym-add-row" title={t('Open this gym')} onClick={openCode} />}
      </Section>
      {rows?.blocked > 0 && <Section>
        <Row icon="xmark" iconTint="var(--grey)" title={t('People you blocked')} value={String(rows.blocked)} />
        <Row className="gym-unblock" title={t('Unblock everyone')} onClick={unblock} />
      </Section>}
    </>}
  </>
}

/* ---------------- one gym ---------------- */

// "5 · 10 · 15 kg" / "20×4 · 10×2 kg": what a gym has to load, in the unit it was counted in
// (the profile's own unit first).
function loadLines(inv, unit) {
  const pick = part => (part && (part[unit] ? [unit, part[unit]] : Object.entries(part)[0])) || null
  const out = []
  const d = pick(inv?.dumbbells)
  if (d && Array.isArray(d[1]) && d[1].length) out.push({ key: 'd', icon: 'dumbbell', tint: 'var(--teal)', title: t('Dumbbells'), text: d[1].map(fmtPlate).join(' · ') + ' ' + d[0] })
  const p = pick(inv?.plates)
  if (p && p[1] && Object.keys(p[1]).length) {
    out.push({ key: 'p', icon: 'plate', tint: 'var(--orange)', title: t('Plates'),
      text: Object.entries(p[1]).map(([w, n]) => [Number(w), n]).sort((a, b) => b[0] - a[0]).map(([w, n]) => fmtPlate(w) + '×' + n).join(' · ') + ' ' + p[0] })
  }
  return out
}

/* ---------------- report and block (App Store guideline 1.2) ---------------- */

// `what`: { id, code, review }, the gym (and how it was opened) or one rating of it.
const reportSheet = (what, title) => menuSheet({ title, items: reportReasons().map(([reason, label]) => ({ label, onClick: async () => {
  const { toast } = useUI.getState()
  try { await reportGym({ ...what, reason }); toast(t('Thanks. Our team will review it.')) } catch (e) { toast(said(e)) }
} })) })
const blockSheet = (what, after) => confirmSheet({
  title: t('Block this person?'), message: t('You won’t see their public gyms and ratings any more. They are not told.'),
  confirmText: t('Block'), danger: true,
  onConfirm: async () => {
    const { toast } = useUI.getState()
    try { await blockGymPerson(what); toast(t('Person blocked')); after?.() } catch (e) { toast(said(e)) }
  },
})

/* ---------------- one gym: what people think of it ---------------- */

const REVIEW_MAX = 500, AUTHOR_MAX = 40
// Five stars, `value` of them filled (a half counts as the next whole: 4.5 shows five).
function Stars({ value }) {
  const n = Math.round(Number(value) || 0)
  return <span className="stars" aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <Icon key={i} name={i <= n ? 'starFill' : 'star'} className={i <= n ? 'on' : ''} />)}</span>
}
// "3 days ago" for a recent one, the date for an old one.
const when = at => {
  if (Date.now() - at < 30 * 86400000) return fmtAgo(at)
  try { return new Date(at).toLocaleDateString(dateLocale()) } catch { return '' }
}

/**
 * The ratings of a gym: the average, each rating with its comment, and for whoever joined the
 * gym their own, to give, change or take back. An admin can remove somebody's comment. `onGym`
 * gets the gym as the server answers after a change.
 */
function GymReviews({ gym, code, onGym, reload }) {
  const toast = useUI(s => s.toast)
  const admin = useStore(s => !!s.user?.admin)
  const profileName = useStore(s => s.user?.name || '')
  const reviews = Array.isArray(gym.reviews) ? gym.reviews : []
  const own = reviews.find(r => r.mine) || null
  const [stars, setStars] = useState(own?.stars || 0)
  const [text, setText] = useState(own?.text || '')
  const [named, setNamed] = useState(!!own?.name)
  const [name, setName] = useState(own?.name || profileName)
  const [busy, setBusy] = useState(false)
  const rating = gym.rating || { avg: null, count: 0 }
  const save = async () => {
    if (busy) return
    if (!(stars >= 1)) { toast(t('Pick one to five stars first.')); return }
    setBusy(true)
    try { onGym(await rateGym(gym.id, { stars, text, name: named ? name : '' })); toast(t('Rating saved')) } catch (e) { toast(said(e)) }
    setBusy(false)
  }
  const remove = async () => {
    if (busy) return
    setBusy(true)
    try { onGym(await unrateGym(gym.id)); setStars(0); setText(''); toast(t('Rating removed')) } catch (e) { toast(said(e)) }
    setBusy(false)
  }
  const moderate = r => confirmSheet({
    title: t('Remove this comment?'), message: t('It is taken off the gym for everyone.'),
    confirmText: t('Remove'), danger: true,
    onConfirm: async () => { try { onGym(await unrateGym(gym.id, r.id)) } catch (e) { toast(said(e)) } },
  })
  const options = r => {
    const what = { id: gym.id, code, review: r.id }
    menuSheet({ title: r.name || t('Member'), items: [
      { label: t('Report this rating'), icon: 'flag', onClick: () => reportSheet(what, t('Report this rating')) },
      { label: t('Block this person'), icon: 'xmark', onClick: () => blockSheet(what, reload) },
    ] })
  }
  return <>
    <Section title={t('Ratings and comments')} footer={gym.joined ? null : t('People who joined can rate this gym and leave a comment.')}>
      {rating.count
        ? <div className="lrow gym-rating" aria-label={t('{0} out of 5', fmtPlate(rating.avg))}>
          <Stars value={rating.avg} /><b>{fmtPlate(rating.avg)}</b><span className="dim">({rating.count})</span>
        </div>
        : <Row className="gym-hit-none" title={t('No ratings yet.')} />}
      {reviews.map(r => <div key={r.id} className="lrow gym-review">
        <span className="lrow-m">
          <span className="gym-review-h"><Stars value={r.stars} /><b>{r.name || t('Member')}</b><span className="dim">{when(r.at)}</span></span>
          {r.text && <span className="gym-review-t">{r.text}</span>}
        </span>
        {!r.mine && <button className="iconbtn" aria-label={t('Report or block')} onClick={() => options(r)}><Icon name="flag" /></button>}
        {admin && !r.mine && <button className="iconbtn" aria-label={t('Remove')} onClick={() => moderate(r)}><Icon name="trash" /></button>}
      </div>)}
    </Section>
    {gym.joined && <Section title={t('Your rating')}>
      <div className="lrow gym-rate">
        <span className="stars pick" role="radiogroup" aria-label={t('Your rating')}>
          {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={t('{0} out of 5', n)}
            className={n <= stars ? 'on' : ''} onClick={() => setStars(n)}><Icon name={n <= stars ? 'starFill' : 'star'} /></button>)}
        </span>
      </div>
      <div className="lrow gym-comment">
        <TextArea value={text} maxLength={REVIEW_MAX} rows={3} placeholder={t('Comment (optional)')} aria-label={t('Comment (optional)')} onChange={e => setText(e.target.value)} />
      </div>
      <Row icon="person" iconTint="var(--blue)" title={t('Your name')} subtitle={t('Shown beside your rating. Leave it off to stay unnamed.')}>
        <Switch checked={named} onChange={setNamed} aria-label={t('Your name')} />
      </Row>
      {named && <div className="lrow gym-in-row">
        <input className="lrow-in full" value={name} maxLength={AUTHOR_MAX} placeholder={t('Your name')} aria-label={t('Your name')}
          enterKeyHint="done" autoComplete="off" onChange={e => setName(e.target.value)} />
      </div>}
      <Row icon="check" iconTint="var(--acc)" className="gym-add-row" title={t('Save rating')} onClick={save} />
      {own && <Row icon="trash" iconTint="var(--red)" danger title={t('Remove my rating')} onClick={remove} />}
    </Section>}
  </>
}

/** `load` is for tests. */
export function GymViewPage({ load = getGym }) {
  const nav = useNavigate()
  const loc = useLocation()
  const [params] = useSearchParams()
  const toast = useUI(s => s.toast)
  const unit = useStore(s => (s.S.unit === 'lb' ? 'lb' : 'kg'))
  const profiles = useStore(s => s.S.equipProfiles) || []
  const activeId = useStore(s => s.S.activeEquipId)
  const update = useStore(s => s.update)
  const code = params.get('code')
  const id = loc.state?.id || null
  const [gym, setGym] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!code && !id) return
    let gone = false
    setGym(null); setError(null)
    load(code ? { code } : { id }).then(g => { if (!gone) setGym(g) }).catch(e => { if (!gone) setError(e) })
    return () => { gone = true }
  }, [code, id])
  if (!code && !id) return <Navigate to="/settings/gyms" replace />
  if (error) return <Section footer={error.status === 429 ? t('Too many tries. Wait a few minutes before the next one.') : null}>
    <Row icon="mapPin" iconTint="var(--grey)" title={error.status === 404 ? (code ? t('No gym has this code.') : t('This gym is no longer shared.')) : said(error)} />
  </Section>
  if (!gym) return <Section><Row className="gym-hit-none" title={t('Loading…')} /></Section>

  const pin = pinOf(gym)
  const mine = profiles.find(p => sharedOf(p)?.id === gym.id) || null
  const inIt = gym.mine || gym.joined
  // The gym becomes the one in use, and the library follows it: that is what joining is for.
  const use = pid => {
    update(s => { s.equipFilterOn = true })
    if (!applyAutoGym(pid) && useStore.getState().S.activeEquipId !== pid) toast(t('Finish the workout you’re in, then switch gyms in Settings.'))
  }
  const join = async () => {
    if (busy) return
    setBusy(true)
    try {
      const r = await joinGym(code ? { code } : { id: gym.id })
      setGym(r.gym)
      toast(t('Joined {0}', r.gym.name))
      use(r.profileId)
    } catch (e) { toast(said(e)) }
    setBusy(false)
  }
  const leave = () => confirmSheet({
    title: t('Leave this gym?'),
    message: t('You keep its equipment list as a profile of your own. It stops following the owner’s changes.'),
    confirmText: t('Leave gym'), danger: true,
    onConfirm: async () => {
      try { await leaveGym(mine.id); toast(t('You left {0}', gym.name)); nav(-1) } catch (e) { toast(said(e)) }
    },
  })
  const groups = gearByGroup(gym.equipment)
  const loads = loadLines(gym.inventory, unit)
  const mapsLink = () => window.open(ios() ? appleMapsUrl(pin, gym.name) : googleMapsUrl(pin), '_blank', 'noopener')

  return <>
    {gym.cover && <img className="gym-cover" src={gymPhotoSrc(gym.cover)} alt={gym.name} decoding="async" />}
    {pin && <div className="gmap gyms-map">
      <GymPinsMap pins={[{ ...pin, id: gym.id, name: gym.name }]} picked={gym.id} locked label={gym.name} />
    </div>}
    <Section footer={pin ? '© OpenStreetMap' : null}>
      <Row icon={kindIcon(gym.kind)} iconTint="var(--acc)" title={gym.name} subtitle={[kindLabel(gym.kind), gym.address].filter(Boolean).join(' · ')} />
      <Row icon="person" iconTint="var(--blue)" title={t('People in this gym')} value={String(gym.members)} />
      {pin && <Row icon="mapPin" iconTint="var(--green)" title={ios() ? t('Open in Apple Maps') : t('Open in Google Maps')} accessory="chevron" onClick={mapsLink} />}
    </Section>
    {gym.note && <p className="sect-f gym-note">{gym.note}</p>}
    <Section title={t('What it has')} footer={groups.length ? null : t('Nothing but your own body weight.')}>
      {groups.map(([title, ids]) => <div key={title} className="lrow gear-row">
        <span className="lrow-m">
          <span className="gear-t">{t(title)}</span>
          <GearShelf ids={ids} counts={gym.inventory?.counts || {}} bands={gym.inventory?.bands || {}} ankle={gym.inventory?.ankle} unit={unit} />
        </span>
      </div>)}
      {loads.map(l => <Row key={l.key} icon={l.icon} iconTint={l.tint} title={l.title} subtitle={l.text} />)}
    </Section>
    <GymReviews key={gym.id + (gym.joined ? ':in' : '')} gym={gym} code={code || undefined} onGym={setGym}
      reload={() => load(code ? { code } : { id }).then(setGym).catch(() => {})} />
    {!gym.mine && <Section>
      <Row icon="flag" iconTint="var(--orange)" className="gym-report" title={t('Report this gym')} accessory="chevron"
        onClick={() => reportSheet({ id: gym.id, code: code || undefined }, t('Report this gym'))} />
      <Row icon="xmark" iconTint="var(--red)" className="gym-block" title={t('Block this person')} accessory="chevron"
        onClick={() => blockSheet({ id: gym.id, code: code || undefined }, () => nav(-1))} />
    </Section>}
    <div className="gym-actions">
      {!inIt && <Button variant="primary" icon="plus" disabled={busy} onClick={join}>{t('Join this gym')}</Button>}
      {inIt && mine && activeId !== mine.id && <Button variant="primary" onClick={() => use(mine.id)}>{t('Train here now')}</Button>}
      {inIt && mine && activeId === mine.id && <p className="sect-f gym-on">{t('This is your active gym.')}</p>}
      {gym.mine && mine && <Button variant="ghost" icon="share" onClick={() => nav('/settings/gym-share', { state: { id: mine.id } })}>{t('Location and sharing')}</Button>}
      {gym.joined && mine && <Button variant="ghost" className="danger" onClick={leave}>{t('Leave gym')}</Button>}
    </div>
  </>
}

/* ---------------- a gym of your own: where it is, who sees it ---------------- */

/** `find` and `where` are for tests. */
export function GymSharePage({ find = findPlaces, where = whereNow }) {
  const nav = useNavigate()
  const loc = useLocation()
  const toast = useUI(s => s.toast)
  const on = useStore(s => gymsOn(s))
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const id = loc.state?.id || null
  const profile = (S.equipProfiles || []).find(p => p.id === id) || null
  const link = sharedOf(profile)
  const [kind, setKind] = useState(() => kindOf(profile))
  const [place, setPlace] = useState(() => placeOf(profile))
  const [vis, setVis] = useState(() => (isOwner(profile) ? link.visibility || 'code' : 'off'))
  const [q, setQ] = useState('')
  const [hits, setHits] = useState(null)
  const [locating, setLocating] = useState(false)
  const [busy, setBusy] = useState(false)
  const asked = useRef(0)
  const query = q.trim()
  useEffect(() => {
    const n = ++asked.current
    if (query.length < 2) { setHits(null); return }
    const timer = setTimeout(async () => {
      try { const r = await find(query, { near: place }); if (n === asked.current && r !== null) setHits(r) }
      catch { if (n === asked.current) setHits([]) }
    }, TYPE_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [query])
  // A pin without an address (the map was dragged, "Current location"): looked up once it rests.
  useEffect(() => {
    if (!place || place.address) return
    let gone = false
    const at = place
    const timer = setTimeout(() => {
      addressAt(at).then(a => { if (!gone && a) setPlace(p => (p && p.lat === at.lat && p.lng === at.lng && !p.address ? { ...p, address: a } : p)) })
    }, 900)
    return () => { gone = true; clearTimeout(timer) }
  }, [place?.lat, place?.lng, place?.address])
  if (!profile) return <Navigate to="/settings/equipment" replace />
  // Somebody else's gym: its place and who sees it are theirs. Its own page shows what there is.
  if (link && link.role === 'member') return <Navigate to="/settings/gym-view" state={{ id: link.id }} replace />

  const pick = async h => {
    let p = null
    try { p = await placeOfPick(h) } catch { /* answered below */ }
    if (!p) { toast(t('The search didn’t answer. Try again in a moment.')); return }
    setPlace({ lat: p.lat, lng: p.lng, address: [p.name, p.address].filter(Boolean).join(', ').slice(0, 160) })
    setQ(''); setHits(null)
  }
  const here = async () => {
    if (locating) return
    setLocating(true)
    const p = await where({ ask: true })
    setLocating(false)
    if (p) setPlace({ lat: p.lat, lng: p.lng, address: '' })
    else toast(t('Couldn’t find where you are. Try the search instead.'))
  }
  const back = () => { if ((window.history.state?.idx || 0) > 0) nav(-1); else nav('/settings/equipment', { replace: true }) }

  const save = async () => {
    if (busy) return
    setBusy(true)
    update(s => {
      const p = (s.equipProfiles || []).find(x => x.id === id)
      if (!p) return
      p.kind = kind
      if (place) p.place = { lat: place.lat, lng: place.lng, address: place.address || '' }
      else delete p.place
    })
    try {
      if (on && vis !== 'off') {
        await shareGym(id, vis)
        toast(vis === 'public' ? t('Shared with everyone on this server') : t('Shared by code'))
        setBusy(false)
        return          // stays on the page: the code is what they came for
      }
      if (on && link) { await unshareGym(id); toast(t('No longer shared')) }
      back()
    } catch (e) { toast(said(e)) }
    setBusy(false)
  }
  const newCode = () => confirmSheet({
    title: t('Make a new code?'),
    message: t('The old code and link stop working. People who already joined stay.'),
    confirmText: t('New code'),
    onConfirm: async () => { try { await shareGym(id, vis === 'off' ? link.visibility : vis, { rotate: true }); toast(t('New code made')) } catch (e) { toast(said(e)) } },
  })
  const url = link?.code ? gymLink(serverBase(), link.code) : ''
  const copyCode = async () => { toast(await copyText(fmtCode(link.code)) ? t('Copied') : fmtCode(link.code)) }
  const send = async () => {
    const text = t('Join {0} on gmygym with the code {1}', profile.name, fmtCode(link.code))
    if (MOBILE) {
      try { const { Share } = await import('@capacitor/share'); await Share.share({ title: profile.name, text, url, dialogTitle: t('Share link') }); return } catch { /* the clipboard below */ }
    } else if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try { await navigator.share({ title: profile.name, text, url }); return } catch (e) { if (e?.name === 'AbortError') return }
    }
    toast(await copyText(text + '\n' + url) ? t('Link copied. Paste it to a friend.') : url)
  }
  const shownVis = isOwner(profile) && vis !== 'off'

  return <>
    <Section title={profile.name}>
      <SelectRow icon={kindIcon(kind)} iconTint="var(--acc)" title={t('Kind of place')} value={kind} onChange={setKind}
        options={GYM_KINDS.map(k => ({ value: k, label: kindLabel(k) }))} />
    </Section>

    <div className="gym-find-bar" role="search">
      <SearchField value={q} onChange={e => setQ(e.target.value)} onClear={() => { setQ(''); setHits(null) }}
        placeholder={t('Find your gym…')} aria-label={t('Find your gym…')} inputMode="search" enterKeyHint="search"
        autoComplete="off" autoCorrect="off" spellCheck={false} />
    </div>
    {query.length >= 2 && <Section className="gym-hits" footer={hits?.length ? '© OpenStreetMap' : null}>
      <div aria-live="polite">
        {hits === null ? <Row className="gym-hit-none" title={t('Searching…')} />
          : !hits.length ? <Row className="gym-hit-none" title={t('Nothing found. Try a street and a town.')} />
            : hits.map(h => <Row key={h.id} className="gym-hit" icon={h.fitness ? 'dumbbell' : 'mapPin'} iconTint={h.fitness ? 'var(--acc)' : 'var(--grey)'}
              title={h.name} subtitle={[fmtDistance(h.distance), h.address].filter(Boolean).join(' · ')} onClick={() => pick(h)} />)}
      </div>
    </Section>}
    {place ? <>
      <div className="gmap">
        <GymMap pos={place} radius={PIN_RADIUS} onMove={p => setPlace({ lat: p.lat, lng: p.lng, address: '' })} label={t('Drag the map to put the pin on your gym.')} />
        <span className="gmap-pin" aria-hidden="true"><span /></span>
        <button type="button" className="gmap-locate" onClick={here} disabled={locating} aria-label={t('Show where I am')}><Icon name="location" /></button>
      </div>
      <p className="sect-f gmap-hint">
        {place.address && <span className="gmap-addr">{place.address}</span>}
        <span>{t('Drag the map to put the pin on your gym.')}</span>
      </p>
      <Section>
        <Row icon="trash" iconTint="var(--red)" title={t('Take it off the map')} onClick={() => setPlace(null)} />
      </Section>
    </> : <Section footer={t('A pin is optional. It puts the gym on the map for the people you share it with.')}>
      <Row icon="location" iconTint="var(--blue)" className="gym-here" title={t('Current location')} subtitle={locating ? t('Finding you…') : null} onClick={here} />
    </Section>}

    {on ? <Section title={t('Who can see it')}
      footer={vis === 'public' ? (kind === 'home' ? t('Everyone signed in to this server sees this gym and its pin. For a room at home, a code is the safer choice.') : t('Everyone signed in to this server can find this gym, see what it has and join it.'))
        : vis === 'code' ? t('Only people you give the code or link to. It is not on the list.')
          : t('Nobody else sees this gym. Your name is never shown with a gym you share.')}>
      <SelectRow icon={vis === 'public' ? 'globe' : vis === 'code' ? 'key' : 'lock'} iconTint="var(--blue)" title={t('Shared with')} value={vis} onChange={setVis} stackedValue
        options={[{ value: 'off', label: t('Nobody') }, { value: 'code', label: t('People with the code') }, { value: 'public', label: t('Everyone on this server') }]} />
      {shownVis && link.code && <>
        <Row icon="key" iconTint="var(--orange)" title={t('Gym code')} value={<b className="gym-code">{fmtCode(link.code)}</b>} onClick={copyCode} />
        <Row icon="share" iconTint="var(--acc)" className="gym-add-row" title={t('Share link')} onClick={send} />
        <Row icon="repeat" iconTint="var(--grey)" title={t('New code')} onClick={newCode} />
      </>}
    </Section> : <p className="sect-f">{t('Sign in to a server to share this gym with other people.')}</p>}

    <div className="gym-actions">
      <Button variant="primary" onClick={save} disabled={busy}>{t('Save')}</Button>
    </div>
  </>
}
