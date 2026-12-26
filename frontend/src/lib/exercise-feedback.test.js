import { describe, it, expect } from 'vitest'
import { feedbackOf, withFeedback, withThumb, wantsOriginal, ratedDown, COMMENT_MAX } from './exercise-feedback.js'

describe('exercise feedback', () => {
  it('reads nothing where nothing was said', () => {
    expect(feedbackOf({}, '0001')).toBe(null)
    expect(feedbackOf({ exFeedback: { '0001': { v: 0, c: '', _ts: 1 } } }, '0001')).toBe(null)
    expect(feedbackOf({ exFeedback: { '0001': 'junk' } }, '0001')).toBe(null)
  })

  it('a thumb is set, switched, and taken back by tapping it again', () => {
    let S = {}
    S = { exFeedback: withThumb(S, '0001', 1, {}, 5) }
    expect(feedbackOf(S, '0001')).toEqual({ v: 1, c: '', orig: false, on: 'clip' })
    expect(S.exFeedback['0001']._ts).toBe(5)
    S = { exFeedback: withThumb(S, '0001', -1, {}, 6) }
    expect(feedbackOf(S, '0001').v).toBe(-1)
    S = { exFeedback: withThumb(S, '0001', -1, {}, 7) }
    expect(feedbackOf(S, '0001')).toBe(null)
    // The key stays, stamped, so a sync cannot bring the old rating back.
    expect(S.exFeedback['0001']).toEqual({ v: 0, c: '', on: 'clip', _ts: 7 })
  })

  it('a thumbs down on the 3D movement falls back to the original clip, until switched back', () => {
    let S = { exFeedback: withThumb({}, '0001', -1, { on3d: true }, 1) }
    expect(wantsOriginal(S, '0001')).toBe(true)
    expect(feedbackOf(S, '0001').on).toBe('3d')
    S = { exFeedback: withFeedback(S, '0001', { orig: false }, 2) }
    expect(wantsOriginal(S, '0001')).toBe(false)
    expect(feedbackOf(S, '0001').v).toBe(-1)
    // A thumbs down on the clip itself changes nothing about what shows.
    expect(wantsOriginal({ exFeedback: withThumb({}, '0002', -1, {}, 1) }, '0002')).toBe(false)
  })

  it('keeps the comment beside the thumb, cut to its length', () => {
    let S = { exFeedback: withThumb({}, '0001', 1, {}, 1) }
    S = { exFeedback: withFeedback(S, '0001', { c: 'Great for my back' }, 2) }
    expect(feedbackOf(S, '0001')).toEqual({ v: 1, c: 'Great for my back', orig: false, on: 'clip' })
    S = { exFeedback: withFeedback(S, '0001', { c: 'x'.repeat(COMMENT_MAX + 50) }, 3) }
    expect(feedbackOf(S, '0001').c).toHaveLength(COMMENT_MAX)
    // Other exercises are left alone.
    S = { exFeedback: { ...S.exFeedback, ...withFeedback(S, '0002', { c: 'too hard' }, 4) } }
    expect(feedbackOf(S, '0001').v).toBe(1)
    expect(feedbackOf(S, '0002')).toEqual({ v: 0, c: 'too hard', orig: false })
  })

  it('lists the exercises rated down', () => {
    const S = { exFeedback: { a: { v: -1, _ts: 1 }, b: { v: 1, _ts: 1 }, c: { v: 0, c: 'meh', _ts: 1 } } }
    expect([...ratedDown(S)]).toEqual(['a'])
  })
})
