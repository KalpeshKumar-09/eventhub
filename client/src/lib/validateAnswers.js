import { EMAIL_RE, PHONE_RE } from './format'

// Checks registration answers against the organizer's form fields.
// Returns { fieldKey: 'error message' }. Empty object = all good.
// (The server runs the same checks again.)
export default function validateAnswers(fields, answers) {
  const errors = {}

  for (const field of fields) {
    const value = answers[field.key]
    const isEmpty = value === undefined || value === '' || (Array.isArray(value) && value.length === 0)

    if (isEmpty) {
      if (field.required) errors[field.key] = `${field.label} is required`
      continue
    }

    if (field.type === 'email' && !EMAIL_RE.test(value)) errors[field.key] = 'Enter a valid email'
    if (field.type === 'phone' && !PHONE_RE.test(value)) errors[field.key] = 'Enter a valid phone number'

    if (field.type === 'number') {
      const num = Number(value)
      if (isNaN(num)) errors[field.key] = 'Enter a number'
      else if (field.min != null && num < field.min) errors[field.key] = `Must be at least ${field.min}`
      else if (field.max != null && num > field.max) errors[field.key] = `Must be at most ${field.max}`
    }

    if (field.type === 'text' || field.type === 'textarea') {
      if (field.min != null && value.length < field.min) errors[field.key] = `At least ${field.min} characters`
      if (field.max != null && value.length > field.max) errors[field.key] = `At most ${field.max} characters`
    }
  }

  return errors
}
