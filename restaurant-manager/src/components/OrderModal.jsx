import { useCallback, useEffect, useState } from 'react'
import AuthImage from './AuthImage'

// ─── helpers ────────────────────────────────────────────────
function formatPrice(p) {
  if (!p && p !== 0) return '—'
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(p))) + 'đ'
}

function parseDate(v) {
  if (!v) return null
  if (Array.isArray(v)) {
    const [yr, mo, day, hr = 0, min = 0, sec = 0] = v
    return new Date(yr, mo - 1, day, hr, min, sec)
  }
  return new Date(v)
}

function formatTime(v) {
  const d = parseDate(v)
  if (!d) return ''
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}

const ORDER_STATUS = {
  OPEN:      { label: 'Đang nhận món',  bg: 'bg-amber-100',       text: 'text-amber-700' },
  SERVING:   { label: 'Đang phục vụ',  bg: 'bg-primary-fixed',    text: 'text-primary' },
  SERVED:    { label: 'Chờ thanh toán', bg: 'bg-secondary-fixed',  text: 'text-on-secondary-container' },
  PAID:      { label: 'Đã thanh toán', bg: 'bg-tertiary-fixed',   text: 'text-on-tertiary-fixed-variant' },
  CANCELLED: { label: 'Đã hủy',        bg: 'bg-error-container',  text: 'text-error' },
}

