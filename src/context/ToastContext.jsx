import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), [])
  const toast = useCallback((message, kind = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    setToasts((list) => [...list, { id, message, kind }])
    setTimeout(() => dismiss(id), 4200)
    return id
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[120] flex max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="animate-toast glass-strong flex items-start gap-3 rounded-xl px-4 py-3 shadow-glow">
            {t.kind === 'error' ? <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              : t.kind === 'info' ? <Info className="mt-0.5 h-5 w-5 shrink-0 text-violet-400" />
                : <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />}
            <span className="text-sm text-zinc-100">{t.message}</span>
            <button onClick={() => dismiss(t.id)} className="ml-auto text-zinc-500 hover:text-white" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
