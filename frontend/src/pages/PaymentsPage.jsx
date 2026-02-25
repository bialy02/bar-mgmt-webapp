import React, { useEffect, useState } from 'react'
import api from '../api'

const METHOD_LABELS = { CASH: '💵 Gotówka', CARD: '💳 Karta', BLIK: '📱 BLIK', TRANSFER: '🏦 Przelew', OTHER: '🔄 Inne' }
const STATUS_COLORS = { PENDING: 'orange', COMPLETED: 'green', FAILED: 'red', REFUNDED: 'gray' }

export default function PaymentsPage() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.getElementById('page-title').textContent = 'Płatności'
    api.get('/payments').then(r => setPayments(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const total = payments.filter(p => p.status === 'COMPLETED').reduce((s, p) => s + Number(p.amountGross || 0), 0)

  return (
    <div>
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 24 }}>
        <div className="stat-card stat-green">
          <div className="stat-icon">✅</div>
          <div className="stat-body">
            <div className="stat-value">{total.toFixed(2)} zł</div>
            <div className="stat-label">Zrealizowane</div>
          </div>
        </div>
        <div className="stat-card stat-orange">
          <div className="stat-icon">⏳</div>
          <div className="stat-body">
            <div className="stat-value">{payments.filter(p => p.status === 'PENDING').length}</div>
            <div className="stat-label">Oczekujące</div>
          </div>
        </div>
        <div className="stat-card stat-blue">
          <div className="stat-icon">💳</div>
          <div className="stat-body">
            <div className="stat-value">{payments.length}</div>
            <div className="stat-label">Łącznie transakcji</div>
          </div>
        </div>
      </div>

      {loading ? <div className="loading-state">Ładowanie…</div> : (
        <div className="panel">
          <table className="table">
            <thead>
              <tr><th>Zamówienie</th><th>Metoda</th><th>Kwota</th><th>Status</th><th>Data</th></tr>
            </thead>
            <tbody>
              {payments.length === 0 && <tr><td colSpan={5} className="empty-state">Brak płatności</td></tr>}
              {payments.map(p => (
                <tr key={p.id}>
                  <td className="mono">{p.orderId?.slice(0, 8)}…</td>
                  <td>{METHOD_LABELS[p.method] || p.method}</td>
                  <td><strong>{Number(p.amountGross).toFixed(2)} {p.currency || 'PLN'}</strong></td>
                  <td><span className={`badge badge-${STATUS_COLORS[p.status] || 'gray'}`}>{p.status}</span></td>
                  <td>{p.paidAt ? new Date(p.paidAt).toLocaleString('pl-PL') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

