// The shared training plan's history, like git (api/agent/plan-versions.js): who changed what and
// when, across every coach and the person. Restoring adds a new version, so it can be undone too.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t, getLang } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import Icon from '../components/Icon.jsx'
import { CoachAvatar } from '../components/CoachPicker.jsx'
import { personaCard, isCoachId } from '../lib/coach-personas.js'
import { planHistory, planRestore } from '../lib/agent-api.js'
import '../agent.css'

export default function PlanHistory() {
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const [list, setList] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = () => planHistory().then(r => setList(r.versions || [])).catch(() => { setList([]); toast(t('Could not load your choices. Check your connection and try again.')) })
  useEffect(() => { load() }, [])
  const restore = async (version, domain) => {
    setBusy(true)
    try { await planRestore(version, domain); await useStore.getState().pullState?.(); await load(); toast(t('Plan restored')) }
    catch (e) { toast(e?.message || t('Could not save. Check your connection and try again.')) }
    setBusy(false)
  }
  return <div className="narrow">
    <div className="chat-hdr">
      <button className="iconbtn" data-back="/coach" onClick={() => nav(-1)} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
      <div className="grow"><h1>{t('Plan history')}</h1></div>
    </div>
    {list && !list.length && <div className="sp-empty">{t('No saved versions yet. Every change to your plan will appear here.')}</div>}
    <div className="ag-versions">
      {(list || []).map(v => {
        const coach = isCoachId(v.coach)
        const current = (list || []).find(x => x.domain === v.domain) === v
        return <div key={v.domain + v.version} className="card ag-version">
          {coach ? <CoachAvatar id={v.coach} size={34} /> : <span className="lrow-i" style={{ background: 'var(--blue)' }}><Icon name="person" /></span>}
          <div className="grow">
            <b>{v.domain === 'nutrition' ? t('Diet plan') : t('Training')} · {t('Version {0}', v.version)} · {coach ? personaCard(v.coach).name : t('Your edit')}</b>
            {v.restoredFrom != null ? <div className="small">{t('Restored from version {0}', v.restoredFrom)}</div> : v.summary ? <div className="small">{v.summary}</div> : null}
            <div className="small dim">{new Date(v.at).toLocaleString(getLang(), { dateStyle: 'medium', timeStyle: 'short' })}</div>
          </div>
          {current ? <span className="chip nocap on">{t('Current version')}</span>
            : <button type="button" className="chip nocap" disabled={busy} onClick={() => restore(v.version, v.domain)}>{t('Restore this version')}</button>}
        </div>
      })}
    </div>
  </div>
}
