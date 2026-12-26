// @vitest-environment happy-dom
// A body-weight exercise's sheet (a sit-up) asks nothing about a load: the weight unit, the plate
// line and the 1RM wait behind "Add weight", and show by themselves once added weight is logged.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useStore, DEF } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { exerciseDetailSheet } from './sheets.jsx'
import { bindUI } from './components/ui.jsx'
import { EXIDX } from './lib/exercises.js'

const SITUP = '0001', BENCH = '0025'
const mounted = []
function mountTopSheet() {
  const sheet = useUI.getState().sheets.at(-1)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  return host
}
const heads = host => [...host.querySelectorAll('h4.sec')].map(h => h.textContent)

describe('the load setup on a body-weight exercise', () => {
  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    bindUI(useUI)
    useUI.setState({ sheets: [], toasts: [] })
    useStore.setState({ S: { ...JSON.parse(JSON.stringify(DEF)), unit: 'kg', workouts: [] }, user: null })
    document.body.innerHTML = ''
  })
  afterEach(() => { act(() => { mounted.splice(0).forEach(root => root.unmount()) }) })

  it('the exercises are what the test assumes', () => {
    expect(EXIDX[SITUP].eq).toBe('body weight')
    expect(EXIDX[BENCH].eq).toBe('barbell')
  })

  it('a sit-up hides it behind "Add weight", which opens it', () => {
    act(() => exerciseDetailSheet(EXIDX[SITUP]))
    const host = mountTopSheet()
    expect(heads(host)).not.toContain('Weight unit')
    expect(heads(host)).not.toContain('Plate loading')
    expect(heads(host)).not.toContain('Estimated 1RM')
    const add = [...host.querySelectorAll('button')].find(b => b.textContent === 'Add weight (vest, belt, plate)')
    act(() => add.click())
    expect(heads(host)).toContain('Weight unit')
    expect(heads(host)).toContain('Estimated 1RM')
  })

  it('shows by itself once a set with added weight is logged, and always on a barbell lift', () => {
    useStore.setState({ S: { ...useStore.getState().S, workouts: [{ id: 'w1', d: '2026-11-01', entries: [{ id: SITUP, target: { mode: 'reps' }, sets: [{ w: 5, r: 12, done: true }] }] }] } })
    act(() => exerciseDetailSheet(EXIDX[SITUP]))
    expect(heads(mountTopSheet())).toContain('Weight unit')
    act(() => exerciseDetailSheet(EXIDX[BENCH]))
    const bench = mountTopSheet()
    expect(heads(bench)).toContain('Plate loading')
    expect(bench.textContent).not.toContain('Add weight (vest, belt, plate)')
  })
})
