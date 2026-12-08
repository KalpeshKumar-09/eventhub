import { Link } from 'react-router-dom'

export default function NotFound({ text = 'Page not found' }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-5xl font-bold text-indigo-600">404</p>
      <p className="text-slate-600">{text}</p>
      <Link to="/" className="text-sm font-medium text-indigo-600">Go home</Link>
    </div>
  )
}
