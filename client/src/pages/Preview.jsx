import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errorMessage } from '../lib/api'
import EventPage from '../components/landing/EventPage'
import DynamicForm from '../components/DynamicForm'
import { Alert, PageLoader } from '../components/ui'

// Full-screen preview of the event page for the organizer (works before publishing).
export default function Preview() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/events/${id}`).then((res) => setData(res.data)).catch((err) => setError(errorMessage(err)))
  }, [id])

  if (error) return <div className="p-6"><Alert>{error}</Alert></div>
  if (!data) return <PageLoader />

  const { event, tickets } = data

  return (
    <div>
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-slate-900 px-4 py-2 text-sm text-white">
        <span>Preview mode · {event.status === 'published' ? 'Published' : 'Not published yet'}</span>
        <div className="flex gap-4">
          <Link to={`/events/${id}/landing`} className="underline">Edit page</Link>
          <Link to={`/events/${id}`} className="underline">Back to event</Link>
        </div>
      </div>
      <EventPage
        event={event}
        registration={
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm">
            <p className="mb-4 text-sm text-slate-500">
              Tickets: {tickets.length ? tickets.map((t) => `${t.name} (${t.quantity - t.sold} left)`).join(', ') : 'none yet'}
            </p>
            <DynamicForm
              fields={event.formFields}
              color={event.landing?.theme?.primary}
              submitLabel="Register (disabled in preview)"
              onSubmit={() => alert('This is a preview. Registration works on the published page.')}
            />
          </div>
        }
      />
    </div>
  )
}
