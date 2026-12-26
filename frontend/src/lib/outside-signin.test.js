import { describe, expect, it, vi } from 'vitest'
import {
  readReturn, readAnyReturn, withoutReturn, startUrl, returnMessage, nativeToken, signInNatively, linkNatively
} from './outside-signin.js'

/* Sign in with Microsoft and Apple, the part that is not a screen: what the server's way back says,
   where the website's sign-in starts, and the app's native sign-in up to the pairing code. The
   plugins and the server are stand-ins. */

const plugins = (over = {}) => async () => ({
  microsoft: { signIn: vi.fn(async () => ({ idToken: 'ms.id.token' })) },
  apple: { signIn: vi.fn(async () => ({ identityToken: 'apple.id.token', nonce: 'raw-nonce', givenName: 'Ada', familyName: null })) },
  ...over
})
const answer = (status, body) => vi.fn(async () => ({ ok: status < 300, status, json: async () => body }))

describe('the way back from the server', () => {
  it('reads ?microsoft= only as a short word', () => {
    expect(readReturn('?microsoft=exists')).toBe('exists')
    expect(readReturn('?app&microsoft=link')).toBe('link')
    expect(readReturn('?microsoft=<script>')).toBe(null)
    expect(readReturn('?microsoft=')).toBe(null)
    expect(readReturn('')).toBe(null)
  })

  it('takes it out of the address and leaves the rest', () => {
    expect(withoutReturn('?microsoft=exists')).toBe('')
    expect(withoutReturn('?app&microsoft=link')).toBe('?app')
    expect(withoutReturn('?lang=de&microsoft=failed')).toBe('?lang=de')
    expect(withoutReturn('?app&apple=link')).toBe('?app')
    expect(readAnyReturn('?apple=exists')).toEqual({ provider: 'apple', reason: 'exists' })
    expect(readAnyReturn('?microsoft=link')).toEqual({ provider: 'microsoft', reason: 'link' })
    expect(readAnyReturn('?apple=<b>')).toBe(null)
  })

  it('has a sentence for every reason, and a fallback for anything else', () => {
    for (const r of ['cancelled', 'expired', 'exists', 'noemail', 'invite', 'linked', 'taken', 'failed', 'whatever']) {
      expect(returnMessage(r).length).toBeGreaterThan(10)
    }
    expect(returnMessage('cancelled')).toBe('Microsoft sign-in was cancelled.')
    expect(returnMessage('failed', 'apple')).toBe('Apple sign-in did not work. Try again.')
    expect(returnMessage('exists')).toMatch(/already exists.*link this account in Settings/)
  })

  it('starts the website sign-in under the app\'s own base, or links with ?link=1', () => {
    expect(startUrl('/')).toBe('/api/login/microsoft')
    expect(startUrl('/gym/')).toBe('/gym/api/login/microsoft')
    expect(startUrl('/', true)).toBe('/api/login/microsoft?link=1')
    expect(startUrl('/', false, 'apple')).toBe('/api/login/apple')
    expect(startUrl('/gym/', true, 'apple')).toBe('/gym/api/login/apple?link=1')
  })
})

describe('the iPhone app\'s native sign-in', () => {
  it('hands the server each provider\'s token in its own shape', async () => {
    expect(await nativeToken('microsoft', plugins())).toEqual({ idToken: 'ms.id.token' })
    expect(await nativeToken('apple', plugins())).toEqual({ idToken: 'apple.id.token', nonce: 'raw-nonce', name: { givenName: 'Ada', familyName: '' } })
  })

  it('a cancel is null, anything else a failure, and a missing plugin too', async () => {
    const cancel = plugins({ microsoft: { signIn: async () => { throw Object.assign(new Error('x'), { code: 'cancelled' }) } } })
    expect(await nativeToken('microsoft', cancel)).toBe(null)
    const broken = plugins({ microsoft: { signIn: async () => { throw new Error('keychain') } } })
    await expect(nativeToken('microsoft', broken)).rejects.toMatchObject({ code: 'failed' })
    await expect(nativeToken('apple', plugins({ apple: null }))).rejects.toMatchObject({ code: 'failed' })
    await expect(nativeToken('microsoft', async () => null)).rejects.toMatchObject({ code: 'failed' })
  })

  it('posts the token, then connects with the pairing code the server answers', async () => {
    const fetchImpl = answer(200, { code: 'ABCD2345' })
    const connect = vi.fn(async () => {})
    const ask = () => {}
    expect(await signInNatively('microsoft', connect, ask, { base: 'https://gmygym.com', fetchImpl, loaded: plugins() })).toBe('ok')
    expect(fetchImpl).toHaveBeenCalledWith('https://gmygym.com/api/login/microsoft/mobile', expect.objectContaining({ method: 'POST', body: JSON.stringify({ idToken: 'ms.id.token' }) }))
    expect(connect).toHaveBeenCalledWith('https://gmygym.com', 'ABCD2345', ask)
  })

  it('says the server\'s reason when it refuses, and connects nothing', async () => {
    const connect = vi.fn()
    await expect(signInNatively('apple', connect, null, { base: 'https://gmygym.com', fetchImpl: answer(409, { code: 'exists', error: 'x' }), loaded: plugins() }))
      .rejects.toMatchObject({ code: 'exists' })
    await expect(signInNatively('apple', connect, null, { base: 'https://gmygym.com', fetchImpl: answer(200, { code: 'not a code' }), loaded: plugins() }))
      .rejects.toMatchObject({ code: 'not a code' })
    await expect(signInNatively('apple', connect, null, { base: 'https://gmygym.com', fetchImpl: vi.fn(async () => { throw new TypeError('offline') }), loaded: plugins() }))
      .rejects.toMatchObject({ code: 'failed' })
    expect(connect).not.toHaveBeenCalled()
  })

  it('a cancelled sign-in asks the server nothing', async () => {
    const fetchImpl = vi.fn()
    const cancel = plugins({ apple: { signIn: async () => { throw Object.assign(new Error('x'), { code: 'cancelled' }) } } })
    expect(await signInNatively('apple', vi.fn(), null, { base: 'https://gmygym.com', fetchImpl, loaded: cancel })).toBe('cancelled')
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('links through the paired server, which keeps it waiting for a yes', async () => {
    const apiFn = vi.fn(async () => ({ token: 't', provider: 'microsoft', email: 'ada@outlook.com', account: 'Ada' }))
    expect(await linkNatively('microsoft', apiFn, plugins())).toMatchObject({ token: 't' })
    expect(apiFn).toHaveBeenCalledWith('/api/account/link/mobile', { method: 'POST', body: JSON.stringify({ provider: 'microsoft', idToken: 'ms.id.token' }) })
  })
})
