import React, { useEffect, useState, useCallback } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const STATUS_COLOR = {
  NEW: 'blue', PREPARING: 'orange', READY: 'green',
  SERVED: 'teal', CANCELLED: 'red', PAID: 'gray'
}

export default function TablesPage() {
  const { user } = useAuth()
  const [tables, setTables] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeOrder, setActiveOrder] = useState(null)   // { order, table }
  const [menuItems, setMenuItems] = useState([])
  const [showAddTable, setShowAddTable] = useState(false)

  useEffect(() => {
    document.getElementById('page-title').textContent = 'Stoliki'
    fetchAll()
  }, [])

  const fetchAll = useCallback(() => {
    setLoading(true)
    Promise.all([
      api.get('/tables'),
      api.get('/menu'),
    ]).then(([t, m]) => {
      setTables(t.data)
      setMenuItems(m.data.filter(i => i.isAvailable))
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const openOrder = async (table) => {
    try {
      const r = await api.post(`/tables/${table.id}/open-order`)
      setActiveOrder({ order: r.data, table })
    } catch (e) {
      alert('Błąd: ' + (e.response?.data?.message || e.message))
    }
  }

  const refreshOrder = useCallback(() => {
    // Odświeżamy tylko siatkę stolików (kolory zajęty/wolny),
    // NIE resetujemy activeOrder - panel pozostaje bez mrygania
    api.get('/tables').then(r => setTables(r.data)).catch(() => {})
  }, [])

  const closeOrder = () => {
    setActiveOrder(null)
    fetchAll()
  }

  if (loading) return <div className="loading-state">Ładowanie…</div>

  return (
    <div className="tables-page">
      <div className="page-actions">
        <span className="text-muted">{tables.length} stolików</span>
        {user?.role === 'ADMIN' && (
          <button className="btn btn-primary" onClick={() => setShowAddTable(true)}>
            + Dodaj stolik
          </button>
        )}
      </div>

      <div className="tables-grid">
        {tables.length === 0 && (
          <p className="empty-state">Brak stolików. {user?.role === 'ADMIN' ? 'Dodaj pierwszy stolik.' : ''}</p>
        )}
        {tables.map(t => (
          <TableCard
            key={t.id}
            table={t}
            onOpen={() => openOrder(t)}
            isSelected={activeOrder?.table?.id === t.id}
          />
        ))}
      </div>

      {/* Panel aktywnego zamówienia */}
      {activeOrder && (
        <OrderPanel
          order={activeOrder.order}
          table={activeOrder.table}
          menuItems={menuItems}
          onRefresh={refreshOrder}
          onClose={closeOrder}
        />
      )}

      {showAddTable && (
        <AddTableModal
          onClose={() => setShowAddTable(false)}
          onSaved={fetchAll}
        />
      )}
    </div>
  )
}

function TableCard({ table, onOpen, isSelected }) {
  const occupied = !!table.activeOrderId
  return (
    <div
      className={`table-card ${occupied ? 'table-occupied' : 'table-free'} ${isSelected ? 'table-selected' : ''}`}
      onClick={onOpen}
    >
      <div className="table-card-header">
        <span className="table-code">{table.code}</span>
        <span className={`badge ${occupied ? 'badge-orange' : 'badge-green'}`}>
          {occupied ? 'Zajęty' : 'Wolny'}
        </span>
      </div>
      <div className="table-card-body">
        <div>🪑 {table.seats} miejsc</div>
        {table.location && <div>📍 {table.location}</div>}
        {table.activeOrderStatus && (
          <div>
            <span className={`badge badge-${STATUS_COLOR[table.activeOrderStatus] || 'gray'}`}>
              {table.activeOrderStatus}
            </span>
          </div>
        )}
      </div>
      <div className="table-card-footer">
        <button className="btn btn-sm btn-primary" onClick={e => { e.stopPropagation(); onOpen() }}>
          {occupied ? '📋 Otwórz zamówienie' : '➕ Nowe zamówienie'}
        </button>
      </div>
    </div>
  )
}

function OrderPanel({ order, table, menuItems, onRefresh, onClose }) {
  const [items, setItems] = useState([])
  const [loadingItems, setLoadingItems] = useState(true)
  const [total, setTotal] = useState(order.totalGross || 0)
  const [currentStatus, setCurrentStatus] = useState(order.status || 'NEW')
  const [changingStatus, setChangingStatus] = useState(false)
  const [addingItem, setAddingItem] = useState(null)   // id produktu w trakcie dodawania
  const [showPayModal, setShowPayModal] = useState(false)
  const [showFreeModal, setShowFreeModal] = useState(false)
  const [searchMenu, setSearchMenu] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('CASH')  // wybrana metoda płatności

  useEffect(() => {
    api.get(`/orders/${order.id}/items`)
      .then(r => setItems(r.data))
      .catch(() => {})
      .finally(() => setLoadingItems(false))
  }, [order.id])

  const addItem = async (menuItemId, qty = 1) => {
    setAddingItem(menuItemId)
    try {
      const r = await api.post(`/orders/${order.id}/items`, { menuItemId, quantity: qty, notes: null })
      setItems(r.data.items)
      setTotal(r.data.totalGross)
      // NIE wywołujemy onRefresh() — aktualizacja tylko lokalnego stanu, brak mrygania
    } catch (e) {
      alert('Błąd dodawania: ' + (e.response?.data?.message || e.message))
    } finally {
      setAddingItem(null)
    }
  }

  const removeItem = async (itemId) => {
    try {
      const r = await api.delete(`/orders/${order.id}/items/${itemId}`)
      setItems(r.data.items)
      setTotal(r.data.totalGross)
    } catch (e) {
      alert('Błąd usuwania: ' + (e.response?.data?.message || e.message))
    }
  }

  const decrementItem = async (itemId) => {
    try {
      const r = await api.patch(`/orders/${order.id}/items/${itemId}/decrement`)
      setItems(r.data.items)
      setTotal(r.data.totalGross)
    } catch (e) {
      alert('Błąd: ' + (e.response?.data?.message || e.message))
    }
  }

  const changeStatus = async (status) => {
    setChangingStatus(true)
    try {
      await api.put(`/orders/${order.id}/status`, { status })
      setCurrentStatus(status)
      // odśwież siatkę stolików w tle (bez mrygania panelu)
      onRefresh()
    } catch (e) {
      alert('Błąd zmiany statusu: ' + (e.response?.data?.message || e.message))
    } finally {
      setChangingStatus(false)
    }
  }

  // Rozlicz = wywołaj /pay z metodą płatności, zamknij panel
  const handlePay = async () => {
    setChangingStatus(true)
    try {
      await api.post(`/orders/${order.id}/pay`, { method: paymentMethod })
      setShowPayModal(false)
      onRefresh()
      onClose()
    } catch (e) {
      alert('Błąd rozliczania: ' + (e.response?.data?.message || e.message))
    } finally {
      setChangingStatus(false)
    }
  }

  // Zwolnij stolik: jeśli jest rachunek — zapłać i zamknij; jeśli pusty — anuluj
  const handleFreeTable = async () => {
    setChangingStatus(true)
    try {
      if (items.length > 0) {
        // jest rachunek — rozlicz z wybraną metodą
        await api.post(`/orders/${order.id}/pay`, { method: paymentMethod })
      } else {
        // pusty rachunek — po prostu anuluj
        await api.put(`/orders/${order.id}/status`, { status: 'CANCELLED' })
      }
      setShowFreeModal(false)
      onRefresh()
      onClose()
    } catch (e) {
      alert('Błąd zwalniania stolika: ' + (e.response?.data?.message || e.message))
    } finally {
      setChangingStatus(false)
    }
  }

  const filteredMenu = searchMenu.trim()
    ? menuItems.filter(m => m.name.toLowerCase().includes(searchMenu.toLowerCase()))
    : menuItems

  const isPaid = currentStatus === 'PAID' || currentStatus === 'CANCELLED'

  return (
    <>
      <div className="order-panel">
        <div className="order-panel-header">
          <div className="order-panel-title">
            <h3>🪑 Stolik <strong>{table.code}</strong></h3>
            <span className={`badge badge-${STATUS_COLOR[currentStatus] || 'gray'}`}>
              {currentStatus}
            </span>
          </div>
          <button className="btn-close" onClick={onClose} title="Zamknij panel">✕</button>
        </div>

        <div className="order-panel-body">

          {/* ── Zamówione pozycje ── */}
          <div className="order-items-section">
            <h4>🧾 Zamówione pozycje</h4>
            {loadingItems ? (
              <p className="text-muted">Ładowanie…</p>
            ) : items.length === 0 ? (
              <p className="empty-state text-muted">Brak pozycji — dodaj produkty poniżej</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Produkt</th>
                    <th className="text-center">Cena</th>
                    <th className="text-center">Ilość</th>
                    <th className="text-right">Razem</th>
                    {!isPaid && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {items.map(i => (
                    <tr key={i.id}>
                      <td>{i.itemName}</td>
                      <td className="text-center">{Number(i.unitPriceGross).toFixed(2)} zł</td>
                      <td className="text-center">
                        {!isPaid ? (
                          <div className="qty-control">
                            <button
                              className="qty-btn"
                              onClick={() => decrementItem(i.id)}
                              title="Zmniejsz ilość o 1"
                            >−</button>
                            <span className="qty-value">{i.quantity}</span>
                            <button
                              className="qty-btn"
                              onClick={() => addItem(i.menuItemId, 1)}
                              disabled={addingItem === i.menuItemId}
                              title="Zwiększ ilość o 1"
                            >+</button>
                          </div>
                        ) : (
                          <span>{i.quantity}</span>
                        )}
                      </td>
                      <td className="text-right"><strong>{Number(i.lineTotalGross).toFixed(2)} zł</strong></td>
                      {!isPaid && (
                        <td>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => removeItem(i.id)}
                            title="Usuń pozycję"
                          >🗑</button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="total-row">
                    <td colSpan={!isPaid ? 3 : 2}><strong>DO ZAPŁATY</strong></td>
                    <td className="text-right">
                      <strong className="total-amount">{Number(total).toFixed(2)} zł</strong>
                    </td>
                    {!isPaid && <td></td>}
                  </tr>
                </tfoot>
              </table>
            )}
          </div>

          {/* ── Dodaj produkt z menu ── */}
          {!isPaid && (
            <div className="add-product-section">
              <h4>➕ Dodaj produkt</h4>
              <input
                className="search-input"
                placeholder="🔍 Szukaj produktu…"
                value={searchMenu}
                onChange={e => setSearchMenu(e.target.value)}
              />
              <div className="product-grid">
                {filteredMenu.length === 0 && (
                  <p className="text-muted">Brak produktów</p>
                )}
                {filteredMenu.map(m => (
                  <button
                    key={m.id}
                    className={`product-btn ${addingItem === m.id ? 'product-btn-loading' : ''}`}
                    onClick={() => addItem(m.id, 1)}
                    disabled={addingItem === m.id}
                  >
                    <span className="product-name">{m.name}</span>
                    <span className="product-price">{Number(m.priceGross).toFixed(2)} zł</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Zmiana statusu ── */}
          {!isPaid && (
            <div className="status-section">
              <h4>🔄 Status zamówienia</h4>
              <div className="status-btns">
                {['NEW', 'PREPARING', 'READY', 'SERVED'].map(s => (
                  <button
                    key={s}
                    className={`btn btn-sm ${currentStatus === s ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => changeStatus(s)}
                    disabled={changingStatus || currentStatus === s}
                  >{s}</button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Akcje główne ── */}
        {!isPaid && (
          <div className="order-panel-footer">
            <div className="order-total-bar">
              <span className="order-total-label">Suma:</span>
              <span className="order-total-value">{Number(total).toFixed(2)} zł</span>
            </div>
            <div className="order-actions">
              <button
                className="btn btn-outline btn-free-table"
                onClick={() => setShowFreeModal(true)}
                disabled={changingStatus}
                title="Anuluj zamówienie i zwolnij stolik"
              >
                🚫 Zwolnij stolik
              </button>
              <button
                className="btn btn-success btn-pay"
                onClick={() => setShowPayModal(true)}
                disabled={changingStatus || items.length === 0}
                title="Rozlicz zamówienie"
              >
                💳 Rozlicz zamówienie ({Number(total).toFixed(2)} zł)
              </button>
            </div>
          </div>
        )}
        {isPaid && (
          <div className="order-panel-footer">
            <p className="text-muted text-center">
              {currentStatus === 'PAID' ? '✅ Zamówienie rozliczone' : '❌ Zamówienie anulowane'}
            </p>
          </div>
        )}
      </div>

      {/* Modal potwierdzenia rozliczenia */}
      {showPayModal && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal modal-confirm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>💳 Rozlicz zamówienie</h3>
              <button className="btn-close" onClick={() => setShowPayModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p>Stolik: <strong>{table.code}</strong></p>
              <p>Liczba pozycji: <strong>{items.length}</strong></p>
              <div className="confirm-total">
                <span>Do zapłaty:</span>
                <span className="confirm-amount">{Number(total).toFixed(2)} zł</span>
              </div>
              <div className="payment-method-select">
                <label><strong>Metoda płatności:</strong></label>
                <div className="payment-method-btns">
                  {[
                    { value: 'CASH',     label: '💵 Gotówka' },
                    { value: 'CARD',     label: '💳 Karta' },
                    { value: 'BLIK',     label: '📱 BLIK' },
                    { value: 'TRANSFER', label: '🏦 Przelew' },
                  ].map(m => (
                    <button
                      key={m.value}
                      className={`btn btn-sm ${paymentMethod === m.value ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setPaymentMethod(m.value)}
                      type="button"
                    >{m.label}</button>
                  ))}
                </div>
              </div>
              <p className="text-muted">Po rozliczeniu stolik zostanie zwolniony.</p>
            </div>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setShowPayModal(false)}>
                Anuluj
              </button>
              <button
                className="btn btn-success"
                onClick={handlePay}
                disabled={changingStatus}
              >
                {changingStatus ? 'Przetwarzanie…' : `✅ Zapłać ${Number(total).toFixed(2)} zł`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal potwierdzenia zwolnienia stolika */}
      {showFreeModal && (
        <div className="modal-overlay" onClick={() => setShowFreeModal(false)}>
          <div className="modal modal-confirm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{items.length > 0 ? '💳 Rozlicz i zwolnij stolik' : '🚫 Zwolnij stolik'}</h3>
              <button className="btn-close" onClick={() => setShowFreeModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {items.length > 0 ? (
                <>
                  <p>Stolik <strong>{table.code}</strong> ma otwarty rachunek.</p>
                  <div className="confirm-total">
                    <span>Do zapłaty:</span>
                    <span className="confirm-amount">{Number(total).toFixed(2)} zł</span>
                  </div>
                  <div className="payment-method-select">
                    <label><strong>Metoda płatności:</strong></label>
                    <div className="payment-method-btns">
                      {[
                        { value: 'CASH',     label: '💵 Gotówka' },
                        { value: 'CARD',     label: '💳 Karta' },
                        { value: 'BLIK',     label: '📱 BLIK' },
                        { value: 'TRANSFER', label: '🏦 Przelew' },
                      ].map(m => (
                        <button
                          key={m.value}
                          className={`btn btn-sm ${paymentMethod === m.value ? 'btn-primary' : 'btn-outline'}`}
                          onClick={() => setPaymentMethod(m.value)}
                          type="button"
                        >{m.label}</button>
                      ))}
                    </div>
                  </div>
                  <p className="text-muted">Zamówienie zostanie rozliczone i stolik zwolniony.</p>
                </>
              ) : (
                <>
                  <p>Czy na pewno chcesz zwolnić stolik <strong>{table.code}</strong>?</p>
                  <p className="text-muted">Zamówienie (puste) zostanie anulowane.</p>
                </>
              )}
            </div>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setShowFreeModal(false)}>
                Cofnij
              </button>
              <button
                className={`btn ${items.length > 0 ? 'btn-success' : 'btn-danger'}`}
                onClick={handleFreeTable}
                disabled={changingStatus}
              >
                {changingStatus ? 'Przetwarzanie…' : (
                  items.length > 0
                    ? `✅ Zapłać i zwolnij (${Number(total).toFixed(2)} zł)`
                    : '🚫 Tak, zwolnij'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function AddTableModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ code: '', seats: 4, location: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async e => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/tables', { ...form, seats: parseInt(form.seats) })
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
          <h3>Nowy stolik</h3>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label>Kod stolika *</label>
          <input value={form.code} onChange={e => set('code', e.target.value)}
            placeholder="np. T1, VIP-2" required />
          <label>Liczba miejsc *</label>
          <input type="number" min="1" value={form.seats}
            onChange={e => set('seats', e.target.value)} required />
          <label>Lokalizacja</label>
          <input value={form.location} onChange={e => set('location', e.target.value)}
            placeholder="np. ogród, sala główna" />
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>Anuluj</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Zapisywanie…' : 'Dodaj'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

