import { describe, it, expect } from 'vitest'
import { firstLink, menuLinkFrom } from './menu-link.js'

describe('menu links handed to the app', () => {
  it('finds the link in a chat message, without trailing punctuation', () => {
    expect(firstLink('Menü burada: https://allzinapp.com/m/123?t=1. Afiyet olsun')).toBe('https://allzinapp.com/m/123?t=1')
    expect(firstLink('no link')).toBe(null)
  })
  it('reads the iPhone share sheet and a web share, nothing else', () => {
    expect(menuLinkFrom('opengym://menu?url=' + encodeURIComponent('https://m.example/q/1'))).toBe('https://m.example/q/1')
    expect(menuLinkFrom('https://gmygym.com/share?title=Menu&text=' + encodeURIComponent('Bak https://m.example/a'))).toBe('https://m.example/a')
    expect(menuLinkFrom('https://gmygym.com/share?url=https%3A%2F%2Fm.example%2Fb')).toBe('https://m.example/b')
    expect(menuLinkFrom('opengym://r#abc')).toBe(null)
    expect(menuLinkFrom('opengym://menu?url=javascript:alert(1)')).toBe(null)
    expect(menuLinkFrom('https://gmygym.com/#/home')).toBe(null)
  })
})
