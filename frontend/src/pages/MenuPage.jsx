import React, { useEffect, useState, useRef } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function MenuPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [editItem, setEditItem] = useState(null)   // null = nowy, {...} = edytowany
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    document.getElementById('page-title').textContent = 'Menu'
    fetchMenu()
  }, [])

  const fetchMenu = () => {
    setLoading(true)
    api.get('/menu').then(r => setItems(r.data)).catch(() => {}).finally(() => setLoading(false))
  }

  const openNew = () => { setEditItem(null); setShowModal(true) }
  const openEdit = (item) => { setEditItem(item); setShowModal(true) }

  const handleDelete = async (id) => {
    if (!window.confirm('Usunąć pozycję menu?')) return
    try {
      await api.delete(`/menu/${id}`)
      fetchMenu()
    } catch (e) {
      alert('Błąd: ' + (e.response?.data?.message || e.message))
    }
  }

  const toggleAvailable = async (item) => {
    try {
      await api.put(`/menu/${item.id}`, { ...item, isAvailable: !item.isAvailable })
      fetchMenu()
    } catch (e) {
      alert('Błąd: ' + (e.response?.data?.message || e.message))
    }
  }

  const filtered = items.filter(i =>
    i.name?.toLowerCase().includes(search.toLowerCase()) ||
    i.description?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div className="page-actions">
        <input
          className="search-input"
          placeholder="🔍 Szukaj pozycji menu…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {isAdmin && (
          <button className="btn btn-primary" onClick={openNew}>+ Dodaj pozycję</button>
        )}
      </div>

      {!isAdmin && (
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          👁️ Podgląd menu – edycja dostępna tylko dla administratora.
        </div>
      )}

      {loading ? <div className="loading-state">Ładowanie…</div> : (
        <div className="menu-grid">
          {filtered.length === 0 && <p className="empty-state">Brak pozycji menu</p>}
          {filtered.map(item => (
            <MenuCard
              key={item.id}
              item={item}
              isAdmin={isAdmin}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item.id)}
              onToggle={() => toggleAvailable(item)}
            />
          ))}
        </div>
      )}

      {showModal && (
        <MenuItemModal
          item={editItem}
          onClose={() => setShowModal(false)}
          onSaved={fetchMenu}
        />
      )}
    </div>
  )
}

function MenuCard({ item, isAdmin, onEdit, onDelete, onToggle }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const menuRef = useRef(null)
  const timerRef = useRef(null)

  const handleMouseEnter = () => {
    clearTimeout(timerRef.current)
    setHovered(true)
  }
  const handleMouseLeave = () => {
    timerRef.current = setTimeout(() => {
      setHovered(false)
      setMenuOpen(false)
    }, 200)
  }

  // zamknij dropdown po kliknięciu poza
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div
      className={`menu-card ${item.isAvailable ? '' : 'unavailable'}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {isAdmin && (
        <div className="menu-card-actions" ref={menuRef} style={{ opacity: hovered ? 1 : 0 }}>
          <button
            className="menu-card-actions-btn"
            title="Akcje"
            onClick={() => setMenuOpen(o => !o)}
          >⋮</button>
          {menuOpen && (
            <div className="menu-card-dropdown">
              <button onClick={() => { onToggle(); setMenuOpen(false) }}>
                {item.isAvailable ? '🙈 Ukryj' : '👁️ Udostępnij'}
              </button>
              <button onClick={() => { onEdit(); setMenuOpen(false) }}>
                ✏️ Edytuj
              </button>
              <button className="danger" onClick={() => { onDelete(); setMenuOpen(false) }}>
                🗑️ Usuń
              </button>
            </div>
          )}
        </div>
      )}
      <div className="menu-card-body">
        <h4>{item.name}</h4>
        <p className="text-muted">{item.description || 'Brak opisu'}</p>
      </div>
      <div className="menu-card-footer">
        <span className="price">{Number(item.priceGross).toFixed(2)} zł</span>
        <span className={`badge ${item.isAvailable ? 'badge-green' : 'badge-red'}`}>
          {item.isAvailable ? 'Dostępny' : 'Niedostępny'}
        </span>
      </div>
    </div>
  )
}

function MenuItemModal({ item, onClose, onSaved }) {
  const isEdit = !!item
  const [form, setForm] = useState({
    name: item?.name || '',
    description: item?.description || '',
    priceGross: item?.priceGross || '',
    isAvailable: item?.isAvailable ?? true,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async e => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = { ...form, priceGross: parseFloat(form.priceGross) }
      if (isEdit) {
        await api.put(`/menu/${item.id}`, payload)
      } else {
        await api.post('/menu', payload)
      }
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
          <h3>{isEdit ? 'Edytuj pozycję' : 'Nowa pozycja menu'}</h3>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label>Nazwa *</label>
          <input value={form.name} onChange={e => set('name', e.target.value)} required />
          <label>Opis</label>
          <textarea value={form.description} onChange={e => set('description', e.target.value)} rows={2} />
          <label>Cena brutto (zł) *</label>
          <input type="number" step="0.01" min="0" value={form.priceGross}
            onChange={e => set('priceGross', e.target.value)} required />
          <label className="checkbox-label">
            <input type="checkbox" checked={form.isAvailable}
              onChange={e => set('isAvailable', e.target.checked)} />
            Dostępny w zamówieniach
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>Anuluj</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Zapisywanie…' : (isEdit ? 'Zapisz zmiany' : 'Dodaj')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

