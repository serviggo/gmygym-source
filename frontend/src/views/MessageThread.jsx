// A conversation with a person or a real trainer, or the notices from gmygym.
import { useEffect, useRef, useState } from 'react'
import { t, getLang } from '../lib/i18n.js'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import Icon from '../components/Icon.jsx'
import BrandMark from '../components/BrandMark.jsx'
import AgentCard from '../components/AgentCard.jsx'
import MessageFile from '../components/MessageFile.jsx'
import { CareSheet, ClientSheet, roleLabel } from '../components/MessageSheets.jsx'
import { confirmSheet, menuSheet } from '../sheets.jsx'
import { shrinkImage } from '../lib/agent-chat.js'
import { scrollChatToEnd } from '../lib/message-center.js'
import { msgThread, msgSend, msgRead, msgUpload, msgBlock, msgReport, readDataUrl, MAX_FILE_BYTES } from '../lib/messages-api.js'

const POLL_MS = 5000
const said = e => (e && e.status && e.message) || t('The server didn’t answer. Try again in a moment.')
const initial = n => String(n || '?').trim().charAt(0).toUpperCase()

export default function MessageThread({ id, onChanged }) {
  const me = useStore(s => s.user?.id)
  const toast = useUI(s => s.toast)
  const openSheet = useUI(s => s.openSheet)
  const [data, setData] = useState(null)
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [gone, setGone] = useState(false)
  const end = useRef(null)
  const pick = useRef(null)
  const here = useRef(id)
  here.current = id
  const pull = async () => {
    try {
      const r = await msgThread(id)
      if (here.current !== id) return
      setData(d => { if (d?.messages?.at(-1)?.id !== r.messages.at(-1)?.id) msgRead(id).then(() => onChanged?.()).catch(() => {}); return r })
    } catch (e) { if (e?.status === 404) setGone(true) }
  }
  useEffect(() => {
    setData(null); setGone(false); setText(''); setFiles([])
    pull()
    const iv = setInterval(() => { if (document.visibilityState === 'visible') pull() }, POLL_MS)
    return () => clearInterval(iv)
  }, [id])
  const count = data?.messages?.length || 0
  useEffect(() => { scrollChatToEnd(end.current) }, [count])

  const addFiles = async e => {
    const list = [...(e.target.files || [])].slice(0, 6 - files.length)
    e.target.value = ''
    setBusy(true)
    for (const f of list) {
      try {
        let data
        if (f.type.startsWith('image/')) data = await shrinkImage(f, 1800)
        else if (f.type === 'application/pdf') {
          if (f.size > MAX_FILE_BYTES) { toast(t('A file can be at most 3.5 MB.')); continue }
          data = await readDataUrl(f)
        } else { toast(t('Only photos and PDF files can be shared.')); continue }
        const name = f.type.startsWith('image/') ? f.name.replace(/\.[^.]+$/, '') + '.jpg' : f.name
        const r = await msgUpload(id, name, data)
        setFiles(x => [...x, r.file])
      } catch (err) { toast(said(err)) }
    }
    setBusy(false)
  }
  const send = async () => {
    const body = text.trim()
    if ((!body && !files.length) || busy) return
    setBusy(true)
    try { await msgSend(id, body, files.map(f => f.id)); setText(''); setFiles([]); await pull(); onChanged?.() } catch (e) { toast(said(e)) }
    setBusy(false)
  }
  const report = m => {
    // The reason goes to the admins in English, whatever language the app is showing.
    const reasons = [['Harassment or hate', t('Harassment or hate')], ['Sexual content', t('Sexual content')], ['Spam or scam', t('Spam or scam')], ['Dangerous advice', t('Dangerous advice')], ['Something else', t('Something else')]]
    menuSheet({ title: t('Report this message'), items: reasons.map(([reason, label]) => ({ label, onClick: async () => { try { await msgReport(m.id, reason); toast(t('Thanks. Our team will review it.')) } catch (e) { toast(said(e)) } } })) })
  }

  if (gone) return <div className="sp-empty">{t('This conversation is not available.')}</div>
  if (!data) return <div className="sp-empty">{t('Loading…')}</div>
  const th = data.thread
  const care = th.care
  const notice = th.kind === 'notice'
  const ended = care && care.status !== 'active'
  const block = () => confirmSheet({
    title: th.blocked ? t('Unblock {0}?', th.name) : t('Block {0}?', th.name),
    message: th.blocked ? t('They can message you again.') : t('They cannot message you, and any coaching between you ends.'),
    confirmText: th.blocked ? t('Unblock') : t('Block'), danger: !th.blocked,
    onConfirm: async () => { try { await msgBlock(th.other, !th.blocked); await pull(); onChanged?.() } catch (e) { toast(said(e)) } },
  })
  const menu = () => menuSheet({ title: th.name, items: [
    ...(care?.iAm === 'client' && !ended ? [{ label: t('What {0} may see', th.name), icon: 'shield', onClick: () => openSheet(close => <CareSheet thread={th} close={close} onChanged={() => { pull(); onChanged?.() }} />) }] : []),
    ...(care?.iAm === 'pro' && !ended ? [{ label: t('Program of {0}', th.name), icon: 'clipboard', onClick: () => openSheet(close => <ClientSheet thread={th} close={close} onSent={pull} />) }] : []),
    ...(th.other ? [{ label: th.blocked ? t('Unblock') : t('Block'), icon: 'xmark', onClick: block }] : []),
  ] })
  return <div className="chat ag mc-thread">
    <div className="chat-hdr">
      {notice ? <BrandMark size={38} /> : <span className={'mc-av' + (care ? ' pro' : '')} style={{ width: 38, height: 38 }}>{initial(th.name)}</span>}
      <div className="grow">
        <h1>{th.name} {care ? <span className="mc-badge pro">{roleLabel(care.role)}</span> : notice ? <span className="mc-badge">{t('Official')}</span> : null}</h1>
        <div className="chat-st">{notice ? t('Notices from gmygym') : care ? t('Real person, not AI') : t('Real person')}</div>
      </div>
      {!notice && <button className="iconbtn" onClick={menu} aria-label={t('More')}><Icon name="more" /></button>}
    </div>
    {care && <div className="ag-note"><Icon name="shield" /> {t('A real person, not AI. gmygym reviews trainer profiles but cannot guarantee their advice. This is not medical advice.')}</div>}
    {!care && !notice && <div className="ag-note"><Icon name="shield" /> {t('Only share what you are comfortable with. You can block or report anyone.')}</div>}
    <div className="msgs">
      {!data.messages.length && <div className="sp-empty">{notice ? t('No notices yet.') : t('Say hello.')}</div>}
      {data.messages.map(m => {
        const mine = m.sender === me
        return <div key={m.id} className={'msg ' + (mine ? 'user' : 'coach')}>
          {(!m.card || m.removed) && <div className={'bub' + (m.kind === 'notice' ? ' mc-notice' : '')}>
            {m.title && <b className="mc-notice-t">{m.title}</b>}
            {m.removed ? <i className="small muted">{t('This message was removed.')}</i> : m.text ? <div className="ag-text">{m.text}</div> : null}
            {m.files?.length > 0 && <div className="mc-files">{m.files.map(f => <MessageFile key={f.id} file={f} />)}</div>}
          </div>}
          {m.card && <AgentCard key={m.card.id + m.card.status} card={m.card} readOnly={care?.iAm === 'pro'} onChanged={pull} />}
          <span className="ag-time">
            {new Date(m.at).toLocaleTimeString(getLang(), { hour: '2-digit', minute: '2-digit' })}
            {!mine && m.sender && !m.removed && <button type="button" className="mc-report" onClick={() => report(m)}>{t('Report')}</button>}
          </span>
        </div>
      })}
      <div ref={end} />
    </div>
    {!notice && <div className="ag-compose">
      {ended ? <div className="small muted" style={{ textAlign: 'center', padding: 8 }}>{t('This coaching has ended.')}</div>
        : th.blocked ? <div className="small muted" style={{ textAlign: 'center', padding: 8 }}>{t('You blocked this person.')}</div>
          : <>
            {files.length > 0 && <div className="mc-attached">{files.map(f => <span key={f.id} className="chip nocap">{f.name}<button type="button" aria-label={t('Remove')} onClick={() => setFiles(x => x.filter(y => y.id !== f.id))}><Icon name="xmark" /></button></span>)}</div>}
            <div className="ag-row">
              <button type="button" className="iconbtn" disabled={busy || files.length >= 6} onClick={() => pick.current?.click()} aria-label={t('Add a file')}><Icon name="paperclip" /></button>
              <input ref={pick} type="file" accept="image/*,application/pdf" multiple hidden onChange={addFiles} />
              <textarea className="ag-in" rows={1} value={text} maxLength={4000} placeholder={t('Message {0}…', th.name)} aria-label={t('Message {0}…', th.name)}
                onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
              <button type="button" className="ag-send" onClick={send} disabled={busy || (!text.trim() && !files.length)} aria-label={t('Send')}><Icon name="arrowUp" /></button>
            </div>
          </>}
    </div>}
  </div>
}
