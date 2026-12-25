import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Bookmark, Share2, MessageCircle, Flag, Send, Trash2, UserPlus, UserCheck } from 'lucide-react'
import { api } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { Avatar, Button, Field, Modal } from '../ui/Primitives'
import { timeAgo } from '../../lib/constants'

export function SocialBar({ artwork, creator, onChanged }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [liked, setLiked] = useState(Boolean(artwork.liked))
  const [likesCount, setLikesCount] = useState(artwork.likes_count || 0)
  const [bookmarked, setBookmarked] = useState(Boolean(artwork.bookmarked))
  const [followed, setFollowed] = useState(Boolean(creator?.followed))
  const [followersCount, setFollowersCount] = useState(creator?.followers_count || 0)
  const [reportOpen, setReportOpen] = useState(false)
  const [reason, setReason] = useState('Copyright concern')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)

  const requireSignIn = () => { toast('Please sign in to do that.', 'info'); return false }

  async function toggleLike() {
    if (!user) return requireSignIn()
    try {
      const res = await api.post(`/artworks/${artwork.id}/like`)
      setLiked(res.liked); setLikesCount(res.likes_count)
    } catch (err) { toast(err.message, 'error') }
  }

  async function toggleBookmark() {
    if (!user) return requireSignIn()
    try {
      const res = await api.post(`/artworks/${artwork.id}/bookmark`)
      setBookmarked(res.bookmarked)
      toast(res.bookmarked ? 'Saved to your library.' : 'Removed from library.')
    } catch (err) { toast(err.message, 'error') }
  }

  async function toggleFollow() {
    if (!user) return requireSignIn()
    if (!creator) return
    try {
      const res = await api.post(`/creators/${creator.id}/follow`)
      setFollowed(res.followed); setFollowersCount(res.followers_count)
      toast(res.followed ? `Following ${creator.stage_name}.` : `Unfollowed ${creator.stage_name}.`)
    } catch (err) { toast(err.message, 'error') }
  }

  async function share() {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: artwork.title, url })
      else { await navigator.clipboard.writeText(url); toast('Link copied to clipboard.') }
    } catch { /* user cancelled share */ }
  }

  async function submitReport() {
    setBusy(true)
    try {
      await api.post('/reports', { artworkId: artwork.id, reason, details })
      toast('Report submitted. Our moderation team will review it.')
      setReportOpen(false); setDetails('')
    } catch (err) { toast(err.message, 'error') } finally { setBusy(false) }
  }

  return (
    <>
      <div className="panel flex flex-wrap items-center gap-2 p-3">
        <button onClick={toggleLike} className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${liked ? 'bg-pink-500/15 text-pink-300' : 'bg-white/5 text-zinc-300 hover:bg-white/10'}`}>
          <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} /> {likesCount}
        </button>
        <a href="#comments" className="flex items-center gap-2 rounded-xl bg-white/5 px-3.5 py-2 text-sm font-medium text-zinc-300 hover:bg-white/10">
          <MessageCircle className="h-4 w-4" /> {artwork.comments_count || 0}
        </a>
        <button onClick={toggleBookmark} className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${bookmarked ? 'bg-amber-400/15 text-amber-200' : 'bg-white/5 text-zinc-300 hover:bg-white/10'}`}>
          <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} /> {bookmarked ? 'Saved' : 'Save'}
        </button>
        <button onClick={share} className="flex items-center gap-2 rounded-xl bg-white/5 px-3.5 py-2 text-sm font-medium text-zinc-300 hover:bg-white/10">
          <Share2 className="h-4 w-4" /> Share
        </button>
        <div className="ml-auto flex items-center gap-2">
          {creator && user?.id !== creator.user_id && (
            <Button size="sm" variant={followed ? 'subtle' : 'ghost'} onClick={toggleFollow}>
              {followed ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {followed ? 'Following' : 'Follow'} · {followersCount.toLocaleString('en-IN')}
            </Button>
          )}
          <button onClick={() => user ? setReportOpen(true) : requireSignIn()} className="rounded-xl p-2 text-zinc-500 hover:bg-white/5 hover:text-rose-300" title="Report">
            <Flag className="h-4 w-4" />
          </button>
        </div>
      </div>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report this creation">
        <div className="space-y-4">
          <Field label="Reason">
            <select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
              {['Copyright concern', 'Inappropriate content', 'Spam or misleading', 'Harassment', 'Other'].map((r) => <option key={r} className="bg-[#171124]">{r}</option>)}
            </select>
          </Field>
          <Field label="Details" hint="Optional — give our moderators context.">
            <textarea className="input min-h-24" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Describe the issue…" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button variant="danger" loading={busy} onClick={submitReport}>Submit report</Button>
          </div>
        </div>
      </Modal>
    </>
  )
}

