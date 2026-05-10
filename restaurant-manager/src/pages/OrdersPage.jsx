import { API_URL } from '../config'
import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import RestaurantSidebar from '../components/RestaurantSidebar'
import Notification from '../components/Notification'

// ─── helpers ────────────────────────────────────────────────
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

function formatPrice(p) {
  if (!p && p !== 0) return '—'
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(p))) + 'đ'
}

function formatDateLabel(dateMs) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1)
  if (dateMs === today.getTime()) return 'Hôm nay'
  if (dateMs === yesterday.getTime()) return 'Hôm qua'
  return new Date(dateMs).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

function groupByDate(orders) {
  const map = new Map()
  orders.forEach((o) => {
    const d = parseDate(o.createdAt)
    if (!d) return
    const dayStart = new Date(d); dayStart.setHours(0, 0, 0, 0)
    const key = dayStart.getTime()
    if (!map.has(key)) map.set(key, { label: formatDateLabel(key), key, orders: [] })
    map.get(key).orders.push(o)
  })
  return Array.from(map.values()).sort((a, b) => b.key - a.key)
}

// ─── status config ───────────────────────────────────────────
const STATUS_CFG = {
  OPEN:      { label: 'Đang nhận món',  bar: 'bg-amber-400',    badge: 'bg-amber-50 text-amber-700',      dot: 'bg-amber-400' },
  SERVING:   { label: 'Đang phục vụ',  bar: 'bg-teal-500',     badge: 'bg-teal-50 text-teal-700',        dot: 'bg-teal-500' },
  SERVED:    { label: 'Chờ thanh toán', bar: 'bg-yellow-400',   badge: 'bg-yellow-50 text-yellow-700',    dot: 'bg-yellow-400' },
  PAID:      { label: 'Đã thanh toán', bar: 'bg-emerald-400',   badge: 'bg-emerald-50 text-emerald-700',  dot: 'bg-emerald-400' },
  CANCELLED: { label: 'Đã hủy',        bar: 'bg-slate-300',    badge: 'bg-slate-100 text-slate-500',     dot: 'bg-slate-300' },
}
const DEFAULT_ST = { label: 'Không rõ', bar: 'bg-slate-200', badge: 'bg-slate-100 text-slate-500', dot: 'bg-slate-300' }

const TABS = [
  { key: 'ALL',       label: 'Tất cả' },
  { key: 'OPEN',      label: 'Đang nhận' },
  { key: 'SERVING',   label: 'Đang phục vụ' },
  { key: 'SERVED',    label: 'Chờ thanh toán' },
  { key: 'PAID',      label: 'Đã thanh toán' },
  { key: 'CANCELLED', label: 'Đã hủy' },
]

