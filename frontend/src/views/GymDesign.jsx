// Design your gym (lib/gym-design.js): the page a gym is put together on, under Settings →
// Equipment and from "Choose your gym".
//
// Every piece of the checklist (lib/gear.js) is a tile with its picture, rendered from the piece's
// own 3D model (scripts/afitapp/build_gear_media, lib/gear-media-data.js). A tap adds the piece,
// + and − say how many there are. The dumbbells and the weight plates open their sizes instead:
// which bells the gym has, how many pairs of each plate, each size with its own picture. The two
// bands open their strengths the same way (lib/bands.js): which of the five the gym has, and the
// colour each one is, since every maker colours them its own way. The ankle weights open their
// weights (lib/ankle-weights.js).
//
// The page edits a draft and writes it with Save, like the sheet it replaces: the gym's gear list
// (what the library and the Coach read), the counts, and the two size lists. A gym joined from
// somebody else is theirs to design and shows on its own page.
import { Fragment, useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { t } from '../lib/i18n.js'
import { useUI } from '../store/useUI.js'
import { useStore } from '../store/useStore.js'
import { Section, Button, Stepper } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import { MEDIA_CORS } from '../lib/media-url.js'
import { fmtPlate } from '../lib/format.js'
import { GEAR_GROUPS } from '../lib/gear.js'
import { sharedOf } from '../lib/shared-gyms.js'
import { pushIfShared } from '../lib/gyms-api.js'
import { dumbbellsOf, withDumbbells, presetWeights, cleanWeights } from '../lib/dumbbells.js'
import { PLATE_SIZES, ownsPlates, pairsOf, withPlatePairs, withStandardPlates } from '../lib/plates.js'
import { canAddGym, gymLimit } from '../lib/plan.js'
import { SIZED, MAX_COUNT, draftOf, withCount, withInv, withBandLevels, applyDraft, totals, pictureOf, gearSrc } from '../lib/gym-design.js'
import { BAND_LEVELS, BAND_COLORS, isBandKind, bandLabel, colorLabel, colorHex, cleanLevels, toggleLevel, withColor } from '../lib/bands.js'
import { ANKLE, ankleOf, withAnkle, ankleChoices } from '../lib/ankle-weights.js'
import { gymPhotoSrc, coverImage, uploadCover, deleteCover, withScan } from '../lib/gym-photos.js'
import GymScan from '../components/GymScan.jsx'
import { featureOn } from '../lib/coach-features.js'
import { aiAllowed } from '../lib/profile-complete.js'
import { CONSENT_VERSION } from '../lib/coach.js'

/**
 * The picture of a piece (of one size of it, with `w`: a weight, or a band's colour), or the
 * plain glyph when it has none. A colour whose own picture is not on the server yet shows the
 * band as it is drawn, and the dot beside its name still says which one it is.
 */
export function GearPic({ id, w = null, unit = 'kg' }) {
  const own = gearSrc(pictureOf(id, w, unit))
  const plain = typeof w === 'string' ? gearSrc(pictureOf(id)) : null
  const [missing, setMissing] = useState([])
  const src = [own, plain].find(x => x && !missing.includes(x))
  if (!src) return <span className="gd-noimg" aria-hidden="true"><Icon name="dumbbell" /></span>
  return <img key={src} className="gd-img" crossOrigin={MEDIA_CORS} src={src} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setMissing(m => [...m, src])} />
}

/** The strengths a gym has of one band, as dots in their colours, lightest first. Nothing for none. */
export function BandDots({ levels }) {
  const have = Object.entries(cleanLevels(levels))
  if (!have.length) return null
  return <span className="gd-dots" role="img" aria-label={have.map(([l, c]) => bandLabel(l) + ' (' + colorLabel(c) + ')').join(', ')}>
    {have.map(([l, c]) => <i key={l} style={{ background: colorHex(c) }} />)}
  </span>
}

