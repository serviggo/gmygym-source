// Help and support (views/Support.jsx): the questions people ask most, with their answers, and
// the names, rules and device details of a support request. The server's side is
// api/support/ (support.js has the same categories, states and limits).
import { t } from './i18n-core.js'

/** What a request can be about, with how it is shown. */
export const CATEGORIES = [
  { id: 'problem', icon: 'warning', tint: 'var(--red)' },
  { id: 'question', icon: 'info', tint: 'var(--blue)' },
  { id: 'idea', icon: 'lightbulb', tint: 'var(--yellow)' },
  { id: 'feedback', icon: 'chat', tint: 'var(--green)' },
  { id: 'billing', icon: 'key', tint: 'var(--purple)' },
  { id: 'account', icon: 'person', tint: 'var(--teal)' },
]
// Written out one by one so scripts/check-source-strings.mjs sees every one of them.
const CATEGORY_LABELS = {
  problem: () => t('Something isn’t working'),
  question: () => t('A question'),
  idea: () => t('An idea or wish'),
  feedback: () => t('Feedback'),
  billing: () => t('Payment and plans'),
  account: () => t('My account'),
}
export const categoryLabel = id => (Object.hasOwn(CATEGORY_LABELS, id) ? CATEGORY_LABELS[id]() : '')
export const categoryOf = id => CATEGORIES.find(c => c.id === id) || CATEGORIES[1]

/** Where a request stands, as the person reads it. */
const STATUS_LABELS = {
  open: () => t('Waiting for us'),
  pending: () => t('Answered'),
  resolved: () => t('Solved'),
}
export const statusLabel = id => (Object.hasOwn(STATUS_LABELS, id) ? STATUS_LABELS[id]() : '')

/** What the server checks too (api/support/support.js LIMITS). */
export const LIMITS = { subject: 120, body: 5000, images: 3 }

/** Whether a new request can be sent: → null, or what is missing. */
export function newRequestProblem({ category, subject, body }) {
  if (!CATEGORIES.some(c => c.id === category)) return t('Choose what it’s about.')
  if (String(subject || '').trim().length < 3) return t('Give it a short subject.')
  if (String(body || '').trim().length < 5) return t('Tell us a little more.')
  return null
}

/** The one line a system message of the conversation stands for. */
export function systemLine(body) {
  if (body === 'resolved-by-user') return t('You marked this as solved.')
  if (body === 'reopened-by-user') return t('You opened this again.')
  return ''
}

/**
 * What the app may send about the device with a request, when the person lets it: the version,
 * the system and browser, the screen, the language and unit, and the page they came from.
 */
export function deviceDetails({ version, mobile, platform, lang, unit, page, nav = globalThis.navigator, win = globalThis.window } = {}) {
  const ua = nav?.userAgent || ''
  const os = nav?.userAgentData?.platform || (/(iPhone|iPad|iPod)/.exec(ua)?.[1]) || (/Android [\d.]+/.exec(ua)?.[0]) || (/Mac OS X [\d_]+/.exec(ua)?.[0]?.replace(/_/g, '.')) || (/Windows NT [\d.]+/.exec(ua)?.[0]) || (/Linux/.test(ua) ? 'Linux' : '')
  let tz = ''
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch {}
  const out = {
    version: version || '', platform: mobile ? platform || 'app' : 'web', os, browser: ua,
    screen: win ? Math.round(win.innerWidth) + 'x' + Math.round(win.innerHeight) : '',
    lang: lang || '', unit: unit || '', page: page || '', tz, online: nav ? String(nav.onLine !== false) : '',
  }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v))
}

/* ---------------- the questions asked most ---------------- */

// Each answer is checked against the app as it is: change it with the feature it describes.
export const FAQ_TOPICS = [
  { id: 'start', icon: 'rocket', title: () => t('Getting started') },
  { id: 'training', icon: 'dumbbell', title: () => t('Training and gyms') },
  { id: 'plans', icon: 'key', title: () => t('Plans and payments') },
  { id: 'data', icon: 'cloud', title: () => t('Account and data') },
]
export const FAQ = [
  { id: 'devices', topic: 'start', home: true,
    q: () => t('How do I use the app on another phone or computer?'),
    a: () => t('Sign in there with the same Google account, passkey or password. Your workouts, plans and settings sync between your devices by themselves.') },
  { id: 'offline', topic: 'start',
    q: () => t('Does it work without internet?'),
    a: () => t('Yes. A workout is saved on your device as you go and syncs the next time you are online.') },
  { id: 'exercises', topic: 'training', home: true,
    q: () => t('Why are some exercises missing?'),
    a: () => t('The exercise list follows the equipment of the gym you train at. Add what is missing in Settings → Equipment, or switch to another gym.') },
  { id: 'gym', topic: 'training',
    q: () => t('How do I set up my gym?'),
    a: () => t('Go to Settings → Equipment and design your gym: tap each piece it has. Dumbbells, plates, bands and ankle weights open a list where you pick the sizes.') },
  { id: 'credits', topic: 'plans', home: true,
    q: () => t('What are AI credits?'),
    a: () => t('Each AI action, like a message to your coach or a new training plan, uses credits from your monthly allowance. The Membership page shows how many you have left and what each action costs.') },
  { id: 'cancel', topic: 'plans',
    q: () => t('How do I cancel or change my subscription?'),
    a: () => t('Open Membership and tap Manage subscription. If you subscribed in the iPhone app you change or cancel it with Apple, and on Stripe’s page if you subscribed on the web. You keep your plan until the end of the period you paid for.') },
  { id: 'backup', topic: 'data',
    q: () => t('Is my data backed up?'),
    a: () => t('When you are signed in, everything is kept on our server as well as on your device. You can also export a backup or a spreadsheet at any time in Settings → Data & backup.') },
  { id: 'delete', topic: 'data',
    q: () => t('How do I delete my account?'),
    a: () => t('Open Settings, tap your account at the top, then Delete my account. It removes your profile and everything in it from our server. Export a backup first if you want to keep your data.') },
  { id: 'reply', topic: 'data',
    q: () => t('How quickly will you answer?'),
    a: () => t('We read every message and answer as soon as we can. You get a notification when we reply, and the answer waits for you under My requests.') },
]

/** The questions that mention every word of `query`, in question or answer; all of them for none. */
export function searchFaq(query, list = FAQ) {
  const words = String(query || '').toLocaleLowerCase().split(/\s+/).filter(w => w.length > 1)
  if (!words.length) return list
  return list.filter(f => { const hay = (f.q() + ' ' + f.a()).toLocaleLowerCase(); return words.every(w => hay.includes(w)) })
}
