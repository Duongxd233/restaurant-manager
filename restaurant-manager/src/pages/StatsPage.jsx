import { API_URL } from '../config'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import RestaurantSidebar from '../components/RestaurantSidebar'

// ─── helpers ────────────────────────────────────────────────
function parseDate(v) {
  if (!v) return null
  if (Array.isArray(v)) {
    const [yr, mo, day, hr = 0, min = 0, sec = 0] = v
    return new Date(yr, mo - 1, day, hr, min, sec)
  }
  return new Date(v)
}

function formatPrice(p) {
  if (!p && p !== 0) return '0đ'
  if (p >= 1_000_000) return (p / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M đ'
  if (p >= 1_000) return Math.round(p / 1_000) + 'K đ'
  return new Intl.NumberFormat('vi-VN').format(Math.round(p)) + 'đ'
}

function formatPriceFull(p) {
  if (!p && p !== 0) return '0đ'
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(p))) + 'đ'
}

function startOfDay(d) { const r = new Date(d); r.setHours(0, 0, 0, 0); return r }
function endOfDay(d)   { const r = new Date(d); r.setHours(23, 59, 59, 999); return r }

// ─── status config ───────────────────────────────────────────
const STATUS_CFG = {
  OPEN:      { label: 'Đang nhận',  color: '#f59e0b', badge: 'bg-amber-50 text-amber-700' },
  SERVING:   { label: 'Đang phục vụ', color: '#14b8a6', badge: 'bg-teal-50 text-teal-700' },
  SERVED:    { label: 'Chờ TT',     color: '#eab308', badge: 'bg-yellow-50 text-yellow-700' },
  PAID:      { label: 'Đã TT',      color: '#10b981', badge: 'bg-emerald-50 text-emerald-700' },
  CANCELLED: { label: 'Đã hủy',     color: '#cbd5e1', badge: 'bg-slate-100 text-slate-500' },
}

const RANGE_OPTIONS = [
  { key: 'today',   label: 'Hôm nay' },
  { key: '7days',   label: '7 ngày' },
  { key: '30days',  label: '30 ngày' },
  { key: 'all',     label: 'Tất cả' },
]

// ─── stats computation ───────────────────────────────────────
function computeStats(orders, range) {
  const now = new Date()
  const cutoff = {
    today:  startOfDay(now).getTime(),
    '7days': now.getTime() - 7 * 86400000,
    '30days': now.getTime() - 30 * 86400000,
    all: 0,
  }[range]

  const ranged = orders.filter((o) => { const d = parseDate(o.createdAt); return d && d.getTime() >= cutoff })

  const paid      = ranged.filter((o) => o.status === 'PAID')
  const cancelled = ranged.filter((o) => o.status === 'CANCELLED')
  const totalRevenue = paid.reduce((s, o) => s + (o.totalAmount || 0), 0)
  const avgValue = paid.length ? totalRevenue / paid.length : 0
  const completionRate = ranged.length ? Math.round((paid.length / ranged.length) * 100) : 0
  const cancelRate = ranged.length ? Math.round((cancelled.length / ranged.length) * 100) : 0

  // Status distribution
  const statusDist = Object.keys(STATUS_CFG).map((s) => ({
    status: s,
    label: STATUS_CFG[s].label,
    color: STATUS_CFG[s].color,
    value: ranged.filter((o) => o.status === s).length,
  }))

  // Revenue chart: today→hourly, else→daily (up to 30 bars)
  let revenueChart = []
  if (range === 'today') {
    revenueChart = Array.from({ length: 24 }, (_, h) => {
      const dayOrders = paid.filter((o) => { const d = parseDate(o.createdAt); return d && d.getHours() === h })
      return { label: `${h}h`, revenue: dayOrders.reduce((s, o) => s + (o.totalAmount || 0), 0), count: ranged.filter((o) => { const d = parseDate(o.createdAt); return d && d.getHours() === h }).length }
    })
  } else {
    const days = range === '30days' ? 30 : range === '7days' ? 7 : Math.min(30, Math.ceil((now.getTime() - cutoff) / 86400000) || 7)
    revenueChart = Array.from({ length: days }, (_, i) => {
      const d = new Date(now); d.setDate(d.getDate() - (days - 1 - i))
      const ds = startOfDay(d); const de = endOfDay(d)
      const dayPaid = paid.filter((o) => { const od = parseDate(o.createdAt); return od && od >= ds && od <= de })
      const dayAll  = ranged.filter((o) => { const od = parseDate(o.createdAt); return od && od >= ds && od <= de })
      const isToday = ds.getTime() === startOfDay(now).getTime()
      const label = isToday ? 'Hôm nay' : days <= 7 ? d.toLocaleDateString('vi-VN', { weekday: 'short' }) : d.toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' })
      return { label, revenue: dayPaid.reduce((s, o) => s + (o.totalAmount || 0), 0), count: dayAll.length }
    })
  }
  const maxRevenue = Math.max(...revenueChart.map((d) => d.revenue), 1)

  // Top selling items
  const itemMap = {}
  ranged.forEach((order) => {
    ;(order.items || []).forEach((item) => {
      const id = item.menuItemId
      if (!itemMap[id]) itemMap[id] = { name: item.menuItemName, qty: 0, revenue: 0 }
      itemMap[id].qty += item.quantity || 1
      itemMap[id].revenue += item.subtotal ?? (item.price * item.quantity) ?? 0
    })
  })
  const topItems = Object.values(itemMap).sort((a, b) => b.qty - a.qty).slice(0, 5)
  const maxQty = topItems[0]?.qty || 1

  // Hourly heatmap (all time in range)
  const hourlyMap = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    count: ranged.filter((o) => { const d = parseDate(o.createdAt); return d && d.getHours() === h }).length,
  }))
  const maxHour = Math.max(...hourlyMap.map((h) => h.count), 1)

  return { ranged, paid, totalRevenue, avgValue, completionRate, cancelRate, statusDist, revenueChart, maxRevenue, topItems, maxQty, hourlyMap, maxHour }
}

