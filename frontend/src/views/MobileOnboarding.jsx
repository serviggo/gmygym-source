// Mobile build only, first launch: the choice useStore.boot() couldn't make on its own — keep
// everything on this device, or connect to a self-hosted gmygym server instead. See
// lib/remote.js for the pairing flow this hands off to. A build tied to its own server
// (VITE_SERVER_URL, gmygym) asks the same with that server's sign-in: Continue with Google
// (lib/app-signin.js), or keep everything on this phone.
import BrandMark from '../components/BrandMark.jsx'
import { APP_NAME, BRANDED, SITE } from '../lib/brand.js'
import { useState, useRef, useEffect } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { openLostAccess } from '../components/LostAccess.jsx'
import { t } from '../lib/i18n.js'
import Icon from '../components/Icon.jsx'
import { Button } from '../components/ui.jsx'
import { askAddDeviceData } from '../sheets.jsx'
import { normalizeServerUrl } from '../lib/remote.js'
import { HOME_SERVER, googleSignInAvailable, signInWithGoogle } from '../lib/app-signin.js'
import { AppSignInButtons } from '../components/OutsideSignIn.jsx'
import { loadCfAccess, saveCfAccess } from '../lib/cf-access.js'
import { useSheetKeyboard } from '../lib/use-sheet-keyboard.js'

// A plain http:// server works (#428), but whatever the app sends, the pairing code and then its
// token, crosses the network readable. Said once under the field, not in the way: on a home
// network that is often a fine trade. localhost is the phone itself and needs no warning.
export function plainHttp(raw) {
  const base = /^\s*http:\/\//i.test(String(raw || '')) ? normalizeServerUrl(raw) : null
  if (!base) return false
  const host = new URL(base).hostname
  return !/^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/i.test(host)
}


// Whether this phone can sign in with Google (a build with its own server, on iOS): null until known.
function useGoogleSignIn() {
  const [on, setOn] = useState(HOME_SERVER ? null : false)
  useEffect(() => { if (HOME_SERVER) googleSignInAvailable().then(setOn, () => setOn(false)) }, [])
  return on
}

// Google sign-in to HOME_SERVER, then what a pairing does: the profile adopted, this phone's data
// merged (askAddDeviceData asks first). True once signed in.
async function googleIn() {
  try {
    const r = await signInWithGoogle(useStore.getState().connectToServer, askAddDeviceData)
    if (r === 'ok') { useUI.getState().toast(t('Connected')); return true }
  } catch (e) {
    useUI.getState().toast(e.code === 'invite' ? t('This Google account can’t sign in here.') : t('Google sign-in did not work. Try again.'))
  }
  return false
}

// The sheet's slide-up (index.css @keyframes sheetup, .34s) plus a frame: a field focused before
// it lands has the keyboard reveal it at a position the sheet is about to leave.
export const SHEET_SETTLE_MS = 400

// `server`: the address the token is most likely for (the one being typed into ConnectSheet).
const openCfAccess = server => useUI.getState().openSheet(close => <CfAccessSheet close={close} server={server} />)

