// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { _setDuoForTests, isBook, isRows, poseOf } from './duo.js'

// What DuoPlugin.swift reports, as measured in the iPhone Duo simulator (2026-11-30): the outer display 466 x 678,
// the inner one 951 x 669 held like a book and 669 x 951 upright.
const outer = { duo: true, status: 'closed', width: 466, height: 678, folds: [] }
const open = { duo: true, status: 'open', width: 951, height: 669, folds: [{ x: 466, y: 0, w: 20, h: 669, active: false }] }
const book = { ...open, status: 'partial', folds: [{ x: 466, y: 0, w: 20, h: 669, active: true }] }
const stand = { duo: true, status: 'partial', width: 669, height: 951, folds: [{ x: 0, y: 466, w: 669, h: 20, active: true }] }
const tall = { ...stand, status: 'open' }

describe('the iPhone Duo pose', () => {
  afterEach(() => _setDuoForTests(null))

  it('is nothing on a phone without a hinge', () => {
    expect(poseOf({ duo: false, width: 402, height: 874 }).pose).toBe('none')
    expect(poseOf(null).duo).toBe(false)
  })

  it('names the five ways the phone is held', () => {
    expect(poseOf(outer).pose).toBe('closed')
    expect(poseOf(open).pose).toBe('open')
    expect(poseOf(book).pose).toBe('book')
    expect(poseOf(stand).pose).toBe('stand')
    expect(poseOf(tall).pose).toBe('tall')
  })

  it('pages side by side when the fold runs down, rows when it runs across', () => {
    expect([open, book].map(r => isBook(poseOf(r)))).toEqual([true, true])
    expect([stand, tall].map(r => isRows(poseOf(r)))).toEqual([true, true])
    expect(isBook(poseOf(outer)) || isRows(poseOf(outer))).toBe(false)
  })

  it('finds the middle when the system gives no fold region', () => {
    const s = poseOf({ ...open, folds: [] })
    expect(s.pose).toBe('open')
    expect(s.fold).toEqual({ x: 476, y: 0, w: 0, h: 669 })
    expect(poseOf({ ...stand, folds: [] }).fold).toEqual({ x: 0, y: 476, w: 669, h: 0 })
  })

  it('marks the page with the pose and the fold, and clears it again', () => {
    _setDuoForTests(book)
    const root = document.documentElement
    expect(root.classList.contains('duo')).toBe(true)
    expect(root.dataset.duo).toBe('book')
    expect(root.style.getPropertyValue('--fold-x')).toBe('466px')
    _setDuoForTests(null)
    expect(root.classList.contains('duo')).toBe(false)
    expect(root.dataset.duo).toBeUndefined()
  })
})