function Spinner({ cls = 'h-4 w-4' }) {
  return (
    <svg className={`animate-spin ${cls}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  )
}

// ─── main component ─────────────────────────────────────────
export default function OrderModal({ restaurantId, contextToken, table, initialOrder, onClose, onUpdate }) {
  const [order, setOrder]             = useState(initialOrder || null)
  const [loadingOrder, setLoadingOrder] = useState(!initialOrder)
  const [menuItems, setMenuItems]     = useState([])
  const [loadingMenu, setLoadingMenu] = useState(true)
  const [search, setSearch]           = useState('')
  const [quantities, setQuantities]   = useState({})   // menuItemId → number
  const [addingFor, setAddingFor]     = useState(null) // menuItemId
  const [updatingId, setUpdatingId]   = useState(null) // orderItemId
  const [deletingId, setDeletingId]   = useState(null) // orderItemId
  const [error, setError]             = useState('')

  function showError(msg) {
    setError(msg)
    setTimeout(() => setError(''), 5000)
  }

  // ── fetch active order ──
  const fetchOrder = useCallback(async () => {
    setLoadingOrder(true)
    try {
      const res = await fetch(
        `http://localhost:8080/api/${restaurantId}/tables/${table.id}/active-order`,
        { headers: { Authorization: `Bearer ${contextToken}` } }
      )
      if (res.status === 404) { setOrder(null); return }
      const data = await res.json()
      setOrder(Array.isArray(data) ? (data[0] ?? null) : (data.result ?? data ?? null))
    } catch { showError('Không thể tải đơn hàng.') }
    finally { setLoadingOrder(false) }
  }, [restaurantId, table.id, contextToken])

  // ── fetch menu items ──
  useEffect(() => {
    if (!initialOrder) fetchOrder()
    fetch(`http://localhost:8080/api/${restaurantId}/menu/items`, {
      headers: { Authorization: `Bearer ${contextToken}` },
    })
      .then((r) => r.json())
      .then((d) => setMenuItems(Array.isArray(d) ? d : (d.result ?? [])))
      .catch(() => {})
      .finally(() => setLoadingMenu(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── add items to order ──
  async function handleAddItem(menuItem) {
    if (!order) return
    const qty = Math.max(1, Number(quantities[menuItem.id] || 1))
    setAddingFor(menuItem.id)
    try {
      const res = await fetch(`http://localhost:8080/api/${restaurantId}/orders/${order.id}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${contextToken}` },
        body: JSON.stringify({ items: [{ menuItemId: menuItem.id, quantity: qty, note: '' }] }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { showError(data.message || 'Thêm món thất bại.'); return }
      setQuantities((p) => ({ ...p, [menuItem.id]: 1 }))
      await fetchOrder()
      onUpdate?.()
    } catch { showError('Không thể kết nối máy chủ.') }
    finally { setAddingFor(null) }
  }

  // ── update item quantity ──
  async function handleUpdateItem(item, newQty) {
    if (newQty < 1) return
    setUpdatingId(item.id)
    // Optimistic update
    setOrder((p) =>
      p ? { ...p, items: p.items.map((i) => i.id === item.id ? { ...i, quantity: newQty } : i) } : p
    )
    try {
      const res = await fetch(
        `http://localhost:8080/api/${restaurantId}/orders/${order.id}/items/${item.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${contextToken}` },
          body: JSON.stringify({ quantity: newQty, note: item.note || '' }),
        }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        showError(data.message || 'Cập nhật thất bại.')
      }
      await fetchOrder()
      onUpdate?.()
    } catch { showError('Không thể kết nối máy chủ.'); await fetchOrder() }
    finally { setUpdatingId(null) }
  }

  // ── delete item ──
  async function handleDeleteItem(itemId) {
    setDeletingId(itemId)
    // Optimistic
    setOrder((p) => p ? { ...p, items: p.items.filter((i) => i.id !== itemId) } : p)
    try {
      const res = await fetch(
        `http://localhost:8080/api/${restaurantId}/orders/${order.id}/items/${itemId}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${contextToken}` } }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        showError(data.message || 'Xóa món thất bại.')
      }
      await fetchOrder()
      onUpdate?.()
    } catch { showError('Không thể kết nối máy chủ.'); await fetchOrder() }
    finally { setDeletingId(null) }
  }

  const filteredMenu = menuItems.filter(
    (m) => m.status === 1 && m.name.toLowerCase().includes(search.toLowerCase())
  )
  const total = order?.items?.reduce(
    (sum, i) => sum + (i.subtotal ?? i.price * i.quantity ?? 0), 0
  ) ?? 0
  const st = order ? (ORDER_STATUS[order.status] ?? { label: order.status, bg: 'bg-slate-100', text: 'text-slate-600' }) : null

  // ─────────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-700 text-white flex items-center justify-center font-black text-sm leading-none">
              {table.tableNumber}
            </div>
            <div>
              <h3 className="font-headline-md text-headline-md text-primary leading-tight">
                Bàn {table.tableNumber}
                {order && <span className="text-slate-400 font-normal ml-1">· Đơn #{order.id}</span>}
              </h3>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                {st && <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${st.bg} ${st.text}`}>{st.label}</span>}
                {order?.createdAt && (
                  <span className="text-[11px] text-slate-400 flex items-center gap-0.5">
                    <span className="material-symbols-outlined text-[12px]">schedule</span>
                    {formatTime(order.createdAt)}
                  </span>
                )}
                {order?.createdByName && (
                  <span className="text-[11px] text-slate-400 flex items-center gap-0.5">
                    <span className="material-symbols-outlined text-[12px]">person</span>
                    {order.createdByName}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-6 mt-3 flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg bg-error-container text-on-error-container text-sm">
            <span className="material-symbols-outlined text-[16px]">warning</span>
            {error}
          </div>
        )}

        {/* Body */}
        {loadingOrder ? (
          <div className="flex items-center justify-center h-64">
            <Spinner cls="h-8 w-8 text-primary" />
          </div>
        ) : !order ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-400">
            <span className="material-symbols-outlined text-4xl mb-2">receipt_long</span>
            <p className="text-sm">Không tìm thấy đơn hàng</p>
          </div>
        ) : (
          <div className="flex flex-1 overflow-hidden">

            {/* ── Left: order items ── */}
            <div className="w-[44%] flex flex-col border-r border-slate-100 flex-shrink-0">
              <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex-shrink-0">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Các món trong đơn</p>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1">
                {!order.items || order.items.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    <span className="material-symbols-outlined text-4xl mb-2 block">no_meals</span>
                    <p className="text-sm font-medium">Chưa có món nào</p>
                    <p className="text-xs mt-1">Chọn món từ thực đơn bên phải</p>
                  </div>
                ) : (
                  order.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 px-2 py-2.5 rounded-lg hover:bg-slate-50 transition-colors group">
                      {/* Name + note */}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-slate-800 truncate leading-tight">{item.menuItemName}</p>
                        {item.note && <p className="text-[11px] text-slate-400 truncate">📝 {item.note}</p>}
                        <p className="text-[11px] text-slate-400">{formatPrice(item.price)} / phần</p>
                      </div>

                      {/* Qty controls */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => handleUpdateItem(item, item.quantity - 1)}
                          disabled={item.quantity <= 1 || updatingId === item.id}
                          className="w-6 h-6 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:border-teal-400 hover:text-teal-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <span className="material-symbols-outlined text-[14px]">remove</span>
                        </button>
                        <span className="w-7 text-center font-bold text-sm">
                          {updatingId === item.id ? <Spinner cls="h-3 w-3 mx-auto" /> : item.quantity}
                        </span>
                        <button
                          onClick={() => handleUpdateItem(item, item.quantity + 1)}
                          disabled={updatingId === item.id}
                          className="w-6 h-6 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:border-teal-400 hover:text-teal-600 transition-colors disabled:opacity-40"
                        >
                          <span className="material-symbols-outlined text-[14px]">add</span>
                        </button>
                      </div>

                      {/* Subtotal */}
                      <p className="font-bold text-primary text-sm w-18 text-right flex-shrink-0">
                        {formatPrice(item.subtotal ?? item.price * item.quantity)}
                      </p>

                      {/* Delete */}
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        disabled={deletingId === item.id}
                        className="p-1 text-slate-200 hover:text-error transition-colors disabled:opacity-60 opacity-0 group-hover:opacity-100"
                      >
                        {deletingId === item.id
                          ? <Spinner cls="h-3.5 w-3.5" />
                          : <span className="material-symbols-outlined text-[16px]">delete</span>}
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Total */}
              <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/70 flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">{order.items?.length ?? 0} loại món</p>
                    <p className="font-bold text-slate-700">Tổng cộng</p>
                  </div>
                  <p className="font-extrabold text-primary text-xl">{formatPrice(total)}</p>
                </div>
              </div>
            </div>

            {/* ── Right: menu to add ── */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex-shrink-0 space-y-2">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Thêm món vào đơn</p>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm tên món..."
                    className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-3 content-start">
                {loadingMenu ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />
                  ))
                ) : filteredMenu.length === 0 ? (
                  <div className="col-span-2 text-center py-10 text-slate-400">
                    <span className="material-symbols-outlined text-3xl mb-1 block">search_off</span>
                    <p className="text-sm">Không tìm thấy món</p>
                  </div>
                ) : (
                  filteredMenu.map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-50 rounded-xl p-3 flex gap-3 hover:bg-white hover:shadow-sm transition-all border border-transparent hover:border-slate-200"
                    >
                      <div className="w-12 h-12 flex-shrink-0 rounded-lg overflow-hidden">
                        <AuthImage fileName={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-xs text-slate-800 leading-snug line-clamp-2">{item.name}</p>
                        <p className="text-primary font-bold text-xs mt-0.5">{formatPrice(item.price)}</p>
                        <div className="flex items-center gap-1.5 mt-2">
                          {/* Qty stepper */}
                          <div className="flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden">
                            <button
                              type="button"
                              onClick={() => setQuantities((p) => ({ ...p, [item.id]: Math.max(1, (p[item.id] || 1) - 1) }))}
                              className="w-6 h-6 flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[14px]">remove</span>
                            </button>
                            <span className="w-6 text-center text-xs font-bold text-slate-800 select-none">
                              {quantities[item.id] || 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => setQuantities((p) => ({ ...p, [item.id]: (p[item.id] || 1) + 1 }))}
                              className="w-6 h-6 flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[14px]">add</span>
                            </button>
                          </div>
                          {/* Add button */}
                          <button
                            onClick={() => handleAddItem(item)}
                            disabled={addingFor === item.id}
                            className="flex-1 py-1 bg-primary text-on-primary rounded-lg text-[10px] font-bold flex items-center justify-center gap-0.5 hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60"
                          >
                            {addingFor === item.id ? <Spinner cls="h-3 w-3" /> : <span className="material-symbols-outlined text-[12px]">add_shopping_cart</span>}
                            {addingFor === item.id ? '...' : 'Thêm'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  )
}
