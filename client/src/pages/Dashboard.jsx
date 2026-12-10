import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../lib/api'
import { formatDate, formatDateTime, formatTime } from '../lib/format'
import { Alert, Button, Card, EmptyState, PageLoader, Stat, StatusBadge } from '../components/ui'
import { useAuth } from '../context/AuthContext'

function EventRow({ event }) {
  return (
    <Link to={`/events/${event._id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-slate-50">
      <div className="h-12 w-16 shrink-0 overflow-hidden rounded-md bg-indigo-100">
        {event.banner && <img src={event.banner} alt="" className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{event.name}</p>
        <p className="text-xs text-slate-500">{formatDate(event.date)} · {formatTime(event.startTime)}</p>
      </div>
      <div className="text-right">
        <StatusBadge event={event} />
        <p className="mt-1 text-xs text-slate-500">{event.registrationCount} registered</p>
      </div>
    </Link>
  )
}

export default function Dashboard() {
  const { org } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/dashboard').then((r) => setData(r.data)).catch((e) => setError(errorMessage(e)))
  }, [])

  if (error) return <Alert>{error}</Alert>
  if (!data) return <PageLoader />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Hello, {org.name}</h1>
          <p className="text-sm text-slate-500">Here is how your events are doing.</p>
        </div>
        <Button to="/events/new">+ Create event</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total events" value={data.stats.totalEvents} icon="📅" />
        <Stat label="Active events" value={data.stats.activeEvents} icon="🟢" color="green" />
        <Stat label="Total registrations" value={data.stats.totalRegistrations} icon="👥" color="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">Upcoming events</h2>
          {data.upcomingEvents.length ? (
            data.upcomingEvents.map((e) => <EventRow key={e._id} event={e} />)
          ) : (
            <EmptyState title="No upcoming events" text="Create your first event to get started." action={<Button to="/events/new">Create event</Button>} />
          )}
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold">Recent registrations</h2>
          {data.recentRegistrations.length ? (
            <ul className="divide-y divide-slate-100">
              {data.recentRegistrations.map((r) => (
                <li key={r._id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{r.name}</p>
                    <p className="truncate text-xs text-slate-500">{r.event?.name} · {r.ticketName}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{formatDateTime(r.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No registrations yet" text="They will show up here as people register." />
          )}
        </Card>
      </div>

      <Card>
        <h2 className="mb-3 font-semibold">Past events</h2>
        {data.pastEvents.length ? (
          <div className="grid gap-1 md:grid-cols-2">{data.pastEvents.map((e) => <EventRow key={e._id} event={e} />)}</div>
        ) : (
          <p className="text-sm text-slate-500">No past events yet.</p>
        )}
      </Card>
    </div>
  )
}
