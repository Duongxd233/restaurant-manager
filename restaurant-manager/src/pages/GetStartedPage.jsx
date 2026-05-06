import { useNavigate } from 'react-router-dom'
import { useJoinRestaurant } from '../hooks/useJoinRestaurant'
import Notification from '../components/Notification'

export default function GetStartedPage() {
  const navigate = useNavigate()

  const { inviteCode, setInviteCode, joining, handleJoin, notification } =
    useJoinRestaurant(() => {
      setTimeout(() => navigate('/restaurants'), 1500)
    })

  return (
    <div className="antialiased min-h-screen flex flex-col bg-background text-on-background">
      {/* Top App Bar */}
      <header className="bg-white font-['Plus_Jakarta_Sans'] border-b border-neutral-100 shadow-sm flex justify-between items-center px-6 h-16 w-full z-50">
        <span className="text-xl font-bold text-primary">RestManager</span>
        <div className="flex items-center gap-xs">
          <button className="p-2 rounded-full text-neutral-500 hover:bg-neutral-50 transition-colors active:scale-95 duration-150">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="p-2 rounded-full text-neutral-500 hover:bg-neutral-50 transition-colors active:scale-95 duration-150">
            <span className="material-symbols-outlined">help</span>
          </button>
          <button className="p-2 rounded-full text-neutral-500 hover:bg-neutral-50 transition-colors active:scale-95 duration-150">
            <span className="material-symbols-outlined">account_circle</span>
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="flex-grow flex flex-col items-center justify-center p-gutter md:p-lg">
        {/* Notification */}
        {notification && (
          <div className="w-full max-w-4xl mb-md">
            <Notification notification={notification} />
          </div>
        )}

        <div className="max-w-4xl w-full text-center mb-xl">
          <h1 className="font-headline-xl text-headline-xl text-on-surface mb-xs">
            Chào mừng bạn đến với RestManager
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto">
            Để bắt đầu, hãy chọn cách bạn muốn thiết lập không gian làm việc của mình.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-md w-full max-w-4xl">
          {/* Option 1: Tạo mới */}
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-lg shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col h-full group">
            <div className="mb-md flex-shrink-0">
              <div className="w-16 h-16 rounded-full bg-primary-container/10 flex items-center justify-center group-hover:bg-primary-container/20 transition-colors">
                <span
                  className="material-symbols-outlined text-primary-container text-3xl"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  add_business
                </span>
              </div>
            </div>
            <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">
              Tạo không gian quản lý mới
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant mb-lg flex-grow">
              Bắt đầu quản lý nhà hàng của riêng bạn ngay hôm nay. Thiết lập menu, nhân viên và bàn ăn của bạn.
            </p>
            <button
              onClick={() => navigate('/restaurants/create')}
              className="mt-auto w-full py-3 px-6 bg-primary-container text-on-primary rounded-full font-label-md text-label-md flex items-center justify-center gap-2 hover:bg-primary transition-colors"
            >
              <span>Bắt đầu thiết lập</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>

          {/* Option 2: Tham gia */}
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-lg shadow-sm hover:shadow-md transition-all duration-200 flex flex-col h-full relative overflow-hidden group">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-secondary-container/10 rounded-full blur-2xl pointer-events-none" />
            <div className="mb-md flex-shrink-0">
              <div className="w-16 h-16 rounded-full bg-secondary-container/20 flex items-center justify-center group-hover:bg-secondary-container/30 transition-colors">
                <span
                  className="material-symbols-outlined text-secondary text-3xl"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  group_add
                </span>
              </div>
            </div>
            <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">
              Tham gia nhà hàng hiện có
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant mb-md flex-grow">
              Đã có lời mời? Nhập mã của bạn để tham gia nhóm làm việc.
            </p>
            <div className="mt-auto flex flex-col gap-sm">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">key</span>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                  placeholder="Nhập mã mời"
                  maxLength={16}
                  className="w-full pl-10 pr-4 py-3 bg-surface-bright border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-shadow tracking-widest"
                />
              </div>
              <button
                onClick={handleJoin}
                disabled={joining}
                className="w-full py-3 px-6 bg-secondary-container text-on-secondary-container rounded-full font-label-md text-label-md flex items-center justify-center gap-2 hover:bg-secondary-fixed-dim transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {joining ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Đang xử lý...
                  </>
                ) : (
                  'Xác nhận mã'
                )}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
