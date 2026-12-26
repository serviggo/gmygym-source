import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mediaRoot, mediaCors, MEDIA_ROOT, MEDIA_CORS } from './media-url.js'

/* The iPhone app reads the exercise media off the server instead of carrying them: where it asks,
   how (CORS), and the server's side of it, read off web/nginx.conf.template and web/15-own-media.sh. */

const WEB = join(dirname(fileURLToPath(import.meta.url)), '../../../web')
const NGINX = readFileSync(join(WEB, 'nginx.conf.template'), 'utf8')
const OWN = readFileSync(join(WEB, '15-own-media.sh'), 'utf8')
const PKG = JSON.parse(readFileSync(join(WEB, '../frontend/package.json'), 'utf8'))

describe('where the media are', () => {
  it('beside the app unless a build says otherwise, and then asked for with CORS', () => {
    expect(mediaRoot({})).toBe('exercise-media/')
    expect(mediaCors({})).toBe(undefined)
    expect(mediaRoot({ VITE_MEDIA_URL: ' ' })).toBe('exercise-media/')
    expect(mediaRoot({ VITE_MEDIA_URL: 'https://gmygym.com/app-media/ios' })).toBe('https://gmygym.com/app-media/ios/')
    expect(mediaCors({ VITE_MEDIA_URL: 'https://gmygym.com/app-media/ios/' })).toBe('anonymous')
  })

  it('the tests run as the website: beside the app, no crossorigin', () => {
    expect(MEDIA_ROOT).toBe('exercise-media/')
    expect(MEDIA_CORS).toBe(undefined)
  })

  it('the gmygym iPhone builds read them from their own server', () => {
    expect(PKG.scripts['build:mobile:gmygym']).toContain('VITE_SERVER_URL=https://gmygym.com VITE_MEDIA_URL=https://gmygym.com/app-media/ios/')
    expect(PKG.scripts['build:mobile:gmygym-dev']).toContain('VITE_SERVER_URL=https://dev.gmygym.com VITE_MEDIA_URL=https://dev.gmygym.com/app-media/ios/')
  })
})

describe('the server\'s side', () => {
  it('/app-media/ios/ is /exercise-media/, and only it names the app\'s origin', () => {
    expect(NGINX).toMatch(/location \^~ \$\{BASE_PATH\}\/app-media\/ios\/ \{\s*rewrite \^\\Q\$\{BASE_PATH\}\\E\/app-media\/ios\/\(\.\*\)\$ \$\{BASE_PATH\}\/exercise-media\/\$1 last;\s*\}/)
    const map = /map \$request_uri \$app_media_origin \{([\s\S]*?)\n\}/.exec(NGINX)?.[1] || ''
    expect(map).toMatch(/default "";/)
    expect(map).toMatch(/"~\^\\Q\$\{BASE_PATH\}\\E\/app-media\/ios\/" "capacitor:\/\/localhost";/)
    // never a wildcard, never the caller's own Origin: either would let any site read the media
    expect(NGINX).not.toMatch(/Access-Control-Allow-Origin\s+("\*"|\*|\$http_origin)/)
  })

  it('every block that serves the media sends the header and keeps Cross-Origin-Resource-Policy', () => {
    // An add_header in a location replaces the inherited ones, so each block needs its own.
    const corp = NGINX.split('\n').filter(l => /add_header Cross-Origin-Resource-Policy/.test(l)).length
    const acao = NGINX.split('\n').filter(l => /add_header Access-Control-Allow-Origin \$app_media_origin always;/.test(l)).length
    expect(corp).toBeGreaterThan(0)
    expect(acao).toBe(corp)
    const ownCorp = OWN.split('\n').filter(l => /add_header Cross-Origin-Resource-Policy/.test(l)).length
    const ownAcao = OWN.split('\n').filter(l => /add_header Access-Control-Allow-Origin \\\$app_media_origin always;/.test(l)).length
    expect(ownCorp).toBe(2)
    expect(ownAcao).toBe(ownCorp)
  })

  it('the bucket behind own/ adds no CORS of its own: MinIO would allow any site, with credentials', () => {
    expect(OWN).toMatch(/proxy_set_header Origin "";/)
    for (const h of ['Access-Control-Allow-Origin', 'Access-Control-Allow-Credentials', 'Access-Control-Expose-Headers', 'Vary'])
      expect(OWN).toContain(`proxy_hide_header ${h};`)
  })
})
