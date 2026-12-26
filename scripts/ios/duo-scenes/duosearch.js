// The exercise search on an iPhone Duo open like a book, typed letter by letter, with where each card of the page grid
// ended up drawn over the app (scripts/ios/mac-duo.sh run duosearch; owner, 2026-12-05: results vanished or stood as
// a narrow bar while searching on the open Duo).
(() => {
  const box = document.createElement('pre')
  box.style.cssText = 'position:fixed;z-index:99999;left:8px;bottom:8px;margin:0;padding:6px 8px;font:600 10px/1.25 ui-monospace,Menlo,monospace;' +
    'color:#fff;background:rgba(200,30,60,.9);border-radius:8px;white-space:pre;pointer-events:none;max-width:60vw;max-height:60vh;overflow:hidden'
  const steps = (new URLSearchParams(location.search).get('type') || 'N,Ne,Neg,Nega,Negative,Nega').split(',')
  const log = []
  const dump = (label) => {
    const list = document.querySelector('.list')
    const rows = [...document.querySelectorAll('.list .item, .list h4, [data-duo-leaf]')].slice(0, 14).map(k => {
      const r = k.getBoundingClientRect()
      return `${(k.className || k.tagName).toString().slice(0, 14).padEnd(14)} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} c${k.style.gridColumn || '-'} r${k.style.gridRow || '-'} ${k.dataset.duoLeaf !== undefined ? 'L' : ''}`
    })
    log.push(`${label}: children ${list ? list.children.length : '-'} wide ${list && list.dataset.duoWide !== undefined} flat ${list && list.dataset.duoFlat !== undefined} display ${list ? getComputedStyle(list).display : '-'} cols ${list ? getComputedStyle(list).gridTemplateColumns : '-'}`, ...rows)
    box.textContent = log.slice(-40).join('\n')
  }
  const type = (v) => {
    const input = document.querySelector('.search input'); if (!input) return false
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    set.call(input, v); input.dispatchEvent(new Event('input', { bubbles: true })); return true
  }
  location.hash = '#/library'
  document.body.append(box)
  let i = 0
  const next = () => {
    if (i >= steps.length) { setTimeout(() => { log.length = 0; dump('final ' + steps[steps.length - 1]) }, 2500); return }
    if (!type(steps[i])) { setTimeout(next, 500); return }
    const label = steps[i++]
    setTimeout(() => { dump(label); next() }, 1600)
  }
  setTimeout(next, 3000)
})()
