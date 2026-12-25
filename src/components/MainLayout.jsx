import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import KalaChat from './KalaChat'
import { useAuth } from '../context/AuthContext'
import { FlaskConical } from 'lucide-react'

export default function MainLayout() {
  const { demoMode, status } = useAuth()
  return (
    <div className="flex min-h-screen flex-col">
      {demoMode && (
        <div className="flex items-center justify-center gap-2 border-b border-amber-400/20 bg-gradient-to-r from-amber-500/10 via-violet-500/10 to-amber-500/10 px-3 py-1.5 text-center text-[11px] text-amber-200/90">
          <FlaskConical className="h-3.5 w-3.5 shrink-0" />
          <span><strong>DEMO MODE</strong> · Sample data, {status.payments === 'simulated' ? 'simulated payments (no real charges)' : 'live payments'}, and {status.ai === 'gemini' ? 'Gemini AI' : 'KALA predefined assistant'}. Data persists locally in the demo database.</span>
        </div>
      )}
      <Navbar />
      <main className="flex-1"><Outlet /></main>
      <Footer />
      <KalaChat />
    </div>
  )
}
