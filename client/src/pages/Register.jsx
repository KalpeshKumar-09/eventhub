import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { EMAIL_RE, PHONE_RE } from '../lib/format'
import AuthShell from '../components/AuthShell'
import ImagePicker from '../components/ImagePicker'
import { Alert, Button, Field, Input, Textarea } from '../components/ui'

// Same rules the server checks, so users see errors before submitting.
function validate(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Organization name is required'
  if (!EMAIL_RE.test(f.email)) e.email = 'Enter a valid email'
  if (!PHONE_RE.test(f.phone)) e.phone = 'Enter a valid phone number'
  if (f.password.length < 8) e.password = 'Password must be at least 8 characters'
  if (f.password !== f.confirm) e.confirm = 'Passwords do not match'
  return e
}

export default function Register() {
  const { org, saveSession } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '', description: '' })
  const [logo, setLogo] = useState(null)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (org) return <Navigate to="/dashboard" replace />
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    const errs = validate(form)
    setErrors(errs)
    if (Object.keys(errs).length) return

    // multipart/form-data because the logo file is sent too
    const body = new FormData()
    for (const k of ['name', 'email', 'phone', 'password', 'description']) body.append(k, form[k])
    if (logo) body.append('logo', logo)

    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/auth/register', body)
      saveSession(data)
      navigate('/dashboard')
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Create your organization" subtitle="Start publishing events in minutes">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Alert>{error}</Alert>
        <div className="flex items-center gap-4">
          <div className="w-20 shrink-0">
            <ImagePicker deferred value={logo} onChange={setLogo} label="Logo" aspect="aspect-square" />
          </div>
          <div className="flex-1">
            <Field label="Organization name" required error={errors.name}>
              <Input value={form.name} onChange={set('name')} />
            </Field>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" required error={errors.email}>
            <Input type="email" value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Phone" required error={errors.phone}>
            <Input type="tel" value={form.phone} onChange={set('phone')} />
          </Field>
          <Field label="Password" required error={errors.password}>
            <Input type="password" value={form.password} onChange={set('password')} />
          </Field>
          <Field label="Confirm password" required error={errors.confirm}>
            <Input type="password" value={form.confirm} onChange={set('confirm')} />
          </Field>
        </div>
        <Field label="About your organization">
          <Textarea rows={3} value={form.description} onChange={set('description')} />
        </Field>
        <Button className="w-full" loading={loading}>Create account</Button>
        <p className="text-center text-sm text-slate-500">
          Already registered? <Link to="/login" className="font-medium text-indigo-600">Log in</Link>
        </p>
      </form>
    </AuthShell>
  )
}
