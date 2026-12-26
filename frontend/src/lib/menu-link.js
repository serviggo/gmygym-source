// Restaurant menu links handed to gmygym from elsewhere, for "Eating out?" (components/MenuPicks.jsx):
//   - the iPhone share sheet: the Share Menu extension opens opengym://menu?url=<link>
//   - Android and the installed web app: the manifest's share target opens <site>/share?url=…&text=…
//     (a link shared from a chat often arrives inside `text`)
// A link that arrives before the app is ready waits in useMenuLink until it is.
import { create } from 'zustand'
import { MOBILE } from './mobile.js'

/** The first web link in a piece of text, without the punctuation a sentence puts after it. */
export const firstLink = text => {
  const m = /https?:\/\/[^\s<>"']+/i.exec(String(text || ''))
  return m ? m[0].replace(/[),.;:!?'"\]]+$/, '') : null
}

/** The menu link an address carries, or null. */
export function menuLinkFrom(href) {
  try {
    const u = new URL(String(href || ''))
    if (u.protocol === 'opengym:' && (u.host === 'menu' || u.pathname.replace(/^\/+/, '') === 'menu')) return firstLink(u.searchParams.get('url'))
    if (/^https?:$/.test(u.protocol) && /\/share\/?$/.test(u.pathname)) return firstLink(u.searchParams.get('url')) || firstLink(u.searchParams.get('text')) || firstLink(u.searchParams.get('title'))
  } catch { /* not an address */ }
  return null
}

export const useMenuLink = create(set => ({ url: null, set: url => set({ url }), clear: () => set({ url: null }) }))

// A web app opened by a share: read before the router, and the address put back on Nutrition.
const BOOT = (() => {
  try {
    const link = menuLinkFrom(globalThis.location?.href)
    if (link) history.replaceState(history.state, '', location.pathname.replace(/share\/?$/, '') + '#/nutrition')
    return link
  } catch { return null }
})()

let started = false
/** Starts listening, once for the whole app. */
export function initMenuLinks() {
  if (started) return
  started = true
  if (BOOT) useMenuLink.getState().set(BOOT)
  if (!MOBILE) return
  import('@capacitor/app').then(({ App }) => {
    const got = href => { const link = menuLinkFrom(href); if (link) useMenuLink.getState().set(link) }
    App.addListener('appUrlOpen', e => got(e?.url))
    Promise.resolve(App.getLaunchUrl?.()).then(r => got(r?.url)).catch(() => {})
  }).catch(() => {})
}
