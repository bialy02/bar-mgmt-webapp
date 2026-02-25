import React, { useEffect, useState } from 'react'
import api from '../api'

function StatCard({ icon, label, value, color }) {
  return (
    <div className={`stat-card stat-${color}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-body">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [stats, setStats] = useState({ orders: 0, reservations: 0, menu: 0, inventory: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.getElementById('page-title').textContent = 'Dashboard'
    Promise.all([
      api.get('/orders'),
      api.get('/reservations'),
      api.get('/menu'),
      api.get('/inventory'),
    ]).then(([o, r, m, i]) => {
      setStats({
        orders: o.data.length,
        reservations: r.data.length,
        menu: m.data.length,
        inventory: i.data.length,
      })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <div className="stats-grid">
        <StatCard icon="🍹" label="Zamówienia" value={loading ? '…' : stats.orders} color="blue" />
        <StatCard icon="📅" label="Rezerwacje" value={loading ? '…' : stats.reservations} color="green" />
        <StatCard icon="📋" label="Pozycje menu" value={loading ? '…' : stats.menu} color="orange" />
        <StatCard icon="📦" label="Artykuły magazynowe" value={loading ? '…' : stats.inventory} color="purple" />
      </div>

      <div className="dashboard-panels">
        <div className="panel">
          <div className="panel-header">
            <h3>Ostatnie zamówienia</h3>
            <a href="/orders" className="btn btn-sm btn-outline">Zobacz wszystkie →</a>
          </div>
          <RecentOrders />
        </div>
        <div className="panel">
          <div className="panel-header">
            <h3>Dzisiejsze rezerwacje</h3>
            <a href="/reservations" className="btn btn-sm btn-outline">Zobacz wszystkie →</a>
          </div>
          <TodayReservations />
        </div>
      </div>
    </div>
  )
}

function RecentOrders() {
  const [orders, setOrders] = useState([])
  useEffect(() => { api.get('/orders').then(r => setOrders(r.data.slice(0, 5))).catch(() => {}) }, [])
  if (!orders.length) return <p className="empty-state">Brak zamówień</p>
  return (
    <table className="table">
      <thead><tr><th>ID</th><th>Stolik</th><th>Status</th><th>Kwota</th></tr></thead>
      <tbody>
        {orders.map(o => (
          <tr key={o.id}>
            <td className="mono">{o.id?.slice(0, 8)}…</td>
            <td>{o.tableId?.slice(0, 8) ?? '—'}…</td>
            <td><span className={`badge badge-${statusColor(o.status)}`}>{o.status}</span></td>
            <td>{o.totalGross} zł</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function TodayReservations() {
  const [res, setRes] = useState([])
  useEffect(() => { api.get('/reservations').then(r => setRes(r.data.slice(0, 5))).catch(() => {}) }, [])
  if (!res.length) return <p className="empty-state">Brak rezerwacji na dziś</p>
  return (
    <table className="table">
      <thead><tr><th>Gość</th><th>Osoby</th><th>Od</th><th>Do</th></tr></thead>
      <tbody>
        {res.map(r => (
          <tr key={r.id}>
            <td>{r.customerName}</td>
            <td>{r.partySize}</td>
            <td>{r.startTime ? new Date(r.startTime).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
            <td>{r.endTime ? new Date(r.endTime).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const statusColor = s => ({ NEW: 'blue', PREPARING: 'orange', READY: 'green', SERVED: 'teal', CANCELLED: 'red', PAID: 'gray' }[s] || 'gray')

