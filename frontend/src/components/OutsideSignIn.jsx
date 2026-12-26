// Microsoft and Apple on screen: their sign-in buttons, the yes a link waits for, what the website's
// Microsoft sign-in says when it comes back to a signed-in profile, and the "Sign-in accounts"
// section of Settings. The logic and the words are lib/outside-signin.js.
import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { api } from '../lib/api.js'
import { appBase } from '../lib/app-base.js'
import { t } from '../lib/i18n.js'
import { MOBILE } from '../lib/mobile.js'
import {
  readAnyReturn, withoutReturn, startUrl, returnMessage, providerName, appProviders, signInNatively, linkNatively
} from '../lib/outside-signin.js'
import { askAddDeviceData, confirmSheet } from '../sheets.jsx'
import { Section, Row } from './ui.jsx'

const toast = m => useUI.getState().toast(m)
const CHANGED = 'gym:identities'

// Microsoft's four-square logo, as its brand guidelines give it: never recoloured, never re-drawn.
export const MicrosoftLogo = ({ size = 21 }) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 21 21">
  <rect x="1" y="1" width="9" height="9" fill="#f25022" />
  <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
  <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
  <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
</svg>

// Apple's logo in the button's own text colour (Human Interface Guidelines, Sign in with Apple).
export const AppleLogo = ({ size = 18 }) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 814 1000" fill="currentColor">
  <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z" />
</svg>

/** "Continue with Microsoft": Microsoft's colours in either theme (index.css .brand-ms). */
export function MicrosoftButton({ onClick, busy = false, disabled = false }) {
  return <button type="button" className="btn brand-ms" onClick={onClick} disabled={busy || disabled} aria-busy={busy || undefined}>
    <MicrosoftLogo />{busy ? t('Connecting…') : t('Continue with Microsoft')}
  </button>
}

/** "Continue with Apple", black on light and white on dark (index.css .brand-apple). */
export function AppleButton({ onClick, busy = false, disabled = false }) {
  return <button type="button" className="btn brand-apple" onClick={onClick} disabled={busy || disabled} aria-busy={busy || undefined}>
    <AppleLogo />{busy ? t('Connecting…') : t('Continue with Apple')}
  </button>
}

/** The website's Microsoft sign-in (or, with `link`, linking it to the signed-in profile). */
export const goMicrosoft = (link = false) => { window.location.assign(startUrl(appBase(), link)) }

/** The same for Apple on the website (config.apple_web). */
export const goApple = (link = false) => { window.location.assign(startUrl(appBase(), link, 'apple')) }

/** A refusal long enough to need reading: a sheet, not a toast that is gone in two seconds. */
function tell(message) {
  confirmSheet({ message, confirmText: t('Got it'), noCancel: true })
}

/**
 * The yes a link waits for: which account, and which profile it will sign in to. `after` runs
 * once it is linked.
 */
export function openLinkConfirm(p, after) {
  const name = providerName(p.provider)
  const post = body => api('/api/account/link', { method: 'POST', body: JSON.stringify({ token: p.token, ...body }) })
  confirmSheet({
    title: t('Link this {0} account?', name),
    message: t('{0} will also sign in to your profile “{1}”.', p.email || p.name || name, p.account || ''),
    confirmText: t('Link account'),
    onConfirm: async () => {
      try {
        await post({})
        toast(t('{0} account linked', name))
        window.dispatchEvent(new Event(CHANGED))
        after?.()
      } catch (e) {
        toast(e.data?.code === 'taken' ? returnMessage('taken') : e.data?.code === 'expired' ? t('This link has expired. Start it again.') : e.message)
      }
    },
    onCancel: () => { post({ cancel: true }).catch(() => {}) }
  })
}

/**
 * The website's Microsoft or Apple sign-in came back to a signed-in profile (a link from Settings):
 * ?microsoft=link (or ?apple=link) asks for the yes, anything else is said. Called by the app once the profile is known.
 */
export async function handleSignedInReturn(loc = window.location) {
  const back = readAnyReturn(loc.search)
  if (!back) return
  const { provider, reason } = back
  window.history.replaceState(null, '', loc.pathname + withoutReturn(loc.search) + loc.hash)
  if (reason !== 'link') { toast(returnMessage(reason, provider)); return }
  try { openLinkConfirm(await api('/api/account/link')) }
  catch { toast(t('This link has expired. Start it again.')) }
}

