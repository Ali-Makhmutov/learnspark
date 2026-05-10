import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useApp } from '../../context/AppContext'

function formatTime(value) {
  try {
    return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export default function AssistantWidget() {
  const location = useLocation()
  const { assistantMessages, refreshAssistantHistory, sendAssistantMessage } = useApp()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const scrollRef = useRef(null)

  const lessonId = useMemo(() => {
    const match = location.pathname.match(/\/(lesson|quiz|coding)\/(\d+)/)
    return match ? Number(match[2]) : null
  }, [location.pathname])

  useEffect(() => {
    if (open) {
      refreshAssistantHistory()
    }
  }, [open])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [assistantMessages, open, busy])

  async function handleSend(event) {
    event.preventDefault()
    const trimmed = message.trim()
    if (!trimmed || busy) return

    setBusy(true)
    setNote('')
    try {
      const response = await sendAssistantMessage({
        message: trimmed,
        routePath: location.pathname,
        lessonId,
      })
      setMessage('')
      setNote(response.assistantMessage?.note || '')
    } catch (error) {
      setNote(error.message || 'Ассистент временно недоступен.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-4 z-40 w-[calc(100vw-2rem)] max-w-[380px] rounded-[28px] border border-white/80 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.18)] md:right-8">
          <div className="flex items-center justify-between rounded-t-[28px] border-b border-slate-200 px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-slate-950">AI Assistant</p>
              <p className="mt-1 text-xs text-slate-500">Помощь по урокам, коду, тестам и сайту</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
            >
              x
            </button>
          </div>

          <div ref={scrollRef} className="max-h-[420px] min-h-[320px] overflow-y-auto px-4 py-4">
            {assistantMessages.length === 0 && !busy ? (
              <div className="rounded-3xl bg-slate-50 p-4 text-sm leading-7 text-slate-600">
                Напиши вопрос в свободной форме. Я могу объяснить урок, помочь с тестом, разобрать ошибку в коде или подсказать, что делать дальше.
              </div>
            ) : (
              <div className="grid gap-3">
                {assistantMessages.map((item) => (
                  <div key={item.id} className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-[22px] px-4 py-3 text-sm leading-7 ${
                        item.role === 'user' ? 'bg-cyan-700 text-white' : 'bg-slate-50 text-slate-700'
                      }`}
                    >
                      <p>{item.content}</p>
                      <p className={`mt-2 text-[11px] ${item.role === 'user' ? 'text-cyan-100' : 'text-slate-400'}`}>{formatTime(item.createdAt)}</p>
                    </div>
                  </div>
                ))}

                {busy && (
                  <div className="flex justify-start">
                    <div className="max-w-[85%] rounded-[22px] bg-slate-50 px-4 py-3 text-sm text-slate-500">
                      Ассистент думает над ответом...
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {note && <div className="border-t border-slate-200 px-4 py-3 text-xs leading-6 text-slate-500">{note}</div>}

          <form onSubmit={handleSend} className="border-t border-slate-200 p-4">
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Напиши вопрос ассистенту..."
              className="h-24 w-full resize-none rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500 focus:bg-white"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-400">{lessonId ? `Контекст урока: ${lessonId}` : 'Общий режим помощи'}</p>
              <button disabled={busy || !message.trim()} className="btn-primary">
                {busy ? 'Отправляю...' : 'Спросить'}
              </button>
            </div>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((value) => !value)}
        className="fixed bottom-4 right-4 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-slate-950 text-sm font-semibold text-white shadow-[0_24px_60px_rgba(15,23,42,0.24)] transition hover:bg-slate-800 md:bottom-8 md:right-8"
      >
        AI
      </button>
    </>
  )
}
