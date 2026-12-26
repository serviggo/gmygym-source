import { describe, it, expect, vi, afterEach } from 'vitest'
import { anim3dFor, anim3dSet, thumb3dFor, has3d, playerBody, canPlay3d } from './anim3d.js'

// `mannequin: null` in the older cases: the muscle figure's own player and pictures (the mannequin has its cases below)
const player = { dir: 'player/abc12345/', module: 'anim-player.js', bin: '.bin.gz' }
const table = { '0294': '0294-deadbeef' }
const page = 'https://gmygym.com/app/'

describe('anim3dFor', () => {
  it('points at the player and the movement next to the other own media', () => {
    expect(anim3dFor({ id: '0294' }, { table, player, on: true, mannequin: null, base: 'exercise-media/own/', page })).toEqual({
      module: 'https://gmygym.com/app/exercise-media/own/player/abc12345/anim-player.js',
      assets: 'https://gmygym.com/app/exercise-media/own/player/abc12345/',
      anim: 'https://gmygym.com/app/exercise-media/own/anim/0294-deadbeef.json',
      bin: '.bin.gz',
      views: ['clothed', 'anatomy'],
    })
  })
  it('passes on the views the player has (the muscle figure alone has no clothed one)', () => {
    expect(anim3dFor({ id: '0294' }, { table, player: { ...player, views: ['anatomy'] }, on: true, mannequin: null, page }).views).toEqual(['anatomy'])
  })
  it('follows an absolute base (the phone apps read media from the server)', () => {
    expect(anim3dFor({ id: '0294' }, { table, player, on: true, mannequin: null, base: 'https://media.example/own/', page }).anim).toBe('https://media.example/own/anim/0294-deadbeef.json')
  })
  it('has nothing for an exercise without a checked movement, a custom exercise, or when 3D is off', () => {
    expect(anim3dFor({ id: '0001' }, { table, player, on: true, mannequin: null, page })).toBeNull()
    expect(anim3dFor({ id: '0294', custom: true }, { table, player, on: true, mannequin: null, page })).toBeNull()
    expect(anim3dFor({ id: '0294' }, { table, player, on: false, page })).toBeNull()
    expect(anim3dFor(null, { table, player, on: true, mannequin: null, page })).toBeNull()
  })
})

describe('has3d: what a build with only its own pictures offers', () => {
  it('is true for an exercise with a movement this page plays, and never for a person\'s own exercise', () => {
    expect(has3d({ id: '0294' }, { table, on: true })).toBe(true)
    expect(has3d({ id: '0001' }, { table, on: true })).toBe(false)
    expect(has3d({ id: '0294', custom: true }, { table, on: true })).toBe(false)
    expect(has3d({ id: '0294' }, { table, on: false })).toBe(false)
    expect(has3d(null, { table, on: true })).toBe(false)
  })
})

describe('the mannequin preview', () => {
  const mannequin = { dir: 'player/m-0a1b2c3d/', module: 'anim-player.js', bin: '.bin.gz', thumbs: 'thumb/m-a1/', ids: ['0294'], noThumb: [] }
  const more = { ...table, '0003': '0003-cafef00d' }
  it('plays a listed exercise on the mannequin player, with the same movement file', () => {
    expect(anim3dFor({ id: '0294' }, { table: more, player, on: true, base: 'exercise-media/own/', page, mannequin })).toEqual({
      module: 'https://gmygym.com/app/exercise-media/own/player/m-0a1b2c3d/anim-player.js',
      assets: 'https://gmygym.com/app/exercise-media/own/player/m-0a1b2c3d/',
      anim: 'https://gmygym.com/app/exercise-media/own/anim/0294-deadbeef.json',
      bin: '.bin.gz', views: ['mannequin'], mannequin: true,
    })
  })
  it('leaves every other exercise on the muscle figure, and all of them without it (the live site)', () => {
    expect(anim3dFor({ id: '0003' }, { table: more, player, on: true, page, mannequin }).mannequin).toBeUndefined()
    expect(anim3dFor({ id: '0294' }, { table: more, player, on: true, page, mannequin: null }).assets).toBe('https://gmygym.com/app/exercise-media/own/player/abc12345/')
  })
  it("takes every exercise with a movement when the list says 'all', and keeps the muscle figure's picture where it has none", () => {
    const all = { ...mannequin, ids: 'all', noThumb: ['0003-cafef00d'] }, withThumbs = { ...player, thumbs: 'thumb/k1/' }
    expect(anim3dFor({ id: '0003' }, { table: more, player, on: true, page, mannequin: all }).mannequin).toBe(true)
    expect(thumb3dFor({ id: '0294' }, { table: more, player: withThumbs, on: true, base: 'own/', missing: [], mannequin: all })).toBe('own/thumb/m-a1/0294-deadbeef.webp')
    expect(thumb3dFor({ id: '0003' }, { table: more, player: withThumbs, on: true, base: 'own/', missing: [], mannequin: all })).toBe('own/thumb/k1/0003-cafef00d.webp')
  })
  it('a phone build that carries the player plays it from inside the app and keeps the server\'s list pictures', () => {
    const bundled = { ...mannequin, ids: 'all', base: 'exercise-media/own/', pictures: false }, withThumbs = { ...player, thumbs: 'thumb/k1/' }
    const files = anim3dFor({ id: '0294' }, { table: more, player, on: true, base: 'https://gmygym.com/app-media/ios/own/', page: 'capacitor://localhost/', mannequin: bundled })
    expect(files.module).toBe('capacitor://localhost/exercise-media/own/player/m-0a1b2c3d/anim-player.js')
    expect(files.anim).toBe('https://gmygym.com/app-media/ios/own/anim/0294-deadbeef.json')
    expect(thumb3dFor({ id: '0294' }, { table: more, player: withThumbs, on: true, base: 'own/', missing: [], mannequin: bundled })).toBe('own/thumb/k1/0294-deadbeef.webp')
  })
  it('shows its own list pictures for the exercises that have them', () => {
    const withThumbs = { ...player, thumbs: 'thumb/k1/' }
    expect(thumb3dFor({ id: '0294' }, { table: more, player: withThumbs, on: true, base: 'own/', missing: [], mannequin })).toBe('own/thumb/m-a1/0294-deadbeef.webp')
    expect(thumb3dFor({ id: '0294' }, { loop: true, table: more, player: withThumbs, on: true, base: 'own/', missing: [], mannequin })).toBe('own/thumb/m-a1/0294-deadbeef.loop.webp')
    expect(thumb3dFor({ id: '0003' }, { table: more, player: withThumbs, on: true, base: 'own/', missing: [], mannequin })).toBe('own/thumb/k1/0003-cafef00d.webp')
    expect(thumb3dFor({ id: '0294' }, { table: more, player: withThumbs, on: true, base: 'own/', missing: [], mannequin: null })).toBe('own/thumb/k1/0294-deadbeef.webp')
  })
})

