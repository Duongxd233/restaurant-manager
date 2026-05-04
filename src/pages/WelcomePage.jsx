import { useNavigate } from 'react-router-dom'

const HERO_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCIInD7wd59chPYHLyOl9bJsAL_GUFY0pu6Alo5jNuux3SBLpkic3KgxUJwfT7YhQYLzb0ZO6XNDdzo50RSYyrUgfmJMhgQ2_qcTPgyad7CfvliQqQAUO1I7w-8QXVy2LQ5w7vliYEmopHrC5R3dr3J8gGpCLTwVVN8LaXxsMvDbmzwLYUEN3Mg_ydy4aqfi-Y2L20Gm7ayi9DEtvT5gtMXnpkchXfk1zcgxqO-PF2Rjigu_TststCom4OPsdvPIxl24oCfPqgeyJs'

const HERO_IMAGE_MOBILE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCfcHdal457NIwihUB2LwqRISwkN0qGnRDR6w7ox3isl89yuuJmObqUUfoKYE_hscaXwkUPXMNLY8wxDM4XrBfUYK0sk5NLYUONp2qlH2606YmeJfGojQlSFycaRkURC1nmRJWjZKx8i1OlPBwgOvcsKRYBVVZTmGqAszlstdL_3-8jfQLZUxMgEtV8V9zXElBAt-KKjWKLfGKfS0gBFpi_lIWvEQwTqechlrWV4Aty9xFtogcGquVwr3ma_TuzkC1OIKXvrPPtLJI'

export default function WelcomePage() {
  const navigate = useNavigate()

  return (
    <main className="min-h-screen flex w-full">
      {/* Left: Hero image (desktop only) */}
      <div className="hidden lg:flex w-1/2 relative bg-surface-container-low overflow-hidden items-center justify-center">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url('${HERO_IMAGE}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-surface/90" />

        <div className="absolute top-1/4 left-12 bg-surface/95 backdrop-blur-sm px-sm py-xs rounded-full shadow-lg border border-outline-variant flex items-center gap-xs">
          <span className="material-symbols-outlined text-tertiary-container text-[20px]">task_alt</span>
          <span className="font-label-sm text-label-sm text-on-surface">Order #2041 Ready</span>
        </div>

        <div className="absolute bottom-1/3 right-12 bg-surface/95 backdrop-blur-sm px-sm py-xs rounded-full shadow-lg border border-outline-variant flex items-center gap-xs">
          <span className="material-symbols-outlined text-secondary-container text-[20px]">local_fire_department</span>
          <span className="font-label-sm text-label-sm text-on-surface">Kitchen at 95% capacity</span>
        </div>
      </div>

      {/* Right: Content */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-gutter md:px-margin lg:px-xl relative bg-surface">
        {/* Mobile background */}
        <div
          className="lg:hidden absolute inset-0 bg-cover bg-center opacity-[0.05]"
          style={{ backgroundImage: `url('${HERO_IMAGE_MOBILE}')` }}
        />

        <div className="relative z-10 w-full max-w-[420px] mx-auto">
          {/* Brand */}
          <div className="flex items-center gap-xs mb-xl">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-on-primary shadow-sm">
              <span className="material-symbols-outlined text-[28px]">restaurant</span>
            </div>
            <span className="font-headline-lg text-headline-lg text-primary tracking-tight">RestManager</span>
          </div>

          {/* Headline */}
          <div className="mb-xl">
            <h1 className="font-headline-xl text-headline-xl text-on-surface mb-sm">
              Chào mừng đến với RestManager
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant">
              Nền tảng quản lý dịch vụ ăn uống hiện đại, tối ưu và hiệu quả.
              Tối đa hóa hiệu suất ca làm việc của bạn ngay hôm nay.
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-sm">
            <button
              onClick={() => navigate('/register')}
              className="w-full h-[56px] rounded-full bg-primary text-on-primary font-label-md text-label-md shadow-[0_8px_24px_rgba(0,69,61,0.15)] hover:bg-primary-container transition-all active:scale-[0.98] flex items-center justify-center gap-xs"
            >
              Đăng ký
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full h-[56px] rounded-full bg-secondary-container text-on-secondary-container font-label-md text-label-md shadow-sm hover:bg-secondary-fixed transition-all active:scale-[0.98] flex items-center justify-center gap-xs border border-transparent"
            >
              Đăng nhập
              <span className="material-symbols-outlined text-[18px]">login</span>
            </button>
          </div>

          {/* Footer note */}
          <div className="mt-lg text-center">
            <p className="font-label-sm text-label-sm text-outline">
              Bằng việc tiếp tục, bạn đồng ý với{' '}
              <a className="text-primary hover:underline" href="#">Điều khoản dịch vụ</a>
              {' '}và{' '}
              <a className="text-primary hover:underline" href="#">Chính sách bảo mật</a>
              {' '}của chúng tôi.
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
