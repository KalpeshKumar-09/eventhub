import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../lib/api'
import { formatDate, formatTime } from '../lib/format'
import { Alert, Button, EmptyState, PageLoader, StatusBadge } from '../components/ui'

export default function Events() {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/events').then((r) => setEvents(r.data.events)).catch((e) => setError(errorMessage(e)))
  }, [])

  if (error) return <Alert>{error}</Alert>
  if (!events) return <PageLoader />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My events</h1>
        <Button to="/events/new">+ Create event</Button>
      </div>

      {events.length === 0 ? (
        <EmptyState title="You have no events yet" text="Create an event, design its page and start collecting registrations." action={<Button to="/events/new">Create your first event</Button>} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <Link key={e._id} to={`/events/${e._id}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
              <div className="aspect-[2/1] bg-gradient-to-br from-indigo-500 to-purple-500">
                {e.banner && <img src={e.banner} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold">{e.name}</h2>
                  <StatusBadge event={e} />
                </div>
                <p className="text-sm text-slate-500">{formatDate(e.date)} · {formatTime(e.startTime)} · {e.mode === 'online' ? 'Online' : e.venue || 'Venue TBA'}</p>
                <p className="text-sm font-medium text-indigo-600">{e.registrationCount} registrations</p>
                {e.takenDown && <p className="text-xs font-medium text-red-600">Taken down by platform admin</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
