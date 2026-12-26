// The weight sheet's link to Apple Health: a smart scale's weigh-ins come in by themselves, each
// one kept with its time. What is typed here is never overwritten (lib/health-read.js).
import { useEffect, useState } from 'react'
import { t, getLang } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { nativePlatform } from '../lib/mobile.js'
import { enableRead, loadHealth, openHealthConnect, refreshWeights } from '../lib/health-sync.js'
import { latestHubWeighIn } from '../lib/health-read.js'
import { isOn, setModule } from '../lib/modules.js'
import { fmtNum, todayISO } from '../lib/format.js'
import Icon from './Icon.jsx'
import { Button } from './ui.jsx'
import '../agent.css'

const whenOf = r => {
  const day = r.d === todayISO() ? t('Today') : new Date(r.d + 'T12:00:00').toLocaleDateString(getLang(), { day: 'numeric', month: 'short' })
  return r.at ? `${day} ${r.at}` : day
}

export default function AppleWeight() {
  const unit = useStore(s => s.S.unit)
  const bodyweight = useStore(s => s.S.bodyweight)
  const toast = useUI(s => s.toast)
  const [ios, setIos] = useState(false)
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [checked, setChecked] = useState(false)
  const getState = () => useStore.getState().S
  useEffect(() => {
    let gone = false
    nativePlatform().then(async p => {
      if (gone || p !== 'ios') return
      setIos(true)
      const h = await loadHealth()
      if (gone || !h.readWeight || !isOn(getState(), 'health')) return
      setOn(true); setBusy(true)
      await refreshWeights(getState).catch(() => {})
      if (!gone) { setBusy(false); setChecked(true) }
    }).catch(() => {})
    return () => { gone = true }
  }, [])
  if (!ios) return null
  const connect = async () => {
    setBusy(true)
    try {
      // A tap here asks for it, so the Health module comes on if a preset had it off.
      if (!isOn(getState(), 'health')) useStore.getState().update(s => { setModule(s, 'health', true) })
      const r = await enableRead('weight', getState)
      if (r.ok) { setOn(true); setChecked(true) } else toast(t('Apple Health could not be read. Check its permissions in the Health app.'))
    } catch { toast(t('Apple Health could not be read. Check its permissions in the Health app.')) }
    setBusy(false)
  }
  const again = async () => { setBusy(true); await refreshWeights(getState).catch(() => {}); setBusy(false); setChecked(true) }
  const latest = latestHubWeighIn(bodyweight)
  if (!on) return <div className="apple-weight">
    <span className="apple-weight-ic"><Icon name="heart" /></span>
    <div className="grow"><b>{t('Get my weight from Apple Health')}</b><small>{t('For a smart scale or any app that saves to Apple Health. You can still edit it here.')}</small></div>
    <Button size="sm" variant="primary" disabled={busy} onClick={connect}>{t('Connect')}</Button>
  </div>
  return <div className="apple-weight">
    <span className="apple-weight-ic"><Icon name="heart" /></span>
    {latest
      ? <div className="grow"><b>{t('Latest from Apple Health: {0}', `${fmtNum(latest.w)} ${unit}`)}</b><small>{whenOf(latest)} · {t('Saved to your weigh-ins automatically.')}</small></div>
      : <div className="grow"><b>{busy ? t('Loading…') : t('No weigh-ins found in Apple Health yet.')}</b>{checked && !busy && <small>{t('On your iPhone, open Settings, Privacy & Security, Health, gmygym, and turn on Weight.')}</small>}</div>}
    <div className="apple-weight-btns">
      <button type="button" className="iconbtn" disabled={busy} onClick={again} aria-label={t('Check again')}><Icon name="reset" /></button>
      {!latest && checked && !busy && <button type="button" className="chip nocap" onClick={() => openHealthConnect()}>{t('Open Health')}</button>}
    </div>
  </div>
}
