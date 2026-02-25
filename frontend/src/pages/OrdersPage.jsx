import React, { useEffect, useState } from 'react'
import api from '../api'

const STATUS_COLORS = { NEW: 'blue', PREPARING: 'orange', READY: 'green', SERVED: 'teal', CANCELLED: 'red', PAID: 'gray' }
const STATUSES = ['ALL', 'NEW', 'PREPARING', 'READY', 'SERVED', 'PAID', 'CANCELLED']

const METHOD_LABEL = { CASH: '💵 Gotówka', CARD: '💳 Karta', BLIK: '📱 BLIK', TRANSFER: '🏦 Przelew', OTHER: 'Inne' }

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter] = useState('ALL')

  useEffect(() => {
    document.getElementById('page-title').textContent = 'Zamówienia'
    fetchOrders()
  }, [])

  const fetchOrders = () => {
    setLoading(true)
    api.get('/orders').then(r => setOrders(r.data)).catch(() => {}).finally(() => setLoading(false))
  }

  const filtered = filter === 'ALL' ? orders : orders.filter(o => o.status === filter)

  const countOf = s => s === 'ALL' ? orders.length : orders.filter(o => o.status === s).length

  return (
    <div>
      <div className="page-actions">
        <div className="filter-tabs">
          {STATUSES.map(s => (
            <button
              key={s}
              className={`tab ${filter === s ? 'active' : ''}`}
              onClick={() => setFilter(s)}
            >
              {s === 'ALL' ? 'Wszystkie' : s} ({countOf(s)})
            </button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Szybkie zamówienie</button>
      </div>

      {loading ? <div className="loading-state">Ładowanie…</div> : (
        <div className="panel">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Stolik</th>
                <th>Status</th>
                <th className="text-right">Kwota</th>
                <th>Metoda płatności</th>
                <th>Data rozliczenia</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="empty-state">Brak zamówień</td></tr>
              )}
              {filtered.map(o => (
                <tr key={o.id}>
                  <td className="mono text-sm">#{o.id?.slice(0, 8)}</td>
                  <td>{o.tableId ? o.tableId.slice(0, 8) + '…' : '—'}</td>
                  <td>
                    <span className={`badge badge-${STATUS_COLORS[o.status] || 'gray'}`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="text-right"><strong>{Number(o.totalGross || 0).toFixed(2)} zł</strong></td>
                  <td>
                    {o.paymentMethod
                      ? <span className="badge badge-green">{METHOD_LABEL[o.paymentMethod] || o.paymentMethod}</span>
                      : <span className="text-muted">—</span>}
                  </td>
                  <td className="text-sm text-muted">
                    {o.paidAt ? new Date(o.paidAt).toLocaleString('pl-PL') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && <QuickOrderModal onClose={() => setShowModal(false)} onSaved={fetchOrders} />}
    </div>
  )
}

/** Szybkie zamówienie — od razu PAID, z wyborem metody płatności */
function QuickOrderModal({ onClose, onSaved }) {
  const [tables, setTables] = useState([])
  const [tableId, setTableId] = useState('')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('CASH')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/tables').then(r => setTables(r.data)).catch(() => {})
  }, [])

  const handleSubmit = async e => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      // 1) Utwórz zamówienie z podaną kwotą
      const orderRes = await api.post('/orders', {
        tableId: tableId || null,
        itemIds: [],
        totalGross: parseFloat(amount) || 0
      })
      // 2) Od razu rozlicz — POST /pay z metodą płatności
      await api.post(`/orders/${orderRes.data.id}/pay`, { method })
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
          <h3>💳 Szybkie zamówienie (od razu opłacone)</h3>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label>Stolik (opcjonalnie)</label>
          <select value={tableId} onChange={e => setTableId(e.target.value)}>
            <option value="">— bez stolika —</option>
            {tables.map(t => (
              <option key={t.id} value={t.id}>{t.code}{t.location ? ` (${t.location})` : ''}</option>
            ))}
          </select>

          <label>Kwota (zł) *</label>
          <input
            type="number" step="0.01" min="0"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />

          <label>Metoda płatności *</label>
          <div className="payment-method-btns" style={{ marginBottom: '1rem' }}>
            {[
              { value: 'CASH',     label: '💵 Gotówka' },
              { value: 'CARD',     label: '💳 Karta' },
              { value: 'BLIK',     label: '📱 BLIK' },
              { value: 'TRANSFER', label: '🏦 Przelew' },
            ].map(m => (
              <button
                key={m.value}
                type="button"
                className={`btn btn-sm ${method === m.value ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setMethod(m.value)}
              >{m.label}</button>
            ))}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>Anuluj</button>
            <button type="submit" className="btn btn-success" disabled={saving}>
              {saving ? 'Zapisywanie…' : '✅ Utwórz i rozlicz'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
