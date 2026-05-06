import { useNavigate } from 'react-router-dom'
import { performLogout } from '../utils/auth'

const NAV_ITEMS = [
  { icon: 'dashboard',       label: 'Dashboard',  key: 'dashboard', path: 'dashboard' },
  { icon: 'receipt_long',    label: 'Đơn hàng',   key: 'orders',    path: 'orders' },
  { icon: 'restaurant_menu', label: 'Thực đơn',   key: 'menu',      path: 'menu' },
  { icon: 'table_bar',       label: 'Bàn ăn',     key: 'tables',    path: 'tables' },
  { icon: 'groups',          label: 'Nhân viên',  key: 'staff',     path: 'staff' },
  { icon: 'leaderboard',     label: 'Thống kê',   key: 'stats',     path: 'stats' },
]

export default function RestaurantSidebar({ restaurantName, restaurantId, activeKey = 'dashboard', role }) {
  const navigate = useNavigate()

  function handleExit() {
    localStorage.removeItem('contextToken')
    localStorage.removeItem('currentRestaurantId')
    localStorage.removeItem('currentRestaurantName')
    localStorage.removeItem('currentRole')
    navigate('/restaurants')
  }

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 border-r border-slate-200 bg-slate-50 z-50">
      <div className="flex flex-col h-full p-4">
        {/* Brand */}
        <div className="flex items-center gap-3 px-2 mb-8">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-white">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>restaurant</span>
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-black text-teal-800 leading-tight truncate">{restaurantName}</h1>
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">{role}</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map(({ icon, label, key, path }) => (
            <button
              key={key}
              onClick={() => restaurantId && navigate(`/restaurants/${restaurantId}/${path}`)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-left ${
                activeKey === key
                  ? 'bg-teal-700 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-200 hover:translate-x-1'
              }`}
            >
              <span className="material-symbols-outlined">{icon}</span>
              <span className="font-label-md text-label-md">{label}</span>
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-200 space-y-1">
          <button className="w-full flex items-center gap-3 text-slate-600 px-4 py-3 hover:bg-slate-200 hover:translate-x-1 rounded-lg transition-all text-left">
            <span className="material-symbols-outlined">settings</span>
            <span className="font-label-md text-label-md">Cài đặt</span>
          </button>
          <button
            onClick={handleExit}
            className="w-full flex items-center gap-3 text-slate-600 px-4 py-3 hover:bg-slate-200 hover:translate-x-1 rounded-lg transition-all text-left"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            <span className="font-label-md text-label-md">Thoát nhà hàng</span>
          </button>
          <button
            onClick={() => performLogout(navigate)}
            className="w-full flex items-center gap-3 text-slate-600 px-4 py-3 hover:bg-red-50 hover:text-error hover:translate-x-1 rounded-lg transition-all text-left"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="font-label-md text-label-md">Đăng xuất</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
