import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV = [
  { to: '/dashboard',    icon: '📊', label: 'Dashboard' },
  { to: '/tables',       icon: '🪑', label: 'Stoliki' },
  { to: '/orders',       icon: '🍹', label: 'Zamówienia' },
  { to: '/reservations', icon: '📅', label: 'Rezerwacje' },
  { to: '/menu',         icon: '📋', label: 'Menu' },
  { to: '/payments',     icon: '💳', label: 'Płatności' },
]

const NAV_ADMIN = [
  { to: '/inventory', icon: '📦', label: 'Magazyn' },
  { to: '/reports',   icon: '📈', label: 'Raporty' },
  { to: '/users',     icon: '👥', label: 'Użytkownicy' },
]

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const isAdmin = user?.role === 'ADMIN'

  return (
    <div className={`layout ${sidebarOpen ? 'sidebar-open' : 'sidebar-collapsed'}`}>
      <aside className="sidebar">
        <div className="sidebar-header">
          <span className="logo">🍸</span>
          {sidebarOpen && <span className="logo-text">myBarMenago</span>}
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(o => !o)}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>
        <nav className="sidebar-nav">
          {NAV.map(n => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}
              title={n.label}
            >
              <span className="nav-icon">{n.icon}</span>
              {sidebarOpen && <span className="nav-label">{n.label}</span>}
            </NavLink>
          ))}
          {isAdmin && (
            <>
              {sidebarOpen && <div className="nav-section-label">Admin</div>}
              {NAV_ADMIN.map(n => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}
                  title={n.label}
                >
                  <span className="nav-icon">{n.icon}</span>
                  {sidebarOpen && <span className="nav-label">{n.label}</span>}
                </NavLink>
              ))}
            </>
          )}
        </nav>
        <div className="sidebar-footer">
          <span className="nav-icon">👤</span>
          {sidebarOpen && <span className="user-name">{user?.fullName || user?.email || 'Użytkownik'}</span>}
          <button className="btn-logout" onClick={logout} title="Wyloguj">🚪</button>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="topbar">
          <h1 className="page-title" id="page-title"></h1>
          <div className="topbar-right">
            <span className="badge-role">{user?.role}</span>
          </div>
        </header>
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  )
}

