import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { Layout, RequireAuth } from './components/layout/Layout'
import Home from './pages/Home'
import Explore from './pages/Explore'
import Categories from './pages/Categories'
import CategoryPage from './pages/CategoryPage'
import Creators from './pages/Creators'
import CreatorProfile from './pages/CreatorProfile'
import ArtworkDetail from './pages/ArtworkDetail'
import Search from './pages/Search'
import Membership from './pages/Membership'
import About from './pages/About'
import BecomeCreator from './pages/BecomeCreator'
import Login from './pages/Login'
import Signup from './pages/Signup'
import UserDashboard from './pages/UserDashboard'
import CreatorStudio from './pages/CreatorStudio'
import AdminDashboard from './pages/AdminDashboard'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/category/:id" element={<CategoryPage />} />
              <Route path="/creators" element={<Creators />} />
              <Route path="/creator/:id" element={<CreatorProfile />} />
              <Route path="/art/:id" element={<ArtworkDetail />} />
              <Route path="/search" element={<Search />} />
              <Route path="/membership" element={<Membership />} />
              <Route path="/about" element={<About />} />
              <Route path="/become-creator" element={<BecomeCreator />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/dashboard" element={<RequireAuth><UserDashboard /></RequireAuth>} />
              <Route path="/studio" element={<RequireAuth roles={['creator', 'admin']}><CreatorStudio /></RequireAuth>} />
              <Route path="/admin" element={<RequireAuth roles={['admin']}><AdminDashboard /></RequireAuth>} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
