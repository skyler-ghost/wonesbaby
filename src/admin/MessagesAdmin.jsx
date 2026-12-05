import { useCallback, useEffect, useState } from 'react'

const sel = 'text-sm border border-gray-200 rounded-lg px-3 py-2 outline-none bg-white'

const MessagesAdmin = ({ call, onUnread }) => {
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [open, setOpen] = useState(null) // id of expanded message
  const [checked, setChecked] = useState(() => new Set())
  const [replying, setReplying] = useState(null) // id of message with reply box open
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)

  const load = useCallback(() => {
    const qs = new URLSearchParams({ page, limit: 15, ...(unreadOnly ? { unread: 'true' } : {}) })
    call(`/api/messages?${qs}`)
      .then((d) => { setData(d); setError(''); onUnread?.(d.unread) })
      .catch((e) => setError(e.message))
  }, [call, page, unreadOnly, onUnread])
  useEffect(() => { load() }, [load])

  const pageIds = data ? data.messages.map((m) => m._id) : []
  const allChecked = pageIds.length > 0 && pageIds.every((id) => checked.has(id))
  const toggle = (id) => setChecked((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const togglePage = () => setChecked((prev) => {
    const n = new Set(prev)
    pageIds.forEach((id) => (allChecked ? n.delete(id) : n.add(id)))
    return n
  })

  const act = async (fn) => {
    try { await fn(); load() } catch (e) { setError(e.message) }
  }

  const openMessage = (m) => {
    setOpen(open === m._id ? null : m._id)
    if (!m.read) act(() => call(`/api/messages/${m._id}`, { method: 'PATCH', body: { read: true } }))
  }
  const sendReply = async (m) => {
    setSending(true)
    setError('')
    try {
      await call(`/api/messages/${m._id}/reply`, { method: 'POST', body: { body: replyText } })
      setNotice(`Reply sent to ${m.email}.`)
      setReplying(null)
      setReplyText('')
      load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSending(false)
    }
  }
  const markUnread = (m) => act(() => call(`/api/messages/${m._id}`, { method: 'PATCH', body: { read: false } }))

  const remove = (m) => {
    if (!window.confirm(`Delete the message from ${m.name}? This cannot be undone.`)) return
    act(async () => {
      await call(`/api/messages/${m._id}`, { method: 'DELETE' })
      setNotice('Message deleted.')
      setOpen(null)
    })
  }

  const bulk = (body, question) => {
    if (!window.confirm(question)) return
    act(async () => {
      const r = await call('/api/messages/bulk-delete', { method: 'POST', body })
      setNotice(`Deleted ${r.deleted} message${r.deleted === 1 ? '' : 's'}.`)
      setChecked(new Set())
      setPage(1)
    })
  }
  const deleteSelected = () => bulk({ ids: [...checked] }, `Permanently delete ${checked.size} selected message(s)?`)
  const deleteAll = () => {
    const typed = window.prompt('This permanently deletes EVERY message. Type DELETE to confirm.')
    if (typed === null) return
    if (typed !== 'DELETE') { setError('Nothing deleted: you did not type DELETE.'); return }
    bulk({ all: true, confirm: 'DELETE' }, 'Last check: delete ALL messages now?')
  }

  return (
    <>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h1 className='font-baloo text-2xl md:text-3xl font-bold text-plum'>
          Messages {data?.unread > 0 && <span className='ml-1 align-middle text-xs font-bold bg-primary text-white rounded-full px-2 py-0.5'>{data.unread} new</span>}
        </h1>
        <div className='flex flex-wrap gap-2'>
          {checked.size > 0 && (
            <button onClick={deleteSelected} className='px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer'>
              <i className='fa-solid fa-trash mr-1.5'></i>Delete selected ({checked.size})
            </button>
          )}
          {data && data.total > 0 && (
            <button onClick={deleteAll} className='px-4 py-2 rounded-full border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer'>
              Delete all messages
            </button>
          )}
        </div>
      </div>

      <div className='flex flex-wrap items-center gap-3 mt-4'>
        <select value={unreadOnly ? 'unread' : 'all'} onChange={(e) => { setUnreadOnly(e.target.value === 'unread'); setPage(1); setChecked(new Set()) }} className={sel}>
          <option value='all'>All messages</option>
          <option value='unread'>Unread only</option>
        </select>
        {data && data.messages.length > 0 && (
          <label className='flex items-center gap-2 text-sm text-gray-600 cursor-pointer'>
            <input type='checkbox' checked={allChecked} onChange={togglePage} /> Select all on this page
          </label>
        )}
      </div>

      {notice && <p className='mt-3 text-sm font-semibold text-green-700'>{notice}</p>}
      {error && <p className='mt-3 text-sm font-semibold text-red-600'>{error}</p>}
      {!data && !error && <p className='mt-4 text-sm text-gray-500'>Loading messages…</p>}
      {data && data.messages.length === 0 && <p className='mt-6 text-sm text-gray-500'>No messages yet.</p>}

      {data && data.messages.length > 0 && (
        <div className='mt-4 rounded-2xl bg-white shadow-[0px_4px_12px_rgba(0,0,0,0.06)] divide-y divide-gray-100 overflow-hidden'>
          {data.messages.map((m) => (
            <div key={m._id} className={m.read ? '' : 'bg-lilac/20'}>
              <div className='flex items-center gap-3 p-3 hover:bg-lilac/20'>
                <input type='checkbox' checked={checked.has(m._id)} onChange={() => toggle(m._id)} aria-label={`Select message from ${m.name}`} className='cursor-pointer' />
                <button onClick={() => openMessage(m)} className='flex-1 min-w-0 text-left cursor-pointer'>
                  <p className='flex items-center gap-2 text-sm'>
                    {!m.read && <span className='w-2 h-2 rounded-full bg-primary shrink-0'></span>}
                    <span className={`truncate ${m.read ? 'font-medium' : 'font-bold'}`}>{m.name}</span>
                    {m.subject && <span className='text-xs text-plum bg-lilac rounded-full px-2 py-0.5 shrink-0'>{m.subject}</span>}
                  </p>
                  <p className='text-xs text-gray-500 truncate'>{m.message}</p>
                </button>
                <span className='text-xs text-gray-500 shrink-0'>{new Date(m.createdAt).toLocaleDateString()}</span>
              </div>

              {open === m._id && (
                <div className='px-4 pb-4 pt-1 space-y-3 text-sm'>
                  <p className='text-xs text-gray-500'>
                    {m.email} · {new Date(m.createdAt).toLocaleString()}
                  </p>
                  <p className='whitespace-pre-wrap break-words rounded-xl bg-blush/30 p-3'>{m.message}</p>
                  {m.repliedAt && (
                    <div className='rounded-xl bg-mint/40 p-3'>
                      <p className='text-xs text-gray-500 mb-1'><i className='fa-solid fa-check mr-1'></i>You replied on {new Date(m.repliedAt).toLocaleString()}</p>
                      <p className='whitespace-pre-wrap break-words'>{m.replyText}</p>
                    </div>
                  )}
                  {replying === m._id && (
                    <div className='space-y-2'>
                      <textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={4} placeholder={`Reply to ${m.name} (${m.email})`} className='w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary resize-none' />
                      <button disabled={sending || !replyText.trim()} onClick={() => sendReply(m)} className='px-5 py-2 rounded-full bg-plum text-white text-xs font-bold disabled:opacity-40 cursor-pointer'>
                        <i className='fa-solid fa-paper-plane mr-1.5'></i>{sending ? 'Sending…' : 'Send reply'}
                      </button>
                    </div>
                  )}
                  <div className='flex flex-wrap gap-2'>
                    <button onClick={() => { setReplying(replying === m._id ? null : m._id); setReplyText('') }} className='px-4 py-2 rounded-full bg-primary hover:bg-primary-dark text-white text-xs font-bold cursor-pointer'>
                      <i className='fa-solid fa-reply mr-1.5'></i>Reply
                    </button>
                    <button onClick={() => markUnread(m)} className='px-4 py-2 rounded-full border border-gray-200 text-gray-700 hover:bg-gray-50 text-xs font-bold cursor-pointer'>Mark unread</button>
                    <button onClick={() => remove(m)} className='px-4 py-2 rounded-full border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer'>
                      <i className='fa-solid fa-trash mr-1.5'></i>Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {data && data.pages > 1 && (
        <div className='flex justify-center items-center gap-3 mt-4 text-sm'>
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className='px-3 py-1.5 rounded-full bg-white shadow disabled:opacity-40 cursor-pointer'>Prev</button>
          <span>Page {data.page} of {data.pages}</span>
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className='px-3 py-1.5 rounded-full bg-white shadow disabled:opacity-40 cursor-pointer'>Next</button>
        </div>
      )}
    </>
  )
}

export default MessagesAdmin
