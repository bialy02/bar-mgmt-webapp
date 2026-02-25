import React, { useEffect, useState } from 'react'
import api from '../api'

const STATUS_COLORS = { PENDING: 'orange', CONFIRMED: 'green', CANCELLED: 'red', NO_SHOW: 'gray', COMPLETED: 'teal' }

export default function ReservationsPage() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    document.getElementById('page-title').textContent = 'Rezerwacje'
    fetchReservations()
  }, [])

  const fetchReservations = () => {
    setLoading(true)
    api.get('/reservations').then(r => setReservations(r.data)).catch(() => {}).finally(() => setLoading(false))
  }

  const fmt = dt => dt ? new Date(dt).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' }) : '—'

  return (
    <div>
      <div className="page-actions">
        <div />
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Nowa rezerwacja</button>
      </div>

      {loading ? <div className="loading-state">Ładowanie…</div> : (
        <div className="panel">
          <table className="table">
            <thead>
              <tr>
                <th>Gość</th>
                <th>Telefon</th>
                <th>Email</th>
                <th>Osoby</th>
                <th>Od</th>
                <th>Do</th>
                <th>Status</th>
                <th>Notatki</th>
              </tr>
            </thead>
            <tbody>
              {reservations.length === 0 && (
                <tr><td colSpan={8} className="empty-state">Brak rezerwacji</td></tr>
              )}
              {reservations.map(r => (
                <tr key={r.id}>
                  <td><strong>{r.customerName}</strong></td>
                  <td>{r.customerPhone || '—'}</td>
                  <td>{r.customerEmail || '—'}</td>
                  <td className="text-center">{r.partySize}</td>
                  <td>{fmt(r.startTime)}</td>
                  <td>{fmt(r.endTime)}</td>
                  <td><span className={`badge badge-${STATUS_COLORS[r.status] || 'gray'}`}>{r.status || 'PENDING'}</span></td>
                  <td>{r.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && <NewReservationModal onClose={() => setShowModal(false)} onSaved={fetchReservations} />}
    </div>
  )
}

function NewReservationModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    customerName: '', customerPhone: '', customerEmail: '',
    partySize: 2, startTime: '', endTime: '', notes: ''
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async e => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.post('/reservations', {
        ...form,
        partySize: parseInt(form.partySize),
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
      })
      onSaved()
      onClose()
    } catch (err) {
      setError('Błąd zapisu: ' + (err.response?.data?.message || err.message))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Nowa rezerwacja</h3>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label>Imię i nazwisko *</label>
            <input value={form.customerName} onChange={e => set('customerName', e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Telefon</label>
            <input value={form.customerPhone} onChange={e => set('customerPhone', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={form.customerEmail} onChange={e => set('customerEmail', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Liczba osób *</label>
            <input type="number" min="1" value={form.partySize} onChange={e => set('partySize', e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Data i godzina od *</label>
            <input type="datetime-local" value={form.startTime} onChange={e => set('startTime', e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Data i godzina do *</label>
            <input type="datetime-local" value={form.endTime} onChange={e => set('endTime', e.target.value)} required />
          </div>
          <div className="form-group form-group-full">
            <label>Notatki</label>
            <textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={2} />
          </div>
          <div className="modal-actions form-group-full">
            <button type="button" className="btn btn-outline" onClick={onClose}>Anuluj</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Zapisywanie…' : 'Zapisz'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

