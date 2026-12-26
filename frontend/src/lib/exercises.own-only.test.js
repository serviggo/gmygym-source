// Only our own pictures (media-url.js OWN_ONLY, gmygym since 2026-12-04): a picture is the 3D movement's still or
// loop, and the catalogue's original still and clip are never named.
import { describe, expect, it } from 'vitest'
import { EXIDX, imgSrc, gifSrc } from './exercises.js'
import { ANIM3D_APPROVED } from './anim3d-data.js'

const withMove = EXIDX[Object.keys(ANIM3D_APPROVED)[0]]
const without = Object.values(EXIDX).find(e => !e.custom && e.gif && !ANIM3D_APPROVED[e.id])

describe('exercise pictures with only our own media', () => {
  it('draws an exercise with a 3D movement from the movement, never from the catalogue\'s files', () => {
    const still = imgSrc(withMove, 'male', true), loop = gifSrc(withMove, 'male', true)
    expect(still).toMatch(/own\/.*\.webp$/)
    expect(loop).toMatch(/own\/.*\.loop\.webp$/)
    for (const s of [still, loop]) { expect(s).not.toMatch(/\/still\/|\/clip\//); expect(s).not.toContain(withMove.gif) }
  })
  it('has no picture for an exercise without a movement, so the neutral tile shows', () => {
    expect(without).toBeTruthy()
    expect(imgSrc(without, 'male', true)).toBeNull()
    expect(gifSrc(without, 'male', true)).toBeNull()
  })
  it('keeps the originals where the build shows them', () => {
    expect(imgSrc(without, 'male', false)).toMatch(/still\//)
    expect(gifSrc(without, 'male', false)).toMatch(/clip\//)
  })
})
