import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../lib/api'
import { EMAIL_RE, PHONE_RE, toDateInput } from '../lib/format'
import ImagePicker from '../components/ImagePicker'
import { Alert, Button, Card, Field, Input, PageLoader, Select, Textarea } from '../components/ui'

const CATEGORIES = ['Conference', 'Workshop', 'Hackathon', 'Meetup', 'Seminar', 'Cultural', 'Sports', 'Webinar', 'Other']

const STEPS = [
  { title: 'Basics', fields: ['name', 'category', 'description'] },
  { title: 'Date & place', fields: ['date', 'startTime', 'endTime', 'mode', 'venue'] },
  { title: 'Organizer', fields: ['organizerName', 'contactEmail', 'contactPhone'] },
  { title: 'Media', fields: ['banner', 'logo', 'images', 'videoUrl'] },
]

const empty = {
  name: '', category: 'Conference', description: '', date: '', startTime: '10:00', endTime: '17:00',
  mode: 'offline', venue: '', organizerName: '', contactEmail: '', contactPhone: '',
  banner: '', logo: '', images: [], videoUrl: '',
}

// Client-side checks per step (the server checks again).
function validateStep(step, f) {
  const e = {}
  if (step === 0 && !f.name.trim()) e.name = 'Event name is required'
  if (step === 1) {
    if (!f.date) e.date = 'Pick a date'
    if (!f.startTime) e.startTime = 'Required'
    if (!f.endTime) e.endTime = 'Required'
    if (f.startTime && f.endTime && f.endTime <= f.startTime) e.endTime = 'End time must be after start time'
    if (f.mode === 'offline' && !f.venue.trim()) e.venue = 'Venue is required for offline events'
  }
  if (step === 2) {
    if (f.contactEmail && !EMAIL_RE.test(f.contactEmail)) e.contactEmail = 'Invalid email'
    if (f.contactPhone && !PHONE_RE.test(f.contactPhone)) e.contactPhone = 'Invalid phone'
  }
  return e
}