/** The ankle weights a gym has, as a short line ("1, 2, 3 kg"). Nothing for none. */
export function AnkleLine({ ankle, unit = 'kg' }) {
  const [u, ws] = ankleOf(ankle, unit)
  if (!ws.length) return null
  return <span className="gd-ankle">{ws.map(fmtPlate).join(', ')} {u}</span>
}

/** What a gym has, as pictures with their counts: the read-only face of the designer. */
export function GearShelf({ ids, counts = {}, bands = {}, ankle = null, unit = 'kg' }) {
  return <div className="gd-grid gd-shelf">
    {ids.map(id => <div key={id} className="gd-tile on still">
      <span className="gd-pic"><GearPic id={id} />{counts[id] > 1 && <span className="gd-badge">×{counts[id]}</span>}</span>
      <span className="gd-name">{t(id)}</span>
      {isBandKind(id) && <BandDots levels={bands?.[id]} />}
      {id === ANKLE && <AnkleLine ankle={ankle} unit={unit} />}
    </div>)}
  </div>
}

export function GymDesignPage() {
  const nav = useNavigate()
  const loc = useLocation()
  const toast = useUI(s => s.toast)
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const id = loc.state?.id ?? null
  const profile = id == null ? null : (S.equipProfiles || []).find(p => p.id === id) || null
  const unit = S.unit === 'lb' ? 'lb' : 'kg'
  const [d, setD] = useState(() => draftOf(S, profile))
  const [open, setOpen] = useState(null)
  const nameRef = useRef(null)
  // A cover picked here stays on this device until Save, so a page left without saving stores nothing.
  const canPhoto = useStore(s => !!s.user && !!s.config?.gyms)
  const paidAi = useStore(s => !s.config?.plan || s.config.plan.ai === true)
  const [newCover, setNewCover] = useState(null)
  const [saving, setSaving] = useState(false)
  const coverFile = useRef(null)
  // A list that opens is brought into view, as much of it as fits; taps inside it leave the page where it is.
  const panelRef = useRef(null)
  useEffect(() => { if (open) panelRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }) }, [open])
  if (id != null && !profile) return <Navigate to="/settings/gyms" replace />
  // Somebody else's gym: what it has is theirs to say.
  const link = sharedOf(profile)
  if (link && link.role === 'member') return <Navigate to="/settings/gym-view" state={{ id: link.id }} replace />

  const inv = { unit, ...d.inv }
  const bells = dumbbellsOf(inv)
  const ownPlates = ownsPlates(inv)
  const count = gid => d.counts[gid] || 0
  const set = (gid, n) => setD(x => withCount(x, gid, n))
  const tap = gid => {
    if (SIZED[gid]) { if (!count(gid)) set(gid, 1); setOpen(o => (o === gid && count(gid) ? null : gid)); return }
    set(gid, Math.min(MAX_COUNT, count(gid) + 1))
  }
  const drop = gid => { set(gid, 0); setOpen(null) }
  const setBells = ws => setD(x => withInv(withCount(x, 'dumbbell', Math.max(1, x.counts.dumbbell || 0)), 'dumbbells', withDumbbells({ unit, dumbbells: x.inv.dumbbells }, ws)))
  const ankles = ankleOf(d.ankle, unit, false)[1]
  const setAnkles = ws => setD(x => ({ ...withCount(x, ANKLE, Math.max(1, x.counts[ANKLE] || 0)), ankle: withAnkle(x.ankle, unit, ws) }))
  const setPairs = (w, n) => setD(x => withInv(x, 'plates', withPlatePairs({ unit, plates: x.inv.plates }, w, n)))
  const standardPlates = () => setD(x => withInv(x, 'plates', withStandardPlates({ unit, plates: x.inv.plates })))
  const levelsOf = gid => cleanLevels(d.bands?.[gid])
  const setLevels = (gid, levels) => setD(x => withBandLevels(x, gid, levels))

  // What a sized tile says under its name.
  const nLevels = gid => Object.keys(levelsOf(gid)).length
  const sizesLine = gid => (isBandKind(gid) ? (nLevels(gid) ? t('{0} strengths', nLevels(gid)) : t('Any strength'))
    : gid === ANKLE ? (ankles.length ? t('{0} sizes', ankles.length) : t('Any weight'))
    : gid === 'dumbbell' ? (bells.length ? t('{0} sizes', bells.length) : t('Any weight'))
    : ownPlates ? t('{0} sizes', PLATE_SIZES[unit].filter(w => pairsOf(inv, w) > 0).length) : t('Standard set'))

  const pickCover = async e => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try { setNewCover(await coverImage(f)) } catch { toast(t('The photos could not be read. Try again.')) }
  }
  const dropCover = () => { setNewCover(null); setD(x => ({ ...x, cover: null })) }
  const coverSrc = newCover || gymPhotoSrc(d.cover)
  const openScan = () => {
    if (!paidAi || !featureOn(useStore.getState(), 'gym_scan')) { toast(t('Reading a gym from photos is part of the paid plan.')); nav('/membership'); return }
    if (!aiAllowed(useStore.getState().S, CONSENT_VERSION)) { toast(t('Turn on AI first.')); nav('/settings/ai'); return }
    useUI.getState().openSheet(close => <GymScan close={close} Pic={GearPic} onApply={picks => { setD(x => withScan(x, picks)); toast(t('Added. Save to keep it.')) }} />)
  }

  const save = async () => {
    if (saving) return
    if (!d.name.trim()) { toast(t('Give the gym a name first.')); nameRef.current?.focus(); return }
    // A new gym only where the plan has room for one more (lib/plan.js); the rows that lead here ask too.
    const st = useStore.getState()
    if (id == null && !canAddGym(st.S, st.config)) { toast(t('The free plan has room for {0} gyms of your own. Gyms you join don’t count.', gymLimit(useStore.getState().config))); return }
    let cover = d.cover
    if (newCover) {
      setSaving(true)
      try { cover = await uploadCover(newCover) }
      catch { setSaving(false); toast(t('The photo could not be saved. Try again.')); return }
      setSaving(false)
    }
    const before = profile?.cover || null
    let pid = null
    update(s => { pid = applyDraft(s, id, { ...d, cover }) })
    if (!pid) return
    if (before && before !== cover) deleteCover(before)
    toast(t('Gym saved'))
    if (id == null) { nav('/settings/gym-share', { state: { id: pid }, replace: true }); return }
    // A gym you share goes to the people in it as it is now.
    pushIfShared(pid)
    if ((window.history.state?.idx || 0) > 0) nav(-1); else nav('/settings/gyms', { replace: true })
  }

  const preset = presetWeights(unit)
  const bellChoices = cleanWeights([...preset, ...bells])
  const strengths = gid => { const have = levelsOf(gid), picked = Object.keys(have); return <div className="gd-sizes" role="group" aria-label={t(gid)}>
    <p className="gd-sizes-h">{t('Which bands are there? Tap each strength the gym has.')}</p>
    <div className="gd-size-grid gd-bands">
      {BAND_LEVELS.map(({ id: lv, color }) => { const on = Object.hasOwn(have, lv), c = have[lv] || color; return <button key={lv} type="button" className={'gd-size' + (on ? ' on' : '')} aria-pressed={on}
        onClick={() => setLevels(gid, toggleLevel(have, lv))}>
        <GearPic id={gid} w={c} /><span><i className="gd-dot" style={{ background: colorHex(c) }} />{bandLabel(lv)}</span>
      </button> })}
    </div>
    {picked.length > 0 && <>
      <p className="gd-sizes-h">{t('What colour is each one? Makers colour them differently.')}</p>
      <div className="gd-colors">
        {picked.map(lv => <div key={lv} className="gd-color-row" role="radiogroup" aria-label={bandLabel(lv)}>
          <span className="gd-color-n">{bandLabel(lv)}</span>
          <span className="gd-swatches">
            {BAND_COLORS.map(({ id: c, hex }) => <button key={c} type="button" role="radio" aria-checked={have[lv] === c} aria-label={colorLabel(c)} title={colorLabel(c)}
              className={'gd-swatch' + (have[lv] === c ? ' on' : '')} style={{ background: hex }} onClick={() => setLevels(gid, withColor(have, lv, c))} />)}
          </span>
        </div>)}
      </div>
    </>}
    <div className="gd-sizes-a">
      {picked.length > 0 && <Button variant="tinted" size="sm" onClick={() => setLevels(gid, {})}>{t('Clear the list')}</Button>}
      <Button variant="danger" size="sm" icon="trash" className="gd-drop" onClick={() => drop(gid)}>{t('Remove')}</Button>
    </div>
  </div> }
  const ankleSizes = () => { const choices = ankleChoices(unit, ankles); return <div className="gd-sizes" role="group" aria-label={t(ANKLE)}>
    <p className="gd-sizes-h">{t('Which ankle weights are there? Tap each weight the gym has.')}</p>
    <div className="gd-size-grid">
      {choices.map(w => { const on = ankles.includes(w); return <button key={w} type="button" className={'gd-size' + (on ? ' on' : '')} aria-pressed={on}
        onClick={() => setAnkles(on ? ankles.filter(x => x !== w) : [...ankles, w])}>
        <GearPic id={ANKLE} w={w} unit={unit} /><span>{fmtPlate(w)} {unit}</span>
      </button> })}
    </div>
    <div className="gd-sizes-a">
      {ankles.length > 0 && <Button variant="tinted" size="sm" onClick={() => setAnkles([])}>{t('Clear the list')}</Button>}
      <Button variant="danger" size="sm" icon="trash" className="gd-drop" onClick={() => drop(ANKLE)}>{t('Remove')}</Button>
    </div>
  </div> }
  const sizes = gid => (isBandKind(gid) ? strengths(gid) : gid === ANKLE ? ankleSizes() : gid === 'dumbbell' ? <div className="gd-sizes" role="group" aria-label={t('Dumbbells')}>
    <p className="gd-sizes-h">{t('Which dumbbells are there? Tap each weight the gym has.')}</p>
    <div className="gd-size-grid">
      {bellChoices.map(w => { const on = bells.includes(w); return <button key={w} type="button" className={'gd-size' + (on ? ' on' : '')} aria-pressed={on}
        onClick={() => setBells(on ? bells.filter(x => x !== w) : [...bells, w])}>
        <GearPic id="dumbbell" w={w} unit={unit} /><span>{fmtPlate(w)} {unit}</span>
      </button> })}
    </div>
    <div className="gd-sizes-a">
      <Button variant="tinted" size="sm" onClick={() => setBells(preset)}>{t('Fill in {0} to {1} {2}, every {3}', fmtPlate(preset[0]), fmtPlate(preset.at(-1)), unit, fmtPlate(preset[1] - preset[0]))}</Button>
      {bells.length > 0 && <Button variant="tinted" size="sm" onClick={() => setBells([])}>{t('Clear the list')}</Button>}
      <Button variant="danger" size="sm" icon="trash" className="gd-drop" onClick={() => drop('dumbbell')}>{t('Remove')}</Button>
    </div>
  </div> : <div className="gd-sizes" role="group" aria-label={t('Plates')}>
    <p className="gd-sizes-h">{t('How many pairs of each plate are there?')}</p>
    <div className="gd-plates">
      {PLATE_SIZES[unit].map(w => <div key={w} className={'gd-plate' + (pairsOf(inv, w) > 0 ? ' on' : '')}>
        <GearPic id="weight plate" w={w} unit={unit} />
        <Stepper label={fmtPlate(w) + ' ' + unit} value={pairsOf(inv, w)} step={1} max={MAX_COUNT} decimal={false} unit={t('pairs')} onChange={n => setPairs(w, n)} />
      </div>)}
    </div>
    <div className="gd-sizes-a">
      {ownPlates && <Button variant="tinted" size="sm" onClick={standardPlates}>{t('Back to the standard set')}</Button>}
      <Button variant="danger" size="sm" icon="trash" className="gd-drop" onClick={() => drop('weight plate')}>{t('Remove')}</Button>
    </div>
  </div>)

  const sum = totals(d.counts)
  return <div className="gd" data-duo-group="">
    {canPhoto && <div className={'gd-cover' + (coverSrc ? ' has' : '')}>
      {coverSrc ? <img src={coverSrc} alt="" /> : <button type="button" className="gd-cover-add" onClick={() => coverFile.current?.click()}>
        <Icon name="camera" /><span>{t('Add a cover photo')}</span>
      </button>}
      {coverSrc && <span className="gd-cover-a">
        <button type="button" className="iconbtn" aria-label={t('Change photo')} onClick={() => coverFile.current?.click()}><Icon name="camera" /></button>
        <button type="button" className="iconbtn" aria-label={t('Remove')} onClick={dropCover}><Icon name="trash" /></button>
      </span>}
      <input ref={coverFile} type="file" accept="image/*" hidden onChange={pickCover} />
    </div>}
    <Section footer={t('Tap a picture to add it. Use + and − to say how many there are.')}>
      <label className="lrow gym-in-row">
        <span className="lrow-i" style={{ '--tint': 'var(--green)' }}><Icon name="house" /></span>
        <input ref={nameRef} className="lrow-in full" value={d.name} maxLength={40} placeholder={t('Gym name')} aria-label={t('Gym name')}
          enterKeyHint="done" autoComplete="off" onChange={e => setD(x => ({ ...x, name: e.target.value }))} />
      </label>
    </Section>
    {canPhoto && <button type="button" className="gd-scan" onClick={openScan}>
      <span className="gd-scan-i"><Icon name="sparkles" /></span>
      <span className="gd-scan-m"><b>{t('Build from photos')}</b><span>{t('AI finds your equipment, you check it.')}</span></span>
      {paidAi ? <Icon name="chevronRight" /> : <span className="gd-pro">Pro</span>}
    </button>}
    {GEAR_GROUPS.map(([title, ids]) => <section key={title} className="sect gd-group">
      <h2 className="sect-t">{t(title)}</h2>
      <div className="gd-grid">
        {ids.map(gid => { const n = count(gid), sized = !!SIZED[gid]; return <Fragment key={gid}><div className={'gd-tile' + (n ? ' on' : '') + (open === gid ? ' open' : '')}>
          <button type="button" className="gd-pic" aria-pressed={n > 0} aria-expanded={sized ? open === gid : undefined} aria-label={t(gid)} onClick={() => tap(gid)}>
            <GearPic id={gid} />
            {n > 0 && <span className="gd-badge">{sized || n === 1 ? <Icon name="check" /> : '×' + n}</span>}
          </button>
          <span className="gd-name">{t(gid)}</span>
          {n > 0 && (sized
            ? <button type="button" className="gd-more" onClick={() => setOpen(o => (o === gid ? null : gid))}>{sizesLine(gid)}</button>
            : <span className="gd-step">
              <button type="button" aria-label={t('Decrease')} onClick={() => set(gid, n - 1)}><Icon name="minus" /></button>
              <b aria-live="polite">{n}</b>
              <button type="button" aria-label={t('Increase')} disabled={n >= MAX_COUNT} onClick={() => set(gid, n + 1)}><Icon name="plus" /></button>
            </span>)}
        </div>
        {/* The sizes open right under the row of the tile tapped (the grid packs the tiles after it
            into that row first), not at the end of the group, so on a phone they are where you look. */}
        {open === gid && n > 0 && <div className="gd-inline" ref={panelRef}>{sizes(gid)}</div>}
        </Fragment> })}
      </div>
    </section>)}
    <div className="gd-bar">
      <span className="gd-sum" aria-live="polite">{t('{0} kinds of equipment, {1} pieces', sum.kinds, sum.pieces)}</span>
      <Button variant="primary" icon="check" disabled={saving} onClick={save}>{t('Save gym')}</Button>
    </div>
  </div>
}
