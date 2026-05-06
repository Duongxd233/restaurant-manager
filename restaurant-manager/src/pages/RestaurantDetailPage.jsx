import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import RestaurantSidebar from '../components/RestaurantSidebar'
import AuthImage from '../components/AuthImage'

// ─── helpers ────────────────────────────────────────────────
function parseDate(v) {
  if (!v) return null
  if (Array.isArray(v)) {
    const [yr, mo, day, hr = 0, min = 0, sec = 0] = v
    return new Date(yr, mo - 1, day, hr, min, sec)
  }
  return new Date(v)
}

function isToday(v) {
  const d = parseDate(v)
  if (!d) return false
  const t = new Date()
  return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate()
}

function formatTime(v) {
  const d = parseDate(v)
  if (!d) return ''
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}

function formatCurrency(amount) {
  if (!amount && amount !== 0) return '0đ'
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + 'đ'
}

const ACTIVE_STATUSES = ['OPEN', 'SERVING', 'SERVED']

const STATUS_CONFIG = {
  OPEN:      { label: 'Đang nhận món',  bg: 'bg-amber-100',       text: 'text-amber-700' },
  SERVING:   { label: 'Đang phục vụ',  bg: 'bg-primary-fixed',   text: 'text-primary' },
  SERVED:    { label: 'Chờ thanh toán', bg: 'bg-secondary-fixed', text: 'text-on-secondary-container' },
  PAID:      { label: 'Đã thanh toán', bg: 'bg-tertiary-fixed',  text: 'text-on-tertiary-fixed-variant' },
  CANCELLED: { label: 'Đã hủy',        bg: 'bg-error-container', text: 'text-error' },
}

function deriveKPIs(orders) {
  const todayOrders = orders.filter((o) => isToday(o.createdAt))
  const activeOrders = todayOrders.filter((o) => ACTIVE_STATUSES.includes(o.status))
  const revenueToday = todayOrders
    .filter((o) => o.status === 'COMPLETED')
    .reduce((s, o) => s + (o.totalAmount || 0), 0)
  const activeTables = new Set(activeOrders.filter((o) => o.tableId).map((o) => o.tableId)).size
  return { activeOrdersCount: activeOrders.length, revenueToday, activeTables }
}

function getPopularDishes(orders, menuItems) {
  const counts = {}
  orders.forEach((order) => {
    ;(order.items || []).forEach((item) => {
      const id = item.menuItemId
      if (!counts[id]) counts[id] = { id, name: item.menuItemName, count: 0 }
      counts[id].count += item.quantity || 1
    })
  })
  const menuMap = Object.fromEntries(menuItems.map((m) => [m.id, m]))
  const sorted = Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 3)
  const maxCount = sorted[0]?.count || 1
  return sorted.map((d) => ({
    ...d,
    imageUrl: menuMap[d.id]?.imageUrl ?? null,
    percentage: Math.round((d.count / maxCount) * 100),
  }))
}

// ─── sub-components ─────────────────────────────────────────
function KPICard({ label, value, icon, iconBg, iconColor }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-[0px_4px_20px_rgba(0,0,0,0.05)] flex items-center justify-between">
      <div>
        <p className="text-label-md text-slate-500 mb-1">{label}</p>
        <h3 className="text-headline-lg font-headline-lg text-primary">{value}</h3>
      </div>
      <div className={`w-12 h-12 ${iconBg} rounded-xl flex items-center justify-center ${iconColor}`}>
        <span className="material-symbols-outlined text-2xl">{icon}</span>
      </div>
    </div>
  )
}

function Spinner() {
  return (
    <div className="flex items-center justify-center h-64">
      <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
      </svg>
    </div>
  )
}

