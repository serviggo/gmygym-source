#!/usr/bin/env node
// Copies the exercise stills and animations next to a built app, as exercise-media/still and /clip:
//
//   node scripts/catalogue/stage-media.mjs frontend/dist                 web demo, 180 px from catalogue/media
//   APP_MEDIA_DIR=/private/app node scripts/catalogue/stage-media.mjs frontend/dist
//                                                                        Android package: larger animations
//   VITE_CLIP_EXT=webp APP_MEDIA_DIR=/private/app-webp ...              ... as animated WebP (the release)
//
// The media are licensed from Gym visual for openGym only (catalogue/media/NOTICE.md). 180 px is
// what may sit in the repository, a website or a self-hosted server; anything larger may only
// ever end up inside a compiled app package, so APP_MEDIA_DIR is set by the release build alone
// and points at the maintainer's private copy, never at anything in this repository.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const out = path.resolve(process.argv[2] || 'frontend/dist')
// A build that reads the media off the server (VITE_MEDIA_URL: the iPhone app, frontend
// lib/media-url.js) carries none. Take out whatever an earlier build left, so cap sync copies nothing.
if (process.env.VITE_MEDIA_URL) {
  fs.rmSync(path.join(out, 'exercise-media'), { recursive: true, force: true })
  console.log(`media: none in the app, read from ${process.env.VITE_MEDIA_URL}`)
  // ...but for the mannequin player when the build asks for it (VITE_MANNEQUIN=bundle, frontend lib/anim3d.js): a few
  // megabytes, so the owner can see the new body on his phone before the live server has it.
  if (process.env.VITE_MANNEQUIN === 'bundle') {
    const players = path.join(ROOT, 'catalogue/media-afitapp/player')
    for (const d of fs.readdirSync(players).filter(x => x.startsWith('m-'))) {
      fs.cpSync(path.join(players, d), path.join(out, 'exercise-media/own/player', d), { recursive: true })
      console.log(`media: the mannequin player ${d} is in the app`)
    }
  }
  process.exit(0)
}
const media = path.join(ROOT, 'catalogue/media')
const appDir = process.env.APP_MEDIA_DIR
const clipExt = process.env.VITE_CLIP_EXT === 'webp' ? '.webp' : '.mp4'
if (clipExt === '.webp' && !appDir) {
  console.error('VITE_CLIP_EXT=webp needs APP_MEDIA_DIR: the repository only has the MP4 animations')
  process.exit(1)
}

const copyDir = (from, to, ext) => {
  fs.mkdirSync(to, { recursive: true })
  let n = 0
  for (const f of fs.readdirSync(from)) {
    if (!f.endsWith(ext)) continue
    fs.copyFileSync(path.join(from, f), path.join(to, f))
    n++
  }
  return n
}
const dest = path.join(out, 'exercise-media')
const stills = copyDir(path.join(media, 'still'), path.join(dest, 'still'), '.webp')
const clips = copyDir(appDir || path.join(media, 'clip'), path.join(dest, 'clip'), clipExt)
fs.copyFileSync(path.join(media, 'NOTICE.md'), path.join(dest, 'NOTICE.md'))
// afitapp's own media (VITE_OWN_MEDIA=1: the 3D player, movements, their pictures, gear), at the
// exercise-media/own/ the web image serves it from (web/Dockerfile), so a phone build finds it beside the app.
const own = process.env.VITE_OWN_MEDIA === '1' ? path.join(ROOT, 'catalogue/media-afitapp') : null
if (own) fs.cpSync(own, path.join(dest, 'own'), { recursive: true })
console.log(`media: ${stills} stills, ${clips} animations${appDir ? ' (app size)' : ''}${own ? ', own media' : ''} -> ${path.relative(ROOT, out) || out}`)
