# home-3d: the home page's real-time 3D world

The home page (`home/`) flies through seven places as you scroll. It can do that over the film
(seven AI-rendered clips, `home/media/`, made by `scripts/afitapp/home_media.py`) or over this: the
same seven places built in three.js and rendered live, with the camera flying between them. The 3D
world opens on an eighth place of its own, before the gym: the app on an iPhone and an Apple Watch
side by side, with widgets floating around them.

- `src/devices.js`: the first island, the iPhone, the Apple Watch and the widgets. The devices are
  made in code; their screens cycle through real pictures of the apps, listed in `home/devices.js`
  and written into `home/media/dev-*.webp` by `scripts/afitapp/home_devices.py` from the press
  screenshots (`brand/press/shots/`, taken by `scripts/ios/mac-press-shots.sh`). Run that script
  again after a new capture; the pictures show gmygym's own 3D figure only, no licensed media.
- `src/islands.js`: the seven islands of the gym, one builder each, in the order of the page's sections.
- `src/props.js`: props several islands share (plants, trees, dumbbells, plates, benches, bases).
- `src/kit.js`: palette, materials, the canvas-drawn textures, small geometry helpers.
- `src/engine.js`: renderer, lights, sky, scroll to camera, the flights, quality steps.
- `src/post.js`: ambient occlusion, bloom, tilt-shift and speed blur, grade.
- `src/loader.js`: becomes `home/world3d.js`; loads the engine only when the 3D world is on.

Build after any change (writes `home/world3d.js` and `home/w3d-<hash>.js`, both committed):

```bash
cd home-3d && npm install && npm run build      # or: npm run watch
```

## Which world a visitor gets

`HOME_WORLD` on the web container (`film` by default in `web/Dockerfile`, `3d` for dev in
`docker-compose.dev.yml`); nginx writes it onto the page's `<html data-world>`. Anyone can ask for
either with `/welcome/?world=3d` or `/welcome/?world=film`. A browser without WebGL 2, or an engine
that fails to load, gets the film.

## Notes

- Text stays in `home/scroll-world.js` (copy, nav, route rail); it also lays out the scroll and
  tells the engine where each section starts (`segments()`).
- Everything is made in code: no models to download, one script of about 830 KB (about 220 KB
  compressed). The only pictures are the device screens, about 300 KB together.
- Phones and small screens get no ambient occlusion, a smaller shadow map and fewer pixels; a
  machine that cannot keep up steps down on its own (the engine measures its frame time).
- `/welcome/?world=3d&w3dfixed` turns off scroll smoothing, the opening shot and the quality steps,
  for screenshots.
