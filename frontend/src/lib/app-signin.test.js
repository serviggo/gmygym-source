import { describe, it, expect } from 'vitest'
import { webcrypto, createHash } from 'node:crypto'
import { makeVerifier, startUrl, readCallback } from './app-signin.js'

describe('app sign-in', () => {
  it('makes a fresh secret and the S256 challenge the server checks it against', async () => {
    const a = await makeVerifier(webcrypto)
    const b = await makeVerifier(webcrypto)
    expect(a.verifier).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(a.challenge).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(a.challenge).toBe(createHash('sha256').update(a.verifier).digest('base64url'))
    expect(b.verifier).not.toBe(a.verifier)
  })

  it('starts at the server with the challenge only', () => {
    expect(startUrl('https://gmygym.com', 'abc_-')).toBe('https://gmygym.com/api/login/google?app=abc_-')
  })

  it('reads the server answer, and nothing else as one', () => {
    expect(readCallback('gmygym://auth?code=ABCD2345', 'gmygym')).toEqual({ code: 'ABCD2345' })
    expect(readCallback('gmygym://auth?error=cancelled', 'gmygym')).toEqual({ error: 'cancelled' })
    expect(readCallback('gmygym://auth?error=invite', 'gmygym')).toEqual({ error: 'invite' })
    expect(readCallback('gmygym://auth?error=whatever', 'gmygym')).toEqual({ error: 'failed' })
    expect(readCallback('gmygym://auth?code=short', 'gmygym')).toEqual({ error: 'failed' })
    expect(readCallback('other://auth?code=ABCD2345', 'gmygym')).toEqual({ error: 'failed' })
    expect(readCallback('not a url', 'gmygym')).toEqual({ error: 'failed' })
  })
})
