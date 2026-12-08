import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PageLoader } from './ui'

// Shell for every organizer page. Redirects to login if not signed in.
export default function AppLayout() {
  const { org, loading, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  if (loading) return <PageLoader />
  if (!org) return <Navigate to="/login" replace />

  const link = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link to="/dashboard" className="flex items-center gap-2 text-lg font-bold text-indigo-600">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-white">E</span>
            EventHub
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/dashboard" className={link}>Dashboard</NavLink>
            <NavLink to="/events" end className={link}>My Events</NavLink>
            <NavLink to="/events/new" className={link}>+ New Event</NavLink>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {org.logo && <img src={org.logo} alt="" className="h-8 w-8 rounded-full object-cover" />}
            <span className="text-sm font-medium">{org.name}</span>
            <button onClick={logout} className="text-sm text-slate-500 hover:text-red-600">Log out</button>
          </div>

          <button className="rounded-lg p-2 md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {menuOpen && (
          <nav className="space-y-1 border-t border-slate-100 px-4 py-3 md:hidden" onClick={() => setMenuOpen(false)}>
            <NavLink to="/dashboard" className={link}>Dashboard</NavLink>
            <NavLink to="/events" end className={link}>My Events</NavLink>
            <NavLink to="/events/new" className={link}>+ New Event</NavLink>
            <button onClick={logout} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600">
              Log out ({org.name})
            </button>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 md:py-8">
        <Outlet />
      </main>
    </div>
  )
}
