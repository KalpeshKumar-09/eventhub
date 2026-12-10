// Small reusable UI building blocks used across all pages.
import { Link } from 'react-router-dom'

const btnStyles = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-300',
  secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 disabled:opacity-50',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300',
  ghost: 'text-slate-600 hover:bg-slate-100 disabled:opacity-40',
}

export function Button({ variant = 'primary', loading, children, className = '', to, ...props }) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${btnStyles[variant]} ${className}`
  if (to) return <Link to={to} className={cls}>{children}</Link>
  return (
    <button className={cls} disabled={loading || props.disabled} {...props}>
      {loading && <Spinner small />}
      {children}
    </button>
  )
}

export function Spinner({ small }) {
  return (
    <span
      className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${small ? 'h-4 w-4' : 'h-8 w-8 text-indigo-600'}`}
      role="status"
      aria-label="Loading"
    />
  )
}

export function PageLoader() {
  return <div className="flex justify-center py-24"><Spinner /></div>
}

// Label + input + error message.
export function Field({ label, error, hint, required, children }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1 block text-sm font-medium text-slate-700">
          {label} {required && <span className="text-red-500">*</span>}
        </span>
      )}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  )
}

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'

export const Input = (props) => <input className={inputCls} {...props} />
export const Textarea = (props) => <textarea className={inputCls} rows={4} {...props} />
export const Select = ({ children, ...props }) => <select className={inputCls} {...props}>{children}</select>

export function Alert({ type = 'error', children }) {
  if (!children) return null
  const cls = type === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'
  return <div className={`rounded-lg border px-4 py-3 text-sm ${cls}`}>{children}</div>
}

export function Card({ children, className = '' }) {
  return <div className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-slate-200 px-6 py-12 text-center">
      <p className="font-medium text-slate-700">{title}</p>
      {text && <p className="mt-1 text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

const badgeColors = {
  published: 'bg-green-100 text-green-700',
  draft: 'bg-slate-100 text-slate-600',
  cancelled: 'bg-red-100 text-red-700',
  closed: 'bg-amber-100 text-amber-700',
}

export function StatusBadge({ event }) {
  const key = event.status === 'published' && event.registrationsClosed ? 'closed' : event.status
  const label = key === 'closed' ? 'Registrations closed' : key
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${badgeColors[key]}`}>{label}</span>
}

export function Stat({ label, value, icon, color = 'indigo' }) {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600',
  }
  return (
    <Card className="flex items-center gap-4">
      {icon && <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl ${colors[color]}`}>{icon}</div>}
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-3xl font-semibold">{value}</p>
      </div>
    </Card>
  )
}
