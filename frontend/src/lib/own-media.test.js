import { describe, it, expect } from 'vitest'
import { ownMediaName, imgSrc, gifSrc } from './exercises.js'
import { OWN_MEDIA } from './own-media-data.js'

const TABLE = { '0025': { m: '0025-aaaa1111', f: '0025_f-bbbb2222' }, '0043': { m: '0043-cccc3333' } }
const name = (ex, figure) => ownMediaName(ex, figure, true, TABLE)

describe('afitapp own media', () => {
  it('picks the figure asked for, and the male render where there is no female one', () => {
    expect(name({ id: '0025' }, 'male')).toBe('0025-aaaa1111')
    expect(name({ id: '0025' }, 'female')).toBe('0025_f-bbbb2222')
    expect(name({ id: '0025' })).toBe('0025-aaaa1111')
    expect(name({ id: '0043' }, 'female')).toBe('0043-cccc3333')
  })
  it('has nothing for an exercise without a render, a custom exercise, or a name that is not an id', () => {
    expect(name({ id: '9999' }, 'male')).toBe(null)
    expect(name({ id: '0025', custom: true }, 'male')).toBe(null)
    expect(name({ id: 'constructor' }, 'male')).toBe(null)
    expect(name(null, 'male')).toBe(null)
  })
  it('is off unless the build turns it on, so a plain build shows the catalogue media', () => {
    expect(ownMediaName({ id: '0025' }, 'male', false, TABLE)).toBe(null)
    const ex = { id: '0025', img: '0025.webp', gif: '0025.mp4' }
    expect(imgSrc(ex, 'male')).toBe('exercise-media/still/0025.webp')
    expect(gifSrc(ex, 'male')).toBe('exercise-media/clip/0025.mp4')
  })
  it('never shows an old render, even for an exercise in the table: the original clip is the fallback', () => {
    const id = Object.keys(OWN_MEDIA)[0], ex = { id, img: `${id}.webp`, gif: `${id}.mp4` }
    expect(gifSrc(ex, 'male')).toBe(`exercise-media/clip/${id}.mp4`)
    expect(imgSrc(ex, 'female')).not.toMatch(/exercise-media\/own\/still\//)
  })
  it('the generated table names a male file for every exercise in it', () => {
    for (const [id, own] of Object.entries(OWN_MEDIA)) {
      expect(id).toMatch(/^[0-9]{4}$/)
      expect(own.m).toMatch(new RegExp('^' + id + '-[0-9a-f]{8}$'))
      if (own.f) expect(own.f).toMatch(new RegExp('^' + id + '_f-[0-9a-f]{8}$'))
    }
  })
})
