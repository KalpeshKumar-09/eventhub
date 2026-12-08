import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errorMessage } from '../lib/api'
import { toDateTimeInput } from '../lib/format'
import { Alert, Button, Card, EmptyState, Field, Input, PageLoader } from '../components/ui'

const emptyTicket = { name: '', description: '', quantity: 100 }

export default function Tickets() {
  const { id } = useParams()
  const [event, setEvent] = useState(null)
  const [tickets, setTickets] = useState([])
  const [settings, setSettings] = useState({ maxRegistrations: 0, registrationStart: '', registrationEnd: '' })
  const [ticketForm, setTicketForm] = useState(emptyTicket)
  const [editingId, setEditingId] = useState(null) // null = adding a new ticket
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      const res = await api.get(`/events/${id}`)
      const ev = res.data.event
      setEvent(ev)
      setTickets(res.data.tickets)
      setSettings({
        maxRegistrations: ev.maxRegistrations || 0,
        registrationStart: toDateTimeInput(ev.registrationStart),
        registrationEnd: toDateTimeInput(ev.registrationEnd),
      })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  useEffect(() => {
    load()
  }, [id])

  // Runs an API call and shows a success message or the error.
  async function run(apiCall, successText) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await apiCall()
      setMessage(successText)
      await load()
      return true
    } catch (err) {
      setError(errorMessage(err))
      return false
    } finally {
      setBusy(false)
    }
  }

  function saveSettings(e) {
    e.preventDefault()
    run(() => api.put(`/events/${id}/settings`, {
      maxRegistrations: Number(settings.maxRegistrations) || 0,
      // datetime-local has no timezone, so convert to a full date here
      registrationStart: settings.registrationStart ? new Date(settings.registrationStart) : null,
      registrationEnd: settings.registrationEnd ? new Date(settings.registrationEnd) : null,
    }), 'Settings saved')
  }

  async function saveTicket(e) {
    e.preventDefault()
    if (!ticketForm.name.trim()) return setError('Ticket name is required')
    if (Number(ticketForm.quantity) < 1) return setError('Quantity must be at least 1')

    const ok = await run(
      () => (editingId ? api.put(`/events/${id}/tickets/${editingId}`, ticketForm) : api.post(`/events/${id}/tickets`, ticketForm)),
      editingId ? 'Ticket updated' : 'Ticket added',
    )
    if (ok) {
      setTicketForm(emptyTicket)
      setEditingId(null)
    }
  }

  function startEdit(ticket) {
    setEditingId(ticket._id)
    setTicketForm({ name: ticket.name, description: ticket.description, quantity: ticket.quantity })
  }

  function deleteTicket(ticket) {
    if (window.confirm(`Delete "${ticket.name}"?`)) run(() => api.delete(`/events/${id}/tickets/${ticket._id}`), 'Ticket deleted')
  }

  if (!event) return error ? <Alert>{error}</Alert> : <PageLoader />

  const totalSeats = tickets.reduce((sum, t) => sum + t.quantity, 0)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link to={`/events/${id}`} className="text-sm text-slate-500 hover:text-indigo-600">← {event.name}</Link>
        <h1 className="text-2xl font-semibold">Tickets & capacity</h1>
        <p className="text-sm text-slate-500">All tickets are free. Categories control who can register and how many.</p>
      </div>

      <Alert>{error}</Alert>
      <Alert type="success">{message}</Alert>

      {/* ---------- Ticket categories ---------- */}
      <Card className="space-y-4">
        <h2 className="font-semibold">Ticket categories</h2>

        {tickets.length === 0 ? (
          <EmptyState title="No ticket categories yet" text="Add at least one (e.g. General) to be able to publish." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500">
                <tr>
                  <th className="py-2">Name</th>
                  <th>Seats</th>
                  <th>Booked</th>
                  <th>Left</th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <tr key={t._id}>
                    <td className="py-3">
                      <p className="font-medium">{t.name}</p>
                      <p className="text-xs text-slate-500">{t.description}</p>
                    </td>
                    <td>{t.quantity}</td>
                    <td>{t.sold}</td>
                    <td>{t.quantity - t.sold}</td>
                    <td className="space-x-3 text-right">
                      <button className="text-indigo-600" onClick={() => startEdit(t)}>Edit</button>
                      <button className="text-red-600" onClick={() => deleteTicket(t)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-500">Total seats across categories: {totalSeats}</p>
          </div>
        )}

        {/* Add / edit form */}
        <form onSubmit={saveTicket} className="grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-[1fr_1fr_120px_auto] sm:items-end">
          <Field label="Name" required>
            <Input value={ticketForm.name} onChange={(e) => setTicketForm({ ...ticketForm, name: e.target.value })} placeholder="Student Pass" />
          </Field>
          <Field label="Description">
            <Input value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} placeholder="Valid college ID needed" />
          </Field>
          <Field label="Seats" required>
            <Input type="number" min="1" value={ticketForm.quantity} onChange={(e) => setTicketForm({ ...ticketForm, quantity: e.target.value })} />
          </Field>
          <div className="flex gap-2">
            <Button loading={busy}>{editingId ? 'Update' : 'Add'}</Button>
            {editingId && <Button type="button" variant="ghost" onClick={() => { setEditingId(null); setTicketForm(emptyTicket) }}>Cancel</Button>}
          </div>
        </form>
      </Card>

      {/* ---------- Registration settings ---------- */}
      <Card>
        <form onSubmit={saveSettings} className="space-y-4">
          <h2 className="font-semibold">Registration settings</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Max registrations (event)" hint="0 = only limited by ticket seats">
              <Input type="number" min="0" value={settings.maxRegistrations} onChange={(e) => setSettings({ ...settings, maxRegistrations: e.target.value })} />
            </Field>
            <Field label="Registration opens" hint="Empty = open immediately">
              <Input type="datetime-local" value={settings.registrationStart} onChange={(e) => setSettings({ ...settings, registrationStart: e.target.value })} />
            </Field>
            <Field label="Registration closes" hint="Empty = until you close it">
              <Input type="datetime-local" value={settings.registrationEnd} onChange={(e) => setSettings({ ...settings, registrationEnd: e.target.value })} />
            </Field>
          </div>
          <Button loading={busy}>Save settings</Button>
        </form>
      </Card>
    </div>
  )
}
