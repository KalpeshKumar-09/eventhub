import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import api, { errorMessage } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import AuthShell from '../components/AuthShell'
import { Alert, Button, Field, Input } from '../components/ui'

export default function Login() {
  const { org, saveSession } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (org) return <Navigate to="/dashboard" replace />

  async function submit(e) {
    e.preventDefault()
    if (!form.email || !form.password) return setError('Enter your email and password')
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/auth/login', form)
      saveSession(data)
      navigate('/dashboard')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage your events">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Alert>{error}</Alert>
        <Field label="Email">
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoFocus />
        </Field>
        <Field label="Password">
          <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Button className="w-full" loading={loading}>Log in</Button>
        <p className="text-center text-sm text-slate-500">
          New organization? <Link to="/register" className="font-medium text-indigo-600">Create an account</Link>
        </p>
      </form>
    </AuthShell>
  )
}