export function CommentThread({ artworkId, onChanged }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data, loading, reload } = useFetch(`/artworks/${artworkId}/comments`)
  const [body, setBody] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [sending, setSending] = useState(false)

  const comments = data?.data || []

  async function submit(e) {
    e.preventDefault()
    if (!user) return toast('Sign in to join the conversation.', 'info')
    if (!body.trim()) return
    setSending(true)
    try {
      await api.post(`/artworks/${artworkId}/comments`, { body: body.trim(), parent_id: replyTo })
      setBody(''); setReplyTo(null)
      toast('Comment posted.')
      reload()
      onChanged?.()
    } catch (err) { toast(err.message, 'error') } finally { setSending(false) }
  }

  async function removeComment(id) {
    try {
      await api.delete(`/comments/${id}`)
      toast('Comment deleted.')
      reload()
      onChanged?.()
    } catch (err) { toast(err.message, 'error') }
  }

  const renderComment = (c, depth = 0) => (
    <div key={c.id} className={`${depth ? 'ml-10 border-l border-white/10 pl-4' : ''} py-3`}>
      <div className="flex items-start gap-3">
        <Avatar src={c.author_avatar} name={c.author_name} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-white">{c.author_name}</span>
            {c.author_role === 'creator' && <span className="badge bg-violet-500/15 text-violet-200">Creator</span>}
            <span className="text-xs text-zinc-500">{timeAgo(c.created_at)}</span>
          </div>
          <p className="mt-1 text-sm text-zinc-300">{c.body}</p>
          <div className="mt-1.5 flex gap-3 text-xs">
            {user && <button onClick={() => setReplyTo(c.id)} className="text-zinc-500 hover:text-violet-300">Reply</button>}
            {(user?.id === c.user_id || user?.role === 'admin') && (
              <button onClick={() => removeComment(c.id)} className="flex items-center gap-1 text-zinc-500 hover:text-rose-300"><Trash2 className="h-3 w-3" />Delete</button>
            )}
          </div>
        </div>
      </div>
      {comments.filter((r) => r.parent_id === c.id).map((r) => renderComment(r, depth + 1))}
    </div>
  )

  return (
    <section id="comments" className="panel mt-6 p-6">
      <h3 className="font-serif text-2xl text-white">Conversation <span className="text-lg text-zinc-500">({comments.length})</span></h3>
      <form onSubmit={submit} className="mt-4 space-y-2">
        {replyTo && <div className="flex items-center gap-2 text-xs text-violet-300">Replying to a comment <button type="button" onClick={() => setReplyTo(null)} className="text-zinc-500 hover:text-white">Cancel</button></div>}
        <div className="flex gap-2">
          <input className="input" value={body} onChange={(e) => setBody(e.target.value)} placeholder={user ? 'Share your thoughts…' : 'Sign in to comment…'} maxLength={1200} />
          <Button type="submit" loading={sending}><Send className="h-4 w-4" /></Button>
        </div>
      </form>
      <div className="mt-4 divide-y divide-white/5">
        {loading ? <p className="py-6 text-center text-sm muted">Loading comments…</p>
          : comments.filter((c) => !c.parent_id).length
            ? comments.filter((c) => !c.parent_id).map((c) => renderComment(c))
            : <p className="py-8 text-center text-sm muted">Be the first to leave a note for the artist.</p>}
      </div>
      {!user && <div className="mt-4 text-center text-xs muted"><Link to="/login" className="text-violet-300 hover:underline">Sign in</Link> to join the conversation.</div>}
    </section>
  )
}
