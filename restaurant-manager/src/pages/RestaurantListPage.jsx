import { API_URL } from '../config'
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useJoinRestaurant } from '../hooks/useJoinRestaurant'
import Notification from '../components/Notification'
import { performLogout } from '../utils/auth'

const CARD_IMAGES = [
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDkfzuGyilp2dqGT0lvYqhJB9tCmcBy8CfhDk_KJBrhwRO0CkVjW34_ziP9RSJgx9DtqFZKYVa67N5H7BCcCx9OdeuZDL7lJaBnmyOmIReYgxG8wK6eE4aZtnej3N_y5nFnY7QQ895-TTaWOMMTNgNwmuLcDdzkZOIItIvhY4KEprMyVwf24hXCdxfzM03EmaJOLBoPCvw4rJQ0_7shtLsKpXG9JmBJ3gwgKlIvTF8xTlOrn7ExfR4glTt6sVMFLeXcv1pHxrpgzFE',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBdoFH7SxgHMA7glTeVdhsvrbjBZIFpoz7GSruFS6wyJPxWzqHjWRsuyWLToTwJrKkTbsPY0sqqq_RQmEOPqfvWFrfbvKORfZWKHkDenyxbS4NjLZdzCalN7IibL0uF7t1oum1c9gZ6Xx9vZMU1gBGyTcbPJe3Ix62-H_KeMQTNdKJrAnSrILOq8gdxr-3fo8twrw0ccFdU_AlOmiHfnMbLvIzV3JQTi_9OtDaT7QUiziiCzOxTs5IJU2Z1Oo3WaXajvlst2fCI1Zk',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAAvzUcvQnhQ3sBRFR1OuvDpqDxjCoFwrAKOcF7Z6hKAGSyi4aiBmrQ2m0EjusYlJQFGTSy9xw-kTi-FOfVxFzuhoyUQ-_v3lCfLuTl5ppnhPVjRtkfDA_eLXskAvcvAqJ0qjScjXo9o7espoewRRLMmbSed1ZpS97j29QJPCBEvDewyxY742dihk_7RT28u4z14hhUOMPhXKpwAMT-wrXjSY2S-pCRAPJ77vduYsJzm7a9kNyte5mGQkoharWObDIdczodziCZEq8',
]

function RoleBadge({ role }) {
  const isAdmin = role === 'ADMIN'
  return (
    <span
      className={`absolute top-4 right-4 text-[10px] font-extrabold px-3 py-1 rounded-full tracking-wider shadow-sm ${
        isAdmin ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-600'
      }`}
    >
      {role}
    </span>
  )
}

