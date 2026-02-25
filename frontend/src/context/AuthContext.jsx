import React, { createContext, useContext, useState, useEffect } from 'react'
import api from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/auth/me')
      .then(r => setUser(r.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (username, password) => {
    const params = new URLSearchParams()
    params.append('username', username)
    params.append('password', password)
    await axios_login(params)
    const r = await api.get('/auth/me')
    setUser(r.data)
    return r.data
  }

  const logout = async () => {
    await api.post('/auth/logout')
    setUser(null)
    window.location.href = '/login'
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

async function axios_login(params) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
    credentials: 'include',
    redirect: 'manual',
  })

  if (response.type === 'opaqueredirect' || response.status === 302 || response.status === 200) {
    const location = response.headers.get('Location') || ''
    if (location.includes('error')) {
      throw new Error('Invalid credentials')
    }
    // logowanie powiodło się (redirect na /dashboard lub status 200)
    return
  }
  if (!response.ok) {
    throw new Error('Invalid credentials')
  }
}

export const useAuth = () => useContext(AuthContext)