function Spinner({ cls = 'h-4 w-4' }) {
  return (
    <svg className={`animate-spin ${cls}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  )
}

// ─── payment methods ─────────────────────────────────────────
const PAYMENT_METHODS = [
  { key: 'CASH',     label: 'Tiền mặt',     icon: 'payments' },
  { key: 'CARD',     label: 'Thẻ ngân hàng', icon: 'credit_card' },
  { key: 'TRANSFER', label: 'Chuyển khoản',  icon: 'account_balance' },
]

// ─── action buttons config ───────────────────────────────────
function getActions(status) {
  switch (status) {
    case 'OPEN':    return [{ key: 'start-serving', label: 'Bắt đầu phục vụ', icon: 'play_arrow',   cls: 'bg-teal-500 text-white hover:bg-teal-600' },
                            { key: 'cancel',        label: 'Hủy đơn',          icon: 'cancel',       cls: 'bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-error' }]
    case 'SERVING': return [{ key: 'mark-served',   label: 'Đã phục vụ xong',  icon: 'check_circle', cls: 'bg-yellow-400 text-white hover:bg-yellow-500' },
                            { key: 'cancel',        label: 'Hủy đơn',          icon: 'cancel',       cls: 'bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-error' }]
    case 'SERVED':  return [{ key: 'payment',       label: 'Thanh toán',        icon: 'point_of_sale', cls: 'bg-emerald-500 text-white hover:bg-emerald-600' }]
    default:        return []
  }
}

// ─── main page ──────────────────────────────────────────────
export default function OrdersPage() {
  const { restaurantId } = useParams()
  const navigate = useNavigate()

  const contextToken   = localStorage.getItem('contextToken')
  const restaurantName = localStorage.getItem('currentRestaurantName') || 'Nhà hàng'
  const role           = localStorage.getItem('currentRole') || ''
  const username       = localStorage.getItem('username') || 'Người dùng'

  const [orders, setOrders]             = useState([])
  const [loading, setLoading]           = useState(true)
  const [activeTab, setActiveTab]       = useState('ALL')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [notification, setNotification] = useState(null)
  const [actionLoading, setActionLoading] = useState(null)
  const [paymentModal, setPaymentModal] = useState(null) // order | null

  function notify(type, message) {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 4000)
  }

  const fetchOrders = useCallback(() => {
    if (!contextToken) { navigate('/restaurants'); return }
    setLoading(true)
    fetch(`${API_URL}/api/${restaurantId}/orders`, {
      headers: { Authorization: `Bearer ${contextToken}` },
    })
      .then((r) => r.json())
      .then((d) => setOrders(Array.isArray(d) ? d : (d.result ?? [])))
      .catch(() => notify('error', 'Không thể tải danh sách đơn hàng.'))
      .finally(() => setLoading(false))
  }, [restaurantId, contextToken, navigate])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  async function handleAction(orderId, action) {
    setActionLoading(orderId + action)
    try {
      const res = await fetch(`${API_URL}/api/${restaurantId}/orders/${orderId}/${action}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${contextToken}` },
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { notify('error', data.message || 'Thao tác thất bại.'); return }

      const nextStatus = { 'cancel': 'CANCELLED', 'start-serving': 'SERVING', 'mark-served': 'SERVED' }[action]
      notify('success', action === 'cancel' ? 'Đã hủy đơn hàng.' : action === 'start-serving' ? 'Đã bắt đầu phục vụ.' : 'Đã đánh dấu phục vụ xong.')

      // Update local state without refetch for instant feedback
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: nextStatus } : o))
      if (selectedOrder?.id === orderId) setSelectedOrder((p) => p ? { ...p, status: nextStatus } : p)
      fetchOrders()
    } catch { notify('error', 'Không thể kết nối đến máy chủ.') }
    finally { setActionLoading(null) }
  }

  async function handlePayment(orderId, paymentMethod, amount) {
    setActionLoading(orderId + 'payment')
    try {
      const res = await fetch(`${API_URL}/api/${restaurantId}/orders/${orderId}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${contextToken}` },
        body: JSON.stringify({ paymentMethod, amount: Number(amount) }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { notify('error', data.message || 'Thanh toán thất bại.'); return }

      notify('success', `Thanh toán đơn #${orderId} thành công!`)
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: 'PAID' } : o))
      if (selectedOrder?.id === orderId) setSelectedOrder((p) => p ? { ...p, status: 'PAID' } : p)
      setPaymentModal(null)
      fetchOrders()
    } catch { notify('error', 'Không thể kết nối đến máy chủ.') }
    finally { setActionLoading(null) }
  }

  function openPayment(order) {
    setPaymentModal(order)
    setSelectedOrder(null)
  }

  // ── derived ─────────────────────────────────────────────────
  const tabCounts = TABS.reduce((acc, t) => {
    acc[t.key] = t.key === 'ALL' ? orders.length : orders.filter((o) => o.status === t.key).length
    return acc
  }, {})

  const filtered = activeTab === 'ALL' ? orders : orders.filter((o) => o.status === activeTab)
  const grouped = groupByDate([...filtered].sort(
    (a, b) => (parseDate(b.createdAt)?.getTime() ?? 0) - (parseDate(a.createdAt)?.getTime() ?? 0)
  ))

  // ─────────────────────────────────────────────────────────
  return (
    <div className="bg-background text-on-background min-h-screen">
      <RestaurantSidebar restaurantName={restaurantName} restaurantId={restaurantId} activeKey="orders" role={role} />

      <div className="pl-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-[0px_4px_20px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-center px-6 py-3">
            <h2 className="text-xl font-extrabold tracking-tight text-teal-900">RestManager</h2>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <button className="relative p-2 text-slate-500 hover:bg-teal-50 rounded-full transition-colors">
                  <span className="material-symbols-outlined">notifications</span>
                  <span className="absolute top-2 right-2 w-2 h-2 bg-secondary-container rounded-full border-2 border-white" />
                </button>
                <button className="p-2 text-slate-500 hover:bg-teal-50 rounded-full transition-colors">
                  <span className="material-symbols-outlined">help</span>
                </button>
              </div>
              <div className="flex items-center gap-3 border-l border-slate-100 pl-6 cursor-pointer group">
                <div className="text-right">
                  <p className="text-sm font-bold text-teal-900 group-hover:text-teal-600 transition-colors">{username}</p>
                  <p className="text-[11px] text-slate-500">{role}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-on-primary font-bold text-sm border-2 border-teal-50">
                  {username.charAt(0).toUpperCase()}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-8">
          {/* Page title */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-headline-xl font-headline-xl text-primary mb-1">Đơn hàng</h1>
              <p className="text-body-lg text-slate-500">
                {loading ? 'Đang tải...' : `${orders.length} đơn · ${restaurantName}`}
              </p>
            </div>
            <button
              onClick={fetchOrders}
              className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <span className={`material-symbols-outlined text-[18px] ${loading ? 'animate-spin' : ''}`}>refresh</span>
              <span className="text-sm font-semibold">Làm mới</span>
            </button>
          </div>

          {notification && <div className="mb-5"><Notification notification={notification} /></div>}

          {/* Status tabs */}
          <div className="flex gap-2 mb-8 overflow-x-auto pb-1 scrollbar-hide">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-all flex-shrink-0 ${
                  activeTab === tab.key
                    ? 'bg-teal-700 text-white shadow-md'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                  activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}>
                  {tabCounts[tab.key]}
                </span>
              </button>
            ))}
          </div>

          {/* Content */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden animate-pulse">
                  <div className="h-1.5 bg-slate-200" />
                  <div className="p-5 space-y-3">
                    <div className="flex justify-between">
                      <div className="h-4 bg-slate-200 rounded-full w-20" />
                      <div className="h-4 bg-slate-100 rounded-full w-14" />
                    </div>
                    <div className="h-3 bg-slate-100 rounded w-full" />
                    <div className="h-3 bg-slate-100 rounded w-2/3" />
                    <div className="flex gap-2 mt-2">
                      <div className="h-8 bg-slate-100 rounded-lg flex-1" />
                      <div className="h-8 bg-slate-100 rounded-lg flex-1" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-28 text-center">
              <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center mb-5">
                <span className="material-symbols-outlined text-5xl text-outline">receipt_long</span>
              </div>
              <h3 className="font-headline-lg text-headline-lg text-on-surface mb-2">Không có đơn hàng</h3>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-xs">
                {activeTab === 'ALL' ? 'Chưa có đơn hàng nào trong nhà hàng.' : `Không có đơn hàng ở trạng thái "${STATUS_CFG[activeTab]?.label ?? activeTab}".`}
              </p>
            </div>
          ) : (
            <div className="space-y-10">
              {grouped.map((group) => (
                <section key={group.key}>
                  {/* Date header */}
                  <div className="flex items-center gap-4 mb-4">
                    <div className="h-px flex-1 bg-slate-200" />
                    <span className="flex items-center gap-2 text-sm font-bold text-slate-500 px-3 py-1 bg-white border border-slate-200 rounded-full">
                      <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                      {group.label}
                      <span className="text-[10px] font-black bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">{group.orders.length}</span>
                    </span>
                    <div className="h-px flex-1 bg-slate-200" />
                  </div>

                  {/* Order cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {group.orders.map((order) => {
                      const st = STATUS_CFG[order.status] ?? DEFAULT_ST
                      const actions = getActions(order.status)
                      const isActioning = (key) => actionLoading === order.id + key
                      const itemSummary = order.items?.slice(0, 3).map((i) => `${i.menuItemName} x${i.quantity}`).join(' · ')
                        + (order.items?.length > 3 ? ` · +${order.items.length - 3} món` : '')

                      return (
                        <div
                          key={order.id}
                          onClick={() => setSelectedOrder(order)}
                          className="bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group overflow-hidden"
                        >
                          <div className={`h-1.5 w-full ${st.bar}`} />
                          <div className="p-5">
                            {/* Top row */}
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${st.badge}`}>{st.label}</span>
                                {order.tableNumber && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                    Bàn {order.tableNumber}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-slate-400 font-mono">{formatTime(order.createdAt)}</span>
                            </div>

                            {/* Order ID + items */}
                            <p className="font-extrabold text-teal-900 text-base mb-1">Đơn #{order.id}</p>
                            {itemSummary ? (
                              <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{itemSummary}</p>
                            ) : (
                              <p className="text-xs text-slate-300 italic">Chưa có món</p>
                            )}

                            {/* Footer */}
                            <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-50">
                              <div className="flex items-center gap-1 text-xs text-slate-400">
                                <span className="material-symbols-outlined text-[13px]">person</span>
                                <span className="truncate max-w-[80px]">{order.createdByName || '—'}</span>
                              </div>
                              <span className="font-extrabold text-primary text-sm">{formatPrice(order.totalAmount)}</span>
                            </div>

                            {/* Action buttons */}
                            {actions.length > 0 && (
                              <div className="flex gap-2 mt-3" onClick={(e) => e.stopPropagation()}>
                                {actions.map((action) => (
                                  <button
                                    key={action.key}
                                    onClick={() => action.key === 'payment' ? openPayment(order) : handleAction(order.id, action.key)}
                                    disabled={actionLoading !== null}
                                    className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${action.cls}`}
                                  >
                                    {isActioning(action.key) ? <Spinner cls="h-3 w-3" /> : <span className="material-symbols-outlined text-[14px]">{action.icon}</span>}
                                    {isActioning(action.key) ? '...' : action.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ── Order Detail Modal ── */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onAction={handleAction}
          onPayment={openPayment}
          actionLoading={actionLoading}
        />
      )}

      {/* ── Payment Modal ── */}
      {paymentModal && (
        <PaymentModal
          order={paymentModal}
          onClose={() => setPaymentModal(null)}
          onSubmit={handlePayment}
          submitting={actionLoading === paymentModal.id + 'payment'}
        />
      )}
    </div>
  )
}

