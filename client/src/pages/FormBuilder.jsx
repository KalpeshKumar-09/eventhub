import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errorMessage } from '../lib/api'
import DynamicForm from '../components/DynamicForm'
import { Alert, Button, Card, Field, Input, PageLoader, Select } from '../components/ui'

const FIELD_TYPES = {
  text: 'Short text',
  textarea: 'Long text',
  email: 'Email',
  phone: 'Phone',
  number: 'Number',
  select: 'Dropdown',
  radio: 'Radio buttons',
  checkbox: 'Checkboxes',
  date: 'Date',
}

// Ready-made fields the organizer can add with one click.
const PRESET_FIELDS = [
  { label: 'College / University', type: 'text' },
  { label: 'Course / Branch', type: 'text' },
  { label: 'Year of Study', type: 'select', options: ['1st Year', '2nd Year', '3rd Year', '4th Year'] },
  { label: 'Company', type: 'text' },
  { label: 'Designation', type: 'text' },
  { label: 'Age', type: 'number', min: 1, max: 120 },
  { label: 'Gender', type: 'radio', options: ['Male', 'Female', 'Other'] },
  { label: 'Address', type: 'textarea' },
]

const hasOptions = (type) => ['select', 'radio', 'checkbox'].includes(type)

export default function FormBuilder() {
  const { id } = useParams()
  const [event, setEvent] = useState(null)
  const [fields, setFields] = useState([])
  const [openKey, setOpenKey] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/events/${id}`)
      .then((res) => {
        setEvent(res.data.event)
        setFields(res.data.event.formFields)
      })
      .catch((err) => setError(errorMessage(err)))
  }, [id])

  if (!event) return error ? <Alert>{error}</Alert> : <PageLoader />

  // ---- helpers ----
  function changeFields(newFields) {
    setFields(newFields)
    setMessage('')
  }
  function updateField(index, changes) {
    const copy = [...fields]
    copy[index] = { ...copy[index], ...changes }
    changeFields(copy)
  }
  function addField(template) {
    // Each field gets a unique key; answers are saved under this key.
    const newField = { key: 'field_' + Date.now(), required: false, options: [], ...template }
    changeFields([...fields, newField])
    setOpenKey(newField.key)
  }
  function removeField(index) {
    changeFields(fields.filter((_, i) => i !== index))
  }
  function moveField(from, to) {
    if (to < 0 || to >= fields.length) return
    const copy = [...fields]
    const [moved] = copy.splice(from, 1)
    copy.splice(to, 0, moved)
    changeFields(copy)
  }

  async function save() {
    // Remove empty options, then quick checks (the server checks again)
    const cleanFields = fields.map((f) => ({ ...f, options: (f.options || []).map((o) => o.trim()).filter(Boolean) }))
    for (const f of cleanFields) {
      if (!f.label.trim()) return setError('Every field needs a label')
      if (hasOptions(f.type) && f.options.length === 0) return setError(`"${f.label}" needs at least one option`)
    }
    setSaving(true)
    setError('')
    try {
      await api.put(`/events/${id}/form`, { formFields: cleanFields })
      setFields(cleanFields)
      setMessage('Saved!')
    } catch (err) {
      setError(errorMessage(err))
    }
    setSaving(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/events/${id}`} className="text-sm text-slate-500 hover:text-indigo-600">← {event.name}</Link>
          <h1 className="text-2xl font-semibold">Registration form</h1>
        </div>
        <div className="flex items-center gap-3">
          {message && <span className="text-sm text-green-600">{message}</span>}
          <Button onClick={save} loading={saving}>Save form</Button>
        </div>
      </div>
      <Alert>{error}</Alert>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ================= LEFT: FIELD LIST ================= */}
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="font-semibold">Fields</h2>

            {fields.map((field, index) => (
              <div key={field.key} className={`rounded-lg border ${openKey === field.key ? 'border-indigo-400' : 'border-slate-200'}`}>
                <div className="flex items-center gap-1 p-2">
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpenKey(openKey === field.key ? null : field.key)}>
                    <span className="text-sm font-medium">{field.label || 'Untitled'}</span>
                    {field.required && <span className="text-red-500"> *</span>}
                    <span className="ml-2 text-xs text-slate-400">{FIELD_TYPES[field.type]}</span>
                  </button>
                  <button type="button" className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={index === 0} onClick={() => moveField(index, index - 1)}>↑</button>
                  <button type="button" className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={index === fields.length - 1} onClick={() => moveField(index, index + 1)}>↓</button>
                  {field.system ? (
                    <span className="px-2 text-xs text-slate-400" title="Needed for confirmation email">locked</span>
                  ) : (
                    <button type="button" className="rounded px-2 py-1 text-red-500 hover:bg-red-50" onClick={() => removeField(index)}>✕</button>
                  )}
                </div>

                {openKey === field.key && (
                  <div className="space-y-3 border-t border-slate-100 p-3">
                    <Field label="Label">
                      <Input value={field.label} onChange={(e) => updateField(index, { label: e.target.value })} />
                    </Field>

                    {/* Built-in fields keep their type */}
                    {!field.system && (
                      <Field label="Type">
                        <Select value={field.type} onChange={(e) => updateField(index, { type: e.target.value })}>
                          {Object.entries(FIELD_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </Select>
                      </Field>
                    )}

                    {hasOptions(field.type) && (
                      <Field label="Options" hint="One option per line">
                        <textarea
                          rows={4}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          value={(field.options || []).join('\n')}
                          onChange={(e) => updateField(index, { options: e.target.value.split('\n') })}
                          onBlur={() => updateField(index, { options: field.options.map((o) => o.trim()).filter(Boolean) })}
                        />
                      </Field>
                    )}

                    {['text', 'textarea', 'number'].includes(field.type) && (
                      <div className="grid grid-cols-2 gap-3">
                        <Field label={field.type === 'number' ? 'Min value' : 'Min length'}>
                          <Input type="number" value={field.min ?? ''} onChange={(e) => updateField(index, { min: e.target.value === '' ? null : Number(e.target.value) })} />
                        </Field>
                        <Field label={field.type === 'number' ? 'Max value' : 'Max length'}>
                          <Input type="number" value={field.max ?? ''} onChange={(e) => updateField(index, { max: e.target.value === '' ? null : Number(e.target.value) })} />
                        </Field>
                      </div>
                    )}

                    <Field label="Placeholder">
                      <Input value={field.placeholder || ''} onChange={(e) => updateField(index, { placeholder: e.target.value })} />
                    </Field>

                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={field.required}
                        disabled={field.key === 'name' || field.key === 'email'}
                        onChange={(e) => updateField(index, { required: e.target.checked })}
                      />
                      Required
                    </label>
                  </div>
                )}
              </div>
            ))}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-semibold">Add a field</h2>
            <div className="flex flex-wrap gap-2">
              {PRESET_FIELDS.map((preset) => (
                <button key={preset.label} type="button" onClick={() => addField(preset)} className="rounded-full border border-slate-300 px-3 py-1 text-sm hover:border-indigo-400 hover:text-indigo-600">
                  + {preset.label}
                </button>
              ))}
            </div>
            <Button variant="secondary" onClick={() => addField({ label: 'New question', type: 'text' })}>+ Custom field</Button>
          </Card>
        </div>

        {/* ================= RIGHT: PREVIEW ================= */}
        <Card>
          <h2 className="mb-4 font-semibold">Preview</h2>
          <DynamicForm
            fields={fields.filter((f) => f.label.trim())}
            submitLabel="Test validation"
            onSubmit={() => alert('All fields are valid!')}
          />
        </Card>
      </div>
    </div>
  )
}
