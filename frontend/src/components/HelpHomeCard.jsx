// Help on Home (views/Home.jsx): a few of the questions asked most, the way into Help and
// support (views/Support.jsx), and a dot when the team has answered a request.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t, tn } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import Icon from './Icon.jsx'
import CardHead from './CardHead.jsx'
import { FAQ } from '../lib/support.js'
import { supportOn, myTickets } from '../lib/support-api.js'
import '../support.css'


export default function HelpHomeCard() {
  const nav = useNavigate()
  const user = useStore(s => s.user)
  const config = useStore(s => s.config)
  const on = supportOn({ user, config })
  const [unread, setUnread] = useState(0)
  useEffect(() => { if (on) myTickets().then(r => setUnread(r.unread || 0)).catch(() => {}) }, [on])
  // tap-host keeps the header's cover (CardHead `open`) inside this card; without it the cover
  // spread over the whole page and every tap opened Help.
  return <div className="card tap-host sup-home">
    <CardHead icon="chat" tint="var(--blue)" eyebrow={t('Help and support')}
      title={unread ? tn('{0} new reply from us', '{0} new replies from us', unread) : t('Questions? We’re here to help')}
      open={{ onClick: () => nav('/help', { state: { from: '/home' } }) }}
      action={unread ? <span className="sup-dot" aria-hidden="true" /> : <Icon name="chevronRight" className="chev" />} />
    <div className="sup-home-q">
      {FAQ.filter(f => f.home).map(f => <button key={f.id} type="button" onClick={() => nav('/help?faq=' + f.id)}>
        <Icon name="info" /><span>{f.q()}</span><Icon name="chevronRight" className="chev" />
      </button>)}
    </div>
  </div>
}
