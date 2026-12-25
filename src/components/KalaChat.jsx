import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, X, Send, Sparkles, ArrowUpRight } from 'lucide-react'
import { endpoints } from '../services/api'
import { useAuth } from '../context/AuthContext'

const INTRO = {
  role: 'assistant',
  text: 'Namaste! I’m KALA, your art companion. Ask me about poems, artists, memberships, subscriptions, payments, or a difficult word in a poem.',
  suggestions: [
    { label: 'Romantic Hindi shayari', to: '/category/poetry?language=Hindi' },
    { label: 'How do subscriptions work?', to: '/membership' },
  ],
}

export default function KalaChat() {
  const { status } = useAuth()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [messages, setMessages] = useState([INTRO])
  const endRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, typing, open])

  async function send(text) {
    const msg = String(text || '').trim()
    if (!msg || typing) return
    setMessages((m) => [...m, { role: 'user', text: msg }])
    setInput(''); setTyping(true)
    try {
      const res = await endpoints.chat(msg)
      setMessages((m) => [...m, { role: 'assistant', text: res.reply, suggestions: res.suggestions || [] }])
    } catch {
      setMessages((m) => [...m, { role: 'assistant', text: 'I’m having a moment — please try again in a second.' }])
    } finally { setTyping(false) }
  }

  return (
    <>
      <button onClick={() => setOpen(!open)} aria-label="Chat with KALA" className={`fixed bottom-5 right-5 z-[80] flex items-center gap-2 rounded-full px-4 py-3 font-semibold text-white shadow-glow transition hover:scale-105 ${open ? 'bg-rose-500' : 'bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-500'}`}>
        {open ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
        <span className="hidden text-sm sm:inline">{open ? 'Close KALA' : 'Ask KALA'}</span>
      </button>

      {open && (
        <div className="glass-strong fixed bottom-20 right-4 z-[80] flex h-[min(540px,calc(100vh-110px))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl shadow-card animate-fadeUp">
          <div className="flex items-center gap-3 border-b border-white/10 bg-gradient-to-r from-violet-600/30 to-fuchsia-600/20 px-4 py-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500"><Sparkles className="h-4 w-4 text-white" /></span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">KALA · Art Concierge</p>
              <p className="text-[11px] text-zinc-300">{status.ai === 'gemini' ? 'Powered by Gemini AI' : 'Predefined guide · demo mode'}</p>
            </div>
            <MessageCircle className="h-4 w-4 text-violet-300" />
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'rounded-br-sm bg-violet-600 text-white' : 'rounded-bl-sm border border-white/10 bg-white/[0.06] text-zinc-100'}`}>
                  <p>{m.text}</p>
                  {m.suggestions?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {m.suggestions.map((s, j) => <Link key={j} to={s.to} onClick={() => setOpen(false)} className="inline-flex items-center gap-1 rounded-full border border-violet-400/40 bg-violet-500/15 px-2.5 py-1 text-xs text-violet-200 hover:bg-violet-500/30">{s.label}<ArrowUpRight className="h-3 w-3" /></Link>)}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {typing && <div className="flex justify-start"><div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-xs text-zinc-400">KALA is thinking…</div></div>}
            <div ref={endRef} />
          </div>
          <div className="flex flex-wrap gap-1.5 border-t border-white/10 px-3 pt-2">
            {['Romantic Hindi shayari', 'Membership plans', 'Meaning of Serenity', 'Become a creator'].map((q) => (
              <button key={q} onClick={() => send(q)} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-300 hover:border-violet-400/50 hover:text-white">{q}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(input) }} className="flex items-center gap-2 p-3">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask KALA anything…" className="input !py-2 text-sm" />
            <button type="submit" disabled={!input.trim() || typing} className="btn-primary !px-3 !py-2 disabled:opacity-50"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      )}
    </>
  )
}
