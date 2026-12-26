// Membership (afitapp): the account's plan and until when, its AI credits and what each AI action
// costs, paying or changing the subscription through Stripe, and its invoices. The numbers come
// from GET /api/billing (api/billing/routes.js); docs/dev/BILLING.md has the model.
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { t, getLang } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { Section, Row, Button } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import { billingMine, billingCheckout, billingPortal, money, daysLeft } from '../lib/billing-api.js'
import '../billing.css'

const KIND = () => ({
  chat: t('A message to your coach'), chat_photo: t('A message with a photo'), ask: t('A question to the Coach'), adapt: t('Changing today’s workout'),
  debrief: t('A workout debrief'), review: t('A plan review'), plan: t('A training plan'), diet: t('A week of meals'),
})
const ORDER = ['chat', 'chat_photo', 'ask', 'adapt', 'debrief', 'review', 'plan', 'diet']
const date = d => new Date(d).toLocaleDateString(getLang(), { day: 'numeric', month: 'long', year: 'numeric' })

export default function MembershipPage() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const toast = useUI(s => s.toast)
  const pullConfig = useStore(s => s.loadConfig)
  const [b, setB] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = () => billingMine().then(x => { setB(x); setError(null) }).catch(e => setError(e?.status === 404 ? 'off' : (e?.message || 'error')))
  useEffect(() => {
    load()
    // Back from Stripe: the webhook lands a moment after the browser does.
    if (params.get('paid')) { toast(t('Thank you. Your plan is being switched on.')); const id = setTimeout(() => { load(); pullConfig?.() }, 2500); return () => clearTimeout(id) }
  }, [])

  const go = async fn => {
    setBusy(true)
    try { const r = await fn(); if (r?.url) window.location.assign(r.url) } catch (e) { toast(e?.data?.code === 'subscribed' ? t('You already have a subscription. Change it under Manage subscription.') : t('The payment page could not be opened. Try again in a moment.')) }
    setBusy(false)
  }

  const head = <div className="hdr">
    <button className="iconbtn" data-back="/profile" onClick={() => nav('/profile')} aria-label={t('Back')}><Icon name="chevronLeft" /></button>
    <div style={{ flex: 1, marginInlineStart: 12, minWidth: 0 }}><h1>{t('Membership')}</h1></div>
  </div>
  if (error === 'off') return <div className="narrow">{head}<Section><Row title={t('This server has no plans: everything is open to you.')} /></Section></div>
  if (!b) return <div className="narrow">{head}{error ? <Section><Row title={t('The server didn’t answer. Try again in a moment.')} /></Section> : null}</div>

  const p = b.plan, sub = b.subscription
  const left = daysLeft(p.until)
  const subs = b.prices.filter(x => x.interval), packs = b.prices.filter(x => !x.interval)
  const when = sub?.cancels ? t('Ends on {0}', date(sub.renews)) : sub?.status === 'trialing' ? t('Free trial until {0}', date(sub.trialEnd || sub.renews))
    : sub ? t('Renews on {0}', date(sub.renews)) : p.until ? t('Until {0}', date(p.until)) : p.ai ? t('No end date') : t('AI coach, dietitian and AI plans are part of Pro')
  const pct = p.monthly > 0 && p.credits != null ? Math.min(100, Math.round((p.credits / p.monthly) * 100)) : 0
  const priceName = x => (x.interval === 'year' ? t('{0} a year', money(x.amount, x.currency, getLang())) : t('{0} a month', money(x.amount, x.currency, getLang())))

  return <div className="narrow bill">
    {head}
    <div className={'bill-hero' + (p.ai ? ' on' : '')}>
      <span className="bill-eyebrow">{t('Your plan')}</span>
      <h2>{p.name || (p.ai ? 'Pro' : t('Free'))}</h2>
      <p>{when}{left != null && left <= 7 && !sub ? ' · ' + t('{0} days left', left) : ''}</p>
      {p.ai && <div className="bill-credits">
        {p.credits == null ? <b>{t('AI credits: no limit')}</b> : <>
          <b>{t('{0} AI credits left', p.credits)}</b>
          {p.monthly > 0 && <span>{t('{0} added every month', p.monthly)}</span>}
          <div className="water-bar bill-bar"><i style={{ width: pct + '%' }} /></div>
        </>}
      </div>}
    </div>

    {sub && b.stripe && <Section>
      <Row icon="pencil" iconTint="var(--acc)" title={t('Manage subscription')} subtitle={t('Change your card, switch or cancel, on Stripe’s page')} accessory="chevron" onClick={() => !busy && go(billingPortal)} />
    </Section>}

    {!sub && subs.length > 0 && <Section title={p.ai ? t('Subscribe') : t('Go Pro')} footer={t('Paid safely on Stripe’s page. Cancel whenever you like: you keep Pro until the end of what you paid for.')}>
      {subs.map(x => <div key={x.id} className="lrow bill-price">
        <span className="lrow-m"><span className="lrow-t">{priceName(x)}</span>
          <span className="lrow-s">{x.trialDays > 0 ? t('{0} days free, then billed', x.trialDays) : x.interval === 'year' ? t('Billed once a year') : t('Billed every month')}</span></span>
        <Button size="sm" variant="primary" disabled={busy} onClick={() => go(() => billingCheckout(x.id))}>{t('Choose')}</Button>
      </div>)}
    </Section>}

    {p.ai && packs.length > 0 && <Section title={t('More AI credits')} footer={t('Bought credits last a year and are used after your monthly ones.')}>
      {packs.map(x => <div key={x.id} className="lrow bill-price">
        <span className="lrow-m"><span className="lrow-t">{t('{0} credits', x.credits)}</span><span className="lrow-s">{money(x.amount, x.currency, getLang())}</span></span>
        <Button size="sm" disabled={busy} onClick={() => go(() => billingCheckout(x.id))}>{t('Buy')}</Button>
      </div>)}
    </Section>}

    {!b.stripe && !p.ai && <Section><Row icon="clock" iconTint="var(--orange)" title={t('Payments are coming soon.')} subtitle={t('Until then, the people running this server can switch Pro on for you.')} /></Section>}

    {p.ai && p.credits != null && <Section title={t('What AI credits pay for')} footer={t('The number is the credits each one costs.')}>
      {ORDER.filter(k => b.costs[k] != null).map(k => <Row key={k} title={KIND()[k]} value={String(b.costs[k])} />)}
    </Section>}

    {b.invoices.length > 0 && <Section title={t('Payments')}>
      {b.invoices.map((i, k) => <Row key={k} title={money(i.amount, i.currency, getLang())} subtitle={(i.at ? date(i.at) : '') + (i.status === 'refunded' ? ' · ' + t('Refunded') : i.status === 'open' ? ' · ' + t('Not paid yet') : '')}
        accessory={i.url ? 'chevron' : 'none'} onClick={i.url ? () => window.open(i.url, '_blank', 'noopener') : undefined} />)}
    </Section>}
  </div>
}
