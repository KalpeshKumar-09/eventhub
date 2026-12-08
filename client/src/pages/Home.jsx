import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { org } = useAuth()
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <span className="flex items-center gap-2 text-xl font-bold text-indigo-600">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-white">E</span>EventHub
        </span>
        <nav className="flex gap-3 text-sm">
          {org ? (
            <Link to="/dashboard" className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white">Dashboard</Link>
          ) : (
            <>
              <Link to="/login" className="px-3 py-2 font-medium text-slate-700">Log in</Link>
              <Link to="/register" className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white">Get started</Link>
            </>
          )}
        </nav>
      </header>
      <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:py-28">
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
          Launch your event page <span className="text-indigo-600">in minutes</span>
        </h1>
        <p className="mt-6 text-lg text-slate-600">
          Create events, design a beautiful landing page without code, build your registration form and manage every participant from one dashboard.
        </p>
        <div className="mt-10 flex justify-center gap-3">
          <Link to="/register" className="rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white shadow hover:bg-indigo-700">Create free account</Link>
          <Link to="/login" className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-medium">Log in</Link>
        </div>
      </section>
    </div>
  )
}
