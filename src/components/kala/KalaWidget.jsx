import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageCircle, X, Send, Sparkles, Loader2, ArrowUpRight } from 'lucide-react'
import { api } from '../../api/client'
import { Avatar } from '../ui/Primitives'

const STARTERS = [
  'Recommend romantic Hindi shayari',
  'How do subscriptions work?',
  'Meaning of the word Serenity',
  'How do I become a creator?',
]

export function KalaWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { sender: 'KALA', text: 'Namaste! I’m KALA, your art companion. Ask me about poets, poems, word meanings, memberships, or finding your next favourite creation.' },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const endRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, open])

  async function send(text) {
    const msg = String(text || '').trim()
    if (!msg || sending) return
    setMessages((list) => [...list, { sender: 'you', text: msg }])
    setInput('')
    setSending(true)
    try {
      const res = await api.post('/ai/kala', { message: msg })
      setMessages((list) => [...list, { sender: 'KALA', text: res.data.reply, suggestions: res.data.suggestions || [] }])
    } catch {
      setMessages((list) => [...list, { sender: 'KALA', text: 'I’m taking a short pause. Please try again in a moment.' }])
    } finally { setSending(false) }
  }

  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 px-4 py-3 text-sm font-semibold text-white shadow-glow transition hover:scale-105 lg:bottom-6 lg:right-6" aria-label="Open KALA assistant">
          <Sparkles className="h-5 w-5" /> <span className="hidden sm:inline">Ask KALA</span>
        </button>
      )}
      {open && (
        <div className="fixed bottom-20 right-4 z-[80] flex h-[560px] max-h-[75vh] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-violet-400/30 bg-[#120d1e] shadow-2xl lg:bottom-6 lg:right-6">
          <div className="flex items-center gap-3 border-b border-white/10 bg-gradient-to-r from-violet-700/40 to-pink-600/20 px-4 py-3">
            <Avatar src="/art/av-1.svg" name="K" size="sm" />
            <div className="flex-1">
              <div className="font-serif text-lg font-semibold text-white">KALA</div>
              <div className="text-[10px] uppercase tracking-widest text-violet-200/80">Your Art Concierge</div>
            </div>
            <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-zinc-300 hover:bg-white/10" aria-label="Close KALA"><X className="h-5 w-5" /></button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.sender === 'you' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.sender === 'you' ? 'rounded-br-sm bg-violet-600 text-white' : 'rounded-bl-sm border border-white/10 bg-white/[0.05] text-zinc-200'}`}>
                  {m.text}
                  {m.suggestions?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {m.suggestions.map((s, j) => (
                        <button key={j} onClick={() => { navigate(s.to); setOpen(false) }} className="flex items-center gap-1 rounded-full border border-violet-400/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-200 hover:bg-violet-500/25">
                          {s.label} <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {sending && <div className="flex items-center gap-2 text-xs muted"><Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" /> KALA is thinking…</div>}
            <div ref={endRef} />
          </div>
          {messages.length <= 1 && (
            <div className="flex flex-wrap gap-1.5 border-t border-white/5 px-3 py-2">
              {STARTERS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300 hover:border-violet-400/50 hover:text-white">{s}</button>)}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); send(input) }} className="flex gap-2 border-t border-white/10 p-3">
            <input className="input !py-2 !text-sm" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask KALA anything…" />
            <button type="submit" disabled={sending || !input.trim()} className="btn-primary !px-3" aria-label="Send"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      )}
    </>
  )
}

export function KalaTriggerIcon() { return <MessageCircle className="h-5 w-5" /> }
