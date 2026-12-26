// A number (whole, or with `decimal` one decimal point) that only counts inside a range (a birth year, a height): what is typed stays on
// screen while it is typed, and is saved the moment it is in range. NumberField saves every
// keystroke, which a range check then threw away: the "1" of 1990 is no year, so the field
// emptied itself and nothing could be typed at all. Out of range on blur, it shows the saved value
// again (or stays empty).
import { useState } from 'react'

export default function RangeField({ value, min, max, onCommit, decimal = false, className = '', ...rest }) {
  const [draft, setDraft] = useState(null)
  const shown = draft ?? (value == null ? '' : String(value))
  const change = e => {
    let s = e.target.value.replace(/,/g, '.').replace(decimal ? /[^0-9.]/g : /[^0-9]/g, '').slice(0, 7)
    const i = s.indexOf('.')
    if (i !== -1) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '')
    setDraft(s)
    if (s === '') { onCommit(null); return }
    const n = Number(s.endsWith('.') ? s.slice(0, -1) : s)
    if (Number.isFinite(n) && n >= min && n <= max) onCommit(n)
  }
  return <input type="text" inputMode={decimal ? 'decimal' : 'numeric'} className={'num ' + className} value={shown}
    onFocus={e => e.target.select()} onChange={change} onBlur={() => setDraft(null)} {...rest} />
}
