// Everything the coaches looked at or did (api/agent/routes.js): which coach, what for and when,
// never the data itself. A look that was not needed can be reported, and coaches are told.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t, getLang } from '../lib/i18n.js'
import { useUI } from '../store/useUI.js'
import Icon from '../components/Icon.jsx'
import { CoachAvatar } from '../components/CoachPicker.jsx'
import { personaCard } from '../lib/coach-personas.js'
import { agentActivity, activityReport } from '../lib/agent-api.js'
import '../agent.css'

export default function AgentActivity() {
  const nav = useNavigate()
  const toast = useUI(s => s.toast)
  const [list, setList] = useState(null)
  useEffect(() => {
    let gone = false
    setList(null)
    agentActivity().then(r => { if (!gone) setList(r.actions || []) }).catch(() => { if (!gone) { setList([]); toast(t('Could not load your choices. Check your connection and try again.')) } })
    return () => { gone = true }
  }, [])
  const flag = async a => {
    const on = !a.reported
    setList(l => l.map(x => (x.id === a.id ? { ...x, reported: on } : x)))
    try { await activityReport(a.id, on) }
    catch { setList(l => l.map(x => (x.id === a.id ? { ...x, reported: !on } : x))); toast(t('Could not save. Check your connection and try again.')) }
  }
  return <div className="narrow">
    <div className="chat-hdr">
      <button className="iconbtn" data-back="/settings/ai" onClick={() => nav(-1)} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
      <div className="grow"><h1>{t('Agent activity')}</h1></div>
    </div>
    {list && !list.length && <div className="sp-empty">{t('No activity yet.')}</div>}
    <div className="ag-versions">
      {(list || []).map(a => <div key={a.id} className={'card ag-version' + (a.reported ? ' flagged' : '')}>
        <CoachAvatar id={a.coach} size={32} />
        <div className="grow">
          <b>{personaCard(a.coach).name}</b>
          <div className="small">{a.said || a.tool}</div>
          <div className="small dim">{new Date(a.at).toLocaleString(getLang(), { dateStyle: 'medium', timeStyle: 'short' })}</div>
        </div>
        {a.verb === 'read' && <button type="button" className={'chip nocap' + (a.reported ? ' on' : '')} onClick={() => flag(a)}>{a.reported ? t('Reported') : t('Report this')}</button>}
      </div>)}
    </div>
  </div>
}
