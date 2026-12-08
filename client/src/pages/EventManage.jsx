import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../lib/api'
import { formatDate, formatTime } from '../lib/format'
import { Alert, Button, Card, PageLoader, StatusBadge } from '../components/ui'

// Event home for the organizer: status, public link, actions, next steps.
export default function EventManage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [copied, setCopied] = useState(false)

  const load = () =>
    api.get(`/events/${id}`).then((r) => setData(r.data)).catch((e) => setError(errorMessage(e)))
  useEffect(() => { load() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function act(action, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return
    setBusy(action)
    setError('')
    try {
      if (action === 'delete') {
        await api.delete(`/events/${id}`)
        return navigate('/events')
      }
      await api.patch(`/events/${id}/status`, { action })
      await load()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy('')
    }
  }

  if (!data) return error ? <Alert>{error}</Alert> : <PageLoader />
  const { event, tickets, state } = data
  const publicUrl = `${window.location.origin}/event/${event.slug}`
  const cancelled = event.status === 'cancelled'

  const steps = [
    { to: `/events/${id}/edit`, title: 'Event details', text: 'Name, date, venue, media', done: true },
    { to: `/events/${id}/landing`, title: 'Landing page', text: 'Sections, colors, template', done: event.landing?.sections?.length > 0 },
    { to: `/events/${id}/form`, title: 'Registration form', text: `${event.formFields.length} fields`, done: event.formFields.length > 0 },
    { to: `/events/${id}/tickets`, title: 'Tickets & capacity', text: `${tickets.length} categories`, done: tickets.length > 0 },
  ]

  return (
    <div className="space-y-6">
      {params.get('created') && (
        <Alert type="success">Event created! Next, design the landing page, set up the form and add ticket categories, then publish.</Alert>
      )}
      <Alert>{error}</Alert>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/events" className="text-sm text-slate-500 hover:text-indigo-600">← My events</Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">{event.name}</h1>
            <StatusBadge event={event} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {formatDate(event.date)} · {formatTime(event.startTime)} – {formatTime(event.endTime)} · {event.mode === 'online' ? 'Online' : event.venue}
          </p>
          {event.takenDown && <p className="mt-1 text-sm font-medium text-red-600">This event was taken down by the platform admin.</p>}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" to={`/events/${id}/preview`}>Preview</Button>
          {!cancelled && (event.status === 'published' ? (
            <Button variant="secondary" loading={busy === 'unpublish'} onClick={() => act('unpublish')}>Unpublish</Button>
          ) : (
            <Button loading={busy === 'publish'} onClick={() => act('publish')}>Publish</Button>
          ))}
        </div>
      </div>

      {event.status === 'published' && (
        <Card className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Public link</p>
            <a href={publicUrl} target="_blank" rel="noreferrer" className="break-all text-sm text-indigo-600">{publicUrl}</a>
          </div>
          <Button variant="secondary" onClick={() => { navigator.clipboard.writeText(publicUrl); setCopied(true) }}>
            {copied ? 'Copied!' : 'Copy link'}
          </Button>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <Link key={s.to} to={s.to} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow">
            <p className="text-xs font-medium text-indigo-600">Step {i + 1}</p>
            <p className="font-semibold">{s.title}</p>
            <p className="text-sm text-slate-500">{s.text}</p>
          </Link>
        ))}
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Registrations</p>
            <p className="text-sm text-slate-500">
              {event.registrationCount} registered
              {state.seatsLeft !== null && ` · ${state.seatsLeft} seats left`}
              {' · '}{state.open ? <span className="text-green-600">Open</span> : <span className="text-amber-600">{state.reason}</span>}
            </p>
          </div>
          <Button to={`/events/${id}/participants`}>View participants</Button>
        </div>
      </Card>

      <Card className="space-y-3">
        <p className="font-semibold">Event actions</p>
        <div className="flex flex-wrap gap-2">
          {!cancelled && (event.registrationsClosed ? (
            <Button variant="secondary" loading={busy === 'open'} onClick={() => act('open')}>Reopen registrations</Button>
          ) : (
            <Button variant="secondary" loading={busy === 'close'} onClick={() => act('close')}>Close registrations</Button>
          ))}
          {!cancelled && (
            <Button variant="secondary" loading={busy === 'cancel'} onClick={() => act('cancel', 'Cancel this event? Registrations will stop and this cannot be undone.')}>
              Cancel event
            </Button>
          )}
          <Button variant="danger" loading={busy === 'delete'} onClick={() => act('delete', 'Delete this event and ALL its registrations permanently?')}>
            Delete event
          </Button>
        </div>
      </Card>
    </div>
  )
}
