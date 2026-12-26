// A file in a conversation: a photo shows in place, a PDF is a card that opens or shares it.
import { useEffect, useState } from 'react'
import { t } from '../lib/i18n.js'
import { useUI } from '../store/useUI.js'
import { MOBILE, shareExportBlob } from '../lib/mobile.js'
import { msgFileBlob } from '../lib/messages-api.js'
import Icon from './Icon.jsx'

const sizeOf = n => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB')

export default function MessageFile({ file }) {
  const toast = useUI(s => s.toast)
  const image = String(file.mime).startsWith('image/')
  const [src, setSrc] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!image) return
    let gone = false, url = null
    msgFileBlob(file.id).then(b => { url = URL.createObjectURL(b); if (!gone) setSrc(url); else URL.revokeObjectURL(url) }).catch(() => {})
    return () => { gone = true; if (url) URL.revokeObjectURL(url) }
  }, [file.id, image])
  const open = async () => {
    setBusy(true)
    try {
      const blob = await msgFileBlob(file.id)
      if (MOBILE) await shareExportBlob(blob, file.name)
      else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.download = file.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 60000)
      }
    } catch (e) { if (e?.name !== 'AbortError' && !/cancel/i.test(String(e?.message))) toast(t('That file could not be opened.')) }
    setBusy(false)
  }
  if (image) return <button type="button" className="mc-photo" onClick={open} aria-label={file.name}>{src ? <img src={src} alt="" /> : <span className="ag-img ag-img-wait" />}</button>
  return <button type="button" className="mc-file" disabled={busy} onClick={open}>
    <span className="mc-file-ic"><Icon name="file" /></span>
    <span className="mc-file-m"><b>{file.name}</b><small>PDF · {sizeOf(file.size)}{file.source === 'ai' ? ' · ' + t('AI-generated') : ''}</small></span>
    <Icon name="download" />
  </button>
}