// A server behind Cloudflare Access (lib/cf-access.js): the service token that lets this phone
// through, entered before pairing because the pairing request has to get through as well. It is
// saved with the address of its server and only ever sent there, so the sheet asks for that
// address too and says it: a stored token shows the server it belongs to, not `server`.
export function CfAccessSheet({ close, server = '' }) {
  const [addr, setAddr] = useState(typeof server === 'string' ? server : '')
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [had, setHad] = useState(false)
  const [busy, setBusy] = useState(false)
  const addrRef = useRef(null)
  const onFocus = useSheetKeyboard(addrRef, true, { reveal: true })
  const origin = normalizeServerUrl(addr)
  useEffect(() => {
    loadCfAccess().then(c => { if (c) { setClientId(c.clientId); setClientSecret(c.clientSecret); setHad(true); if (c.origin) setAddr(c.origin) } })
  }, [])
  const save = async (id, secret) => {
    if (!!id.trim() !== !!secret.trim()) { useUI.getState().toast(t('Enter both the Client ID and the Client Secret')); return }
    if (id.trim() && !origin) { useUI.getState().toast(t('Enter the address of the server this token is for')); return }
    setBusy(true)
    try {
      const saved = await saveCfAccess({ clientId: id, clientSecret: secret, server: origin })
      close()
      useUI.getState().toast(saved ? t('Saved') : t('Removed'))
    } catch (e) { useUI.getState().toast(e.message || t('Could not save')) }
    finally { setBusy(false) }
  }
  return <div className="kb-lift">
    <h3>{t('Cloudflare Access')}</h3>
    <div className="muted small" style={{ marginBottom: 14 }}>
      {t('Only if your server is behind Cloudflare Access: the service token this phone sends with every request to it. Kept in this phone’s secure storage.')}
    </div>
    <input ref={addrRef} className="input" placeholder={t('Server address (e.g. gym.example.com)')} value={addr} aria-label={t('Server address (e.g. gym.example.com)')}
      onFocus={onFocus} onChange={e => setAddr(e.target.value)} autoCapitalize="none" autoCorrect="off" inputMode="url" />
    {origin && <div className="dim small" role="note" style={{ marginTop: 8, lineHeight: 1.45, overflowWrap: 'anywhere' }}>
      {t('Sent only to {0}, never to another server.', new URL(origin).host)}
    </div>}
    <div style={{ height: 10 }} />
    <input className="input" placeholder="CF-Access-Client-Id" value={clientId} onFocus={onFocus}
      onChange={e => setClientId(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
    <div style={{ height: 10 }} />
    <input className="input" type="password" placeholder="CF-Access-Client-Secret" value={clientSecret} onFocus={onFocus}
      onChange={e => setClientSecret(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" />
    <div style={{ height: 12 }} />
    <Button variant="primary" onClick={() => save(clientId, clientSecret)} disabled={busy}>{t('Save')}</Button>
    {had && <>
      <div style={{ height: 10 }} />
      <Button icon="trash" onClick={() => save('', '')} disabled={busy}>{t('Remove')}</Button>
    </>}
  </div>
}

// `again`: a phone whose server stopped accepting it (components/ServerSync.jsx pairAgain) — the
// address it had is filled in when it still has one, so only the new code is left to type, and
// the sheet says that what the phone kept is merged, not replaced.
export function ConnectSheet({ close, initialUrl = '', again = false }) {
  const google = useGoogleSignIn()
  const [withCode, setWithCode] = useState(false)
  if (google && !withCode) return <div>
    <h3>{again ? t('Pair again') : t('Sign in')}</h3>
    <div style={{ height: 6 }} />
    <AppSignInButtons after={close} />
    <GoogleButton after={close} />
    <div style={{ height: 10 }} />
    <Button icon="key" onClick={() => setWithCode(true)}>{t('Pairing code')}</Button>
  </div>
  return <CodeSheet close={close} initialUrl={initialUrl || HOME_SERVER || ''} again={again} />
}

// Google's own "G", in its four colours, on a white disc so it reads on the primary button.
const GoogleG = () => <span aria-hidden="true" style={{ display: 'inline-grid', placeItems: 'center', width: 26, height: 26, borderRadius: '50%', background: '#fff', marginInlineEnd: 10, flex: 'none' }}>
  <svg width="16" height="16" viewBox="0 0 48 48">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
</span>

function GoogleButton({ after }) {
  const [busy, setBusy] = useState(false)
  return <Button variant="primary" disabled={busy}
    onClick={async () => { setBusy(true); const ok = await googleIn(); setBusy(false); if (ok) after?.() }}>
    <GoogleG />{busy ? t('Connecting…') : t('Continue with Google')}
  </Button>
}

function CodeSheet({ close, initialUrl, again }) {
  const { connectToServer } = useStore()
  const [url, setUrl] = useState(initialUrl)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  // Why the last try failed, under the fields: a toast is gone in two seconds, too soon to read
  // "the server was reached but refused the app's request" and act on it (#329).
  const [error, setError] = useState('')
  const ref = useRef(null)
  const codeRef = useRef(null)
  // The sheet stands on the keyboard and scrolls the focused field into view itself (index.css
  // .kb-lift). On iOS the code field went out of sight above the screen (TestFlight build 26):
  // the sheet sat at the bottom under the keys, so WebKit scrolled the pinned page to reach the
  // field, and the first focus came 250 ms into the sheet's 340 ms slide-up, measured on a
  // sheet still moving. The autofocus now waits for the sheet to land.
  const onFocus = useSheetKeyboard(ref, true, { reveal: true })
  useEffect(() => {
    const tm = setTimeout(() => (initialUrl ? codeRef : ref).current?.focus(), SHEET_SETTLE_MS)
    return () => clearTimeout(tm)
  }, [])
  const go = async () => {
    if (!url.trim() || !code.trim()) { useUI.getState().toast(t('Enter your server address and the code')); return }
    setBusy(true)
    setError('')
    try { await connectToServer(url.trim(), code.trim(), askAddDeviceData); close(); useUI.getState().toast(t('Connected')) }
    catch (e) { setError(e.message || t('Could not connect')) }
    finally { setBusy(false) }
  }
  return <div className="kb-lift">
    <h3>{again ? t('Pair again') : t('Connect to my server')}</h3>
    <div className="muted small" style={{ marginBottom: 14 }}>
      {again
        ? t('Open Settings → Account → “Pair the mobile app” on your gmygym site in a browser and enter the new code shown there. What this phone kept is merged into your account.')
        : t('Open Settings → Account → “Pair the mobile app” on the gmygym site you’re already signed into, then enter its address and the code shown there.')}
    </div>
    <input ref={ref} className="input" placeholder={t('Server address (e.g. gym.example.com)')} value={url}
      onFocus={onFocus} onChange={e => setUrl(e.target.value)} autoCapitalize="none" autoCorrect="off" inputMode="url" />
    {plainHttp(url) && <div className="dim small" role="note" style={{ marginTop: 8, lineHeight: 1.45 }}>
      {t('Plain http:// isn’t encrypted. Fine on your home network, but use https:// if your server is reachable from the internet.')}
    </div>}
    <div style={{ height: 10 }} />
    <input ref={codeRef} className="input" placeholder={t('Pairing code')} maxLength={8} value={code}
      onFocus={onFocus} onChange={e => setCode(e.target.value.toUpperCase())} style={{ letterSpacing: '.14em', fontWeight: 600, textAlign: 'center' }} />
    {error && <div className="small" role="alert" style={{ color: 'var(--red)', marginTop: 10, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{error}</div>}
    <div style={{ height: 12 }} />
    <Button variant="primary" onClick={go} disabled={busy}>{busy ? t('Connecting…') : t('Connect')}</Button>
    <div style={{ height: 10 }} />
    <Button icon="key" onClick={() => openCfAccess(normalizeServerUrl(url) || '')} disabled={busy}>{t('Cloudflare Access')}</Button>
    <Button variant="ghost" className="dim" onClick={openLostAccess} disabled={busy}>{t('Lost access?')}</Button>
  </div>
}

export default function MobileOnboarding() {
  const { chooseLocalMode } = useStore()
  const google = useGoogleSignIn()
  const head = <>
    {BRANDED
      ? <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}><BrandMark size={72} /></div>
      : <div style={{ fontSize: 54, display: 'flex', justifyContent: 'center', color: 'var(--acc-ink)' }}><Icon name="dumbbell" /></div>}
    <h1 className="t-large" style={{ fontWeight: 700, margin: '10px 0 4px' }}>{APP_NAME}</h1>
  </>
  const wrap = { display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '78vh', textAlign: 'center' }
  // A build with its own server: sign in to it, or keep everything here. Without the sign-in
  // browser (Android) the sign-in is the pairing code, with the server filled in.
  if (HOME_SERVER) return (
    <div className="narrow" style={wrap}>
      {head}
      <div className="muted" style={{ marginBottom: 34 }}>{t('How do you want to use gmygym?')}</div>
      {/* Apple and Microsoft, where this server and this app offer them (App Store rule 4.8 wants
          Sign in with Apple beside any other outside sign-in). */}
      <AppSignInButtons />
      {google
        ? <GoogleButton />
        : <Button variant="primary" icon="cloud" disabled={google === null} onClick={() => useUI.getState().openSheet(close => <ConnectSheet close={close} />)}>{t('Sign in')}</Button>}
      <div style={{ height: 10 }} />
      <Button icon="lock" onClick={() => chooseLocalMode()}>{t('Use on this device')}</Button>
      <div className="dim small" style={{ marginTop: 26, lineHeight: 1.5 }}>
        {t('Signing in keeps your workouts in your account, on the web too. On this device, everything stays on this phone. You can sign in later in Settings.')}
      </div>
      {/* What signing in agrees to, and who may: the terms cover messages between people (App Store 1.2) and the
          service is for adults. The documents' names are not translated: the pages are in English, on the site. */}
      {BRANDED && <div className="dim small" style={{ marginTop: 14, lineHeight: 1.6 }}>
        {t('By signing in you agree to the terms of use below and confirm that you are 18 or older.')}<br />
        <a href={'https://' + SITE + '/terms'} target="_blank" rel="noopener">Terms of use</a>{' · '}<a href={'https://' + SITE + '/privacy'} target="_blank" rel="noopener">Privacy policy</a>
      </div>}
    </div>
  )
  return (
    <div className="narrow" style={wrap}>
      {head}
      <div className="muted" style={{ marginBottom: 34 }}>{t('How do you want to use gmygym?')}</div>
      <Button variant="primary" icon="lock" onClick={() => chooseLocalMode()}>{t('Use on this device')}</Button>
      <div style={{ height: 10 }} />
      <Button icon="cloud" onClick={() => useUI.getState().openSheet(close => <ConnectSheet close={close} />)}>{t('Connect to my server')}</Button>
      <div className="dim small" style={{ marginTop: 26, lineHeight: 1.5 }}>
        {t('Local keeps everything on this phone. Connecting syncs to your own gmygym server instead. You can switch later in Settings.')}
      </div>
      <div style={{ height: 18 }} />
      <Button icon="gear" onClick={() => openCfAccess()}>{t('Connection settings')}</Button>
    </div>
  )
}
