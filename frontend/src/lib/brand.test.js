import { describe, it, expect, vi, afterEach } from 'vitest'
import { renameIn, brandText, BRANDED, APP_NAME, FILE_PREFIX, COMPANY, supportMail } from './brand.js'

describe('renameIn', () => {
  it('renames the app in running text', () => {
    expect(renameIn('Rate openGym on Google Play', 'afitapp')).toBe('Rate afitapp on Google Play')
    expect(renameIn('openGym’s battery use, and openGym.', 'afitapp')).toBe('afitapp’s battery use, and afitapp.')
  })
  it('renames it with a language’s own ending on', () => {
    expect(renameIn('Elkészült az éved az openGymben: 2026', 'afitapp')).toBe('Elkészült az éved az afitappben: 2026')
    expect(renameIn('openGym-এ আপনার 2026 তৈরি', 'afitapp')).toBe('afitapp-এ আপনার 2026 তৈরি')
    expect(renameIn('openGym’de 2026 yılın hazır', 'afitapp')).toBe('afitapp’de 2026 yılın hazır')
    expect(renameIn('Mit meinem openGym-Server verbinden', 'afitapp')).toBe('Mit meinem afitapp-Server verbinden')
  })
  it('leaves addresses and identifiers alone', () => {
    const url = 'https://github.com/DuarteSantos8/openGym/blob/main/NOTICE.md'
    expect(renameIn(url, 'afitapp')).toBe(url)
    expect(renameIn('https://github.com/DuarteSantos8/openGym', 'afitapp')).toBe('https://github.com/DuarteSantos8/openGym')
    expect(renameIn('opengym-device', 'afitapp')).toBe('opengym-device')
    expect(renameIn('openGymSheet', 'afitapp')).toBe('openGymSheet')
  })
  it('leaves a folder a sentence names as it is on the phone', () => {
    const folder = 'Saves a dated copy to Documents/openGym after a workout'
    expect(renameIn(folder, 'afitapp')).toBe(folder)
    expect(renameIn('openGym can no longer write there, so copies go to Documents/openGym again.', 'afitapp'))
      .toBe('afitapp can no longer write there, so copies go to Documents/openGym again.')
  })
  it('renames every one of several in a row, and one at the very start', () => {
    expect(renameIn('openGym, openGym and (openGym)', 'afitapp')).toBe('afitapp, afitapp and (afitapp)')
    expect(renameIn('openGym openGym', 'afitapp')).toBe('afitapp afitapp')
  })
  it('uses nothing Safari 15 cannot parse', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('./brand.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '')
    expect(src).not.toMatch(/\(\?<[=!]/)
  })
  it('passes anything that is not a string through', () => {
    expect(renameIn(undefined, 'afitapp')).toBe(undefined)
    expect(renameIn(3, 'afitapp')).toBe(3)
  })
})

describe('an unbranded build', () => {
  it('is still called gmygym and changes no text', () => {
    expect(BRANDED).toBe(false)
    expect(APP_NAME).toBe('gmygym')
    expect(FILE_PREFIX).toBe('gmygym')
    expect(brandText('Rate openGym on Google Play')).toBe('Rate openGym on Google Play')
  })
  it('names no company and has no support address', () => {
    expect(COMPANY).toBe(null)
    expect(supportMail('anything')).toBe(null)
  })
})

describe('the afitapp build', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules() })
  const branded = async () => { vi.stubEnv('VITE_BRAND', 'afitapp'); vi.resetModules(); return import('./brand.js') }

  it('is a serviggo product, with its address and support email and no registry numbers', async () => {
    const { COMPANY } = await branded()
    expect(COMPANY).toEqual({
      name: 'serviggo',
      legal: 'serviggo Inc.',
      address: '213 N Market Street, Wilmington, DE 19801, US',
      email: 'support@serviggo.com',
    })
  })
  it('writes a support email with the subject filled in', async () => {
    const { supportMail } = await branded()
    expect(supportMail()).toBe('mailto:support@serviggo.com')
    expect(supportMail('afitapp: exercise 12, Squat & press')).toBe('mailto:support@serviggo.com?subject=afitapp%3A%20exercise%2012%2C%20Squat%20%26%20press')
  })
})
