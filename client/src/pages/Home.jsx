import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  { icon: '🎨', title: 'No-code landing pages', text: 'Pick a template, change colors and fonts, and arrange sections like schedule, speakers and FAQs.' },
  { icon: '📝', title: 'Custom registration forms', text: 'Ask exactly what you need: text, dropdowns, checkboxes, dates, with built-in validation.' },
  { icon: '🎟️', title: 'Free ticket categories', text: 'General, Student, VIP. Set seats per category and registrations stop when you are full.' },
  { icon: '📊', title: 'Participant dashboard', text: 'Search, filter and export participants to CSV. See registrations grow day by day.' },
  { icon: '📧', title: 'Confirmation emails', text: 'Every participant gets an email and a ticket with a QR code right after registering.' },
  { icon: '🔗', title: 'Shareable public link', text: 'Every event gets a clean link like /event/techfest-2027 that anyone can open.' },
]

const STEPS = ['Create your event', 'Design the page', 'Build the form', 'Publish & share']

export default function Home() {
  const { org } = useAuth()

  return (
    <div className="min-h-screen bg-white">
      {/* Top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <span className="flex items-center gap-2 text-xl font-bold text-indigo-600">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-white">E</span>EventHub
        </span>
        <nav className="flex gap-2 text-sm">
          {org ? (
            <Link to="/dashboard" className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white">Go to dashboard</Link>
          ) : (
            <>
              <Link to="/login" className="px-3 py-2 font-medium text-slate-700 hover:text-indigo-600">Log in</Link>
              <Link to="/register" className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700">Get started</Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-purple-50">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:py-28">
          <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">Free for every organization</span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
            Launch your event page <span className="text-indigo-600">in minutes</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
            Create events, design a landing page without code, collect registrations and manage every participant from one dashboard.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700">Create free account</Link>
            <Link to="/event/techfest-2027" className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:border-indigo-400">See a sample event</Link>
          </div>

          {/* How it works */}
          <ol className="mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step} className="rounded-xl bg-white/80 p-4 text-sm shadow-sm ring-1 ring-slate-200">
                <span className="mx-auto mb-2 grid h-8 w-8 place-items-center rounded-full bg-indigo-600 font-bold text-white">{i + 1}</span>
                <span className="font-medium text-slate-700">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold text-slate-900">Everything you need to run an event</h2>
        <p className="mt-3 text-center text-slate-600">From the first announcement to the final participant list.</p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-2xl">{f.icon}</div>
              <h3 className="mt-4 font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Call to action */}
      <section className="mx-auto mb-20 max-w-5xl px-4">
        <div className="rounded-3xl bg-indigo-600 px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">Ready to publish your first event?</h2>
          <p className="mt-3 text-indigo-100">It takes about five minutes. No credit card, no code.</p>
          <Link to="/register" className="mt-8 inline-block rounded-lg bg-white px-6 py-3 font-semibold text-indigo-700 hover:bg-indigo-50">Get started</Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} EventHub · Built for the Addon Shareware assignment
      </footer>
    </div>
  )
}
