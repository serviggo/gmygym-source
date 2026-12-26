// Help and support from Home's header (views/Home.jsx): a question mark beside the profile and
// Settings buttons, with a dot when the team has answered a request (views/Support.jsx). It took
// the place of the Help card further down Home (components/HelpHomeCard.jsx).
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t, tn } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import Icon from './Icon.jsx'
import { supportOn, myTickets } from '../lib/support-api.js'

export default function HelpButton() {
  const nav = useNavigate()
  const user = useStore(s => s.user)
  const config = useStore(s => s.config)
  const on = supportOn({ user, config })
  const [unread, setUnread] = useState(0)
  useEffect(() => { if (on) myTickets().then(r => setUnread(r.unread || 0)).catch(() => {}) }, [on])
  const label = unread
    ? t('Help and support') + ', ' + tn('{0} new reply from us', '{0} new replies from us', unread)
    : t('Help and support')
  return <button type="button" className="iconbtn" onClick={() => nav('/help', { state: { from: '/home' } })} aria-label={label}>
    <Icon name="question" />{unread > 0 && <span className="tab-dot" aria-hidden="true" />}
  </button>
}
