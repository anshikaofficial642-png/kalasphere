import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, Send, Reply, Trash2, LogIn, CornerDownRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { timeAgo } from '../../utils/format'
import { postComment, removeComment } from './compat'
import { EmptyState } from '../Loading'

function CommentItem({ c, nested, user, replyTo, replyBody, busy, onReplyToggle, onReplyBody, onReplySubmit, onDelete }) {
  const canDelete = user && (c.user_id === user.id || user.role === 'admin')
  return (
    <div className={`${nested ? 'border-l border-violet-400/25 pl-4 sm:pl-6' : ''}`}>
      <div className="flex gap-3">
        <img src={c.author_avatar || '/art/av-1.svg'} alt="" className={`${nested ? 'h-8 w-8' : 'h-10 w-10'} shrink-0 rounded-full border border-white/10 object-cover`} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-white">{c.author_name || 'Art lover'}</span>
            {c.author_role === 'creator' && <span className="badge border border-violet-400/30 bg-violet-500/15 text-violet-200">Creator</span>}
            <span className="text-[11px] text-zinc-500">{timeAgo(c.created_at)}</span>
          </div>
          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-zinc-300">{c.body}</p>
          <div className="mt-2 flex items-center gap-3 text-[11px]">
            {user && (
              <button onClick={() => onReplyToggle(c.id)} className="inline-flex items-center gap-1 text-zinc-400 hover:text-violet-300"><Reply className="h-3.5 w-3.5" />Reply</button>
            )}
            {canDelete && (
              <button onClick={() => onDelete(c.id)} className="inline-flex items-center gap-1 text-zinc-500 hover:text-rose-300"><Trash2 className="h-3.5 w-3.5" />Delete</button>
            )}
          </div>

          {replyTo === c.id && (
            <form onSubmit={(e) => onReplySubmit(e, c.id)} className="mt-3 flex gap-2">
              <input autoFocus value={replyBody} onChange={(e) => onReplyBody(e.target.value)} placeholder={`Reply to ${c.author_name || 'this comment'}…`} className="input !py-2 text-xs" maxLength={1200} />
              <button type="submit" disabled={!replyBody.trim() || busy} className="btn-primary !px-3 !py-2 disabled:opacity-50"><Send className="h-3.5 w-3.5" /></button>
            </form>
          )}

          {c.replies?.length > 0 && (
            <div className="mt-4 space-y-4">
              {c.replies.map((r) => (
                <CommentItem key={r.id} c={r} nested user={user} replyTo={replyTo} replyBody={replyBody} busy={busy}
                  onReplyToggle={onReplyToggle} onReplyBody={onReplyBody} onReplySubmit={onReplySubmit} onDelete={onDelete} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CommentsSection({ artworkId, initialComments = [], onCountChange }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [comments, setComments] = useState(initialComments)
  const [body, setBody] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [replyBody, setReplyBody] = useState('')
  const [busy, setBusy] = useState(false)

  const sync = (next) => {
    setComments(next)
    onCountChange?.(next.length)
  }

  const tree = useMemo(() => {
    const byId = new Map(comments.map((c) => [c.id, { ...c, replies: [] }]))
    const roots = []
    byId.forEach((c) => {
      if (c.parent_id && byId.has(c.parent_id)) byId.get(c.parent_id).replies.push(c)
      else roots.push(c)
    })
    return roots.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  }, [comments])

  async function submit(e, parentId = null) {
    e.preventDefault()
    const text = (parentId ? replyBody : body).trim()
    if (!text || busy) return
    setBusy(true)
    try {
      const created = await postComment(artworkId, { body: text, parent_id: parentId })
      sync([...comments, created])
      if (parentId) { setReplyTo(null); setReplyBody('') } else setBody('')
      toast(parentId ? 'Reply posted.' : 'Comment posted.')
    } catch (err) {
      toast(err.message || 'Could not post your comment.', 'error')
    } finally { setBusy(false) }
  }

  async function remove(id) {
    try {
      await removeComment(id)
      sync(comments.filter((c) => c.id !== id && c.parent_id !== id))
      toast('Comment deleted.', 'info')
    } catch (err) {
      toast(err.message || 'Could not delete comment.', 'error')
    }
  }

  return (
    <section className="panel p-5 sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
        <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-white sm:text-3xl"><MessageCircle className="h-5 w-5 text-violet-300" />Conversation</h2>
        <span className="badge border border-white/10 bg-white/5 text-zinc-300">{comments.length} {comments.length === 1 ? 'comment' : 'comments'}</span>
      </div>

      {user ? (
        <form onSubmit={(e) => submit(e)} className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-start">
          <img src={user.avatar || '/art/av-1.svg'} alt="" className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover" />
          <div className="flex-1">
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2} maxLength={1200} placeholder="Share what this work made you feel…" className="input resize-none" />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-500">{body.length}/1200 · Be kind and generous</span>
              <button type="submit" disabled={!body.trim() || busy} className="btn-primary !px-4 !py-2 text-sm disabled:opacity-50"><Send className="h-4 w-4" />{busy ? 'Posting…' : 'Post comment'}</button>
            </div>
          </div>
        </form>
      ) : (
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm text-zinc-300">
          <span>Join the conversation — sign in to comment, reply and like creations.</span>
          <Link to="/login" className="btn-primary !px-4 !py-2 text-xs"><LogIn className="h-3.5 w-3.5" />Sign in</Link>
        </div>
      )}

      {tree.length === 0 ? (
        <EmptyState icon={MessageCircle} title="No comments yet" description="Be the first to leave a note for the artist." />
      ) : (
        <div className="space-y-6">
          {tree.map((c) => (
            <CommentItem key={c.id} c={c} user={user} replyTo={replyTo} replyBody={replyBody} busy={busy}
              onReplyToggle={(id) => { setReplyTo(replyTo === id ? null : id); setReplyBody('') }}
              onReplyBody={setReplyBody}
              onReplySubmit={(e, id) => submit(e, id)}
              onDelete={remove} />
          ))}
        </div>
      )}
      <p className="mt-5 flex items-center gap-1.5 border-t border-white/10 pt-3 text-[11px] text-zinc-500"><CornerDownRight className="h-3 w-3" />Replies are nestled beneath their parent comment.</p>
    </section>
  )
}
