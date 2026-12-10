import { useEffect, useState } from 'react'
import api, { errorMessage } from '../lib/api'
import { formatDate } from '../lib/format'
import { Alert, Button, Card, Field, Input, PageLoader, Stat } from '../components/ui'

// Admin uses its own token, stored separately from the organizer token.
const adminApi = (method, url, body) =>
  api({ method, url, data: body, headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` } })

function AdminLogin({ onLogin }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await api.post('/admin/login', form)
      localStorage.setItem('adminToken', res.data.token)
      onLogin()
    } catch (err) {
      setError(errorMessage(err))
    }
    setLoading(false)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8">
        <h1 className="text-xl font-semibold">Platform admin</h1>
        <Alert>{error}</Alert>
        <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Password"><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        <Button className="w-full" loading={loading}>Log in</Button>
      </form>
    </div>
  )
}

export default function Admin() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem('adminToken'))
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('organizations')
  const [error, setError] = useState('')

  async function load() {
    try {
      const res = await adminApi('get', '/admin/overview')
      setData(res.data)
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) logout()
      else setError(errorMessage(err))
    }
  }

  useEffect(() => {
    if (loggedIn) load()
  }, [loggedIn])

  function logout() {
    localStorage.removeItem('adminToken')
    setLoggedIn(false)
    setData(null)
  }

  async function toggleOrg(org) {
    await adminApi('patch', `/admin/organizations/${org._id}`, { isActive: !org.isActive })
    load()
  }
  async function toggleEvent(event) {
    if (!event.takenDown && !window.confirm(`Take down "${event.name}"? Its public page will stop working.`)) return
    await adminApi('patch', `/admin/events/${event._id}`, { takenDown: !event.takenDown })
    load()
  }

  if (!loggedIn) return <AdminLogin onLogin={() => setLoggedIn(true)} />
  if (!data) return error ? <div className="p-6"><Alert>{error}</Alert></div> : <PageLoader />

  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <span className="font-semibold">EventHub Admin</span>
          <button onClick={logout} className="text-sm text-slate-300 hover:text-white">Log out</button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Organizations" value={data.stats.organizations} icon="🏢" />
          <Stat label="Events" value={data.stats.events} icon="📅" color="green" />
          <Stat label="Total registrations" value={data.stats.registrations} icon="👥" color="amber" />
        </div>

        <div className="flex gap-2">
          {['organizations', 'events'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${tab === t ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'}`}>
              {t}
            </button>
          ))}
        </div>

        <Card className="overflow-x-auto">
          {tab === 'organizations' ? (
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500"><tr><th className="py-2 pr-4">Name</th><th className="pr-4">Email</th><th className="pr-4">Phone</th><th className="pr-4">Joined</th><th className="pr-4">Status</th><th></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.organizations.map((org) => (
                  <tr key={org._id}>
                    <td className="py-2.5 pr-4 font-medium">{org.name}</td>
                    <td className="pr-4">{org.email}</td>
                    <td className="pr-4">{org.phone}</td>
                    <td className="pr-4">{formatDate(org.createdAt)}</td>
                    <td className="pr-4">{org.isActive ? <span className="text-green-600">Active</span> : <span className="text-red-600">Deactivated</span>}</td>
                    <td className="text-right">
                      <Button variant={org.isActive ? 'secondary' : 'primary'} onClick={() => toggleOrg(org)}>{org.isActive ? 'Deactivate' : 'Activate'}</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500"><tr><th className="py-2 pr-4">Event</th><th className="pr-4">Organization</th><th className="pr-4">Date</th><th className="pr-4">Status</th><th className="pr-4">Registrations</th><th></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.events.map((ev) => (
                  <tr key={ev._id}>
                    <td className="py-2.5 pr-4 font-medium">
                      {ev.status === 'published' && !ev.takenDown ? <a href={`/event/${ev.slug}`} target="_blank" rel="noreferrer" className="text-indigo-600">{ev.name}</a> : ev.name}
                    </td>
                    <td className="pr-4">{ev.organization?.name}</td>
                    <td className="pr-4">{formatDate(ev.date)}</td>
                    <td className="pr-4 capitalize">{ev.takenDown ? <span className="text-red-600">Taken down</span> : ev.status}</td>
                    <td className="pr-4">{ev.registrationCount}</td>
                    <td className="text-right">
                      <Button variant={ev.takenDown ? 'primary' : 'danger'} onClick={() => toggleEvent(ev)}>{ev.takenDown ? 'Restore' : 'Take down'}</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </main>
    </div>
  )
}
