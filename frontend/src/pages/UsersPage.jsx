import React, { useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const ROLE_LABEL = { ADMIN: '👑 Admin', EMPLOYEE: '👷 Pracownik' }
const ROLE_COLOR = { ADMIN: 'badge-orange', EMPLOYEE: 'badge-blue' }

export default function UsersPage() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    document.getElementById('page-title').textContent = 'Użytkownicy'
    fetchUsers()
  }, [])

  const fetchUsers = () => {
    setLoading(true)
    api.get('/users').then(r => setUsers(r.data)).catch(() => {}).finally(() => setLoading(false))
  }

  const handleDeactivate = async (id, active) => {
    if (!window.confirm(active ? 'Dezaktywować tego użytkownika?' : 'Aktywować tego użytkownika?')) return
    try {
      await api.patch(`/users/${id}`, { isActive: !active })
      fetchUsers()
    } catch (e) {
      alert('Błąd: ' + (e.response?.data?.message || e.message))
    }
  }

  const filtered = users.filter(u =>
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.fullName?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div className="page-actions">
        <input
          className="search-input"
          placeholder="🔍 Szukaj użytkownika…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button className="btn btn-primary" onClick={() => { setEditUser(null); setShowModal(true) }}>
          + Dodaj użytkownika
        </button>
      </div>

      {loading ? <div className="loading-state">Ładowanie…</div> : (
        <div className="panel">
          <table className="table">
            <thead>
              <tr>
                <th>Imię i nazwisko</th>
                <th>Email</th>
                <th>Rola</th>
                <th>Status</th>
                <th>Akcje</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={5} className="empty-state">Brak użytkowników</td></tr>
              )}
              {filtered.map(u => (
                <tr key={u.id} style={{ opacity: u.isActive ? 1 : 0.5 }}>
                  <td><strong>{u.fullName || '—'}</strong></td>
                  <td className="mono text-sm">{u.email}</td>
                  <td>
                    <span className={`badge ${ROLE_COLOR[u.role] || 'badge-gray'}`}>
                      {ROLE_LABEL[u.role] || u.role}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${u.isActive ? 'badge-green' : 'badge-red'}`}>
                      {u.isActive ? 'Aktywny' : 'Nieaktywny'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => { setEditUser(u); setShowModal(true) }}
                      >✏️ Edytuj</button>
                      {u.id !== me?.id && (
                        <button
                          className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-success'}`}
                          onClick={() => handleDeactivate(u.id, u.isActive)}
                        >
                          {u.isActive ? '🚫 Dezaktywuj' : '✅ Aktywuj'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <UserModal
          user={editUser}
          onClose={() => setShowModal(false)}
          onSaved={fetchUsers}
        />
      )}
    </div>
  )
}

function UserModal({ user, onClose, onSaved }) {
  const isEdit = !!user
  const [form, setForm] = useState({
    email: user?.email || '',
    fullName: user?.fullName || '',
    role: user?.role || 'EMPLOYEE',
    password: '',
    confirmPassword: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async e => {
    e.preventDefault()
    if (!isEdit && !form.password) { setError('Hasło jest wymagane'); return }
    if (form.password && form.password !== form.confirmPassword) {
      setError('Hasła nie są zgodne'); return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        email: form.email,
        fullName: form.fullName,
        role: form.role,
      }
      if (form.password) payload.password = form.password

      if (isEdit) {
        await api.put(`/users/${user.id}`, payload)
      } else {
        await api.post('/users', payload)
      }
      onSaved()
      onClose()
    } catch (err) {
      setError('Błąd: ' + (err.response?.data?.message || err.message))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{isEdit ? '✏️ Edytuj użytkownika' : '➕ Nowy użytkownik'}</h3>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label>Email *</label>
          <input
            type="email"
            value={form.email}
            onChange={e => set('email', e.target.value)}
            required
          />

          <label>Imię i nazwisko</label>
          <input
            value={form.fullName}
            onChange={e => set('fullName', e.target.value)}
          />

          <label>Rola *</label>
          <select value={form.role} onChange={e => set('role', e.target.value)}>
            <option value="EMPLOYEE">👷 Pracownik</option>
            <option value="ADMIN">👑 Administrator</option>
          </select>

          <label>{isEdit ? 'Nowe hasło (zostaw puste aby nie zmieniać)' : 'Hasło *'}</label>
          <input
            type="password"
            value={form.password}
            onChange={e => set('password', e.target.value)}
            required={!isEdit}
            autoComplete="new-password"
          />

          {form.password && (
            <>
              <label>Potwierdź hasło</label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={e => set('confirmPassword', e.target.value)}
                required
              />
            </>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>Anuluj</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Zapisywanie…' : isEdit ? 'Zapisz zmiany' : 'Utwórz'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

