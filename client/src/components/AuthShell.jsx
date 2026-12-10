import { Link } from 'react-router-dom'

// Two-column layout for login and signup: brand panel on the left (desktop only), form on the right.
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: brand panel */}
      <div className="hidden flex-col justify-between bg-gradient-to-br from-indigo-600 to-purple-600 p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-indigo-600">E</span>
          EventHub
        </Link>
        <div>
          <h2 className="text-4xl font-bold leading-tight">Your event, your page,<br />your participants.</h2>
          <ul className="mt-8 space-y-3 text-indigo-100">
            <li>✓ Landing page builder with templates</li>
            <li>✓ Custom registration forms</li>
            <li>✓ Ticket categories and seat limits</li>
            <li>✓ Participant export to CSV</li>
          </ul>
        </div>
        <p className="text-sm text-indigo-200">Free for every organization.</p>
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-6 flex items-center justify-center gap-2 text-xl font-bold text-indigo-600 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-white">E</span>
            EventHub
          </Link>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h1 className="text-2xl font-semibold">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
