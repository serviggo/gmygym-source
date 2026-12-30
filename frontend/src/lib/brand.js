// The name and colours a build goes by. Built with VITE_BRAND=gmygym (docker-compose.override.yml)
// this is gmygym with its company details; built without it (the tests) it has the name but no company.
// gmygym is built on openGym (AGPL v3): UPSTREAM_NAME and UPSTREAM_URL are that credit and stay.
const BUILD_BRAND = (import.meta.env && import.meta.env.VITE_BRAND) || ''

export const UPSTREAM_NAME = 'openGym'
export const UPSTREAM_URL = 'https://github.com/DuarteSantos8/openGym'
export const BRANDED = !!BUILD_BRAND
export const APP_NAME = BUILD_BRAND || 'gmygym'
export const BRAND_ACCENT = '#2f4bff'   // cobalt: the brand and every control
export const BRAND_ACTIVE = '#ff6a52'   // coral: whatever is working
// Where "Source code" in Settings points (the AGPL asks for the source of what is running).
// gmygym's is put there by scripts/afitapp/public-source.sh: update it with every release.
export const SOURCE_URL = BRANDED ? 'https://github.com/serviggo/gmygym-source' : UPSTREAM_URL

// The app's number in App Store Connect (App Information, "Apple ID"), for "Rate gmygym on the App Store".
// Empty: the row stays away.
export const APP_STORE_ID = '6852455833'

// What the files the app saves are called (gmygym-backup-2026-11-14.json), and the address
// printouts and share cards are signed with.
export const FILE_PREFIX = APP_NAME.toLowerCase().replace(/[^a-z0-9]+/g, '-')
export const SITE = 'gmygym.com'
// Who the app is talking to before it knows a name (someone using it without an account, the
// example profile): gmygym is said "Jimmy Gym", so its nameless person is Jimmy. A plain openGym
// build keeps its own words ("Guest", "This phone", "You").
export const DEFAULT_USER = BRANDED ? 'Jimmy' : null

// Who makes gmygym: it is a serviggo product. The About page, the exercise sheet's "Suggest a
// fix" and the home page (home/index.html, which has its own copy) name the company and its
// support address. Only the name, the address and the email are public; the tax and registry
// numbers stay out of the app. A plain openGym build has none of this (null).
export const COMPANY = BRANDED ? {
  name: 'serviggo',                 // the brand, lowercase like the app's: "gmygym is a serviggo product"
  legal: 'serviggo Inc.',           // the company, on the address line
  address: '213 N Market Street, Wilmington, DE 19801, US',
  email: 'support@serviggo.com',
} : null
export const supportMail = (subject = '') => COMPANY &&
  `mailto:${COMPANY.email}${subject ? '?subject=' + encodeURIComponent(subject) : ''}`

// "openGym" as a word in running text, a language's own ending or compound included (Hungarian
// "openGymben", German "openGym-Server", Bengali "openGym-এ"). A path or an address
// (…/openGym/blob, opengym-device, the phone's Documents/openGym folder, which the Android plugin
// names itself) and an identifier (openGymSheet) are left alone, so links to the upstream project
// keep working and a sentence never names a folder that is not there.
// No lookbehind in here: Safari before 16.4 has none, the bundler turns a literal into
// RegExp('…') at load, and that one throw takes the whole app down on those iPhones
// (scripts/check-bundle-syntax.mjs). The character before the word is matched and put back.
const UPSTREAM_WORD = /(^|[^\w/.-])openGym(?![A-Z0-9_/])/g
export const renameIn = (s, name) => (typeof s === 'string' && s.includes(UPSTREAM_NAME) ? s.replace(UPSTREAM_WORD, (m, pre) => pre + name) : s)
export const brandText = BRANDED ? s => renameIn(s, APP_NAME) : s => s
