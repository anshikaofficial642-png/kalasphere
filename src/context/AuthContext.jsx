import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, getToken, setToken } from '../api/client'

const AuthContext = createContext(null)

const emptyEntitlements = { allAccess: false, creatorIds: [], activeSubscriptions: [], eligibleCreatorIds: [] }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [creator, setCreator] = useState(null)
  const [entitlements, setEntitlements] = useState(emptyEntitlements)
  const [demoMode, setDemoMode] = useState(true)
  const [loading, setLoading] = useState(true)

  const applySession = useCallback((session) => {
    setUser(session?.user || null)
    setCreator(session?.creator || null)
    setEntitlements(session?.entitlements || emptyEntitlements)
    if (session?.demoMode !== undefined) setDemoMode(session.demoMode)
  }, [])

  const refreshMe = useCallback(async () => {
    if (!getToken()) { applySession(null); setLoading(false); return null }
    try {
      const res = await api.get('/auth/me')
      applySession(res)
      return res
    } catch {
      setToken(null)
      applySession(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [applySession])

  useEffect(() => { refreshMe() }, [refreshMe])

  const login = useCallback(async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    setToken(res.token)
    applySession(res)
    return res
  }, [applySession])

  const signup = useCallback(async (payload) => {
    const res = await api.post('/auth/signup', payload)
    setToken(res.token)
    applySession(res)
    return res
  }, [applySession])

  const demoLogin = useCallback(async (role) => {
    const res = await api.post('/auth/demo-login', { role })
    setToken(res.token)
    applySession(res)
    return res
  }, [applySession])

  const logout = useCallback(() => {
    setToken(null)
    applySession(null)
  }, [applySession])

  const refreshEntitlements = useCallback(async () => {
    if (!user) return
    try {
      const res = await api.get('/me/entitlements')
      setEntitlements(res.data)
    } catch { /* non-critical */ }
  }, [user])

  return (
    <AuthContext.Provider value={{
      user, creator, entitlements, demoMode, loading,
      login, signup, demoLogin, logout, refreshMe, refreshEntitlements, applySession,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
