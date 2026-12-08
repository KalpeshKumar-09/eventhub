import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import QRCode from 'qrcode'
import api from '../lib/api'
import { formatDate, formatTime } from '../lib/format'
import NotFound from './NotFound'
import { PageLoader } from '../components/ui'

// Confirmation page + downloadable ticket with QR code: /ticket/:registrationId
export default function TicketPage() {
  const { registrationId } = useParams()
  const [params] = useSearchParams()
  const [registration, setRegistration] = useState(null)
  const [qr, setQr] = useState('')
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    api.get(`/public/tickets/${registrationId}`)
      .then((res) => setRegistration(res.data.registration))
      .catch(() => setNotFound(true))
    // The QR code contains the registration ID, so staff can scan it at the gate
    QRCode.toDataURL(registrationId, { width: 220, margin: 1 }).then(setQr)
  }, [registrationId])

  if (notFound) return <NotFound text="Ticket not found." />
  if (!registration) return <PageLoader />

  const event = registration.event
  const color = event.landing?.theme?.primary || '#4f46e5'

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-md space-y-4">
        {params.get('new') && (
          <div className="text-center print:hidden">
            <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-green-100 text-2xl text-green-600">✓</div>
            <h1 className="text-2xl font-bold">You're registered!</h1>
            <p className="text-sm text-slate-500">A confirmation email has been sent to {registration.email}.</p>
          </div>
        )}

        {/* The ticket */}
        <div className="overflow-hidden rounded-2xl bg-white shadow-lg">
          <div className="p-5 text-white" style={{ background: color }}>
            <p className="text-xs uppercase tracking-wider opacity-80">Event ticket</p>
            <h2 className="text-xl font-bold">{event.name}</h2>
            <p className="mt-1 text-sm opacity-90">{formatDate(event.date)} · {formatTime(event.startTime)} – {formatTime(event.endTime)}</p>
            <p className="text-sm opacity-90">{event.mode === 'online' ? 'Online event' : event.venue}</p>
          </div>
          <div className="grid gap-4 border-t-2 border-dashed border-slate-200 p-5 sm:grid-cols-[1fr_auto]">
            <div className="space-y-2 text-sm">
              <div><p className="text-xs text-slate-500">Name</p><p className="font-medium">{registration.name}</p></div>
              <div><p className="text-xs text-slate-500">Ticket</p><p className="font-medium">{registration.ticketName}</p></div>
              <div><p className="text-xs text-slate-500">Registration ID</p><p className="font-mono font-bold">{registration.registrationId}</p></div>
            </div>
            {qr && <img src={qr} alt="QR code" className="mx-auto h-36 w-36" />}
          </div>
        </div>

        <div className="flex gap-3 print:hidden">
          <button onClick={() => window.print()} className="flex-1 rounded-lg px-4 py-2.5 font-medium text-white" style={{ background: color }}>
            Download / Print ticket
          </button>
          {qr && (
            <a href={qr} download={`${registration.registrationId}.png`} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-medium">QR image</a>
          )}
        </div>
        <Link to={`/event/${event.slug}`} className="block text-center text-sm text-slate-500 print:hidden">← Back to event page</Link>
      </div>
    </div>
  )
}
