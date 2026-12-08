import { useState } from 'react'
import validateAnswers from '../lib/validateAnswers'
import { Field, Input, Select, Textarea } from './ui'

// One input, chosen by field.type.
function FieldInput({ field, value, onChange }) {
  const { type, options = [], placeholder } = field

  if (type === 'textarea') return <Textarea value={value || ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />

  if (type === 'select') {
    return (
      <Select value={value || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select...</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </Select>
    )
  }

  if (type === 'radio') {
    return (
      <div className="flex flex-wrap gap-4 pt-1">
        {options.map((o) => (
          <label key={o} className="flex items-center gap-2 text-sm">
            <input type="radio" checked={value === o} onChange={() => onChange(o)} /> {o}
          </label>
        ))}
      </div>
    )
  }

  if (type === 'checkbox') {
    // Checkbox = many choices allowed, stored as an array
    const selected = value || []
    const toggle = (o) => onChange(selected.includes(o) ? selected.filter((x) => x !== o) : [...selected, o])
    return (
      <div className="flex flex-wrap gap-4 pt-1">
        {options.map((o) => (
          <label key={o} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={selected.includes(o)} onChange={() => toggle(o)} /> {o}
          </label>
        ))}
      </div>
    )
  }

  const htmlType = { email: 'email', phone: 'tel', number: 'number', date: 'date' }[type] || 'text'
  return <Input type={htmlType} value={value || ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
}

// Renders the organizer's registration form and validates it.
// onSubmit(answers) is called only when everything is valid.
// `extra` = anything to show above the submit button (e.g. ticket picker).
export default function DynamicForm({ fields, onSubmit, submitting, submitLabel = 'Register', serverErrors = {}, extra, color = '#4f46e5' }) {
  const [answers, setAnswers] = useState({})
  const [errors, setErrors] = useState({})
  const allErrors = { ...serverErrors, ...errors }

  function setAnswer(key, value) {
    setAnswers({ ...answers, [key]: value })
    setErrors({ ...errors, [key]: undefined }) // clear the error while typing
  }

  function handleSubmit(e) {
    e.preventDefault()
    const found = validateAnswers(fields, answers)
    setErrors(found)
    if (Object.keys(found).length === 0) onSubmit(answers)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {fields.map((field) => (
        <Field key={field.key} label={field.label} required={field.required} error={allErrors[field.key]}>
          <FieldInput field={field} value={answers[field.key]} onChange={(v) => setAnswer(field.key, v)} />
        </Field>
      ))}
      {extra}
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg px-4 py-3 font-semibold text-white disabled:opacity-60"
        style={{ background: color }}
      >
        {submitting ? 'Please wait...' : submitLabel}
      </button>
    </form>
  )
}
