import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage } from '../lib/api'
import EventPage from '../components/landing/EventPage'
import SectionEditor from '../components/landing/SectionEditor'
import ImagePicker from '../components/ImagePicker'
import { Alert, Button, Card, Field, Input, PageLoader, Select } from '../components/ui'

// Section types the organizer can add, with their default title.
const SECTION_TYPES = {
  about: 'About the Event',
  schedule: 'Event Schedule',
  speakers: 'Speakers & Guests',
  sponsors: 'Sponsors',
  venue: 'Venue Details',
  faqs: 'FAQs',
  contact: 'Contact Information',
  gallery: 'Gallery',
}

const FONTS = ['Inter', 'Poppins', 'Playfair Display', 'Roboto Slab']

export default function LandingBuilder() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [landing, setLanding] = useState(null) // the part we are editing
  const [openSectionId, setOpenSectionId] = useState(null)
  const [newSectionType, setNewSectionType] = useState('about')
  const [dragIndex, setDragIndex] = useState(null)
  const [showPreviewOnMobile, setShowPreviewOnMobile] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/events/${id}`)
      .then((res) => {
        setEvent(res.data.event)
        setLanding(res.data.event.landing)
      })
      .catch((err) => setError(errorMessage(err)))
  }, [id])

  if (!landing) return error ? <Alert>{error}</Alert> : <PageLoader />

  const sections = landing.sections

  // ---- helpers to change the landing object ----
  function updateLanding(key, value) {
    setLanding({ ...landing, [key]: value })
    setMessage('')
  }
  function updateTheme(key, value) {
    updateLanding('theme', { ...landing.theme, [key]: value })
  }
  function updateSection(index, changes) {
    const copy = [...sections]
    copy[index] = { ...copy[index], ...changes }
    updateLanding('sections', copy)
  }

  // ---- add / remove / reorder sections ----
  function addSection() {
    const newSection = {
      id: Date.now().toString(),
      type: newSectionType,
      title: SECTION_TYPES[newSectionType],
      visible: true,
      data: {},
    }
    updateLanding('sections', [...sections, newSection])
    setOpenSectionId(newSection.id)
  }
  function removeSection(index) {
    if (!window.confirm('Remove this section?')) return
    updateLanding('sections', sections.filter((_, i) => i !== index))
  }
  // Move section from one position to another (used by buttons and drag-and-drop)
  function moveSection(from, to) {
    if (to < 0 || to >= sections.length) return
    const copy = [...sections]
    const [moved] = copy.splice(from, 1)
    copy.splice(to, 0, moved)
    updateLanding('sections', copy)
  }

  async function save() {
    setSaving(true)
    setError('')
    try {
      await api.put(`/events/${id}/landing`, { ...landing, banner: event.banner, logo: event.logo })
      setMessage('Saved!')
      return true
    } catch (err) {
      setError(errorMessage(err))
      return false
    } finally {
      setSaving(false)
    }
  }

  async function saveAndPreview() {
    if (await save()) navigate(`/events/${id}/preview`)
  }

  const highlightsText = (landing.highlights || []).join('\n')

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/events/${id}`} className="text-sm text-slate-500 hover:text-indigo-600">← {event.name}</Link>
          <h1 className="text-2xl font-semibold">Landing page builder</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {message && <span className="text-sm text-green-600">{message}</span>}
          <Button variant="secondary" className="lg:hidden" onClick={() => setShowPreviewOnMobile(!showPreviewOnMobile)}>
            {showPreviewOnMobile ? 'Edit' : 'Live preview'}
          </Button>
          <Button variant="secondary" onClick={saveAndPreview}>Full preview</Button>
          <Button onClick={save} loading={saving}>Save</Button>
        </div>
      </div>
      <Alert>{error}</Alert>

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        {/* ================= LEFT: EDITOR ================= */}
        <div className={`space-y-4 ${showPreviewOnMobile ? 'hidden lg:block' : ''}`}>
          <Card className="space-y-4">
            <h2 className="font-semibold">Template & style</h2>
            <div className="grid grid-cols-2 gap-2">
              {['classic', 'modern'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => updateLanding('template', t)}
                  className={`rounded-lg border p-3 text-sm capitalize ${landing.template === t ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-700' : 'border-slate-300'}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Main color">
                <input type="color" value={landing.theme.primary} onChange={(e) => updateTheme('primary', e.target.value)} className="h-10 w-full cursor-pointer rounded" />
              </Field>
              <Field label="Background">
                <input type="color" value={landing.theme.background} onChange={(e) => updateTheme('background', e.target.value)} className="h-10 w-full cursor-pointer rounded" />
              </Field>
              <Field label="Text">
                <input type="color" value={landing.theme.text} onChange={(e) => updateTheme('text', e.target.value)} className="h-10 w-full cursor-pointer rounded" />
              </Field>
            </div>
            <Field label="Font">
              <Select value={landing.theme.font} onChange={(e) => updateTheme('font', e.target.value)}>
                {FONTS.map((f) => <option key={f}>{f}</option>)}
              </Select>
            </Field>
          </Card>

          <Card className="space-y-4">
            <h2 className="font-semibold">Header</h2>
            <Field label="Heading">
              <Input value={landing.heading || ''} onChange={(e) => updateLanding('heading', e.target.value)} />
            </Field>
            <Field label="Subheading">
              <Input value={landing.subheading || ''} onChange={(e) => updateLanding('subheading', e.target.value)} />
            </Field>
            <Field label="Highlights" hint="One per line, e.g. '24-hour hackathon'">
              <textarea
                rows={3}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={highlightsText}
                onChange={(e) => updateLanding('highlights', e.target.value.split('\n'))}
              />
            </Field>
            {/* Banner and logo upload */}
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <p className="mb-1 text-sm font-medium text-slate-700">Banner</p>
                <ImagePicker value={event.banner} onChange={(url) => { setEvent({ ...event, banner: url }); setMessage('') }} label="Upload banner" />
              </div>
              <div>
                <p className="mb-1 text-sm font-medium text-slate-700">Logo</p>
                <ImagePicker square value={event.logo} onChange={(url) => { setEvent({ ...event, logo: url }); setMessage('') }} label="Logo" />
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-semibold">Sections</h2>
            <p className="text-xs text-slate-500">Drag to reorder, or use the arrows. Click a section to edit it. Empty sections are hidden on the page.</p>

            {sections.map((section, index) => (
              <div
                key={section.id}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  moveSection(dragIndex, index)
                  setDragIndex(null)
                }}
                className={`rounded-lg border bg-white ${dragIndex === index ? 'opacity-50' : ''} ${openSectionId === section.id ? 'border-indigo-400' : 'border-slate-200'}`}
              >
                {/* Section header row */}
                <div className="flex items-center gap-1 p-2">
                  <span className="cursor-grab px-1 text-slate-400" title="Drag">⋮⋮</span>
                  <button type="button" className="min-w-0 flex-1 truncate text-left text-sm font-medium" onClick={() => setOpenSectionId(openSectionId === section.id ? null : section.id)}>
                    {section.title || SECTION_TYPES[section.type]}
                    {!section.visible && <span className="ml-2 text-xs text-slate-400">(hidden)</span>}
                  </button>
                  <button type="button" className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={index === 0} onClick={() => moveSection(index, index - 1)} title="Move up">↑</button>
                  <button type="button" className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={index === sections.length - 1} onClick={() => moveSection(index, index + 1)} title="Move down">↓</button>
                  <button type="button" className="rounded px-2 py-1 text-red-500 hover:bg-red-50" onClick={() => removeSection(index)} title="Remove">✕</button>
                </div>

                {/* Section editor (only for the open one) */}
                {openSectionId === section.id && (
                  <div className="space-y-3 border-t border-slate-100 p-3">
                    <Field label="Section title">
                      <Input value={section.title} onChange={(e) => updateSection(index, { title: e.target.value })} />
                    </Field>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={section.visible !== false} onChange={(e) => updateSection(index, { visible: e.target.checked })} />
                      Show on page
                    </label>
                    <SectionEditor type={section.type} data={section.data || {}} setData={(data) => updateSection(index, { data })} />
                  </div>
                )}
              </div>
            ))}

            {/* Add a new section */}
            <div className="flex gap-2 pt-2">
              <Select value={newSectionType} onChange={(e) => setNewSectionType(e.target.value)}>
                {Object.entries(SECTION_TYPES).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
              </Select>
              <Button variant="secondary" onClick={addSection}>Add</Button>
            </div>
          </Card>
        </div>

        {/* ================= RIGHT: LIVE PREVIEW ================= */}
        <div className={showPreviewOnMobile ? '' : 'hidden lg:block'}>
          <div className="sticky top-20 overflow-hidden rounded-xl border border-slate-200 shadow-sm">
            <div className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-500">Live preview (not saved until you click Save)</div>
            <div className="h-[75vh] overflow-y-auto">
              <EventPage
                event={{ ...event, landing }}
                registration={<p className="text-center text-sm opacity-60">The registration form will appear here.</p>}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