describe('thumb3dFor', () => {
  const withThumbs = { ...player, thumbs: 'thumb/k1/' }
  it('names the picture drawn from the movement, beside the other own media', () => {
    expect(thumb3dFor({ id: '0294' }, { table, player: withThumbs, on: true, mannequin: null, base: 'exercise-media/own/', missing: [] })).toBe('exercise-media/own/thumb/k1/0294-deadbeef.webp')
  })
  it('names the looping rep the lists play beside it', () => {
    expect(thumb3dFor({ id: '0294' }, { loop: true, table, player: withThumbs, on: true, mannequin: null, base: 'exercise-media/own/', missing: [] })).toBe('exercise-media/own/thumb/k1/0294-deadbeef.loop.webp')
  })
  it('has none without a movement, a picture, the pictures, or 3D', () => {
    expect(thumb3dFor({ id: '0001' }, { table, player: withThumbs, on: true, mannequin: null, missing: [] })).toBeNull()
    expect(thumb3dFor({ id: '0294' }, { table, player: withThumbs, on: true, mannequin: null, missing: ['0294-deadbeef'] })).toBeNull()
    expect(thumb3dFor({ id: '0294' }, { table, player, on: true, mannequin: null, missing: [] })).toBeNull()
    expect(thumb3dFor({ id: '0294' }, { table, player: withThumbs, on: false, missing: [] })).toBeNull()
    expect(thumb3dFor({ id: '0294', custom: true }, { table, player: withThumbs, on: true, mannequin: null, missing: [] })).toBeNull()
  })
})

describe('anim3dSet', () => {
  const doc = v => ({ documentElement: { dataset: v ? { anim3d: v } : {} } })
  it('follows the web server (dev shows every movement, the live site the approved ones)', () => {
    expect(anim3dSet({ env: {}, doc: doc('all') })).toBe('all')
    expect(anim3dSet({ env: {}, doc: doc('approved') })).toBe('approved')
  })
  it('lets a build say it, and otherwise shows all only on the vite dev server', () => {
    expect(anim3dSet({ env: { VITE_ANIM3D_SET: 'all' }, doc: doc('approved') })).toBe('all')
    expect(anim3dSet({ env: { DEV: true }, doc: doc() })).toBe('all')
    expect(anim3dSet({ env: {}, doc: doc() })).toBe('approved')
    // an unrendered template placeholder or anything else is not a choice
    expect(anim3dSet({ env: {}, doc: doc('${ANIM3D_SET}') })).toBe('approved')
    expect(anim3dSet({ env: {}, doc: null })).toBe('approved')
  })
})

describe('playerBody', () => {
  it('draws the figure chosen for the exercise pictures', () => {
    expect(playerBody('female')).toEqual({ sex: 'female' })
    expect(playerBody('male')).toEqual({ sex: 'male' })
    expect(playerBody(undefined)).toEqual({ sex: 'male' })
  })
})

describe('canPlay3d', () => {
  it('needs WebGL 2 and a gzip reader', () => {
    const win = (gl, ds) => ({ DecompressionStream: ds ? function () {} : undefined, document: { createElement: () => ({ getContext: () => gl }) } })
    expect(canPlay3d(win({}, true))).toBe(true)
    expect(canPlay3d(win(null, true))).toBe(false)
    expect(canPlay3d(win({}, false))).toBe(false)
    expect(canPlay3d(null)).toBe(false)
  })
})

describe('exercise pictures', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules() })
  it('are the original ones even for an exercise with a movement: 3D plays only when someone taps 3D', async () => {
    vi.stubEnv('VITE_ANIM3D', '1')
    vi.stubEnv('VITE_ANIM3D_SET', 'all')
    vi.resetModules()
    const { imgSrc, EXIDX } = await import('./exercises.js')
    const { ANIM3D, NO_THUMB } = await import('./anim3d-data.js')
    const m = await import('./anim3d.js')
    const id = Object.keys(ANIM3D).find(i => EXIDX[i]?.img && !NO_THUMB.includes(ANIM3D[i]))
    expect(imgSrc(EXIDX[id], 'male')).toBe('exercise-media/still/' + EXIDX[id].img)
    expect(m.thumb3dFor(EXIDX[id])).toBeNull()
    expect(m.anim3dFor(EXIDX[id])).not.toBeNull()   // the movement is there for the 3D button
  })
})
