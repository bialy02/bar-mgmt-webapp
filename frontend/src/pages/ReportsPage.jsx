import React, { useEffect, useState } from 'react'
import api from '../api'

const METHOD_LABEL = {
  CASH: '💵 Gotówka', CARD: '💳 Karta', BLIK: '📱 BLIK',
  TRANSFER: '🏦 Przelew', OTHER: 'Inne'
}

export default function ReportsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.getElementById('page-title').textContent = 'Raporty'
    Promise.all([
      api.get('/orders'),
      api.get('/reservations'),
    ]).then(([o, r]) => {
      const orders = o.data
      const reservations = r.data

      const paidOrders = orders.filter(x => x.status === 'PAID')

      // Przychód całkowity z zamówień PAID
      const revenue = paidOrders.reduce((s, x) => s + Number(x.totalGross || 0), 0)

      // Przychód wg metody płatności (z paidOrders, bo mają paymentMethod)
      const revenueByMethod = paidOrders.reduce((acc, x) => {
        const m = x.paymentMethod || 'OTHER'
        acc[m] = (acc[m] || 0) + Number(x.totalGross || 0)
        return acc
      }, {})

      // Liczba transakcji wg metody
      const countByMethod = paidOrders.reduce((acc, x) => {
        const m = x.paymentMethod || 'OTHER'
        acc[m] = (acc[m] || 0) + 1
        return acc
      }, {})

      // Przychód dzisiaj i w tym tygodniu
      const now = new Date()
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const weekStart = new Date(todayStart)
      weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1) // Pon

      const revenueToday = paidOrders
        .filter(x => x.paidAt && new Date(x.paidAt) >= todayStart)
        .reduce((s, x) => s + Number(x.totalGross || 0), 0)

      const revenueWeek = paidOrders
        .filter(x => x.paidAt && new Date(x.paidAt) >= weekStart)
        .reduce((s, x) => s + Number(x.totalGross || 0), 0)

      const ordersByStatus = orders.reduce((acc, x) => {
        acc[x.status] = (acc[x.status] || 0) + 1
        return acc
      }, {})

      const resByStatus = reservations.reduce((acc, x) => {
        const s = x.status || 'PENDING'
        acc[s] = (acc[s] || 0) + 1
        return acc
      }, {})

      // Ostatnie 10 rozliczeń
      const recentPaid = [...paidOrders]
        .filter(x => x.paidAt)
        .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))
        .slice(0, 10)

      setData({
        orders, reservations, paidOrders,
        revenue, revenueToday, revenueWeek,
        revenueByMethod, countByMethod,
        ordersByStatus, resByStatus,
        recentPaid
      })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading-state">Ładowanie…</div>

  return (
    <div>
      {/* ── Karty KPI ── */}
      <div className="stats-grid">
        <div className="stat-card stat-green">
          <div className="stat-icon">💰</div>
          <div className="stat-body">
            <div className="stat-value">{data?.revenue.toFixed(2)} zł</div>
            <div className="stat-label">Przychód łącznie (PAID)</div>
          </div>
        </div>
        <div className="stat-card stat-teal">
          <div className="stat-icon">📅</div>
          <div className="stat-body">
            <div className="stat-value">{data?.revenueToday.toFixed(2)} zł</div>
            <div className="stat-label">Przychód dzisiaj</div>
          </div>
        </div>
        <div className="stat-card stat-blue">
          <div className="stat-icon">📆</div>
          <div className="stat-body">
            <div className="stat-value">{data?.revenueWeek.toFixed(2)} zł</div>
            <div className="stat-label">Przychód w tym tygodniu</div>
          </div>
        </div>
        <div className="stat-card stat-orange">
          <div className="stat-icon">🍹</div>
          <div className="stat-body">
            <div className="stat-value">{data?.paidOrders.length}</div>
            <div className="stat-label">Rozliczone zamówienia</div>
          </div>
        </div>
        <div className="stat-card stat-purple">
          <div className="stat-icon">📋</div>
          <div className="stat-body">
            <div className="stat-value">{data?.orders.length}</div>
            <div className="stat-label">Zamówienia łącznie</div>
          </div>
        </div>
        <div className="stat-card stat-pink">
          <div className="stat-icon">📅</div>
          <div className="stat-body">
            <div className="stat-value">{data?.reservations.length}</div>
            <div className="stat-label">Rezerwacje</div>
          </div>
        </div>
      </div>

      <div className="dashboard-panels">
        {/* Przychody wg metody płatności */}
        <div className="panel">
          <div className="panel-header"><h3>💳 Przychody wg metody płatności</h3></div>
          <table className="table">
            <thead>
              <tr><th>Metoda</th><th>Transakcji</th><th className="text-right">Przychód</th></tr>
            </thead>
            <tbody>
              {Object.entries(data?.revenueByMethod || {})
                .sort((a, b) => b[1] - a[1])
                .map(([m, amount]) => (
                  <tr key={m}>
                    <td>{METHOD_LABEL[m] || m}</td>
                    <td><span className="badge badge-blue">{data.countByMethod[m] || 0}</span></td>
                    <td className="text-right"><strong>{Number(amount).toFixed(2)} zł</strong></td>
                  </tr>
                ))}
              {Object.keys(data?.revenueByMethod || {}).length === 0 && (
                <tr><td colSpan={3} className="empty-state">Brak rozliczonych zamówień</td></tr>
              )}
              {Object.keys(data?.revenueByMethod || {}).length > 0 && (
                <tr className="total-row">
                  <td><strong>SUMA</strong></td>
                  <td><strong>{data?.paidOrders.length}</strong></td>
                  <td className="text-right"><strong>{data?.revenue.toFixed(2)} zł</strong></td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Zamówienia wg statusu */}
        <div className="panel">
          <div className="panel-header"><h3>🍹 Zamówienia wg statusu</h3></div>
          <table className="table">
            <thead><tr><th>Status</th><th>Liczba</th></tr></thead>
            <tbody>
              {Object.entries(data?.ordersByStatus || {})
                .sort((a, b) => b[1] - a[1])
                .map(([s, c]) => (
                  <tr key={s}><td>{s}</td><td><strong>{c}</strong></td></tr>
                ))}
              {Object.keys(data?.ordersByStatus || {}).length === 0 && (
                <tr><td colSpan={2} className="empty-state">Brak danych</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Rezerwacje wg statusu */}
        <div className="panel">
          <div className="panel-header"><h3>📅 Rezerwacje wg statusu</h3></div>
          <table className="table">
            <thead><tr><th>Status</th><th>Liczba</th></tr></thead>
            <tbody>
              {Object.entries(data?.resByStatus || {})
                .sort((a, b) => b[1] - a[1])
                .map(([s, c]) => (
                  <tr key={s}><td>{s}</td><td><strong>{c}</strong></td></tr>
                ))}
              {Object.keys(data?.resByStatus || {}).length === 0 && (
                <tr><td colSpan={2} className="empty-state">Brak danych</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Ostatnie rozliczenia */}
        <div className="panel" style={{ gridColumn: '1 / -1' }}>
          <div className="panel-header"><h3>🕐 Ostatnie rozliczenia</h3></div>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Stolik</th>
                <th>Metoda</th>
                <th className="text-right">Kwota</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentPaid || []).length === 0 && (
                <tr><td colSpan={5} className="empty-state">Brak rozliczonych zamówień</td></tr>
              )}
              {(data?.recentPaid || []).map(o => (
                <tr key={o.id}>
                  <td className="mono text-sm">#{o.id?.slice(0, 8)}</td>
                  <td>{o.tableId ? o.tableId.slice(0, 8) + '…' : '—'}</td>
                  <td>
                    {o.paymentMethod
                      ? <span className="badge badge-green">{METHOD_LABEL[o.paymentMethod] || o.paymentMethod}</span>
                      : '—'}
                  </td>
                  <td className="text-right"><strong>{Number(o.totalGross || 0).toFixed(2)} zł</strong></td>
                  <td className="text-sm text-muted">{new Date(o.paidAt).toLocaleString('pl-PL')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

