import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Loading from './Loading'

export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loading full />
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (role && user.role !== role && !(role === 'creator' && user.role === 'admin') && !(role === 'admin' && user.role === 'admin')) {
    return <Navigate to="/dashboard" replace />
  }
  return children
}
