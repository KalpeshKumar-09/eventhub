import { createContext, useContext, useEffect, useState } from 'react'
import api from '../lib/api'

const AuthContext = createContext(null)

// Keeps the logged-in organization in React state.
export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null)
  const [loading, setLoading] = useState(!!localStorage.getItem('token'))

  useEffect(() => {
    if (!localStorage.getItem('token')) return
    api.get('/auth/me')
      .then(({ data }) => setOrg(data.org))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false))
  }, [])

  const saveSession = ({ token, org }) => {
    localStorage.setItem('token', token)
    setOrg(org)
  }
  const logout = () => {
    localStorage.removeItem('token')
    setOrg(null)
  }

  return (
    <AuthContext.Provider value={{ org, loading, saveSession, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