// ─── detail modal ────────────────────────────────────────────
function OrderDetailModal({ order, onClose, onAction, onPayment, actionLoading }) {
  const st = STATUS_CFG[order.status] ?? DEFAULT_ST
  const actions = getActions(order.status)
  const total = order.items?.reduce((s, i) => s + (i.subtotal ?? i.price * i.quantity ?? 0), 0) ?? order.totalAmount ?? 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className={`h-1.5 w-full flex-shrink-0 ${st.bar}`} />
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-headline-lg text-headline-lg text-primary">Đơn #{order.id}</h3>
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${st.badge}`}>{st.label}</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
              {order.tableNumber && (
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">table_bar</span>
                  Bàn {order.tableNumber}
                </span>
              )}
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[13px]">schedule</span>
                {formatTime(order.createdAt)}
              </span>
              {order.createdByName && (
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">person</span>
                  {order.createdByName}
                </span>
              )}
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto">
          {!order.items || order.items.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <span className="material-symbols-outlined text-4xl mb-2 block">no_meals</span>
              <p className="text-sm">Chưa có món nào</p>
            </div>
          ) : (
            <>
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-3">Món ăn</th>
                    <th className="px-3 py-3 text-center">SL</th>
                    <th className="px-3 py-3 text-right">Đơn giá</th>
                    <th className="px-6 py-3 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {order.items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-3">
                        <p className="font-semibold text-sm text-slate-800">{item.menuItemName}</p>
                        {item.note && <p className="text-[11px] text-slate-400 mt-0.5">📝 {item.note}</p>}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="font-bold text-sm bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">{item.quantity}</span>
                      </td>
                      <td className="px-3 py-3 text-right text-sm text-slate-500">{formatPrice(item.price)}</td>
                      <td className="px-6 py-3 text-right font-bold text-primary text-sm">{formatPrice(item.subtotal ?? item.price * item.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Total */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                <span className="font-bold text-slate-700">Tổng cộng</span>
                <span className="font-extrabold text-primary text-xl">{formatPrice(total)}</span>
              </div>
            </>
          )}
        </div>

        {/* Action buttons */}
        {actions.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-100 flex gap-3 flex-shrink-0">
            {actions.map((action) => (
              <button
                key={action.key}
                onClick={() => action.key === 'payment' ? onPayment(order) : onAction(order.id, action.key)}
                disabled={actionLoading !== null}
                className={`flex-1 py-3 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${action.cls}`}
              >
                {actionLoading === order.id + action.key
                  ? <Spinner cls="h-4 w-4" />
                  : <span className="material-symbols-outlined text-[18px]">{action.icon}</span>}
                {actionLoading === order.id + action.key ? 'Đang xử lý...' : action.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── payment modal ───────────────────────────────────────────
function PaymentModal({ order, onClose, onSubmit, submitting }) {
  const [method, setMethod]   = useState('CASH')
  const [amount, setAmount]   = useState(String(order.totalAmount ?? ''))

  const total = order.items?.reduce((s, i) => s + (i.subtotal ?? i.price * i.quantity ?? 0), 0) ?? order.totalAmount ?? 0

  function handleSubmit(e) {
    e.preventDefault()
    if (!amount || Number(amount) <= 0) return
    onSubmit(order.id, method, amount)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !submitting && onClose()} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="h-1.5 w-full bg-emerald-400" />
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div>
            <h3 className="font-headline-lg text-headline-lg text-primary">Xác nhận thanh toán</h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Đơn #{order.id}
              {order.tableNumber && <span className="ml-2">· Bàn {order.tableNumber}</span>}
            </p>
          </div>
          <button onClick={onClose} disabled={submitting} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Order total */}
          <div className="flex items-center justify-between px-4 py-3 bg-emerald-50 rounded-xl border border-emerald-100">
            <span className="text-sm font-semibold text-slate-600">Tổng tiền đơn</span>
            <span className="font-extrabold text-xl text-emerald-700">{formatPrice(total)}</span>
          </div>

          {/* Payment method */}
          <div>
            <p className="text-label-md text-label-md text-on-surface-variant mb-3">Phương thức thanh toán</p>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMethod(m.key)}
                  className={`flex flex-col items-center gap-2 py-4 rounded-xl border-2 transition-all ${
                    method === m.key
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-2xl"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    {m.icon}
                  </span>
                  <span className="text-xs font-bold">{m.label}</span>
                  {method === m.key && (
                    <span className="material-symbols-outlined text-[14px] text-emerald-500" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-label-md text-label-md text-on-surface-variant mb-1.5">
              Số tiền nhận <span className="text-error">*</span>
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                payments
              </span>
              <input
                type="number"
                min="0"
                step="1000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-transparent rounded-lg font-body-md text-on-background focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                placeholder="Nhập số tiền..."
              />
            </div>
            {amount && Number(amount) >= total && (
              <p className="mt-1.5 text-xs text-emerald-600 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                Tiền thừa: {formatPrice(Number(amount) - total)}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting || !amount || Number(amount) <= 0}
              className="flex-1 py-3.5 bg-emerald-500 text-white font-bold rounded-full hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <Spinner cls="h-4 w-4" />
              ) : (
                <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  check_circle
                </span>
              )}
              {submitting ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-6 py-3.5 font-bold text-slate-600 border border-slate-200 rounded-full hover:bg-slate-50 transition-colors disabled:opacity-60"
            >
              Hủy
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
