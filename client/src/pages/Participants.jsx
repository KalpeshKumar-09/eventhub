import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errorMessage } from '../lib/api'
import { formatDateTime } from '../lib/format'
import { Alert, Button, Card, EmptyState, Input, PageLoader, Select, Stat } from '../components/ui'

// Simple bar chart made with divs (no chart library needed).
function RegistrationsChart({ perDay }) {
  if (perDay.length === 0) return <p className="text-sm text-slate-500">No data yet.</p>
  const max = Math.max(...perDay.map((d) => d.count))
  return (
    <div className="flex h-40 items-end gap-1 overflow-x-auto">
      {perDay.map((d) => (
        <div key={d.date} className="flex min-w-8 flex-1 flex-col items-center gap-1" title={`${d.date}: ${d.count}`}>
          <span className="text-xs text-slate-500">{d.count}</span>
          <div className="w-full rounded-t bg-indigo-500" style={{ height: `${(d.count / max) * 100}px` }} />
          <span className="text-[10px] text-slate-400">{d.date.slice(5)}</span>
        </div>
      ))}
    </div>
  )
}

// Popup with every answer of one participant.
function ParticipantDetails({ eventId, regId, onClose }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    api.get(`/events/${eventId}/registrations/${regId}`).then((res) => setData(res.data))
  }, [eventId, regId])

  const showValue = (v) => (Array.isArray(v) ? v.join(', ') : v || '—')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
        {!data ? <PageLoader /> : (
          <>
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold">{data.registration.name}</h2>
                <p className="font-mono text-sm text-slate-500">{data.registration.registrationId}</p>
              </div>
              <button onClick={onClose} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="flex justify-between gap-4 py-2"><dt className="text-slate-500">Ticket</dt><dd className="font-medium">{data.registration.ticketName}</dd></div>
              <div className="flex justify-between gap-4 py-2"><dt className="text-slate-500">Registered</dt><dd>{formatDateTime(data.registration.createdAt)}</dd></div>
              {data.formFields.map((f) => (
                <div key={f.key} className="flex justify-between gap-4 py-2">
                  <dt className="text-slate-500">{f.label}</dt>
                  <dd className="text-right font-medium">{showValue(data.registration.answers[f.key])}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
    </div>
  )
}

export default function Participants() {
  const { id } = useParams()
  const [event, setEvent] = useState(null)
  const [tickets, setTickets] = useState([])
  const [stats, setStats] = useState(null)
  const [registrations, setRegistrations] = useState(null)
  const [filters, setFilters] = useState({ search: '', ticket: '', from: '', to: '' })
  const [selectedId, setSelectedId] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  // Load event info and stats once
  useEffect(() => {
    api.get(`/events/${id}`).then((res) => { setEvent(res.data.event); setTickets(res.data.tickets) }).catch((err) => setError(errorMessage(err)))
    api.get(`/events/${id}/registrations/stats`).then((res) => setStats(res.data))
  }, [id])

  // Reload the list whenever a filter changes (small delay while typing)
  useEffect(() => {
    const timer = setTimeout(() => {
      api.get(`/events/${id}/registrations`, { params: filters })
        .then((res) => setRegistrations(res.data.registrations))
        .catch((err) => setError(errorMessage(err)))
    }, 300)
    return () => clearTimeout(timer)
  }, [id, filters])

  async function exportCsv() {
    setExporting(true)
    try {
      const res = await api.get(`/events/${id}/registrations/export`, { params: filters, responseType: 'blob' })
      // Make the browser download the file
      const url = URL.createObjectURL(res.data)
      const link = document.createElement('a')
      link.href = url
      link.download = `${event.slug}-participants.csv`
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(errorMessage(err))
    }
    setExporting(false)
  }

  if (!event || !stats) return error ? <Alert>{error}</Alert> : <PageLoader />
  const setFilter = (key, value) => setFilters({ ...filters, [key]: value })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/events/${id}`} className="text-sm text-slate-500 hover:text-indigo-600">← {event.name}</Link>
          <h1 className="text-2xl font-semibold">Participants</h1>
        </div>
        <Button variant="secondary" onClick={exportCsv} loading={exporting}>Export CSV</Button>
      </div>
      <Alert>{error}</Alert>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total registrations" value={stats.total} icon="👥" />
        <Stat label="Seats remaining" value={stats.seatsRemaining} icon="💺" color="green" />
        <Stat label="Ticket categories" value={stats.perTicket.length} icon="🎟️" color="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">Registrations per ticket</h2>
          <div className="space-y-3">
            {stats.perTicket.map((t) => (
              <div key={t.name}>
                <div className="mb-1 flex justify-between text-sm"><span>{t.name}</span><span className="text-slate-500">{t.sold} / {t.quantity}</span></div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${(t.sold / t.quantity) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Registrations over time</h2>
          <RegistrationsChart perDay={stats.perDay} />
        </Card>
      </div>

      {/* Search and filters */}
      <Card className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input placeholder="Search name, email or phone" value={filters.search} onChange={(e) => setFilter('search', e.target.value)} />
          <Select value={filters.ticket} onChange={(e) => setFilter('ticket', e.target.value)}>
            <option value="">All tickets</option>
            {tickets.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
          </Select>
          <Input type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} title="Registered from" />
          <Input type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} title="Registered to" />
        </div>

        {registrations === null ? <PageLoader /> : registrations.length === 0 ? (
          <EmptyState title="No participants found" text={stats.total ? 'Try changing the search or filters.' : 'Share the public link to start getting registrations.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500">
                <tr><th className="py-2 pr-4">Name</th><th className="pr-4">Email</th><th className="pr-4">Phone</th><th className="pr-4">Ticket</th><th className="pr-4">Registered</th><th className="pr-4">ID</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((r) => (
                  <tr key={r._id} onClick={() => setSelectedId(r._id)} className="cursor-pointer hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-medium">{r.name}</td>
                    <td className="pr-4">{r.email}</td>
                    <td className="pr-4">{r.phone}</td>
                    <td className="pr-4">{r.ticketName}</td>
                    <td className="whitespace-nowrap pr-4">{formatDateTime(r.createdAt)}</td>
                    <td className="pr-4 font-mono text-xs">{r.registrationId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-500">Showing {registrations.length} · click a row for full details</p>
          </div>
        )}
      </Card>

      {selectedId && <ParticipantDetails eventId={id} regId={selectedId} onClose={() => setSelectedId(null)} />}
    </div>
  )
}