export default function EventForm() {
  const { id } = useParams() // present when editing
  const navigate = useNavigate()
  const [form, setForm] = useState(empty)
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(!!id)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!id) return
    api.get(`/events/${id}`)
      .then(({ data }) => {
        const ev = data.event
        const next = { ...empty }
        for (const k of Object.keys(empty)) if (ev[k] !== undefined && ev[k] !== null) next[k] = ev[k]
        next.date = toDateInput(ev.date)
        setForm(next)
      })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false))
  }, [id])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const setValue = (k) => (v) => setForm({ ...form, [k]: v })

  function goTo(target) {
    // Moving forward requires the current step to be valid.
    if (target > step) {
      const errs = validateStep(step, form)
      setErrors(errs)
      if (Object.keys(errs).length) return
    }
    setStep(target)
  }

  async function save() {
    for (let s = 0; s < STEPS.length; s++) {
      const errs = validateStep(s, form)
      if (Object.keys(errs).length) {
        setErrors(errs)
        return setStep(s)
      }
    }
    setSaving(true)
    setError('')
    try {
      const { data } = id ? await api.put(`/events/${id}`, form) : await api.post('/events', form)
      navigate(`/events/${data.event._id}${id ? '' : '?created=1'}`)
    } catch (err) {
      const fe = fieldErrors(err)
      setErrors(fe)
      setError(errorMessage(err))
      const badStep = STEPS.findIndex((s) => s.fields.some((f) => fe[f]))
      if (badStep >= 0) setStep(badStep)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <PageLoader />
  const last = step === STEPS.length - 1

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">{id ? 'Edit event details' : 'Create a new event'}</h1>

      {/* Step indicator */}
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button type="button" onClick={() => goTo(i)} className="w-full text-left">
              <div className={`h-1.5 rounded-full ${i <= step ? 'bg-indigo-600' : 'bg-slate-200'}`} />
              <p className={`mt-2 text-xs font-medium sm:text-sm ${i === step ? 'text-indigo-700' : 'text-slate-500'}`}>
                <span className="hidden sm:inline">{i + 1}. </span>{s.title}
              </p>
            </button>
          </li>
        ))}
      </ol>

      <Alert>{error}</Alert>

      <Card className="space-y-4">
        {step === 0 && (
          <>
            <Field label="Event name" required error={errors.name}>
              <Input value={form.name} onChange={set('name')} placeholder="TechFest 2027" autoFocus />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={set('category')}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Short description" hint="Shown on event cards and in the About section by default.">
              <Textarea value={form.description} onChange={set('description')} />
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date" required error={errors.date}>
                <Input type="date" value={form.date} onChange={set('date')} />
              </Field>
              <Field label="Start time" required error={errors.startTime}>
                <Input type="time" value={form.startTime} onChange={set('startTime')} />
              </Field>
              <Field label="End time" required error={errors.endTime}>
                <Input type="time" value={form.endTime} onChange={set('endTime')} />
              </Field>
            </div>
            <Field label="Event type">
              <div className="flex gap-3">
                {['offline', 'online'].map((m) => (
                  <label key={m} className={`flex-1 cursor-pointer rounded-lg border px-4 py-3 text-sm capitalize ${form.mode === m ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300'}`}>
                    <input type="radio" className="sr-only" checked={form.mode === m} onChange={() => setForm({ ...form, mode: m })} />
                    {m === 'offline' ? 'In person' : 'Online'}
                  </label>
                ))}
              </div>
            </Field>
            <Field label={form.mode === 'online' ? 'Meeting link / platform' : 'Venue / address'} required={form.mode === 'offline'} error={errors.venue}>
              <Input value={form.venue} onChange={set('venue')} placeholder={form.mode === 'online' ? 'Google Meet link (shared after registration)' : 'Main Auditorium, ABC College, Pune'} />
            </Field>
          </>
        )}

        {step === 2 && (
          <>
            <Field label="Organizer name" hint="Defaults to your organization name.">
              <Input value={form.organizerName} onChange={set('organizerName')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Contact email" error={errors.contactEmail} hint="Defaults to your account email.">
                <Input type="email" value={form.contactEmail} onChange={set('contactEmail')} />
              </Field>
              <Field label="Contact phone" error={errors.contactPhone}>
                <Input type="tel" value={form.contactPhone} onChange={set('contactPhone')} />
              </Field>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Field label="Banner" hint="Wide image, about 1600x800." />
                <ImagePicker value={form.banner} onChange={setValue('banner')} label="Upload banner" />
              </div>
              <div>
                <Field label="Event logo" />
                <ImagePicker value={form.logo} onChange={setValue('logo')} label="Upload logo" aspect="aspect-square" />
              </div>
            </div>
            <div>
              <Field label="More images (gallery)" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {form.images.map((url, i) => (
                  <ImagePicker key={url + i} value={url} onChange={() => setValue('images')(form.images.filter((_, j) => j !== i))} aspect="aspect-square" />
                ))}
                {form.images.length < 8 && (
                  <ImagePicker value="" onChange={(url) => url && setValue('images')([...form.images, url])} label="+ Add" aspect="aspect-square" />
                )}
              </div>
            </div>
            <Field label="Promo video link (YouTube)">
              <Input value={form.videoUrl} onChange={set('videoUrl')} placeholder="https://youtube.com/watch?v=..." />
            </Field>
          </>
        )}
      </Card>

      <div className="flex justify-between">
        <Button variant="secondary" onClick={() => (step ? setStep(step - 1) : navigate(-1))}>
          {step ? 'Back' : 'Cancel'}
        </Button>
        <div className="flex gap-2">
          {id && !last && <Button variant="secondary" onClick={save} loading={saving}>Save</Button>}
          {last ? (
            <Button onClick={save} loading={saving}>{id ? 'Save changes' : 'Create event'}</Button>
          ) : (
            <Button onClick={() => goTo(step + 1)}>Next</Button>
          )}
        </div>
      </div>
    </div>
  )
}
