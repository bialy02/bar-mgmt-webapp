import React, { useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function InventoryPage() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')
  const isAdmin = user?.role === 'ADMIN'
  useEffect(() => {
    document.getElementById('page-title').textContent = 'Magazyn'
    fetchInventory()
  }, [])

  const fetchInventory = () => {
    setLoading(true)
    api.get('/inventory').then(r => setItems(r.data)).catch(() => {}).finally(() => setLoading(false))
  }

  const filtered = items.filter(i => i.name?.toLowerCase().includes(search.toLowerCase()))

  return (
    <div>
      <div className="page-actions">
        <input
          className="search-input"
          placeholder="🔍 Szukaj artykułu…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Dodaj artykuł</button>
        )}
      </div>

      {loading ? <div className="loading-state">Ładowanie…</div> : (
        <div className="panel">
          <table className="table">
            <thead>
              <tr><th>Nazwa</th><th>SKU</th><th>Jednostka</th><th>Status</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan={4} className="empty-state">Brak artykułów</td></tr>}
              {filtered.map(i => (
                <tr key={i.id}>
                  <td><strong>{i.name}</strong></td>
                  <td className="mono">{i.sku || '—'}</td>
                  <td>{i.unit}</td>
                  <td><span className={`badge ${i.isActive ? 'badge-green' : 'badge-red'}`}>{i.isActive ? 'Aktywny' : 'Nieaktywny'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && <NewInventoryItemModal onClose={() => setShowModal(false)} onSaved={fetchInventory} />}
    </div>
  )
}

function NewInventoryItemModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', unit: 'pcs', sku: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async e => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.post('/inventory', form)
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
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Nowy artykuł magazynowy</h3>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label>Nazwa *</label>
          <input value={form.name} onChange={e => set('name', e.target.value)} required />
          <label>Jednostka</label>
          <select value={form.unit} onChange={e => set('unit', e.target.value)}>
            <option value="pcs">szt. (pcs)</option>
            <option value="ml">ml</option>
            <option value="l">l</option>
            <option value="g">g</option>
            <option value="kg">kg</option>
          </select>
          <label>SKU (opcjonalnie)</label>
          <input value={form.sku} onChange={e => set('sku', e.target.value)} />
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>Anuluj</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Zapisywanie…' : 'Dodaj'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