function RestaurantCard({ restaurant, index, onAccess, accessing }) {
  const isAdmin = restaurant.role === 'ADMIN'
  const image = CARD_IMAGES[index % CARD_IMAGES.length]

  return (
    <div
      className={`group bg-white rounded-xl border overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1 ${
        isAdmin
          ? 'border-secondary-fixed shadow-[0px_8px_30px_rgba(254,199,68,0.1)] relative'
          : 'border-slate-100 shadow-[0px_4px_20px_rgba(0,0,0,0.05)]'
      }`}
    >
      {isAdmin && <div className="absolute top-0 left-0 w-full h-1 bg-secondary-container z-10" />}

      {/* Image */}
      <div className="relative h-32">
        <img
          alt={restaurant.name}
          src={image}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <RoleBadge role={restaurant.role} />
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex justify-between items-start mb-1">
          <h3 className="font-headline-md text-headline-md">{restaurant.name}</h3>
          {isAdmin && (
            <span
              className="material-symbols-outlined text-secondary-container"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              star
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 text-slate-500 text-sm mb-4">
          <span className="material-symbols-outlined text-sm">location_on</span>
          <span>{restaurant.address}</span>
        </div>
        <button
          onClick={() => onAccess(restaurant.id)}
          disabled={accessing}
          className={`w-full py-2 font-bold rounded-lg flex items-center justify-center gap-2 transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed ${
            isAdmin
              ? 'bg-secondary-container text-on-secondary-container hover:bg-secondary-fixed-dim'
              : 'bg-slate-50 text-teal-700 border border-teal-100 hover:bg-teal-50'
          }`}
        >
          {accessing ? (
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          ) : (
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          )}
          <span>{accessing ? 'Đang kết nối...' : 'Truy cập không gian'}</span>
        </button>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="col-span-full flex flex-col items-center justify-center py-24 text-center">
      <div className="w-24 h-24 rounded-full bg-surface-container flex items-center justify-center mb-6">
        <span className="material-symbols-outlined text-5xl text-outline">store_mall_directory</span>
      </div>
      <h3 className="font-headline-lg text-headline-lg text-on-surface mb-2">Bạn chưa có nhà hàng nào</h3>
      <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
        Tạo không gian quản lý mới hoặc nhập mã mời để tham gia nhà hàng hiện có.
      </p>
    </div>
  )
}

export default function RestaurantListPage() {
  const navigate = useNavigate()
  const [restaurants, setRestaurants] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [accessingId, setAccessingId] = useState(null)
  const username = localStorage.getItem('username') || 'Người dùng'

  async function handleAccess(restaurantId) {
    const token = localStorage.getItem('accessToken')
    setAccessingId(restaurantId)
    try {
      const res = await fetch(`${API_URL}/api/auth/restaurants/${restaurantId}/session`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Không thể truy cập nhà hàng. Vui lòng thử lại.')
        return
      }
      const { contextToken, restaurantName, role } = data.result ?? data
      localStorage.setItem('contextToken', contextToken)
      localStorage.setItem('currentRestaurantId', String(restaurantId))
      localStorage.setItem('currentRestaurantName', restaurantName)
      localStorage.setItem('currentRole', role)
      navigate(`/restaurants/${restaurantId}/dashboard`)
    } catch {
      setError('Không thể kết nối đến máy chủ.')
    } finally {
      setAccessingId(null)
    }
  }

  const fetchRestaurants = useCallback(() => {
    const token = localStorage.getItem('accessToken')
    if (!token) { navigate('/login'); return }

    setLoading(true)
    fetch(`${API_URL}/api/restaurants/my-list`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (res.status === 401) {
          localStorage.removeItem('accessToken')
          navigate('/login')
          return null
        }
        return res.json()
      })
      .then((data) => { if (data) setRestaurants(data.result ?? []) })
      .catch(() => setError('Không thể tải danh sách nhà hàng. Vui lòng thử lại.'))
      .finally(() => setLoading(false))
  }, [navigate])

  useEffect(() => { fetchRestaurants() }, [fetchRestaurants])

  const { inviteCode, setInviteCode, joining, handleJoin, notification } =
    useJoinRestaurant(() => fetchRestaurants())

  function handleLogout() {
    performLogout(navigate)
  }

  return (
    <div className="antialiased min-h-screen flex flex-col bg-background text-on-surface">
      {/* Top App Bar */}
      <header className="sticky top-0 z-40 h-16 w-full flex items-center justify-between px-6 lg:px-12 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-[0px_4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-container rounded-lg flex items-center justify-center text-on-primary-container">
              <span
                className="material-symbols-outlined text-lg"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                restaurant
              </span>
            </div>
            <h1 className="text-lg font-bold text-teal-800 hidden sm:block">RestManager</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="p-2 text-slate-500 hover:bg-slate-50 rounded-full transition-colors">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="p-2 text-slate-500 hover:bg-slate-50 rounded-full transition-colors">
            <span className="material-symbols-outlined">settings</span>
          </button>
          <div className="h-8 w-px bg-slate-200 mx-2" />
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-on-surface">{username}</p>
              <button
                onClick={handleLogout}
                className="text-[10px] text-slate-500 hover:text-error transition-colors"
              >
                Đăng xuất
              </button>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-on-primary font-bold text-sm border-2 border-teal-50">
              {username.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-grow p-8 lg:p-12 max-w-7xl mx-auto w-full">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h2 className="font-headline-xl text-headline-xl text-on-surface mb-2">
              Danh sách nhà hàng của bạn
            </h2>
            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-md">
              Chào mừng trở lại! Quản lý các chi nhánh và workspace của bạn một cách hiệu quả.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-none">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-teal-600 text-sm">key</span>
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                placeholder="Nhập mã mời"
                maxLength={16}
                className="pl-9 pr-4 py-3 bg-white border border-outline-variant rounded-xl text-sm focus:ring-2 focus:ring-teal-500 w-full sm:w-48 shadow-sm focus:outline-none tracking-widest"
              />
            </div>
            <button
              onClick={handleJoin}
              disabled={joining}
              className="flex items-center gap-2 px-5 py-3 bg-secondary-container text-on-secondary-container rounded-xl font-bold hover:bg-secondary-fixed-dim transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {joining ? (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              ) : (
                <span className="material-symbols-outlined">group_add</span>
              )}
              <span>{joining ? 'Đang xử lý...' : 'Tham gia'}</span>
            </button>
            <button
              onClick={() => navigate('/restaurants/create')}
              className="flex items-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary-container hover:text-on-primary-container transition-all active:scale-95 shadow-lg"
            >
              <span className="material-symbols-outlined">add_circle</span>
              <span>Tạo không gian mới</span>
            </button>
          </div>
        </div>

        {/* Notifications */}
        {notification && <div className="mb-6"><Notification notification={notification} /></div>}
        {error && (
          <div className="mb-6 flex items-center gap-2 px-4 py-3 rounded-lg bg-error-container text-on-error-container font-body-md text-body-md">
            <span className="material-symbols-outlined text-[18px]">warning</span>
            {error}
          </div>
        )}

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-slate-100 shadow overflow-hidden animate-pulse">
                <div className="h-32 bg-slate-200" />
                <div className="p-4 space-y-3">
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                  <div className="h-4 bg-slate-100 rounded w-1/2" />
                  <div className="h-10 bg-slate-100 rounded-lg mt-4" />
                </div>
              </div>
            ))
          ) : restaurants.length === 0 ? (
            <EmptyState />
          ) : (
            restaurants.map((r, i) => (
              <RestaurantCard
                key={r.id}
                restaurant={r}
                index={i}
                onAccess={handleAccess}
                accessing={accessingId === r.id}
              />
            ))
          )}

          {/* Add new card — luôn hiển thị nếu không loading */}
          {!loading && (
            <button onClick={() => navigate('/restaurants/create')} className="group min-h-[220px] border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center p-6 bg-slate-50/50 hover:bg-white hover:border-teal-500 hover:shadow-lg transition-all duration-300">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-teal-50 group-hover:text-teal-600 transition-colors mb-3">
                <span className="material-symbols-outlined text-2xl">add</span>
              </div>
              <span className="font-bold text-sm text-slate-500 group-hover:text-teal-700">Tạo không gian mới</span>
              <p className="text-xs text-slate-400 mt-1 text-center">
                Bắt đầu quản lý cửa hàng mới của bạn chỉ trong vài phút
              </p>
            </button>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-slate-100 text-center">
        <p className="text-sm text-slate-400">© 2026 RestManager Suite. </p>
      </footer>

      {/* FAB mobile */}
      <button
        onClick={() => navigate('/restaurants/create')}
        className="fixed bottom-8 right-8 w-14 h-14 bg-primary text-on-primary rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all lg:hidden z-50"
      >
        <span className="material-symbols-outlined text-2xl">add</span>
      </button>
    </div>
  )
}
