import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../lib/api'
import { EMAIL_RE, PHONE_RE, toDateInput } from '../lib/format'
import ImagePicker from '../components/ImagePicker'
import { Alert, Button, Card, Field, Input, PageLoader, Select, Textarea } from '../components/ui'

const CATEGORIES = ['Conference', 'Workshop', 'Hackathon', 'Meetup', 'Seminar', 'Cultural', 'Sports', 'Webinar', 'Other']
const STEP_NAMES = ['Basics', 'Date & place', 'Organizer', 'Media']

const emptyForm = {
  name: '', category: 'Conference', description: '',
  date: '', startTime: '10:00', endTime: '17:00', mode: 'offline', venue: '',
  organizerName: '', contactEmail: '', contactPhone: '',
  banner: '', logo: '', images: [], videoUrl: '',
}

// Check one step of the wizard. Returns an object of errors.
function validateStep(step, form) {
  const errors = {}
  if (step === 0) {
    if (!form.name.trim()) errors.name = 'Event name is required'
  }
  if (step === 1) {
    if (!form.date) errors.date = 'Pick a date'
    if (!form.startTime) errors.startTime = 'Required'
    if (!form.endTime) errors.endTime = 'Required'
    if (form.endTime <= form.startTime) errors.endTime = 'End time must be after start time'
    if (form.mode === 'offline' && !form.venue.trim()) errors.venue = 'Venue is required'
  }
  if (step === 2) {
    if (form.contactEmail && !EMAIL_RE.test(form.contactEmail)) errors.contactEmail = 'Invalid email'
    if (form.contactPhone && !PHONE_RE.test(form.contactPhone)) errors.contactPhone = 'Invalid phone'
  }
  return errors
}

// Used for both "create event" (/events/new) and "edit event" (/events/:id/edit).
export default function EventForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState(emptyForm)
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)

  // When editing, load the event into the form.
  useEffect(() => {
    if (!isEdit) return
    api.get(`/events/${id}`)
      .then((res) => {
        const event = res.data.event
        setForm({ ...emptyForm, ...event, date: toDateInput(event.date) })
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [id, isEdit])

  // Update one field: updateField('name', 'TechFest')
  function updateField(name, value) {
    setForm({ ...form, [name]: value })
  }

  function nextStep() {
    const stepErrors = validateStep(step, form)
    setErrors(stepErrors)
    if (Object.keys(stepErrors).length === 0) setStep(step + 1)
  }

  async function save() {
    // Check every step before saving.
    for (let s = 0; s < STEP_NAMES.length; s++) {
      const stepErrors = validateStep(s, form)
      if (Object.keys(stepErrors).length > 0) {
        setErrors(stepErrors)
        setStep(s)
        return
      }
    }

    setSaving(true)
    setError('')
    try {
      const res = isEdit ? await api.put(`/events/${id}`, form) : await api.post('/events', form)
      // After creating, show a "what next" message on the event page
      navigate(`/events/${res.data.event._id}` + (isEdit ? '' : '?created=1'))
    } catch (err) {
      setError(errorMessage(err))
      setErrors(fieldErrors(err))
    }
    setSaving(false)
  }

  if (loading) return <PageLoader />

  const isLastStep = step === STEP_NAMES.length - 1

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">{isEdit ? 'Edit event details' : 'Create a new event'}</h1>

      {/* Progress bar with step names */}
      <div className="grid grid-cols-4 gap-2">
        {STEP_NAMES.map((name, i) => (
          <div key={name}>
            <div className={`h-1.5 rounded-full ${i <= step ? 'bg-indigo-600' : 'bg-slate-200'}`} />
            <p className={`mt-2 text-xs sm:text-sm ${i === step ? 'font-medium text-indigo-700' : 'text-slate-500'}`}>{name}</p>
          </div>
        ))}
      </div>

      <Alert>{error}</Alert>

      <Card className="space-y-4">
        {/* STEP 1: Basics */}
        {step === 0 && (
          <>
            <Field label="Event name" required error={errors.name}>
              <Input value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="TechFest 2027" />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={(e) => updateField('category', e.target.value)}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Description">
              <Textarea value={form.description} onChange={(e) => updateField('description', e.target.value)} />
            </Field>
          </>
        )}

        {/* STEP 2: Date & place */}
        {step === 1 && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date" required error={errors.date}>
                <Input type="date" value={form.date} onChange={(e) => updateField('date', e.target.value)} />
              </Field>
              <Field label="Start time" required error={errors.startTime}>
                <Input type="time" value={form.startTime} onChange={(e) => updateField('startTime', e.target.value)} />
              </Field>
              <Field label="End time" required error={errors.endTime}>
                <Input type="time" value={form.endTime} onChange={(e) => updateField('endTime', e.target.value)} />
              </Field>
            </div>
            <Field label="Event type">
              <Select value={form.mode} onChange={(e) => updateField('mode', e.target.value)}>
                <option value="offline">In person (offline)</option>
                <option value="online">Online</option>
              </Select>
            </Field>
            <Field label={form.mode === 'online' ? 'Meeting link' : 'Venue / address'} required={form.mode === 'offline'} error={errors.venue}>
              <Input value={form.venue} onChange={(e) => updateField('venue', e.target.value)} />
            </Field>
          </>
        )}

        {/* STEP 3: Organizer & contact */}
        {step === 2 && (
          <>
            <Field label="Organizer name" hint="Leave empty to use your organization name">
              <Input value={form.organizerName} onChange={(e) => updateField('organizerName', e.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Contact email" error={errors.contactEmail}>
                <Input type="email" value={form.contactEmail} onChange={(e) => updateField('contactEmail', e.target.value)} />
              </Field>
              <Field label="Contact phone" error={errors.contactPhone}>
                <Input type="tel" value={form.contactPhone} onChange={(e) => updateField('contactPhone', e.target.value)} />
              </Field>
            </div>
          </>
        )}

        {/* STEP 4: Media */}
        {step === 3 && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <p className="mb-1 text-sm font-medium">Banner</p>
                <ImagePicker value={form.banner} onChange={(url) => updateField('banner', url)} label="Upload banner" />
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Event logo</p>
                <ImagePicker value={form.logo} onChange={(url) => updateField('logo', url)} label="Upload logo" square />
              </div>
            </div>

            <div>
              <p className="mb-1 text-sm font-medium">More images</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {form.images.map((url, index) => (
                  <ImagePicker
                    key={url}
                    value={url}
                    square
                    onChange={() => updateField('images', form.images.filter((_, i) => i !== index))}
                  />
                ))}
                <ImagePicker value="" square label="+ Add" onChange={(url) => updateField('images', [...form.images, url])} />
              </div>
            </div>

            <Field label="Promo video link (YouTube)">
              <Input value={form.videoUrl} onChange={(e) => updateField('videoUrl', e.target.value)} />
            </Field>
          </>
        )}
      </Card>

      {/* Buttons */}
      <div className="flex justify-between">
        {step > 0 ? (
          <Button variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>
        ) : (
          <Button variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
        )}

        {isLastStep ? (
          <Button onClick={save} loading={saving}>{isEdit ? 'Save changes' : 'Create event'}</Button>
        ) : (
          <Button onClick={nextStep}>Next</Button>
        )}
      </div>
    </div>
  )
}