// ─── sub-components ─────────────────────────────────────────
function KPICard({ icon, iconBg, iconColor, label, value, sub, subColor = 'text-slate-400' }) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 flex items-start gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
        <span className={`material-symbols-outlined text-2xl ${iconColor}`} style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-label-md text-slate-400 mb-0.5">{label}</p>
        <p className="font-extrabold text-2xl text-teal-900 leading-tight">{value}</p>
        {sub && <p className={`text-xs mt-1 ${subColor}`}>{sub}</p>}
      </div>
    </div>
  )
}

function DonutChart({ data, size = 180 }) {
  const sw = size * 0.13
  const r = (size - sw) / 2 - 2
  const cx = size / 2, cy = size / 2
  const circ = 2 * Math.PI * r
  const total = data.reduce((s, d) => s + d.value, 0)
  let cum = 0

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {total === 0 ? (
          <circle cx={cx} cy={cy} r={r} fill="transparent" stroke="#e2e8f0" strokeWidth={sw} />
        ) : (
          data.filter((d) => d.value > 0).map((d, i) => {
            const len = (d.value / total) * circ
            const offset = circ - cum
            cum += len
            return (
              <circle key={i} cx={cx} cy={cy} r={r} fill="transparent"
                stroke={d.color} strokeWidth={sw}
                strokeDasharray={`${len} ${circ}`}
                strokeDashoffset={offset}
              />
            )
          })
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <p className="font-black text-2xl text-teal-900 leading-none">{total}</p>
        <p className="text-[10px] text-slate-400 mt-0.5">tổng đơn</p>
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
export default function StatsPage() {
  const { restaurantId } = useParams()
  const navigate = useNavigate()

  const contextToken   = localStorage.getItem('contextToken')
  const restaurantName = localStorage.getItem('currentRestaurantName') || 'Nhà hàng'
  const role           = localStorage.getItem('currentRole') || ''
  const username       = localStorage.getItem('username') || 'Người dùng'

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [range, setRange]   = useState('7days')

  const fetchOrders = useCallback(() => {
    if (!contextToken) { navigate('/restaurants'); return }
    setLoading(true)
    fetch(`${API_URL}/api/${restaurantId}/orders`, {
      headers: { Authorization: `Bearer ${contextToken}` },
    })
      .then((r) => r.json())
      .then((d) => setOrders(Array.isArray(d) ? d : (d.result ?? [])))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [restaurantId, contextToken, navigate])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const stats = useMemo(() => computeStats(orders, range), [orders, range])

  const { ranged, paid, totalRevenue, avgValue, completionRate, cancelRate,
          statusDist, revenueChart, maxRevenue, topItems, maxQty, hourlyMap, maxHour } = stats

  // ─────────────────────────────────────────────────────────
  return (
    <div className="bg-background text-on-background min-h-screen">
      <RestaurantSidebar restaurantName={restaurantName} restaurantId={restaurantId} activeKey="stats" role={role} />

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
              </div>
              <div className="flex items-center gap-3 border-l border-slate-100 pl-6 cursor-pointer group">
                <div className="text-right">
                  <p className="text-sm font-bold text-teal-900">{username}</p>
                  <p className="text-[11px] text-slate-500">{role}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-on-primary font-bold text-sm border-2 border-teal-50">
                  {username.charAt(0).toUpperCase()}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-8 space-y-8">
          {/* Title + Range filter */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-headline-xl font-headline-xl text-primary mb-1">Thống kê</h1>
              <p className="text-body-lg text-slate-500">{restaurantName}</p>
            </div>
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
              {RANGE_OPTIONS.map((opt) => (
                <button key={opt.key} onClick={() => setRange(opt.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                    range === opt.key ? 'bg-teal-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? <Spinner /> : (
            <>
              {/* ── KPI Cards ── */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                <KPICard
                  icon="payments" iconBg="bg-emerald-50" iconColor="text-emerald-600"
                  label="Doanh thu" value={formatPrice(totalRevenue)}
                  sub={`Từ ${paid.length} đơn đã thanh toán`}
                />
                <KPICard
                  icon="receipt_long" iconBg="bg-primary-fixed" iconColor="text-primary"
                  label="Tổng đơn hàng" value={ranged.length}
                  sub={`Trong khoảng thời gian đã chọn`}
                />
                <KPICard
                  icon="check_circle" iconBg="bg-teal-50" iconColor="text-teal-600"
                  label="Tỷ lệ hoàn thành" value={`${completionRate}%`}
                  sub={`${cancelRate}% đơn bị hủy`}
                  subColor={cancelRate > 20 ? 'text-error' : 'text-slate-400'}
                />
                <KPICard
                  icon="trending_up" iconBg="bg-secondary-fixed" iconColor="text-secondary"
                  label="Giá trị TB / đơn" value={formatPrice(avgValue)}
                  sub={paid.length > 0 ? `Dựa trên ${paid.length} đơn` : 'Chưa có dữ liệu'}
                />
              </div>

              {/* ── Revenue Chart + Status Distribution ── */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* Revenue bar chart */}
                <div className="xl:col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="font-headline-md text-headline-md text-primary">Doanh thu</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {range === 'today' ? 'Theo giờ trong ngày' : 'Theo ngày'}
                      </p>
                    </div>
                    <p className="font-extrabold text-lg text-emerald-600">{formatPriceFull(totalRevenue)}</p>
                  </div>

                  {revenueChart.every((d) => d.revenue === 0) ? (
                    <div className="flex flex-col items-center justify-center h-40 text-slate-300">
                      <span className="material-symbols-outlined text-4xl mb-2">bar_chart</span>
                      <p className="text-sm">Chưa có doanh thu</p>
                    </div>
                  ) : (
                    <div className="flex items-end gap-1.5 h-44 relative">
                      {/* Y-axis hint */}
                      <div className="absolute left-0 top-0 bottom-6 w-px bg-slate-100" />
                      {revenueChart.map((day, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1 group min-w-0">
                          <div className="relative w-full flex items-end" style={{ height: '148px' }}>
                            {/* Count bar (background) */}
                            {day.count > 0 && (
                              <div
                                className="absolute bottom-0 w-full bg-teal-50 rounded-t transition-all"
                                style={{ height: `${Math.max(4, (day.count / Math.max(...revenueChart.map(d => d.count), 1)) * 100)}%` }}
                              />
                            )}
                            {/* Revenue bar */}
                            <div
                              className="absolute bottom-0 w-full bg-teal-500 group-hover:bg-teal-600 rounded-t transition-all duration-200"
                              style={{ height: `${Math.max(day.revenue > 0 ? 4 : 0, (day.revenue / maxRevenue) * 100)}%` }}
                            />
                            {/* Tooltip */}
                            {day.revenue > 0 && (
                              <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-10 transition-opacity">
                                {formatPriceFull(day.revenue)}
                                {day.count > 0 && <span className="text-slate-300 ml-1">· {day.count} đơn</span>}
                              </div>
                            )}
                          </div>
                          <span className={`text-[9px] font-medium truncate w-full text-center ${
                            day.label === 'Hôm nay' ? 'text-teal-600 font-bold' : 'text-slate-400'
                          }`}>{day.label}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Status distribution */}
                <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
                  <h3 className="font-headline-md text-headline-md text-primary mb-6">Phân bố trạng thái</h3>
                  {ranged.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-slate-300">
                      <span className="material-symbols-outlined text-4xl mb-2">donut_large</span>
                      <p className="text-sm">Chưa có dữ liệu</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-6">
                      <DonutChart data={statusDist} size={160} />
                      <div className="w-full space-y-2">
                        {statusDist.filter((d) => d.value > 0).map((d) => (
                          <div key={d.status} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                              <span className="text-xs text-slate-600 font-medium">{d.label}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full rounded-full" style={{ backgroundColor: d.color, width: `${Math.round(d.value / ranged.length * 100)}%` }} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 w-5 text-right">{d.value}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Top items + Hourly heatmap ── */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* Top selling items */}
                <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
                  <h3 className="font-headline-md text-headline-md text-primary mb-6">Top món bán chạy</h3>
                  {topItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-slate-300">
                      <span className="material-symbols-outlined text-4xl mb-2">restaurant_menu</span>
                      <p className="text-sm">Chưa có dữ liệu gọi món</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {topItems.map((item, i) => (
                        <div key={i} className="flex items-center gap-4">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0 ${
                            i === 0 ? 'bg-amber-400 text-white' :
                            i === 1 ? 'bg-slate-300 text-white' :
                            i === 2 ? 'bg-amber-700 text-white' :
                            'bg-slate-100 text-slate-400'
                          }`}>{i + 1}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-sm font-semibold text-slate-800 truncate pr-2">{item.name}</p>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <span className="text-xs text-slate-400">{item.qty} lượt</span>
                                <span className="text-xs font-bold text-primary">{formatPrice(item.revenue)}</span>
                              </div>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-teal-500 rounded-full transition-all duration-500"
                                style={{ width: `${Math.round(item.qty / maxQty * 100)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Hourly heatmap */}
                <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
                  <h3 className="font-headline-md text-headline-md text-primary mb-2">Giờ cao điểm</h3>
                  <p className="text-xs text-slate-400 mb-6">Phân bố số đơn theo giờ trong ngày</p>
                  {ranged.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-slate-300">
                      <span className="material-symbols-outlined text-4xl mb-2">schedule</span>
                      <p className="text-sm">Chưa có dữ liệu</p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-12 gap-1 mb-3">
                        {hourlyMap.map((h) => {
                          const ratio = h.count / maxHour
                          const bg = h.count === 0 ? 'bg-slate-100' :
                            ratio < 0.25 ? 'bg-teal-100' :
                            ratio < 0.5  ? 'bg-teal-200' :
                            ratio < 0.75 ? 'bg-teal-400' : 'bg-teal-600'
                          const text = ratio >= 0.5 ? 'text-white' : 'text-teal-800'
                          return (
                            <div key={h.hour} title={`${h.hour}:00 - ${h.count} đơn`}
                              className={`h-10 rounded-lg flex flex-col items-center justify-center cursor-default transition-colors group relative ${bg}`}>
                              <span className={`text-[9px] font-bold ${h.count === 0 ? 'text-slate-300' : text}`}>{h.hour}h</span>
                              {h.count > 0 && (
                                <span className={`text-[8px] font-black ${text}`}>{h.count}</span>
                              )}
                              <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-10">
                                {h.hour}:00 · {h.count} đơn
                              </div>
                            </div>
                          )
                        })}
                      </div>
                      {/* Legend */}
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-[10px] text-slate-400">Ít</span>
                        {['bg-teal-100', 'bg-teal-200', 'bg-teal-400', 'bg-teal-600'].map((c, i) => (
                          <div key={i} className={`w-5 h-3 rounded ${c}`} />
                        ))}
                        <span className="text-[10px] text-slate-400">Nhiều</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* ── Summary table ── */}
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-50">
                  <h3 className="font-headline-md text-headline-md text-primary">Tổng kết</h3>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y divide-slate-50">
                  {[
                    { label: 'Đơn đang mở',      value: ranged.filter(o => o.status === 'OPEN').length,      icon: 'pending_actions', color: 'text-amber-500' },
                    { label: 'Đang phục vụ',      value: ranged.filter(o => o.status === 'SERVING').length,  icon: 'room_service',    color: 'text-teal-500' },
                    { label: 'Chờ thanh toán',    value: ranged.filter(o => o.status === 'SERVED').length,   icon: 'point_of_sale',   color: 'text-yellow-500' },
                    { label: 'Đã thanh toán',     value: paid.length,                                         icon: 'check_circle',    color: 'text-emerald-500' },
                    { label: 'Đã hủy',            value: ranged.filter(o => o.status === 'CANCELLED').length, icon: 'cancel',         color: 'text-slate-400' },
                    { label: 'Tổng số món gọi',  value: ranged.reduce((s, o) => s + (o.items?.reduce((si, i) => si + (i.quantity || 1), 0) || 0), 0), icon: 'restaurant_menu', color: 'text-primary' },
                    { label: 'Doanh thu TB/ngày', value: (() => { const days = range === 'today' ? 1 : range === '7days' ? 7 : range === '30days' ? 30 : Math.max(1, ranged.length); return formatPrice(totalRevenue / days) })(), icon: 'insights', color: 'text-teal-600' },
                    { label: 'Tỷ lệ hủy',        value: `${cancelRate}%`, icon: 'percent', color: cancelRate > 20 ? 'text-error' : 'text-slate-500' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 px-6 py-5">
                      <span className={`material-symbols-outlined text-2xl ${item.color}`} style={{ fontVariationSettings: "'FILL' 1" }}>{item.icon}</span>
                      <div>
                        <p className="text-xs text-slate-400">{item.label}</p>
                        <p className="font-extrabold text-slate-800 text-lg leading-tight">{item.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
