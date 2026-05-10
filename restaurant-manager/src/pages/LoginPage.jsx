import { API_URL } from '../config'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const RULES = {
  username: (v) => (!v.trim() ? 'Vui lòng nhập tên đăng nhập' : null),
  password: (v) => {
    if (!v) return 'Vui lòng nhập mật khẩu'
    if (v.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự'
    return null
  },
}

export default function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: RULES[name](value) }))
  }

  function handleBlur(e) {
    const { name, value } = e.target
    setErrors((prev) => ({ ...prev, [name]: RULES[name](value) }))
  }

  function validate() {
    const next = {}
    for (const field of Object.keys(RULES)) {
      const err = RULES[field](form[field])
      if (err) next[field] = err
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setServerError('')
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: form.username, password: form.password }),
      })

      const data = await res.json()

      if (!res.ok) {
        setServerError(data.message || 'Sai tên đăng nhập hoặc mật khẩu.')
        return
      }

      const token =
        data.result?.accessToken ??
        data.result?.token ??
        data.accessToken ??
        data.token

      if (!token) {
        setServerError('Đăng nhập thất bại. Không nhận được token.')
        return
      }

      localStorage.setItem('accessToken', token)
      localStorage.setItem('username', form.username)
      navigate('/restaurants')
    } catch {
      setServerError('Không thể kết nối đến máy chủ. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex w-full min-h-screen">
      {/* Left: Form */}
      <div className="w-full lg:w-[45%] flex flex-col justify-center px-8 sm:px-12 md:px-margin xl:px-[10%] relative z-10 bg-surface-container-lowest">
        <div className="max-w-md w-full mx-auto">
          {/* Brand */}
          <div className="flex items-center gap-2 mb-12">
            <span
              className="material-symbols-outlined text-primary text-3xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              restaurant_menu
            </span>
            <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">RestManager</h1>
          </div>

          {/* Header */}
          <div className="mb-10">
            <h2 className="font-headline-xl text-headline-xl text-on-surface mb-2">Đăng nhập</h2>
            <p className="font-body-lg text-body-lg text-on-surface-variant">
              Chào mừng bạn quay trở lại. Vui lòng đăng nhập để tiếp tục quản lý.
            </p>
          </div>

          {/* Server error */}
          {serverError && (
            <div className="mb-6 flex items-center gap-2 px-4 py-3 rounded-lg bg-error-container text-on-error-container font-body-md text-body-md">
              <span className="material-symbols-outlined text-[18px]">warning</span>
              {serverError}
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit} noValidate>
            {/* Username */}
            <div>
              <label className="block font-label-md text-label-md text-on-surface-variant mb-2" htmlFor="username">
                Tên đăng nhập
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline">person</span>
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  value={form.username}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Nhập tên đăng nhập của bạn"
                  className={`block w-full pl-10 pr-3 py-3 bg-surface border rounded-lg font-body-lg text-body-lg text-on-surface placeholder-outline focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow duration-200 ${errors.username ? 'border-error' : 'border-outline-variant'}`}
                />
              </div>
              {errors.username && (
                <p className="mt-1 font-label-sm text-label-sm text-error flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">error</span>
                  {errors.username}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block font-label-md text-label-md text-on-surface-variant mb-2" htmlFor="password">
                Mật khẩu
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline">lock</span>
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="••••••••"
                  className={`block w-full pl-10 pr-10 py-3 bg-surface border rounded-lg font-body-lg text-body-lg text-on-surface placeholder-outline focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow duration-200 ${errors.password ? 'border-error' : 'border-outline-variant'}`}
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    className="text-outline hover:text-primary focus:outline-none"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    <span className="material-symbols-outlined">
                      {showPassword ? 'visibility' : 'visibility_off'}
                    </span>
                  </button>
                </div>
              </div>
              {errors.password && (
                <p className="mt-1 font-label-sm text-label-sm text-error flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">error</span>
                  {errors.password}
                </p>
              )}
              <div className="flex justify-end mt-2">
                <a className="font-label-md text-label-md text-primary hover:text-primary-container transition-colors" href="#">
                  Quên mật khẩu?
                </a>
              </div>
            </div>

            {/* Submit */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-lg shadow-[0_4px_20px_rgba(254,199,68,0.2)] font-headline-md text-headline-md text-on-secondary-container bg-secondary-container hover:bg-secondary-fixed-dim focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading && (
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                )}
                {loading ? 'Đang xử lý...' : 'Đăng nhập'}
              </button>
            </div>
          </form>

          {/* Footer link */}
          <div className="mt-8 text-center">
            <p className="font-body-md text-body-md text-on-surface-variant">
              Chưa có tài khoản?{' '}
              <button
                className="font-label-md text-label-md text-primary hover:text-primary-container transition-colors ml-1"
                onClick={() => navigate('/register')}
              >
                Đăng ký
              </button>
            </p>
          </div>
        </div>

        <div className="absolute bottom-8 left-0 w-full px-8 text-center lg:text-left text-outline font-label-sm text-label-sm">
          © 2024 RestManager System.
        </div>
      </div>

      {/* Right: Image */}
      <div className="hidden lg:block lg:w-[55%] relative overflow-hidden bg-surface-container-high">
        <img
          alt="Restaurant interior"
          className="absolute inset-0 h-full w-full object-cover"
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuB0FhbEjDZuyqEsmMgufbUScsNnWVTYpppEiPZ6vtQsiX_9kLXyCkr4yQPP2FGoKrg3KcHn9hqSqYwAEtAC9UvHum42423WPTCIQEZhWerOsSYrQAkqwN8TYbd25fWPoSQQ5BWDdWzecbOFP9loqI2JFc33EtWuQzGnOxR7rp05KKxCNKjv2kWoCK_tTPiwp97eUsa7HVx0SyQok320yqSA03POm18AFbyY7XHeKW4wBh0r1R_bzFr_ulAPUt2T3ABrmDum1vBaKk4"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/20 to-transparent mix-blend-multiply" />
        <div className="absolute bottom-16 left-16 right-16">
          <div className="bg-surface-container-lowest/90 backdrop-blur-md p-8 rounded-xl border border-white/20 shadow-lg max-w-lg">
            <div className="flex items-center gap-3 mb-4">
              <span
                className="material-symbols-outlined text-secondary-container text-2xl"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                star
              </span>
              <span className="font-label-md text-label-md text-primary tracking-widest uppercase">
                Optimistic Efficiency
              </span>
            </div>
            <p className="font-headline-lg text-headline-lg text-on-surface leading-tight mb-2">
              Quản lý nhà hàng thông minh, nâng tầm dịch vụ.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
