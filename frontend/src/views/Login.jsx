import BrandMark from '../components/BrandMark.jsx'
import { APP_NAME, BRANDED } from '../lib/brand.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { webauthnOK, passkeyLogin, passkeyRegister, passkeyError, bio } from '../lib/api.js'
import { hasData } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { DEMO, REPO } from '../lib/demo.js'
import { guestAllowed } from '../lib/guest.js'
import { appBase } from '../lib/app-base.js'
import { useState, useRef, useEffect } from 'react'
import Icon from '../components/Icon.jsx'
import { Button, Segmented } from '../components/ui.jsx'
import { askAddDeviceData } from '../sheets.jsx'
import { passwordOn, PasswordRegisterForm, openPasswordSignIn } from '../components/PasswordAuth.jsx'
import { openDeviceLinkRedeem } from '../components/Passkeys.jsx'
import { openLostAccess } from '../components/LostAccess.jsx'
import { MicrosoftButton, AppleButton, goMicrosoft, goApple } from '../components/OutsideSignIn.jsx'
import { readAnyReturn, withoutReturn, returnMessage } from '../lib/outside-signin.js'

function RegisterSheet({ close }) {
  const { setUser, pushState, pullState, loadConfig } = useStore()
  const config = useStore(s => s.config)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const inviteOnly = !!config?.invite_only
  // A password is offered only where the instance allows it (#118), and is the only choice in a
  // browser that cannot make a passkey. Where both work, the passkey stays the first one.
  const pwOn = passwordOn(config)
  const [how, setHow] = useState(webauthnOK() ? 'passkey' : 'password')
  const ref = useRef(null)
  useEffect(() => { setTimeout(() => ref.current?.focus(), 250) }, [])
  // Boot already fetched this; retry here only if that attempt failed, so the invite field still
  // appears on an instance whose config arrived late rather than never.
  useEffect(() => { loadConfig() }, [loadConfig])
  const go = async () => {
    const n = name.trim()
    if (!n) { useUI.getState().toast(t('Enter a name')); return }
    if (inviteOnly && !code.trim()) { useUI.getState().toast(t('An invite code is required')); return }
    try {
      const u = await passkeyRegister(n, code.trim())
      setUser(u); close()
      if (hasData(useStore.getState().S)) { await pushState(); useUI.getState().toast(t('Profile created, and this device’s data moved into it')) }
      else { await pullState(); useUI.getState().toast(t('Welcome, {0}', u.name)) }
    } catch (e) { if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') useUI.getState().toast(passkeyError(e, t('Registration failed'))) }
  }
  const choose = pwOn && webauthnOK() && <>
    <Segmented options={[{ value: 'passkey', label: t('Passkey'), icon: 'fingerprint' }, { value: 'password', label: t('Password'), icon: 'key' }]}
      value={how} onChange={setHow} />
    <div style={{ height: 12 }} />
  </>
  // Signing up with Apple or Microsoft is signing in with it: the first time makes the profile.
  const outside = <>
    {!!config?.apple_web && <><AppleButton onClick={() => goApple()} /><div style={{ height: config?.microsoft ? 10 : 14 }} /></>}
    {!!config?.microsoft && <><MicrosoftButton onClick={() => goMicrosoft()} /><div style={{ height: 14 }} /></>}
  </>
  if (pwOn && how === 'password') return <>
    <h3>{t('Create your profile')}</h3>
    {outside}
    {choose}
    <div className="muted small" style={{ marginBottom: 14 }}>{t('Pick a name and a password. You sign in with both.')}</div>
    <PasswordRegisterForm close={close} inviteOnly={inviteOnly} name={name} setName={setName} code={code} setCode={setCode} />
  </>
  return <>
    <h3>{t('Create your profile')}</h3>
    {outside}
    {choose}
    <div className="muted small" style={{ marginBottom: 14 }}>{t('Pick a name, then confirm with {0}. The passkey lives on your device, so no password needed.', bio())}</div>
    <input ref={ref} className="input" placeholder={t('Your name')} maxLength={40} value={name} onChange={e => setName(e.target.value)} />
    {inviteOnly && <>
      <div style={{ height: 10 }} />
      <input className="input" placeholder={t('Invite code')} maxLength={40} value={code}
        onChange={e => setCode(e.target.value.toUpperCase())} style={{ letterSpacing: '.14em', fontWeight: 600, textAlign: 'center' }} />
      <div className="dim small" style={{ marginTop: 6 }}>{t('This app is invite-only. Enter the code you were given.')}</div>
    </>}
    <div style={{ height: 12 }} />
    <Button variant="primary" onClick={go}>{t('Create passkey')}</Button>
  </>
}

export default function Login() {
  const { setUser, adoptProfile, setGuest } = useStore()
  const config = useStore(s => s.config)
  const canGuest = guestAllowed(config)
  const pwOn = passwordOn(config)
  const register = () => useUI.getState().openSheet(close => <RegisterSheet close={close} />)
  const signIn = async () => {
    try { const u = await passkeyLogin(); setUser(u, { adopt: true }); await adoptProfile(askAddDeviceData); useUI.getState().toast(t('Welcome back, {0}', u.name)) }
    catch (e) { if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') useUI.getState().toast(passkeyError(e, t('Sign-in failed'))) }
  }
  const head = <>
    {BRANDED
      ? <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}><BrandMark size={72} /></div>
      : <div style={{ fontSize: 54, display: 'flex', justifyContent: 'center', color: 'var(--acc-ink)' }}><Icon name="dumbbell" /></div>}
    <h1 className="t-large" style={{ fontWeight: 700, margin: '10px 0 4px' }}>{APP_NAME}</h1>
  </>
  const wrap = { display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '78vh', textAlign: 'center' }
  // Sign in with Google, on a server that offers it (config.google_login): the browser goes to
  // the server, on to Google and comes back signed in, or with ?google=<why not> (api/google-login.js).
  const googleOn = !!(config && config.google_login)
  const googleOnly = !!(config && config.google_only)
  const goGoogle = () => { window.location.assign(appBase().replace(/\/$/, '') + '/api/login/google') }
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const why = q.get('google')
    if (!why) return
    q.delete('google')
    window.history.replaceState(null, '', window.location.pathname + (q.size ? '?' + q : '') + window.location.hash)
    useUI.getState().toast(why === 'cancelled' ? t('Google sign-in was cancelled.') : t('Google sign-in did not work. Try again.'))
  }, [])
  const googleButton = <Button variant="primary" icon="person" onClick={goGoogle}>{t('Continue with Google')}</Button>
  // Sign in with Microsoft (config.microsoft, api/microsoft-login.js): the same trip, back with
  // ?microsoft=<why not>, which stays on screen until read (a toast would be gone too soon for
  // "a profile with this address already exists").
  // Apple on the website (config.apple_web, api/apple-login.js) is the same, back with ?apple=.
  const msOn = !!(config && config.microsoft)
  const appleOn = !!(config && config.apple_web)
  const outsideOn = msOn || appleOn
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const why = readAnyReturn(window.location.search)
    if (!why) return
    window.history.replaceState(null, '', window.location.pathname + withoutReturn(window.location.search) + window.location.hash)
    setNotice(returnMessage(why.reason, why.provider))
  }, [])
  const outsideButtons = <>
    {appleOn && <AppleButton onClick={() => goApple()} />}
    {appleOn && msOn && <div style={{ height: 10 }} />}
    {msOn && <MicrosoftButton onClick={() => goMicrosoft()} />}
  </>
  const noticeCard = notice && <div className="card small" role="alert" style={{ textAlign: 'start', marginBottom: 16, lineHeight: 1.45 }}>{notice}</div>

  // Demo build: no backend to sign in against — the only way in is the local guest profile.
  if (DEMO) return (
    <div className="narrow" style={wrap}>
      {head}
      <div className="muted" style={{ marginBottom: 30 }}>{t('Live demo. Everything stays in this browser.')}</div>
      <Button variant="primary" icon="play" onClick={() => setGuest(true)}>{t('Start the demo')}</Button>
      <div className="card small muted" style={{ textAlign: 'start', marginTop: 16 }}>
        {t('This demo runs entirely in your browser on example data. Nothing is sent anywhere. Passkey sign-in and sync across your devices come with the gmygym server, which you get by self-hosting it.')}
      </div>
      <div className="dim small" style={{ marginTop: 22, lineHeight: 1.6 }}>
        <a href={REPO} target="_blank" rel="noopener">{t('Self-host it in a minute →')}</a>
      </div>
    </div>
  )

  // Google is the only way in on this server (GOOGLE_LOGIN_ONLY): one button, nothing else.
  if (googleOnly) return (
    <div className="narrow" style={wrap}>
      {head}
      <div className="muted" style={{ marginBottom: 34 }}>{t('Your workouts. Your weights. Your profile.')}</div>
      {noticeCard}
      {googleButton}
      {outsideOn && <><div style={{ height: 10 }} />{outsideButtons}</>}
      {/* A hosted, branded site: what signing in agrees to, and the way back to its home page. Names of documents,
          not sentences: the pages themselves are in English. */}
      {BRANDED && <div className="dim small" style={{ marginTop: 22, lineHeight: 1.7 }}>
        <a href="/terms">Terms of use</a>{' · '}<a href="/privacy">Privacy policy</a><br />
        <a href="/">← gmygym.com</a>
      </div>}
    </div>
  )

  return (
    <div className="narrow" style={wrap}>
      {head}
      <div className="muted" style={{ marginBottom: 34 }}>{t('Your workouts. Your weights. Your profile.')}</div>
      {noticeCard}
      {googleOn && <>{googleButton}<div style={{ height: 10 }} /></>}
      {outsideOn && <>{outsideButtons}<div style={{ height: 10 }} /></>}
      {webauthnOK() ? <>
        <Button variant={googleOn || outsideOn ? undefined : 'primary'} icon="fingerprint" onClick={signIn}>{t('Sign in with passkey')}</Button>
        <div style={{ height: 10 }} />
        {pwOn && <><Button icon="key" onClick={() => openPasswordSignIn()}>{t('Sign in with password')}</Button><div style={{ height: 10 }} /></>}
        <Button icon="plusCircle" onClick={register}>{t('Create new profile')}</Button>
        {/* Already signed in on another device: a code from there gives this one a passkey of
            its own (#95), instead of a new, empty profile. */}
        <div style={{ height: 10 }} />
        <Button variant="ghost" className="dim" icon="qr" onClick={openDeviceLinkRedeem}>{t('Use a code from your other device')}</Button>
        {/* No device signs you in any more (#584): what to try, and where a recovery code goes. */}
        <Button variant="ghost" className="dim" onClick={openLostAccess}>{t('Lost access?')}</Button>
        {canGuest && <div style={{ height: 4 }} />}
      </> : pwOn ? <>
        {/* Plain http on a LAN address, or a browser without passkey support: the password is
            the way in, and the only way to create a profile from here. */}
        <div className="card small muted" style={{ textAlign: 'start', marginBottom: 14 }}>{t("This browser doesn't support passkeys. Sign in with your name and password instead.")}</div>
        <Button variant="primary" icon="key" onClick={() => openPasswordSignIn()}>{t('Sign in with password')}</Button>
        <div style={{ height: 10 }} />
        <Button icon="plusCircle" onClick={register}>{t('Create new profile')}</Button>
        <Button variant="ghost" className="dim" onClick={openLostAccess}>{t('Lost access?')}</Button>
        {canGuest && <div style={{ height: 10 }} />}
      </> : <div className="card small muted" style={{ textAlign: 'start' }}>{canGuest
        ? t("This browser doesn't do passkeys, but you can still use gmygym locally on this device.")
        // Without passkeys and without the guest entrance there is no way in from this browser,
        // so say that plainly instead of offering a local profile that cannot be created.
        : t("This browser doesn't support passkeys, and this instance requires an account. Try a browser or device with passkey support.")}</div>}
      {canGuest && <Button variant="ghost" className="dim" onClick={() => setGuest(true)}>{t('Continue without account')}</Button>}
      <div className="dim small" style={{ marginTop: 26, lineHeight: 1.5 }}>{pwOn ? t('Passkeys use {0}. A password works too, where passkeys do not.', bio()) : t('Passkeys use {0}. No passwords to remember.', bio())}<br />{t('Each profile keeps its own plan, workouts & body weight.')}</div>
    </div>
  )
}