// ─── main page ──────────────────────────────────────────────
export default function RestaurantDetailPage() {
  const { restaurantId } = useParams()
  const navigate = useNavigate()

  const contextToken    = localStorage.getItem('contextToken')
  const restaurantName  = localStorage.getItem('currentRestaurantName') || 'Nhà hàng'
  const role            = localStorage.getItem('currentRole') || ''
  const username        = localStorage.getItem('username') || 'Quản trị viên'

  const [orders, setOrders]       = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState('')

  // ── Invite code (admin only) ──
  const [inviteCode, setInviteCode]     = useState(null)
  const [loadingCode, setLoadingCode]   = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [codeCopied, setCodeCopied]     = useState(false)

  useEffect(() => {
    if (role !== 'ADMIN') return
    setLoadingCode(true)
    fetch(`http://localhost:8080/api/restaurants/${restaurantId}/invite-code`, {
      headers: { Authorization: `Bearer ${contextToken}` },
    })
      .then((r) => r.json())
      .then((d) => setInviteCode((d.result ?? d)?.inviteCode ?? null))
      .catch(() => {})
      .finally(() => setLoadingCode(false))
  }, [restaurantId, role, contextToken])

  async function handleRegenerate() {
    setRegenerating(true)
    try {
      const res = await fetch(`http://localhost:8080/api/restaurants/${restaurantId}/invite-code/regenerate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${contextToken}` },
      })
      const data = await res.json()
      setInviteCode((data.result ?? data)?.inviteCode ?? null)
    } catch {}
    finally { setRegenerating(false) }
  }

  function handleCopyCode() {
    if (!inviteCode) return
    navigator.clipboard.writeText(inviteCode)
    setCodeCopied(true)
    setTimeout(() => setCodeCopied(false), 2000)
  }

  useEffect(() => {
    if (!contextToken) { navigate('/restaurants'); return }

    const headers = { Authorization: `Bearer ${contextToken}` }

    Promise.all([
      fetch(`http://localhost:8080/api/${restaurantId}/orders`, { headers }).then((r) => r.json()),
      fetch(`http://localhost:8080/api/${restaurantId}/menu/items`, { headers }).then((r) => r.json()),
    ])
      .then(([ordersData, menuData]) => {
        setOrders(Array.isArray(ordersData) ? ordersData : (ordersData.result ?? []))
        setMenuItems(Array.isArray(menuData) ? menuData : (menuData.result ?? []))
      })
      .catch(() => setError('Không thể tải dữ liệu nhà hàng. Vui lòng thử lại.'))
      .finally(() => setLoading(false))
  }, [restaurantId, contextToken, navigate])

  const kpis = deriveKPIs(orders)
  const recentOrders = [...orders]
    .sort((a, b) => (parseDate(b.createdAt)?.getTime() ?? 0) - (parseDate(a.createdAt)?.getTime() ?? 0))
    .slice(0, 6)
  const popularDishes = getPopularDishes(orders, menuItems)

  return (
    <div className="bg-background text-on-background min-h-screen">
      <RestaurantSidebar restaurantName={restaurantName} restaurantId={restaurantId} activeKey="dashboard" role={role} />

      <div className="pl-64">
        {/* ── Header ── */}
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-[0px_4px_20px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-center px-6 py-3">
            <h2 className="text-xl font-extrabold tracking-tight text-teal-900">RestManager</h2>
            <div className="flex items-center gap-6">
              <div className="relative hidden lg:block">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
                <input
                  className="bg-slate-100 border-none rounded-full pl-10 pr-4 py-2 text-sm focus:ring-2 focus:ring-teal-500 w-64 focus:outline-none transition-all"
                  placeholder="Tìm kiếm đơn hàng..."
                  type="text"
                />
              </div>
              <div className="flex items-center gap-3">
                <button className="relative p-2 text-slate-500 hover:bg-teal-50 rounded-full transition-colors active:scale-95">
                  <span className="material-symbols-outlined">notifications</span>
                  <span className="absolute top-2 right-2 w-2 h-2 bg-secondary-container rounded-full border-2 border-white" />
                </button>
                <button className="p-2 text-slate-500 hover:bg-teal-50 rounded-full transition-colors active:scale-95">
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

        {/* ── Main ── */}
        <main className="p-8 min-h-[calc(100vh-64px)]">
          {/* Welcome */}
          <div className="mb-8">
            <h1 className="text-headline-xl font-headline-xl text-primary mb-1">Chào mừng, {username}!</h1>
            <p className="text-body-lg text-slate-500">Đây là tóm tắt hoạt động của {restaurantName} hôm nay.</p>
          </div>

          {/* ── Mã mời (admin only) ── */}
          {role === 'ADMIN' && (
            <div className="mb-6 bg-white rounded-xl border border-slate-100 shadow-sm px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary-fixed flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-primary">key</span>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Mã mời nhà hàng</p>
                  {loadingCode ? (
                    <div className="h-6 w-28 bg-slate-100 rounded animate-pulse" />
                  ) : (
                    <p className="font-black text-lg text-teal-900 tracking-[0.2em]">{inviteCode || '—'}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={handleCopyCode}
                  disabled={!inviteCode || loadingCode}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold transition-all border disabled:opacity-50 disabled:cursor-not-allowed ${
                    codeCopied
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {codeCopied ? 'check_circle' : 'content_copy'}
                  </span>
                  {codeCopied ? 'Đã sao chép' : 'Sao chép'}
                </button>
                <button
                  onClick={handleRegenerate}
                  disabled={regenerating || loadingCode}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {regenerating ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                  ) : (
                    <span className="material-symbols-outlined text-[16px]">refresh</span>
                  )}
                  {regenerating ? 'Đang tạo...' : 'Tạo mã mới'}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 flex items-center gap-2 px-4 py-3 rounded-lg bg-error-container text-on-error-container font-body-md text-body-md">
              <span className="material-symbols-outlined text-[18px]">warning</span>
              {error}
            </div>
          )}

          {loading ? <Spinner /> : (
            <>
              {/* KPI cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-md mb-xl">
                <KPICard
                  label="Đơn đang xử lý hôm nay"
                  value={kpis.activeOrdersCount}
                  icon="pending_actions"
                  iconBg="bg-primary-fixed"
                  iconColor="text-primary"
                />
                <KPICard
                  label="Doanh thu hôm nay"
                  value={formatCurrency(kpis.revenueToday)}
                  icon="payments"
                  iconBg="bg-secondary-fixed"
                  iconColor="text-secondary"
                />
                <KPICard
                  label="Bàn đang sử dụng"
                  value={kpis.activeTables}
                  icon="table_restaurant"
                  iconBg="bg-surface-container-high"
                  iconColor="text-primary"
                />
              </div>

              {/* Content grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
                {/* Recent orders */}
                <div className="md:col-span-2">
                  <div className="bg-white rounded-xl border border-slate-100 shadow-[0px_4px_20px_rgba(0,0,0,0.05)] overflow-hidden">
                    <div className="p-6 border-b border-slate-50 flex justify-between items-center">
                      <h3 className="text-headline-md font-headline-md text-primary">Đơn hàng gần đây</h3>
                      <span className="text-label-md text-slate-400">{orders.length} đơn tổng</span>
                    </div>
                    {recentOrders.length === 0 ? (
                      <div className="p-16 text-center text-slate-400">
                        <span className="material-symbols-outlined text-5xl mb-3 block">receipt_long</span>
                        <p className="font-body-md">Chưa có đơn hàng nào</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <thead className="bg-slate-50 text-slate-500 text-label-sm uppercase tracking-wider">
                            <tr>
                              <th className="px-6 py-4">Mã đơn</th>
                              <th className="px-6 py-4">Bàn</th>
                              <th className="px-6 py-4">Món</th>
                              <th className="px-6 py-4">Tổng</th>
                              <th className="px-6 py-4">Trạng thái</th>
                              <th className="px-6 py-4">Giờ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {recentOrders.map((order) => {
                              const st = STATUS_CONFIG[order.status] ?? { label: order.status, bg: 'bg-slate-100', text: 'text-slate-600' }
                              const itemSummary = order.items?.slice(0, 2).map((i) => i.menuItemName).join(', ') +
                                (order.items?.length > 2 ? '...' : '')
                              return (
                                <tr key={order.id} className="hover:bg-teal-50/30 transition-colors">
                                  <td className="px-6 py-4 font-bold text-slate-700">#{order.id}</td>
                                  <td className="px-6 py-4 text-slate-600">{order.tableNumber || 'Mang về'}</td>
                                  <td className="px-6 py-4 text-slate-500 text-sm max-w-[180px] truncate">{itemSummary || '—'}</td>
                                  <td className="px-6 py-4 font-semibold text-primary">{formatCurrency(order.totalAmount)}</td>
                                  <td className="px-6 py-4">
                                    <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${st.bg} ${st.text}`}>{st.label}</span>
                                  </td>
                                  <td className="px-6 py-4 text-slate-400 text-sm">{formatTime(order.createdAt)}</td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* Popular dishes */}
                <div>
                  <div className="bg-white rounded-xl border border-slate-100 shadow-[0px_4px_20px_rgba(0,0,0,0.05)] p-6">
                    <h3 className="text-headline-md font-headline-md text-primary mb-6">Món phổ biến</h3>
                    {popularDishes.length === 0 ? (
                      <div className="py-12 text-center text-slate-400">
                        <span className="material-symbols-outlined text-4xl mb-2 block">restaurant_menu</span>
                        <p className="text-sm">Chưa có dữ liệu gọi món</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {popularDishes.map((dish, i) => (
                          <div key={dish.id} className="flex items-center gap-4">
                            <div className="relative w-16 h-16 shrink-0">
                              <AuthImage
                                fileName={dish.imageUrl}
                                alt={dish.name}
                                className="w-full h-full rounded-xl object-cover"
                              />
                              <div className={`absolute -top-2 -right-2 text-[10px] font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-white ${
                                i === 0 ? 'bg-secondary-container text-on-secondary-container' : 'bg-slate-200 text-slate-600'
                              }`}>
                                {i + 1}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-bold text-slate-800 truncate">{dish.name}</h4>
                              <p className="text-xs text-slate-400">{dish.count} lượt gọi</p>
                              <div className="w-full h-1 bg-slate-100 rounded-full mt-2">
                                <div className="h-full bg-teal-500 rounded-full transition-all" style={{ width: `${dish.percentage}%` }} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* FAB */}
      <button className="fixed bottom-8 right-8 w-14 h-14 bg-secondary-container text-on-secondary-container rounded-full shadow-lg flex items-center justify-center hover:scale-110 active:scale-90 transition-all z-50">
        <span className="material-symbols-outlined text-3xl">add_shopping_cart</span>
      </button>
    </div>
  )
}
