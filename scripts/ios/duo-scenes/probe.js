// What the page sees on an iPhone Duo (scripts/ios/mac-duo.sh run probe): the viewport, the safe areas, and whether
// WebKit's foldable APIs (Device Posture, Viewport Segments: Safari 27.1 has them behind feature flags) reach the app's
// web view. Drawn as a small box over the app, kept current on every resize, so a screenshot of either display shows it.
(() => {
  const box = document.createElement('pre')
  box.id = 'duo-probe'
  box.style.cssText = 'position:fixed;z-index:99999;left:50%;top:40%;transform:translate(-50%,-50%);margin:0;padding:10px 12px;' +
    'font:600 13px/1.35 ui-monospace,Menlo,monospace;color:#fff;background:rgba(200,30,60,.92);border-radius:12px;' +
    'white-space:pre;pointer-events:none;max-width:90vw'
  const probe = document.createElement('div')
  probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
  const seg = document.createElement('div')
  seg.style.cssText = 'position:fixed;visibility:hidden;left:env(viewport-segment-left 0 0, -1px);width:env(viewport-segment-width 0 0, -1px);top:env(viewport-segment-top 0 0, -1px);height:env(viewport-segment-height 0 0, -1px)'
  document.body.append(probe, seg, box)
  const mq = q => { try { return matchMedia(q).matches } catch (e) { return 'error' } }
  const draw = () => {
    const p = getComputedStyle(probe), s = getComputedStyle(seg)
    const segs = window.viewport && window.viewport.segments
    box.textContent = [
      `inner ${innerWidth} x ${innerHeight}   screen ${screen.width} x ${screen.height}   dpr ${devicePixelRatio}`,
      `visualViewport ${visualViewport ? Math.round(visualViewport.width) + ' x ' + Math.round(visualViewport.height) : '-'}`,
      `safe top ${p.paddingTop} right ${p.paddingRight} bottom ${p.paddingBottom} left ${p.paddingLeft}`,
      `native sat ${getComputedStyle(document.documentElement).getPropertyValue('--native-sat') || '-'}`,
      `orientation ${screen.orientation ? screen.orientation.type : '-'}   landscape ${mq('(orientation: landscape)')}`,
      `navigator.devicePosture ${navigator.devicePosture ? navigator.devicePosture.type : 'none'}`,
      `device-posture folded ${mq('(device-posture: folded)')} continuous ${mq('(device-posture: continuous)')}`,
      `window.viewport ${window.viewport ? 'yes' : 'none'}   segments ${segs ? segs.length + ' ' + JSON.stringify([...segs].map(r => [r.x, r.y, r.width, r.height].map(Math.round))) : '-'}`,
      `h-segments 2 ${mq('(horizontal-viewport-segments: 2)')}   v-segments 2 ${mq('(vertical-viewport-segments: 2)')}`,
      `env(viewport-segment 0 0) left ${s.left} width ${s.width} top ${s.top} height ${s.height}`,
      `app pose ${document.documentElement.dataset.duo || 'none'}   fold-x ${getComputedStyle(document.documentElement).getPropertyValue('--fold-x') || '-'} fold-y ${getComputedStyle(document.documentElement).getPropertyValue('--fold-y') || '-'} w ${getComputedStyle(document.documentElement).getPropertyValue('--fold-w') || '-'} h ${getComputedStyle(document.documentElement).getPropertyValue('--fold-h') || '-'}`,
      `size class hint: ${innerWidth >= 760 ? 'wide (two panes)' : 'phone'}   ${new Date().toLocaleTimeString()}`,
    ].join('\n')
  }
  draw()
  addEventListener('resize', draw)
  if (navigator.devicePosture) navigator.devicePosture.addEventListener('change', draw)
  setInterval(draw, 1000)
})()