/** Which of Microsoft and Apple the iPhone app can use with its server; both false elsewhere. */
export function useAppProviders(config) {
  const [on, setOn] = useState({ microsoft: false, apple: false })
  useEffect(() => {
    if (!MOBILE) return
    let live = true
    appProviders(config ? { config } : {}).then(v => { if (live) setOn(v) }, () => {})
    return () => { live = false }
  }, [config?.microsoft, config?.apple])
  return on
}

/**
 * The iPhone app's Apple and Microsoft buttons, for the server it is built for: signed in, the
 * profile is adopted like after any pairing. `after` runs once connected.
 */
export function AppSignInButtons({ after, gap = 10 }) {
  const on = useAppProviders(null)
  const [busy, setBusy] = useState('')
  const go = provider => async () => {
    setBusy(provider)
    try {
      const r = await signInNatively(provider, useStore.getState().connectToServer, askAddDeviceData)
      if (r === 'ok') { toast(t('Connected')); after?.() }
    } catch (e) {
      const msg = returnMessage(e.code, provider)
      if (e.code === 'exists' || e.code === 'noemail') tell(msg); else toast(msg)
    } finally { setBusy('') }
  }
  if (!on.apple && !on.microsoft) return null
  return <>
    {on.apple && <><AppleButton onClick={go('apple')} busy={busy === 'apple'} disabled={!!busy} /><div style={{ height: gap }} /></>}
    {on.microsoft && <><MicrosoftButton onClick={go('microsoft')} busy={busy === 'microsoft'} disabled={!!busy} /><div style={{ height: gap }} /></>}
  </>
}

/**
 * Settings: the outside accounts that sign in to this profile, with Link and Unlink: Microsoft
 * and Apple, on the website and in the iPhone app. Absent where the server offers neither.
 */
export function SignInAccounts({ user }) {
  const config = useStore(s => s.config)
  const app = useAppProviders(config)
  const offer = MOBILE ? app : { microsoft: !!config?.microsoft, apple: !!config?.apple_web }
  const [ids, setIds] = useState(null)
  const any = offer.microsoft || offer.apple
  useEffect(() => {
    if (!user || !any) return
    let live = true
    const load = () => api('/api/account/identities').then(r => { if (live) setIds(r.identities || []) }, () => {})
    load()
    window.addEventListener(CHANGED, load)
    return () => { live = false; window.removeEventListener(CHANGED, load) }
  }, [user?.id, any])
  if (!user || !any) return null
  const linked = p => (ids || []).find(i => i.provider === p)
  const link = provider => async () => {
    if (!MOBILE) return provider === 'apple' ? goApple(true) : goMicrosoft(true)
    try {
      const p = await linkNatively(provider, api)
      if (p) openLinkConfirm(p)
    } catch (e) {
      toast(['linked', 'taken'].includes(e.data?.code) ? returnMessage(e.data.code) : returnMessage('failed', provider))
    }
  }
  const unlink = provider => () => confirmSheet({
    title: t('Unlink {0}?', providerName(provider)),
    message: t('You won’t be able to sign in with this account any more.'),
    confirmText: t('Unlink'), danger: true,
    onConfirm: async () => {
      try {
        const r = await api('/api/account/unlink', { method: 'POST', body: JSON.stringify({ provider }) })
        setIds(r.identities || [])
      } catch (e) {
        if (e.data?.code === 'last-way-in') tell(t('This account is the only way into this profile. Add a passkey or link another account first.'))
        else toast(e.message)
      }
    }
  })
  const google = linked('google')
  return <Section title={t('Sign-in accounts')} footer={t('Each linked account signs in to this profile. A new one is linked only after you say yes here.')}>
    {google && <Row icon="checkCircle" iconTint="var(--green)" title="Google" subtitle={google.email || undefined} />}
    {['apple', 'microsoft'].filter(p => offer[p]).map(p => {
      const row = linked(p)
      return row
        ? <Row key={p} icon="checkCircle" iconTint="var(--green)" title={providerName(p)} subtitle={row.email || undefined}
            accessory="chevron" onClick={unlink(p)} />
        : <Row key={p} icon="link" iconTint="var(--blue)" title={t('Link a {0} account', providerName(p))} accessory="chevron" onClick={link(p)} />
    })}
  </Section>
}
