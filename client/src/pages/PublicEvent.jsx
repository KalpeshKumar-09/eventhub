import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../lib/api'
import EventPage from '../components/landing/EventPage'
import DynamicForm from '../components/DynamicForm'
import NotFound from './NotFound'
import { Alert, PageLoader } from '../components/ui'

// Public page: /event/:slug  (no login needed)
export default function PublicEvent() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [ticketId, setTicketId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [serverErrors, setServerErrors] = useState({})

  useEffect(() => {
    api.get(`/public/events/${slug}`)
      .then((res) => setData(res.data))
      .catch(() => setNotFound(true))
  }, [slug])

  if (notFound) return <NotFound text="This event does not exist or is not published." />
  if (!data) return <PageLoader />

  const { event, tickets, status } = data
  const color = event.landing?.theme?.primary || '#4f46e5'

  async function register(answers) {
    if (!ticketId) return setError('Please choose a ticket')
    setSubmitting(true)
    setError('')
    try {
      const res = await api.post(`/public/events/${slug}/register`, { ticketId, answers })
      navigate(`/ticket/${res.data.registrationId}?new=1`)
    } catch (err) {
      setError(errorMessage(err))
      setServerErrors(fieldErrors(err))
    }
    setSubmitting(false)
  }

  // What to show in the "Register" area of the page
  let registration
  if (!status.open) {
    registration = <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center font-medium text-amber-800">{status.reason}</div>
  } else {
    registration = (
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm sm:p-6">
        <p className="mb-4 text-center text-sm text-slate-500">{status.seatsLeft} seats remaining</p>
        <DynamicForm
          fields={event.formFields}
          color={color}
          submitting={submitting}
          serverErrors={serverErrors}
          submitLabel="Complete registration"
          onSubmit={register}
          extra={
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Choose your ticket <span className="text-red-500">*</span></p>
              <div className="space-y-2">
                {tickets.map((t) => (
                  <label
                    key={t._id}
                    className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 ${t.seatsLeft === 0 ? 'cursor-not-allowed opacity-50' : ''}`}
                    style={ticketId === t._id ? { borderColor: color, background: color + '0f' } : undefined}
                  >
                    <span className="flex items-center gap-3">
                      <input type="radio" disabled={t.seatsLeft === 0} checked={ticketId === t._id} onChange={() => { setTicketId(t._id); setError('') }} />
                      <span>
                        <span className="block font-medium">{t.name} · Free</span>
                        {t.description && <span className="block text-xs text-slate-500">{t.description}</span>}
                      </span>
                    </span>
                    <span className="text-xs text-slate-500">{t.seatsLeft === 0 ? 'Sold out' : `${t.seatsLeft} left`}</span>
                  </label>
                ))}
              </div>
              {/* Error shown right above the button so the visitor sees it */}
              {error && <div className="mt-4"><Alert>{error}</Alert></div>}
            </div>
          }
        />
      </div>
    )
  }

  return <EventPage event={event} registration={registration} />
}
