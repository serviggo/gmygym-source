// home/world3d.js: tiny, and on every page. home.js sets window.HOME_3D only when the 3D world is
// asked for (html data-world="3d", or /welcome/?world=3d) and this browser has WebGL 2; only
// then is the engine (three.js and the islands, one larger chunk) downloaded.
const cfg = window.HOME_3D
if (cfg) {
  import('./engine.js')
    .then(m => m.mount(cfg))
    .catch(err => { console.error(err); if (cfg.fail) cfg.fail(err) })
}
